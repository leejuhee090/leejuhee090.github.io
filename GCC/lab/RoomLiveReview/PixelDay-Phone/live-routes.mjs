import {randomUUID} from 'node:crypto'
import {existsSync} from 'node:fs'
// Resolve one of two exact source layouts, never from a client-supplied path.
export const walkingRoot=[new URL('../GCC/lab/RoomWalkingReview/',import.meta.url),new URL('../../RoomWalkingReview/',import.meta.url)].find(p=>existsSync(new URL('layout.js',p)))
if(!walkingRoot)throw Error('RoomWalkingReview 원본 폴더를 확인해 주세요.')
const {validateLayout,toWorld,canStand,locateStart,ROOM_W,ROOM_D}=await import(new URL('layout.js',walkingRoot))
const {createMotionState,MOTION}=await import(new URL('motion.js',walkingRoot))
const {validateSharedAppearance}=await import(new URL('shared-appearance.js',walkingRoot))
export const LIVE_NOTICE='지금은 이 방에서 함께 걸을 수 없어요.'
const SESSION_TTL=8000,MIN_SYNC_MS=60,JOIN_GAP_MS=1000
const exact=(obj,keys)=>Boolean(obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k)))
const account=id=>typeof id==='string'&&/^id0[1-5]$/.test(id)
const uuid=id=>typeof id==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(id)
const pair=(a,b)=>a<b?[a,b]:[b,a]
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const delta=(a,b)=>wrap(a-b)
const phaseWrap=p=>((p%1)+1)%1
const validPose=p=>exact(p,['x','z','heading'])&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Number.isFinite(p.heading)&&Math.abs(p.x)<=ROOM_W/2&&Math.abs(p.z)<=ROOM_D/2&&Math.abs(p.heading)<=Math.PI+.001
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
function stepPose(previous,target,dt,bounds){
 const dx=target.x-previous.x,dz=target.z-previous.z,dist=Math.hypot(dx,dz)
 const allowed=Math.min(dist,MOTION.maxSpeed*dt)
 const ux=dist>.00001?dx/dist:0,uz=dist>.00001?dz/dist:0
 const n=Math.max(1,Math.ceil(allowed/.025)),step=allowed/n
 let x=previous.x,z=previous.z,travel=0
 for(let i=0;i<n;i++){
  const ox=x,oz=z,nx=x+ux*step,nz=z+uz*step
  if(canStand(nx,nz,bounds)){x=nx;z=nz}
  else{if(canStand(nx,z,bounds))x=nx;if(canStand(x,nz,bounds))z=nz}
  travel+=Math.hypot(x-ox,z-oz)
 }
 const vx=(x-previous.x)/dt,vz=(z-previous.z)/dt,speed=Math.min(MOTION.maxSpeed,Math.hypot(vx,vz))
 const aim=travel>.001?Math.atan2(vx,vz):target.heading
 const turn=clamp(delta(aim,previous.heading),-MOTION.turnRate*dt,MOTION.turnRate*dt)
 const goalWeight=smooth((speed-.018)/(.76-.018))
 const walkWeight=goalWeight+(previous.walkWeight-goalWeight)*Math.exp(-(goalWeight>previous.walkWeight?13:10)*dt)
 return {x,z,vx,vz,speed,heading:wrap(previous.heading+turn),phase:phaseWrap(previous.phase+travel/MOTION.strideDistance),
  walkWeight:walkWeight<.001?0:walkWeight,moving:travel>.001,turnRate:turn/dt,idleTime:((previous.idleTime||0)+dt)%300,
  collision:travel+.002<allowed}
}
function spawn(bounds,occupied){
 const start=locateStart(bounds)
 if(!start)return null
 if(occupied.every(p=>Math.hypot(p.x-start.x,p.z-start.z)>.9))return start
 for(let r=.8;r<=10;r+=.3)for(let i=0;i<32;i++){
  const a=i*2*Math.PI/32,x=start.x+r*Math.cos(a),z=start.z+r*Math.sin(a)
  if(canStand(x,z,bounds)&&occupied.every(p=>Math.hypot(p.x-x,p.z-z)>.9))return {x,z}
 }
 return null
}
export function makeLiveRoutes(db,clock=()=>performance.now()){
 const one=(sql,...a)=>db.prepare(sql).get(...a)
 const enabled=id=>account(id)&&Boolean(one('SELECT 1 FROM users WHERE id=? AND enabled=1',id))
 const linked=(a,b)=>a!==b&&enabled(a)&&enabled(b)&&Boolean(one('SELECT 1 FROM friend_links WHERE a=? AND b=?',...pair(a,b)))
 const room=owner=>one('SELECT owner,revision,layout,open FROM room_layouts WHERE owner=?',owner)
 const grant=(id,guest)=>one("SELECT * FROM room_grants WHERE id=? AND guest=? AND status='accepted'",id,guest)
 const allowed=(actor,g,r)=>g&&r&&g.owner===r.owner&&r.open===1&&linked(actor,g.owner)
 const sessions=new Map(),byActor=new Map(),lastJoin=new Map()
 const generic=()=>({status:409,body:{error:LIVE_NOTICE,code:'unavailable'}})
 const bad=()=>({status:400,body:{error:'이동 요청 내용을 확인해 주세요.',code:'invalid'}})
 const slow=()=>({status:429,body:{error:'이동 요청 속도가 너무 빨라요.',code:'rate_limited'}})
 const good=body=>({status:200,body})
 function remove(s){
  if(!s)return
  sessions.delete(s.token);if(byActor.get(s.actor)===s.token)byActor.delete(s.actor)
 }
 function valid(s,now){
  if(!s||!enabled(s.actor)||now-s.lastSeen>SESSION_TTL)return false
  const r=room(s.owner)
  if(!r||r.revision!==s.revision)return false
  return s.role==='host'?s.actor===s.owner:allowed(s.actor,grant(s.grant,s.actor),r)
 }
 function purge(now){
  for(const s of sessions.values())if(!valid(s,now))remove(s)
 }
 function publicState(s,now){
  // No wardrobe/profile/photo/session tokens or account directory leaves this boundary.
  // Stopped/stalled peers settle in idle before the session timeout.
  const stale=now-s.lastSync>350
  const p=s.pose
  return {member:s.actor,role:s.role,seq:s.seq,pose:stale?{...p,speed:0,vx:0,vz:0,moving:false,walkWeight:0,turnRate:0}: {...p},exampleAvatar:!s.appearance,...(s.appearance?{appearance:s.appearance}:{})}
 }
 function snapshot(s,now){
  purge(now)
  return {revision:s.revision,self:publicState(s,now),peers:[...sessions.values()].filter(other=>other.owner===s.owner&&other.token!==s.token).map(other=>publicState(other,now))}
 }
 return (route,actor,b)=>{
  if(!enabled(actor))return {status:403,body:{error:LIVE_NOTICE,code:'unavailable'}}
  const now=clock()
  if(route==='/room/live/join'){
   if(!(exact(b,['role'])&&b.role==='host')&&!(exact(b,['role','id'])&&b.role==='guest'&&uuid(b.id)))return bad()
   let owner=actor,g=null
   if(b.role==='guest'){
    g=grant(b.id,actor)
    if(!g)return generic()
    owner=g.owner
   }
   const r=room(owner)
   if(!r||(b.role==='guest'&&!allowed(actor,g,r)))return generic()
   if(now-(lastJoin.get(actor)??-Infinity)<JOIN_GAP_MS)return slow()
   purge(now)
   let layout
   try{layout=validateLayout(JSON.parse(r.layout))}catch{return generic()}
   const bounds=layout.objects.map(toWorld)
   const existing=byActor.get(actor)
   const start=spawn(bounds,[...sessions.values()].filter(s=>s.owner===owner&&s.token!==existing).map(s=>s.pose))
   if(!start)return generic()
   if(existing)remove(sessions.get(existing))
   const token=randomUUID(),s={token,actor,role:b.role,owner,grant:g?.id||null,revision:r.revision,bounds,
    pose:createMotionState(start.x,start.z,0),lastSeen:now,lastSync:now,seq:0}
   sessions.set(token,s);byActor.set(actor,token);lastJoin.set(actor,now)
   return good({session:token,layout,role:s.role,host:s.owner,member:s.actor,...snapshot(s,now)})
  }
  if(route==='/room/live/sync'){
   if(!exact(b,['session','seq','pose'])||!uuid(b.session)||!Number.isSafeInteger(b.seq)||b.seq<1||!validPose(b.pose))return bad()
   const s=sessions.get(b.session)
   if(!s||s.actor!==actor)return generic()
   if(!valid(s,now)){remove(s);return generic()}
   if(now-s.lastSync<MIN_SYNC_MS)return slow()
   if(b.seq<=s.seq)return {status:409,body:{error:'이전 이동 요청이에요.',code:'stale_sequence'}}
   // Server time and shared collision geometry determine the accepted displacement.
   // Extra requests and forged timing fields cannot accelerate the avatar.
   const dt=clamp((now-s.lastSync)/1000,.001,.22)
   s.pose=stepPose(s.pose,b.pose,dt,s.bounds);s.seq=b.seq;s.lastSync=s.lastSeen=now
   return good(snapshot(s,now))
  }
  if(route==='/room/live/appearance'){
   if(!exact(b,['session','appearance'])||!uuid(b.session))return bad()
   const s=sessions.get(b.session)
   if(!s||s.actor!==actor||!valid(s,now))return generic()
   // Null revocation must never be rate limited. Consent does not renew movement heartbeat.
   if(b.appearance===null){delete s.appearance;return good({ok:true,shared:false})}
   const appearance=validateSharedAppearance(b.appearance)
   if(!appearance)return bad()
   if(now-(s.lastAppearance??-Infinity)<300)return slow()
   s.appearance=appearance;s.lastAppearance=now
   return good({ok:true,shared:true})
  }
  if(route==='/room/live/leave'){
   if(!exact(b,['session'])||!uuid(b.session))return bad()
   const s=sessions.get(b.session)
   if(!s||s.actor!==actor)return generic()
   remove(s);return good({ok:true})
  }
  return {status:404,body:{error:'지원하지 않는 이동 요청이에요.'}}
 }
}
