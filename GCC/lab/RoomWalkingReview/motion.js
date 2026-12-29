// Original deterministic locomotion controller. It is independent of Three.js,
// user artwork and friend transport so all rigs can use the same walk phase.
export const MOTION=Object.freeze({
 maxSpeed:1.48, acceleration:6.4, braking:8.8, turnRate:9.2,
 turnResponse:13, strideDistance:.68, stance:.57,
 maxFrame:.15, substep:1/120, arrivalRadius:.045
})
export const DEFAULT_RIG=Object.freeze({upperLeg:.21,lowerLeg:.21,hipY:.466,ankleY:.05,strideDistance:MOTION.strideDistance})
const TAU=Math.PI*2
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const smooth=(x)=>{x=clamp(x,0,1);return x*x*(3-2*x)}
const damping=(v,target,rate,dt)=>target+(v-target)*Math.exp(-rate*dt)
const angleDelta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b))
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x))
const phaseWrap=x=>((x%1)+1)%1
const finite=(v,fallback=0)=>Number.isFinite(v)?v:fallback
function approach2(x,z,tx,tz,max){
 const dx=tx-x,dz=tz-z,d=Math.hypot(dx,dz)
 if(d<=max||d<1e-9)return [tx,tz]
 return [x+dx*max/d,z+dz*max/d]
}
function safeRig(config={}){
 const upperLeg=clamp(finite(config.upperLeg,DEFAULT_RIG.upperLeg),.10,.65)
 const lowerLeg=clamp(finite(config.lowerLeg,DEFAULT_RIG.lowerLeg),.10,.65)
 const ankleY=clamp(finite(config.ankleY,DEFAULT_RIG.ankleY),.025,.16)
 const hipY=clamp(finite(config.hipY,DEFAULT_RIG.hipY),ankleY+.15,ankleY+upperLeg+lowerLeg)
 const strideDistance=clamp(finite(config.strideDistance,MOTION.strideDistance),.30,.95)
 return {upperLeg,lowerLeg,hipY,ankleY,strideDistance}
}
export function createMotionState(x=0,z=0,heading=0,rigConfig={}){
 return {x:finite(x),z:finite(z),vx:0,vz:0,speed:0,heading:wrap(finite(heading)),
  phase:0,walkWeight:0,idleTime:0,travel:0,collision:false,moving:false,arrived:false,
  turnRate:0,strideDistance:safeRig(rigConfig).strideDistance}
}
// An update is deterministic under variable frame rates. Only actual movement
// advances the distance-based gait, so holding a blocked direction won't skate.
export function advanceMotion(state,input,elapsed,canStand=()=>true){
 const s={...state}, dt=clamp(finite(elapsed),0,MOTION.maxFrame)
 s.collision=false;s.arrived=false;s.moving=false
 if(!dt)return s
 const count=Math.max(1,Math.ceil(dt/MOTION.substep)),h=dt/count
 let moved=0,angleTravel=0
 for(let step=0;step<count;step++){
  let dx=finite(input?.x),dz=finite(input?.z),goalDistance=Infinity
  const goal=input?.target
  if(goal&&Number.isFinite(goal.x)&&Number.isFinite(goal.z)){
   dx=goal.x-s.x;dz=goal.z-s.z;goalDistance=Math.hypot(dx,dz)
   if(goalDistance<=MOTION.arrivalRadius){s.arrived=true;dx=dz=0;s.vx=0;s.vz=0}
  }
  const length=Math.hypot(dx,dz),request=length>.001
  const strength=goal?1:clamp(finite(input?.strength,length),0,1)
  let tvx=0,tvz=0
  if(request){
   dx/=length;dz/=length
   const nextHeading=Math.atan2(dx,dz),angle=angleDelta(nextHeading,s.heading)
   const turn=clamp(angle*(1-Math.exp(-MOTION.turnResponse*h)),-MOTION.turnRate*h,MOTION.turnRate*h)
   s.heading=wrap(s.heading+turn);angleTravel+=turn
   // A sharp reversal turns before accelerating, not a sideways snap.
   const align=.12+.88*Math.max(0,Math.cos(angleDelta(nextHeading,s.heading)))
   let wanted=MOTION.maxSpeed*align*strength
   if(Number.isFinite(goalDistance)){
    // Braking distance prevents walking past the floor target.
    wanted=Math.min(wanted,Math.sqrt(2*MOTION.braking*Math.max(0,goalDistance-MOTION.arrivalRadius)))
   }
   tvx=Math.sin(s.heading)*wanted;tvz=Math.cos(s.heading)*wanted
  }
  const current=Math.hypot(s.vx,s.vz),wanted=Math.hypot(tvx,tvz)
  const rate=(!request||wanted<current)?MOTION.braking:MOTION.acceleration
  ;[s.vx,s.vz]=approach2(s.vx,s.vz,tvx,tvz,rate*h)
  if(Math.hypot(s.vx,s.vz)<.002)s.vx=s.vz=0
  let nextX=s.x+s.vx*h,nextZ=s.z+s.vz*h
  if(goal&&request&&goalDistance<Math.hypot(s.vx*h,s.vz*h)&&canStand(goal.x,goal.z)){
   // Within one short simulation step only; no room/furniture teleport.
   nextX=goal.x;nextZ=goal.z
  }
  const oldX=s.x,oldZ=s.z
  if(canStand(nextX,nextZ)){s.x=nextX;s.z=nextZ}
  else{
   s.collision=true
   if(canStand(nextX,oldZ))s.x=nextX
   if(canStand(s.x,nextZ))s.z=nextZ
  }
  const actualX=s.x-oldX,actualZ=s.z-oldZ,distance=Math.hypot(actualX,actualZ)
  // Remove blocked velocity components immediately, preserving tangent slide.
  s.vx=actualX/h;s.vz=actualZ/h
  s.speed=distance/h;s.travel+=distance;moved+=distance
  s.phase=phaseWrap(s.phase+distance/Math.max(.30,s.strideDistance||MOTION.strideDistance))
  const goalWeight=smooth((s.speed-.018)/(.76-.018))
  s.walkWeight=damping(s.walkWeight,goalWeight,goalWeight>s.walkWeight?13:10,h)
  if(s.walkWeight<.001&&goalWeight===0)s.walkWeight=0
  s.idleTime=(s.idleTime+h)%300
 }
 s.turnRate=damping(finite(s.turnRate),angleTravel/dt,10,dt)
 s.moving=moved>Math.max(.0004,dt*.018)
 if(s.speed<.002)s.speed=0
 return s
}
// Stance/swing trajectory: during stance, foot travel is -root distance at full
// gait weight; during swing a smooth return and lifted arc avoid floor clipping.
export function sampleFoot(phase,weight,strideDistance=MOTION.strideDistance){
 const p=phaseWrap(phase),stride=strideDistance*MOTION.stance
 if(p<MOTION.stance)return {z:(.5-p/MOTION.stance)*stride*weight,lift:0,stance:true,pitch:0}
 const u=(p-MOTION.stance)/(1-MOTION.stance)
 return {z:(-.5+smooth(u))*stride*weight,lift:Math.pow(Math.sin(Math.PI*u),1.4)*.085*weight,stance:false,pitch:Math.sin(TAU*u)*.09*weight}
}
// Two-bone planar IK, local model is front +Z and up +Y. Feet remain close to
// the floor in stance; the ankle compensates hip/knee rotation.
export function legIK(z,ankleY,hipY,L1=DEFAULT_RIG.upperLeg,L2=DEFAULT_RIG.lowerLeg){
 const vertical=Math.max(.06,hipY-ankleY),raw=Math.hypot(vertical,z)
 const length=clamp(raw,Math.abs(L1-L2)+.0001,L1+L2-.000001)
 const knee=Math.acos(clamp((length*length-L1*L1-L2*L2)/(2*L1*L2),-1,1))
 const hip=-(Math.atan2(z,vertical)+Math.atan2(L2*Math.sin(knee),L1+L2*Math.cos(knee)))
 return {hip,knee,ankle:-(hip+knee),reachError:Math.max(0,raw-L1-L2)}
}
export function sampleGait(motion,rigConfig={}){
 const cfg=safeRig(rigConfig),p=phaseWrap(finite(motion.phase)),w=clamp(finite(motion.walkWeight),0,1)
 const stride=clamp(finite(motion.strideDistance,cfg.strideDistance),.30,.95)
 const t=finite(motion.idleTime),speed=clamp(finite(motion.speed)/MOTION.maxSpeed,0,1)
 const phaseAngle=p*TAU,legScale=clamp((cfg.upperLeg+cfg.lowerLeg)/.42,.55,1.65)
 // Lower pelvis slightly in motion to keep the full stance step within reach.
 const bodyY=(-.044*w+(.010-Math.cos(phaseAngle*2)*.010)*w)*legScale+.0025*Math.sin(t*2.5)*(1-w)
 const hipY=cfg.hipY+bodyY
 const one=(phase,sign)=>{
  const k=sampleFoot(phase,w,stride),y=cfg.ankleY+k.lift*legScale
  return {...k,x:sign*.126,y,...legIK(k.z,y,hipY,cfg.upperLeg,cfg.lowerLeg),pitch:k.pitch}
 }
 const left=one(p,-1),right=one(p+.5,1)
 const swing=Math.cos(phaseAngle),counter=swing*.30*w,turn=clamp(finite(motion.turnRate)/MOTION.turnRate,-1,1)
 return {
  leftFoot:{x:left.x,y:left.y,z:left.z,stance:left.stance,lift:left.lift},rightFoot:{x:right.x,y:right.y,z:right.z,stance:right.stance,lift:right.lift},
  leftHip:left.hip,rightHip:right.hip,leftKnee:left.knee,rightKnee:right.knee,
  leftAnkle:left.ankle+left.pitch,rightAnkle:right.ankle+right.pitch,
  leftArm:counter,rightArm:-counter,leftElbow:-.10*w-.12*w*Math.max(0,-swing),rightElbow:-.10*w-.12*w*Math.max(0,swing),
  bodyY,bodyLean:.037*speed,bodyRoll:Math.sin(phaseAngle)*.018*w-turn*.035,
  bodyYaw:-swing*.025*w,headNod:Math.sin(phaseAngle*2)*.012*w-.012*speed,
  headYaw:turn*.035,headRoll:-Math.sin(phaseAngle)*.010*w+turn*.015,
  walkWeight:w,phase:p,speed:finite(motion.speed),
  maxReachError:Math.max(left.reachError,right.reachError)
 }
}
// Model adapters are independently replaceable. Validate the interface before
// mutating the currently displayed model; no mesh name/texture assumptions.
export function validateRig(rig){
 if(!rig||!rig.avatar?.isObject3D||!rig.body?.isObject3D||!rig.head?.isObject3D)
  throw new TypeError('Rig requires avatar, body and head Object3D groups')
 const check=(nodes,label,required=false)=>{
  if(nodes==null&&!required)return
  if(!Array.isArray(nodes)||(required?nodes.length!==2:![0,2].includes(nodes.length))||nodes.some(n=>!n?.isObject3D))
   throw new TypeError('Rig requires left/right '+label+' groups')
 }
 check(rig.upperArms??rig.arms,'upper arm',true)
 check(rig.upperLegs??rig.legs,'upper leg',true)
 check(rig.forearms??rig.elbows,'elbow')
 check(rig.lowerLegs??rig.knees,'knee')
 check(rig.ankles,'ankle')
 if(rig.hips&&!rig.hips.isObject3D||rig.torsoRoot&&!rig.torsoRoot.isObject3D)throw new TypeError('Rig hips/torso must be Object3D groups')
 const cfg=rig.motionConfig
 if(cfg&&['upperLeg','lowerLeg','hipY','ankleY','strideDistance'].some(k=>cfg[k]!=null&&(!Number.isFinite(cfg[k])||cfg[k]<=0)))throw new TypeError('Rig motion dimensions must be positive numbers')
 return true
}
// Bind a Three.js-compatible rig without importing Three.js or replacing its
// shape/material. Joint rest transforms stay intact (including clothing).
// Expected left/right arrays; missing knee/ankle pivots gracefully use hip swing.
export function createPoseBinder(rig){
 if(typeof rig.poseBinder==='function')return rig.poseBinder;
 const arms=rig.upperArms??rig.arms??[],elbows=rig.forearms??rig.elbows??[]
 const legs=rig.upperLegs??rig.legs??[],knees=rig.lowerLegs??rig.knees??[],ankles=rig.ankles??[]
 const head=rig.head,hips=rig.hips,torso=rig.torsoRoot,body=rig.body
 const objects=[...arms,...elbows,...legs,...knees,...ankles,head,hips,torso,body].filter(Boolean)
 const rest=new Map(objects.map(o=>[o,{x:finite(o.rotation?.x),y:finite(o.rotation?.y),z:finite(o.rotation?.z),py:finite(o.position?.y)}]))
 const rotate=(o,x=0,y=0,z=0)=>{if(o?.rotation&&rest.has(o)){const r=rest.get(o);o.rotation.x=r.x+x;o.rotation.y=r.y+y;o.rotation.z=r.z+z}}
 const lift=(o,d)=>{if(o?.position&&rest.has(o))o.position.y=rest.get(o).py+d}
 return pose=>{
  for(let i=0;i<2;i++){
   const l=i===0
   rotate(arms[i],l?pose.leftArm:pose.rightArm)
   rotate(elbows[i],l?pose.leftElbow:pose.rightElbow)
   if(knees[i]){
    rotate(legs[i],l?pose.leftHip:pose.rightHip);rotate(knees[i],l?pose.leftKnee:pose.rightKnee)
    rotate(ankles[i],l?pose.leftAnkle:pose.rightAnkle)
   }else{
    // A one-pivot fallback still swings but cannot claim planted feet.
    rotate(legs[i],-Math.sin(pose.phase*TAU+i*Math.PI)*.46*pose.walkWeight)
   }
  }
  if(hips&&torso&&hips!==torso){lift(hips,pose.bodyY);lift(torso,pose.bodyY);rotate(torso,pose.bodyLean,pose.bodyYaw,pose.bodyRoll)}
  else if(body){lift(body,pose.bodyY)}
  rotate(head,pose.headNod,pose.headYaw,pose.headRoll)
 }
}
