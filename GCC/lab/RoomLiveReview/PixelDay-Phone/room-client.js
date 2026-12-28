// Phone-local room lab. Uses existing authenticated post() and DOM; no real user data.
const roomAssets={sofa:'소파',cabinet:'서랍장',plant:'화분',lamp:'램프',rug:'러그',picture:'액자',shelf:'선반',chair:'암체어',table:'테이블'}
const roomWalls={white:'#f9faf8',sage:'#cfd9c5',gray:'#dcdfdf'}
const roomFloors={oak:'#cabb9e',stone:'#b6b8b7',white:'#e6e8e7'}
const roomBlank=()=>({schema:1,wall:'white',floor:'oak',window:'square',objects:[]})
const roomSample=()=>({schema:1,wall:'white',floor:'oak',window:'arch',objects:[
 {id:'rug01',asset:'rug',x:500,y:790,scale:145},
 {id:'sofa01',asset:'sofa',x:420,y:610,scale:135},
 {id:'plant01',asset:'plant',x:850,y:510,scale:90},
 {id:'lamp01',asset:'lamp',x:130,y:590,scale:100},
 {id:'picture01',asset:'picture',x:620,y:275,scale:80},
 {id:'table01',asset:'table',x:650,y:730,scale:85}
]})
const roomClone=v=>JSON.parse(JSON.stringify(v))
let roomCache=null,roomDraft=null,roomRevision=0,roomDirty=false,roomVisitId=null,roomVisitSeq=0,roomRefreshSeq=0
const rel=(tag,text='',cls='')=>{const e=document.createElement(tag);e.textContent=text;if(cls)e.className=cls;return e}
const rbtn=(text,fn)=>{const e=rel('button',text);e.type='button';e.onclick=fn;return e}
const rset=text=>{$('r-message').textContent=text}
function drawRoom(scene,data,avatars){
 scene.replaceChildren()
 if(!data){scene.append(rel('p','저장된 방이 없어요.','room-empty'));return}
 scene.style.background='linear-gradient('+roomWalls[data.wall]+' 0 66%, '+roomFloors[data.floor]+' 66% 100%)'
 if(data.window!=='none'){
  const w=rel('span','','room-window'+(data.window==='arch'?' arch':''))
  w.setAttribute('aria-label',data.window==='arch'?'아치 창문':'사각 창문');scene.append(w)
 }
 Object.keys(roomAssets)
 data.objects.forEach(o=>{
  const idx=Object.keys(roomAssets).indexOf(o.asset);if(idx<0)return
  const e=rel('span','','room-asset');e.dataset.asset=o.asset;e.setAttribute('aria-label',roomAssets[o.asset])
  e.style.left=(o.x/10)+'%';e.style.top=(o.y/10)+'%'
  e.style.backgroundPosition=((idx%3)*50)+'% '+(Math.floor(idx/3)*50)+'%'
  e.style.transform='translate(-50%,-50%) scale('+(o.scale/100)+')'
  e.style.zIndex=o.asset==='rug'?'1':o.asset==='picture'?'2':String(10+Math.floor(o.y/10))
  scene.append(e)
 })
 for(const [role,value] of Object.entries(avatars||{})){
  const e=rel('div','','room-avatar');e.dataset.role=role
  if(role==='guest')e.style.right='2%';else e.style.left='2%'
  const img=document.createElement('img');img.src='room-avatar.webp';img.alt='기존 GCC 캐릭터 예시'
  e.append(img,rel('small',(role==='host'?'호스트 ':'나 ')+value.id+' · 예시'));scene.append(e)
 }
}
function markRoomDirty(){roomDirty=true;drawRoom($('r-own-scene'),roomDraft)}
function draftObjectEditor(){
 $('r-objects').replaceChildren()
 for(const obj of roomDraft.objects){
  const card=rel('div','','room-edit-row');card.dataset.objectId=obj.id
  const line=rel('div','','row'),title=rel('label','가구')
  const select=document.createElement('select')
  for(const [asset,label] of Object.entries(roomAssets)){
   const option=rel('option',label);option.value=asset;select.append(option)
  }
  select.value=obj.asset;select.onchange=()=>{obj.asset=select.value;markRoomDirty()}
  title.append(select);line.append(title)
  for(const field of ['x','y','scale']){
   const label=rel('label',{x:'가로',y:'세로',scale:'크기'}[field])
   const input=document.createElement('input');input.type='number';input.value=String(obj[field])
   input.min=field==='scale'?'50':'0';input.max=field==='scale'?'150':'1000';input.step='1'
   input.onchange=()=>{
    const value=Math.round(Number(input.value)||0),min=Number(input.min),max=Number(input.max)
    obj[field]=Math.min(max,Math.max(min,value));input.value=String(obj[field]);markRoomDirty()
   }
   label.append(input);line.append(label)
  }
  card.append(line,rbtn('가구 제거',()=>{
   roomDraft.objects=roomDraft.objects.filter(o=>o.id!==obj.id)
   markRoomDirty();draftObjectEditor()
  }))
  $('r-objects').append(card)
 }
 $('r-add-object').disabled=roomDraft.objects.length>=30
}
function loadRoomDraft(){
 if(!roomCache)return
 roomDraft=roomClone(roomCache.own.room||roomBlank())
 roomRevision=roomCache.own.revision
 roomDirty=false
 $('r-wall').value=roomDraft.wall;$('r-floor').value=roomDraft.floor;$('r-window').value=roomDraft.window
 drawRoom($('r-own-scene'),roomDraft)
 draftObjectEditor()
}
function closeRoomVisit(){
 roomVisitSeq++
 roomVisitId=null
 $('r-visit-scene').replaceChildren()
 $('r-visit-title').textContent='친구 방'
 $('r-visit-pane').hidden=true
}
function clearRoomCache(){
 roomCache=null;roomDraft=null;roomRevision=0;roomDirty=false
 closeRoomVisit()
 for(const id of ['r-own-scene','r-objects','r-incoming','r-outgoing','r-peer'])$(id).replaceChildren()
 $('r-open').checked=false;$('r-open').disabled=true;$('r-invite').disabled=true; $('r-save').disabled=true
}
function drawRoomState(){
 if(!roomCache)return
 if(roomDraft===null)loadRoomDraft()
 $('r-save').disabled=false
 $('r-revision').textContent=roomCache.own.revision?'서버 저장본 v'+roomCache.own.revision:'서버 저장 전'
 $('r-open').checked=roomCache.own.open;$('r-open').disabled=!roomCache.own.room
 const old=$('r-peer').value;$('r-peer').replaceChildren()
 for(const friend of roomCache.friends){const e=rel('option',friend.id);e.value=friend.id;$('r-peer').append(e)}
 if(roomCache.friends.some(f=>f.id===old))$('r-peer').value=old
 $('r-invite').disabled=!roomCache.own.open||!roomCache.friends.length
 $('r-outgoing').replaceChildren()
 if(!roomCache.outgoing.length)$('r-outgoing').append(rel('p','보낸 방 초대가 없어요.'))
 for(const g of roomCache.outgoing){
  const row=rel('div','','room-invite-row');row.dataset.grant=g.id
  row.append(rel('strong',g.guest+' · '+(g.status==='pending'?'수락 대기':g.status==='accepted'?'방문 승인':'방문 불가')))
  if(g.status==='pending'||g.status==='accepted')row.append(rbtn('접근 철회',()=>roomAct('room/revoke',{id:g.id},'접근권한을 철회했어요.')))
  $('r-outgoing').append(row)
 }
 $('r-incoming').replaceChildren()
 if(!roomCache.incoming.length)$('r-incoming').append(rel('p','받은 방 초대가 없어요.'))
 for(const g of roomCache.incoming){
  const row=rel('div','','room-invite-row');row.dataset.grant=g.id
  if(g.status==='pending'){
   row.append(rel('strong',g.host+'의 방 초대'),rbtn('수락',()=>roomAct('room/decision',{id:g.id,action:'accept'},'방 방문 초대를 수락했어요.')),
     rbtn('거절',()=>roomAct('room/decision',{id:g.id,action:'decline'},'받은 초대를 정리했어요.')))
  }else if(g.status==='accepted')row.append(rel('strong',g.host+'의 방 방문 승인'),rbtn('방 방문',()=>roomVisit(g.id)))
  else row.append(rel('p',g.notice||'지금은 이 방을 방문할 수 없어요.'))
  $('r-incoming').append(row)
 }
 if(roomVisitId&&!roomCache.incoming.some(g=>g.id===roomVisitId&&g.status==='accepted')){
  closeRoomVisit();rset('지금은 이 방을 방문할 수 없어요.')
 }
}
async function roomVisit(id,scroll=true){
 const seq=++roomVisitSeq
 try{
  const data=await post('room/visit',{id})
  if(seq!==roomVisitSeq)return false
  if(data.readOnly!==true)throw Error('방문 권한을 확인하지 못했어요.')
  roomVisitId=id
  $('r-visit-title').textContent=data.host+'의 방'
  drawRoom($('r-visit-scene'),data.room,data.avatars)
  $('r-visit-pane').hidden=false
  if(scroll)$('r-visit-pane').scrollIntoView({block:'nearest'})
  rset('읽기 전용 방문 · 서버 저장본 v'+data.revision)
  return true
 }catch(e){
  if(seq!==roomVisitSeq)return false
  // Fail closed on connectivity loss as well as explicit server denial; never persist guest snapshots.
  closeRoomVisit()
  if(e.status===403)clearRoomCache()
  rset(e instanceof TypeError?'방문 권한을 다시 확인할 수 없어서 친구 방을 닫았어요.':e.message)
  return false
 }
}
async function roomRefresh(announce=false){
 const seq=++roomRefreshSeq,activeVisit=roomVisitId
 try{
  const data=await post('room/overview')
  if(seq!==roomRefreshSeq)return false
  roomCache=data
  drawRoomState()
  if(activeVisit){
   if(roomVisitId===activeVisit)await roomVisit(activeVisit,false)
   return true
  }
  if(announce)rset('서버 상태를 확인했어요. 내 편집본은 유지돼요.')
  return true
 }catch(e){
  if(seq!==roomRefreshSeq)return false
  closeRoomVisit()
  if(e.status===403)clearRoomCache()
  rset(e instanceof TypeError?'서버를 확인할 수 없어서 방문 화면을 닫았어요.':e.message)
  return false
 }
}
async function roomAct(route,payload,notice){
 try{
  await post(route,payload)
  if(await roomRefresh())rset(notice)
 }catch(e){if(e.status===403)clearRoomCache();rset(e instanceof TypeError?'연결하지 못했어요.':e.message)}
}
for(const key of ['wall','floor','window'])$('r-'+key).onchange=e=>{
 if(!roomDraft)return
 roomDraft[key]=e.target.value;markRoomDirty()
}
$('r-sample').onclick=()=>{
 if(!roomDraft)return
 roomDraft=roomSample();$('r-wall').value=roomDraft.wall;$('r-floor').value=roomDraft.floor;$('r-window').value=roomDraft.window
 markRoomDirty();draftObjectEditor()
}
$('r-add-object').onclick=()=>{
 if(!roomDraft||roomDraft.objects.length>=30)return
 roomDraft.objects.push({id:crypto.randomUUID(),asset:'sofa',x:500,y:600,scale:100});markRoomDirty();draftObjectEditor()
}
$('r-save').onclick=async()=>{
 if(!roomDraft)return
 try{
  const data=await post('room/save',{room:roomDraft,revision:roomRevision})
  roomRevision=data.revision;roomDirty=false
  if(await roomRefresh())rset('내 방을 서버에 저장했어요. v'+data.revision)
 }catch(e){
  if(e.status===403)clearRoomCache()
  rset(e instanceof TypeError?'저장 결과를 확인하지 못했어요. 다시 서버 상태를 확인하세요.':e.message)
 }
}
$('r-load').onclick=async()=>{
 if(roomDirty&&!confirm('현재 편집본 대신 서버 저장본을 불러올까요?'))return
 if(await roomRefresh()){loadRoomDraft();rset('서버 저장본을 불러왔어요.')}
}
$('r-open').onchange=async e=>{
 const value=e.target.checked
 if(!value&&!confirm('방을 닫으면 지금까지 받은 방문 승인이 취소돼요. 닫을까요?')){drawRoomState();return}
 await roomAct('room/settings',{open:value},value?'초대받은 친구에게 방을 열었어요.':'방을 닫고 모든 방문을 철회했어요.')
 drawRoomState()
}
$('r-invite').onclick=()=>roomAct('room/invite',{friend:$('r-peer').value},'선택한 승인 친구에게 방 방문 초대를 보냈어요.')
$('r-refresh').onclick=()=>roomRefresh(true)
$('r-visit-refresh').onclick=()=>roomVisit(roomVisitId,false)
$('r-leave').onclick=()=>{closeRoomVisit();rset('내 방으로 돌아왔어요.')}
$('r-save').disabled=true;$('r-open').disabled=true;$('r-invite').disabled=true
