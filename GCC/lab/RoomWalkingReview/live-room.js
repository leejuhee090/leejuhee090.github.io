// Local-only live-room transport. Never sends profile, clothes, photos or artwork.
import {SAMPLE} from './layout.js'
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
export function createLiveRoomClient({engine,request,restoreLayout=()=>SAMPLE,now=()=>performance.now(),onStatus=()=>{},onPeers=()=>{},remoteFactory=()=>null}){
 let session=null,epoch=0,seq=0,pollTimer=0,raf=0,tracks=new Map(),running=false,revision=null,baseLayout=null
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
      peer.exampleAvatar!==true||!Number.isSafeInteger(peer.seq)||!poseOk(peer.pose))continue
   const id=peer.member;present.add(id)
   const signature=peer.seq+':'+peer.pose.speed+':'+peer.pose.walkWeight+':'+peer.pose.moving
   let track=tracks.get(id)
   if(!track){
    engine.createRemoteAvatar(id,remoteFactory(id))
    track={from:{...peer.pose},to:{...peer.pose},at:t,signature,role:peer.role}
    tracks.set(id,track);engine.updateRemoteAvatar(id,peer.pose)
   }else if(track.signature!==signature){
    track.from=sample(track,t);track.to={...peer.pose};track.at=t;track.signature=signature;track.role=peer.role
   }
  }
  for(const id of [...tracks.keys()])if(!present.has(id)){engine.removeRemoteAvatar(id);tracks.delete(id)}
  state.samples++;onPeers([...tracks.entries()].map(([member,t])=>({member,role:t.role,exampleAvatar:true})))
 }
 function draw(){
  if(!running)return
  raf=requestAnimationFrame(draw)
  for(const [id,track] of tracks){
   const p=sample(track,now())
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
   raf=requestAnimationFrame(draw);pollTimer=setTimeout(()=>next(current),POLL_MS)
   return true
  }catch(e){await stop({notify:e.message,sendLeave:true});throw e}
 }
 async function stop({notify='연결을 종료했어요.',sendLeave=true}={}){
  const old=session
  const leave=sendLeave&&old?request('room/live/leave',{session:old}).catch(()=>{}):null
  ++epoch;running=false;clearTimeout(pollTimer);cancelAnimationFrame(raf);removeAll();session=null;revision=null
  // Guest layout never persists; restore the previously local room on leaving or losing authorization.
  if(baseLayout){try{engine.applyLayout(baseLayout)}catch{engine.applyLayout(SAMPLE)}}baseLayout=null
  state={connected:false,role:null,member:null,host:null,samples:state.samples,status:'idle'};setStatus(notify)
  if(leave)await leave
 }
 return {connect,stop,getState:()=>({...state,peerCount:tracks.size,peers:[...tracks.entries()].map(([member,t])=>({member,pose:{...sample(t,now())}}))})}
}
export function makeLocalRequest(credentials,{fetchImpl=fetch,loc=location}={}){
 if(!isLocalLabOrigin(loc))throw Error('로컬 검수 서버에서만 사용할 수 있어요.')
 return async(route,payload={})=>{
  const c=credentials()
  if(!c)throw Error('검수 계정 정보를 먼저 입력해 주세요.')
  if(!['room/overview','room/save','room/live/join','room/live/sync','room/live/leave'].includes(route))throw Error('허용되지 않는 요청이에요.')
  const r=await fetchImpl('/'+route,{method:'POST',cache:'no-store',credentials:'omit',mode:'same-origin',signal:AbortSignal.timeout(1600),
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
 if(!isLocalLabOrigin()||!/\/GCC\/lab\/RoomWalkingReview\/(index\.html)?$/.test(location.pathname))return null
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
  guestButton.disabled=on||busy||!guestSelect.options.length;stopButton.disabled=!on
  for(const id of ['reset','sample','import']){const e=document.getElementById(id);if(e)e.disabled=on}
 }
 const client=createLiveRoomClient({engine,request,restoreLayout:()=>window.__room3d?.getState()?.layout||SAMPLE,
  onStatus:s=>{
   note.textContent=s.connected?'연결됨 · '+s.host+'의 방 / '+(s.role==='host'?'호스트':'손님'):s.status==='joining'?'연결 중…':s.status
   connected(s.connected)
   if(!s.connected&&s.status!=='joining'&&s.status!=='idle'){auth=null}
  },
  onPeers:list=>{peers.textContent=list.length?'함께 걷는 친구(공통 3D 예시): '+list.map(p=>p.member).join(', '):'접속한 친구 없음'}
 })
 async function start(role){
  if(busy)return
  busy=true;connected(false)
  try{readAuth();await client.connect(role,guestSelect.value)}
  catch(e){note.textContent=e.message;auth=null}
  finally{busy=false;connected(client.getState().connected)}
 }
 actionBox.append(refreshButton,saveButton,hostButton,guestButton,stopButton);panel.append(guestLabel,actionBox,note,peers)
 const aside=document.querySelector('.aside');if(!aside)return null
 aside.append(panel)
 // Test inspection exposes positions only, never credentials or private session identifiers.
 window.__liveRoomLab={getState:()=>client.getState()}
 window.addEventListener('pagehide',()=>{void client.stop({sendLeave:true})})
 return client
}
if(typeof document!=='undefined')void mountLocalLivePanel()
