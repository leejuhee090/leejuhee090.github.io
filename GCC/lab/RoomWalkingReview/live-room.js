// Local-only live-room transport. Never sends profile, clothes, photos or artwork.
import {SAMPLE} from './layout.js'
import {DEFAULT_SHARED,PALETTES,validateSharedAppearance} from './shared-appearance.js'
import {buildSharedType2Rig} from './shared-type2-rig.js?v=gcc283-head'
const POLL_MS=110, BLEND_MS=125
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const wrapAngle=x=>Math.atan2(Math.sin(x),Math.cos(x))
const phaseWrap=x=>((x%1)+1)%1
const lerp=(a,b,t)=>a+(b-a)*t
const angleLerp=(a,b,t)=>wrapAngle(a+wrapAngle(b-a)*t)
const phaseLerp=(a,b,t)=>phaseWrap(a+(((b-a+.5+1)%1)-.5)*t)
const finite=x=>Number.isFinite(x)
const poseOk=p=>p&&[p.x,p.z,p.heading,p.phase,p.walkWeight,p.speed].every(finite)&&Math.abs(p.x)<=5&&Math.abs(p.z)<=4&&p.phase>=0&&p.phase<1&&p.walkWeight>=0&&p.walkWeight<=1&&p.speed>=0&&p.speed<=1.49
function blend(a,b,t){
 return {...b,x:lerp(a.x,b.x,t),z:lerp(a.z,b.z,t),heading:angleLerp(a.heading,b.heading,t),
  phase:phaseLerp(a.phase,b.phase,t),walkWeight:lerp(a.walkWeight,b.walkWeight,t),speed:lerp(a.speed,b.speed,t),
  turnRate:lerp(a.turnRate||0,b.turnRate||0,t),idleTime:lerp(a.idleTime||0,b.idleTime||0,t)}
}
function sample(track,now){return blend(track.from,track.to,clamp((now-track.at)/BLEND_MS,0,1))}
export function isLocalLabOrigin(loc=location){return loc.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(loc.hostname)}
export function createLiveRoomClient({engine,request,restoreLayout=()=>SAMPLE,now=()=>performance.now(),onStatus=()=>{},onPeers=()=>{},remoteFactory=()=>null,pollerFactory=null}){
 let session=null,epoch=0,seq=0,pollTimer=0,raf=0,tracks=new Map(),running=false,revision=null,baseLayout=null,workerPoller=null,lastWorkerPose=0,lastDraw=0
 let state={connected:false,role:null,member:null,host:null,samples:0,status:'idle'}
 function removeAll(){
  for(const id of tracks.keys())engine.removeRemoteAvatar(id)
  tracks.clear();onPeers([])
 }
 function setStatus(value){state.status=value;onStatus({...state})}
 function takeSnapshot(data){
  if(data.revision!==revision||!poseOk(data.self?.pose)||!Array.isArray(data.peers))throw Error('방 이동 응답을 확인할 수 없어요.')
  const local=engine.pose(),auth=data.self.pose
  // Local prediction is only corrected beyond a small threshold; the server move is authoritative.
  if(Math.hypot(local.x-auth.x,local.z-auth.z)>.27||auth.collision===true)engine.setLocalPose(auth)
  const present=new Set(),t=now()
  for(const peer of data.peers){
   if(!peer||typeof peer.member!=='string'||!/^id0[1-5]$/.test(peer.member)||peer.member===state.member||
      (peer.exampleAvatar!==true&&peer.exampleAvatar!==false)||!Number.isSafeInteger(peer.seq)||!poseOk(peer.pose))continue
   const id=peer.member;present.add(id)
   const signature=peer.seq+':'+peer.pose.speed+':'+peer.pose.walkWeight+':'+peer.pose.moving
   const appearance=peer.exampleAvatar===false?validateSharedAppearance(peer.appearance):null
   const appearanceKey=JSON.stringify(appearance)
   let track=tracks.get(id)
   if(track&&track.appearanceKey!==appearanceKey){tracks.delete(id);track=null}
   if(!track){
    engine.createRemoteAvatar(id,null,appearance?.schema===1?appearance:null)
    track={from:{...peer.pose},to:{...peer.pose},at:t,signature,role:peer.role,appearance,appearanceKey,rendered:appearance?.schema===1}
    tracks.set(id,track);engine.updateRemoteAvatar(id,peer.pose)
    {
      const wanted=track
      Promise.resolve().then(()=>remoteFactory(id,appearance)).then(rig=>{
       if(!rig)return
       if(!running||tracks.get(id)!==wanted){rig.dispose?.();return}
       engine.createRemoteAvatar(id,rig,appearance)
       engine.updateRemoteAvatar(id,sample(wanted,now()));wanted.rendered=true
      }).catch(error=>{if(tracks.get(id)===wanted){wanted.loadError=true;console.warn('Shared public 3D model unavailable:',error?.message)}})
    }
   }else if(track.signature!==signature){
    track.from=sample(track,t);track.to={...peer.pose};track.at=t;track.signature=signature;track.role=peer.role
   }
  }
  for(const id of [...tracks.keys()])if(!present.has(id)){engine.removeRemoteAvatar(id);tracks.delete(id)}
  state.samples++;onPeers([...tracks.entries()].map(([member,t])=>({member,role:t.role,exampleAvatar:!t.appearance||!t.rendered})))
 }
 function draw(){
  if(!running)return
  raf=requestAnimationFrame(draw)
  if(workerPoller&&now()-lastWorkerPose>=85){lastWorkerPose=now();workerPoller.pose(engine.pose())}
  const at=now();if(at-lastDraw<35)return;lastDraw=at
  for(const [id,track] of tracks){
   const p=sample(track,at)
   const sig=[p.x,p.z,p.heading,p.phase,p.walkWeight,p.speed].map(x=>Math.round(x*1000)).join(':')
   if(track.applied===sig&&!p.moving&&p.speed<.01)continue
   track.applied=sig
   // If a straight interpolation crosses a furniture corner, the shared renderer rejects it.
   // Fall back to the latest validated server pose rather than displaying a blocked pose.
   if(engine.updateRemoteAvatar(id,p)===false)engine.updateRemoteAvatar(id,track.to)
  }
 }
 async function next(current){
  if(current!==epoch||!running)return
  try{
   const p=engine.pose(),target={x:p.x,z:p.z,heading:wrapAngle(p.heading)}
   const result=await request('room/live/sync',{session,seq:++seq,pose:target})
   if(current!==epoch||!running)return
   takeSnapshot(result)
  }catch(e){
   if(current!==epoch||!running)return
   if(e?.status!==429){await stop({notify:e?.message||'연결이 끊겨 친구 방을 닫았어요.',sendLeave:false});return}
  }
  if(current===epoch&&running)pollTimer=setTimeout(()=>next(current),POLL_MS)
 }
 async function connect(role,id){
  if(running)throw Error('먼저 현재 연결을 종료해 주세요.')
  const current=++epoch;setStatus('joining')
  const data=await request('room/live/join',role==='host'?{role:'host'}:{role:'guest',id})
  if(current!==epoch)return false
  if(typeof data.session!=='string'||!poseOk(data.self?.pose)||!Array.isArray(data.peers)||!Number.isSafeInteger(data.revision))throw Error('연결 상태를 확인할 수 없어요.')
  baseLayout=structuredClone(restoreLayout())
  session=data.session;revision=data.revision;seq=0
  try{
   engine.applyLayout(data.layout)
   if(!engine.setLocalPose(data.self.pose))throw Error('시작 위치를 확인할 수 없어요.')
   state={connected:true,role:data.role,member:data.member,host:data.host,samples:0,status:'connected'}
   running=true;takeSnapshot(data);setStatus('connected')
   raf=requestAnimationFrame(draw)
   if(pollerFactory){
    try{
     workerPoller=pollerFactory({session,pose:engine.pose(),
      onSnapshot:data=>{if(current!==epoch||!running)return;try{takeSnapshot(data)}catch(e){void stop({notify:e.message,sendLeave:false})}},
      onDisconnect:message=>{if(current===epoch&&running)void stop({notify:message,sendLeave:false})}})
    }catch{workerPoller=null}
   }
   if(!workerPoller)pollTimer=setTimeout(()=>next(current),POLL_MS)
   return true
  }catch(e){await stop({notify:e.message,sendLeave:true});throw e}
 }
 async function stop({notify='연결을 종료했어요.',sendLeave=true}={}){
  const old=session
  const leave=sendLeave&&old?request('room/live/leave',{session:old}).catch(()=>{}):null
  ++epoch;running=false;clearTimeout(pollTimer);cancelAnimationFrame(raf);workerPoller?.stop();workerPoller=null;removeAll();session=null;revision=null
  // Guest layout never persists; restore the previously local room on leaving or losing authorization.
  if(baseLayout){try{engine.applyLayout(baseLayout)}catch{engine.applyLayout(SAMPLE)}}baseLayout=null
  state={connected:false,role:null,member:null,host:null,samples:state.samples,status:'idle'};setStatus(notify)
  if(leave)await leave
 }
 async function shareAppearance(value){
  if(!running||!session)throw Error('먼저 방에 접속해 주세요.')
  const current=epoch,appearance=value===null?null:validateSharedAppearance(value)
  if(value!==null&&!appearance)throw Error('지원하지 않는 공개 외형이에요.')
  try{
   const result=await request('room/live/appearance',{session,appearance})
   if(current!==epoch||!running)throw Error('연결이 종료됐어요.')
   if(result.shared!==Boolean(appearance))throw Error('공개 응답을 확인하지 못했어요.')
   return result
  }catch(e){if(current===epoch&&running)await stop({notify:'공개 상태를 확인하지 못해 연결을 종료했어요.'});throw e}
 }
 return {connect,stop,shareAppearance,getState:()=>({...state,peerCount:tracks.size,peers:[...tracks.entries()].map(([member,t])=>({member,pose:{...sample(t,now())},appearanceSchema:t.appearance?.schema??null,rendered:t.rendered,loadError:!!t.loadError}))})}
}
export function makeLocalRequest(credentials,{fetchImpl=fetch,loc=location}={}){
 if(!isLocalLabOrigin(loc))throw Error('로컬 검수 서버에서만 사용할 수 있어요.')
 return async(route,payload={})=>{
  const c=credentials()
  if(!c)throw Error('검수 계정 정보를 먼저 입력해 주세요.')
  if(!['room/overview','room/save','room/live/join','room/live/sync','room/live/appearance','room/live/leave'].includes(route))throw Error('허용되지 않는 요청이에요.')
  const r=await fetchImpl('/'+route,{method:'POST',cache:'no-store',credentials:'omit',mode:'same-origin',signal:AbortSignal.timeout(4000),
   headers:{'Content-Type':'application/json','Authorization':'Bearer '+c.secret,'X-Login':c.id,'X-Pass':c.pass},body:JSON.stringify(payload)})
  const json=await r.json()
  if(!r.ok||json.error)throw Object.assign(Error(json.error||'연결하지 못했어요.'),{status:r.status,code:json.code})
  return json
 }
}
const make=(tag,text='')=>{const e=document.createElement(tag);e.textContent=text;return e}
const button=(text,id,fn)=>{const e=make('button',text);e.type='button';e.id=id;e.onclick=fn;return e}
function field(label,id,type='text'){
 const wrap=make('label',label),el=document.createElement('input');el.id=id;el.type=type;el.autocomplete='off';el.spellcheck=false
 wrap.append(el);return [wrap,el]
}
export async function mountLocalLivePanel(){
 if(new URLSearchParams(location.search).has('review')||!isLocalLabOrigin()||!/\/GCC\/lab\/RoomWalkingReview\/(index\.html)?$/.test(location.pathname))return null
 try{
  const r=await fetch('/room/live/capability',{cache:'no-store',credentials:'omit',mode:'same-origin'})
  if(!r.ok||!r.headers.get('content-type')?.includes('application/json'))return null
  const body=await r.json();if(body.localLiveLab!==true||body.version!==1)return null
 }catch{return null}
 let engine
 for(let i=0;i<100;i++){engine=window.__room3d?.live;if(engine)break;await new Promise(r=>setTimeout(r,40))}
 if(!engine)return null
 const panel=make('section');panel.id='live-room-panel';panel.className='aside-card'
 const style=make('style',`
 #live-room-panel{min-width:0;display:grid;gap:8px;overflow-wrap:anywhere}
 #live-room-panel label{display:grid;gap:3px;font-size:11px;color:#52644e}
 #live-room-panel input,#live-room-panel select,#live-room-panel button{min-width:0;width:100%;font:inherit;border:1px solid #d9e1d6;border-radius:9px;padding:9px;background:white;min-height:44px}
 #live-room-panel input[type=password]{font-family:inherit}
 #live-room-panel .live-primary{background:#354b3c;color:white;font-weight:650}
 #live-room-panel button:disabled{opacity:.5;cursor:not-allowed}
 #live-room-panel p{margin:0}
 #live-room-panel .live-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
 @media(max-width:380px){#live-room-panel .live-actions{grid-template-columns:1fr}}
 `)
 panel.append(style,make('b','친구와 함께 걷기 · 로컬 서버 검수'))
 panel.append(make('p','초대 승인된 가상 계정만 방에 접속할 수 있어요. 캐릭터는 공통 3D 예시이고 사진·옷장 정보는 전송하지 않아요. 실제 기기/외부 서버 연결은 아닙니다.'))
 const [idLabel,idInput]=field('검수 계정 ID','live-id')
 const [secretLabel,secretInput]=field('관리자 발급 검수 토큰','live-secret','password')
 const [passLabel,passInput]=field('관리자 발급 임시 비밀번호','live-pass','password')
 panel.append(idLabel,secretLabel,passLabel)
 const guestLabel=make('label','내가 수락한 친구 방'),guestSelect=document.createElement('select');guestSelect.id='live-grant';guestLabel.append(guestSelect)
 const note=make('p','연결 전');note.id='live-note';note.setAttribute('role','status');note.setAttribute('aria-live','polite')
 const peers=make('p','접속한 친구 없음');peers.id='live-peers'
 const sharing=make('fieldset');sharing.style.cssText='min-width:0;border:1px solid #d9e1d6;border-radius:9px;display:grid;gap:6px'
 sharing.append(make('legend','공유할 기본 3D 외형'))
 sharing.append(make('p','기본 모델 및 색상/기본 의상 번호만 같은 방의 승인된 참가자에게 공개합니다. 내 프로필·사진·옷장·업로드 이미지는 읽거나 전송하지 않습니다. 현재 홈 외형 자동 공개 아님.'))
 const paletteFields={}
 for(const [key,colors] of Object.entries(PALETTES)){
  const label=make('label',({skin:'피부',hair:'머리',top:'니트',bottom:'스커트'})[key]),select=document.createElement('select')
  select.id='share-'+key
  colors.forEach((color,i)=>{const option=make('option',color);option.value=String(i);option.style.backgroundColor=color;select.append(option)})
  label.append(select);sharing.append(label);paletteFields[key]=select
 }
 let shared=false,shareBusy=false
 const shareStatus=make('p','공개 꺼짐');shareStatus.id='share-status';shareStatus.setAttribute('role','status')
 const shareCurrentButton=button('현재 Type 2 기본옷 공개','live-share-current',async()=>{
  if(shareBusy||shared||!client.getState().connected)return
  const appearance=window.__roomAvatarReview?.getShareableCurrent?.()
  if(!appearance){shareStatus.textContent=window.__roomAvatarReview?.getState?.().adapter==='studio120-type2-volumetric.v2'?'입체형 v2 후보는 현재 로컬 검수만 지원해요.':'현재 Type 2의 지원되는 공용 옷만 공유할 수 있어요. 개인 등록 옷·기타 소품은 공유하지 않습니다.';return}
  shareBusy=true;setSharing(true)
  try{await client.shareAppearance(appearance);shared=true}catch(e){shared=false;shareStatus.textContent=e.message}
  finally{shareBusy=false;setSharing(client.getState().connected)}
 })
 const shareButton=button('이 기본 외형 공개','live-share',async()=>{
  if(shareBusy||!client.getState().connected)return
  shareBusy=true;setSharing(true)
  try{
   const appearance=shared?null:{...DEFAULT_SHARED,...Object.fromEntries(Object.entries(paletteFields).map(([k,v])=>[k,Number(v.value)]))}
   await client.shareAppearance(appearance);shared=appearance!==null
  }catch(e){shared=false;shareStatus.textContent=e.message}
  finally{shareBusy=false;setSharing(client.getState().connected)}
 })
 function setSharing(on){
  if(!on)shared=false
  shareButton.disabled=!on||shareBusy
  shareCurrentButton.disabled=!on||shared||shareBusy
  for(const select of Object.values(paletteFields))select.disabled=!on||shared||shareBusy
  shareButton.textContent=shared?'공개 철회':'이 기본 외형 공개'
  shareStatus.textContent=shared?'공개 중 · 이번 연결의 선택 외형만 적용':'공개 꺼짐'
 }
 sharing.append(make('p','현재 Type 2 기본옷 공개는 허용된 공용 옷 ID와 기장만 전송합니다. 등록한 개인옷, 얼굴 설정, 사진은 제외하며 전체 조합이 지원되지 않으면 공개하지 않아요.'),shareCurrentButton,shareButton,shareStatus);setSharing(false)
 let auth=null,busy=false
 const request=makeLocalRequest(()=>auth)
 function readAuth(){
  const c={id:idInput.value.trim(),secret:secretInput.value.trim(),pass:passInput.value.trim()}
  if(!/^id0[1-5]$/.test(c.id)||!/^[A-Za-z0-9_-]{24}$/.test(c.secret)||!/^[A-Za-z0-9_-]{16}$/.test(c.pass))throw Error('검수용 ID, 토큰, 임시 비밀번호를 확인해 주세요.')
  auth=c
 }
 const actionBox=make('div');actionBox.className='live-actions'
 const refreshButton=button('받은 방 확인','live-check',async()=>{
  try{
   readAuth();const result=await request('room/overview')
   guestSelect.replaceChildren()
   for(const g of result.incoming||[])if(g.status==='accepted'){
    const o=make('option',g.host+'의 방');o.value=g.id;guestSelect.append(o)
   }
   note.textContent=guestSelect.options.length?'수락한 방을 확인했어요.':'수락한 친구 방이 없어요.'
   guestButton.disabled=!guestSelect.options.length
  }catch(e){guestSelect.replaceChildren();guestButton.disabled=true;note.textContent=e.message;auth=null}
 })
 const saveButton=button('내 방 배치 저장','live-save-layout',async()=>{
  if(busy||client.getState().connected)return
  busy=true;connected(false)
  try{readAuth();const data=await request('room/overview');const room=window.__room3d.getState().layout;await request('room/save',{room,revision:data.own.revision});note.textContent='현재 방 배치를 검수 서버의 내 방에 저장했어요. 외형·사진은 공유하지 않았어요.'}
  catch(e){note.textContent=e.message;auth=null}
  finally{busy=false;connected(false)}
 })
 const hostButton=button('내 방 접속','live-host',()=>start('host'));hostButton.className='live-primary'
 const guestButton=button('친구 방 접속','live-guest',()=>start('guest'));guestButton.disabled=true
 const stopButton=button('연결 종료','live-stop',async()=>{await client.stop();auth=null;idInput.value=secretInput.value=passInput.value='';guestSelect.replaceChildren();guestButton.disabled=true});stopButton.disabled=true
 function connected(on){
  for(const el of [idInput,secretInput,passInput,refreshButton,saveButton,hostButton,guestSelect])el.disabled=on||busy
  guestButton.disabled=on||busy||!guestSelect.options.length;stopButton.disabled=!on;setSharing(on)
  for(const id of ['reset','sample','import']){const e=document.getElementById(id);if(e)e.disabled=on}
 }
 function pollerFactory({session,pose,onSnapshot,onDisconnect}){
  if(typeof Worker!=='function'||!auth)return null
  const worker=new Worker(new URL('./live-poll-worker.js',import.meta.url),{type:'module'})
  worker.onmessage=e=>{if(e.data?.type==='snapshot')onSnapshot(e.data.data);else if(e.data?.type==='disconnect')onDisconnect(e.data.message)}
  worker.onerror=()=>onDisconnect('이동 연결을 열지 못했어요.')
  worker.postMessage({type:'start',session,pose:{x:pose.x,z:pose.z,heading:pose.heading},auth:{...auth}})
  return {pose:p=>worker.postMessage({type:'pose',pose:{x:p.x,z:p.z,heading:p.heading}}),stop:()=>{worker.postMessage({type:'stop'});worker.terminate()}}
 }
 const client=createLiveRoomClient({engine,request,pollerFactory,remoteFactory:(_id,appearance)=>buildSharedType2Rig(appearance),restoreLayout:()=>window.__room3d?.getState()?.layout||SAMPLE,
  onStatus:s=>{
   note.textContent=s.connected?'연결됨 · '+s.host+'의 방 / '+(s.role==='host'?'호스트':'손님'):s.status==='joining'?'연결 중…':s.status
   connected(s.connected);window.dispatchEvent(new Event('pixelday-live-state'))
   if(!s.connected&&s.status!=='joining'&&s.status!=='idle'){auth=null}
  },
  onPeers:list=>{peers.textContent=list.length?'함께 걷는 친구: '+list.map(p=>p.member+(p.exampleAvatar?'(예시)':'(공개 외형)')).join(', '):'접속한 친구 없음'}
 })
 async function start(role){
  if(busy)return
  busy=true;connected(false)
  try{readAuth();await client.connect(role,guestSelect.value)}
  catch(e){note.textContent=e.message;auth=null}
  finally{busy=false;connected(client.getState().connected)}
 }
 actionBox.append(refreshButton,saveButton,hostButton,guestButton,stopButton);panel.append(guestLabel,actionBox,note,peers,sharing)
 const aside=document.querySelector('.aside');if(!aside)return null
 aside.append(panel)
 // Test inspection exposes positions only, never credentials or private session identifiers.
 window.__liveRoomLab={getState:()=>client.getState()}
 window.addEventListener('pagehide',()=>{void client.stop({sendLeave:true})})
 return client
}
if(typeof document!=='undefined')void mountLocalLivePanel()
