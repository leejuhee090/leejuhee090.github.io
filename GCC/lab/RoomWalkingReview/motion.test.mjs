import test from 'node:test'
import assert from 'node:assert/strict'
import {MOTION,DEFAULT_RIG,createMotionState,advanceMotion,sampleGait,createPoseBinder,validateRig} from './motion.js'
import {canStand,toWorld} from './layout.js'
const close=(a,b,tolerance,msg)=>assert(Math.abs(a-b)<=tolerance,msg??`expected ${a} ~ ${b}`)
const angle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b))
function simulate(start,input,seconds,frames=[1/60],stand=()=>true){
 let s=start,t=0,i=0
 while(t<seconds-1e-8){const dt=Math.min(frames[i++%frames.length],seconds-t);s=advanceMotion(s,input,dt,stand);t+=dt}
 return s
}
test('start accelerates, release brakes, walk weight settles into breathing idle',()=>{
 const s=createMotionState()
 const first=advanceMotion(s,{x:0,z:1},1/60)
 assert(first.speed>0&&first.speed<MOTION.maxSpeed*.12)
 const walked=simulate(s,{x:0,z:1},1.5)
 close(walked.speed,MOTION.maxSpeed,.002)
 assert(walked.walkWeight>.99)
 const braking=advanceMotion(walked,null,1/60)
 assert(braking.speed>0&&braking.speed<walked.speed)
 const stop=simulate(walked,null,.9)
 close(stop.speed,0,.001);assert(stop.walkWeight<.001)
 assert(stop.z>walked.z&&stop.z-walked.z<.18)
 const pose=sampleGait(stop);assert(Math.abs(pose.leftFoot.z)<.001&&Math.abs(pose.rightFoot.z)<.001)
})
test('same inputs at 120/60/30/15 FPS and irregular frame times',()=>{
 const patterns=[[1/120],[1/60],[1/30],[1/15],[.011,.022,.038,.017,.09,.015]]
 const runs=patterns.map(p=>simulate(simulate(simulate(createMotionState(),{x:.3,z:1},1.2,p),{x:1,z:-.5},1.7,p),null,.8,p))
 for(const r of runs.slice(1)){close(r.x,runs[0].x,.035);close(r.z,runs[0].z,.035);close(angle(r.heading,runs[0].heading),0,.01);close(r.speed,0,.002);close(r.travel,runs[0].travel,.035)}
})
test('shortest bounded turns, no backwards snap or giant hidden-tab step',()=>{
 let s=simulate(createMotionState(0,0,Math.PI-.03),{x:0,z:-1},.9)
 const next=advanceMotion(s,{x:-.1,z:-1},1/60)
 assert(Math.abs(angle(next.heading,s.heading))<.08)
 for(let i=0;i<60;i++){const a=advanceMotion(s,{x:0,z:1},1/60);assert(Math.abs(angle(a.heading,s.heading))<=MOTION.turnRate/60+.00001);assert(Math.hypot(a.x-s.x,a.z-s.z)<.03);s=a}
 const delayed=advanceMotion(createMotionState(),{x:0,z:1},20)
 assert(delayed.travel<.25)
})
test('constant-speed straight stance foot is planted (distance-based phase and IK)',()=>{
 let s=simulate(createMotionState(),{x:0,z:1},1.5)
 let maxDrift=0,maxReach=0,contacts=0
 for(let i=0;i<240;i++){
  const a=sampleGait(s),n=advanceMotion(s,{x:0,z:1},1/120),b=sampleGait(n)
  for(const side of ['left','right']){
   const af=a[side+'Foot'],bf=b[side+'Foot']
   if(af.stance&&bf.stance){maxDrift=Math.max(maxDrift,Math.abs((n.z+bf.z)-(s.z+af.z)));contacts++}
   const h=b[side+'Hip'],k=b[side+'Knee'],yaw=b[side+'Ankle']
   const footZ=-DEFAULT_RIG.upperLeg*Math.sin(h)-DEFAULT_RIG.lowerLeg*Math.sin(h+k)
   const footY=DEFAULT_RIG.hipY+b.bodyY-DEFAULT_RIG.upperLeg*Math.cos(h)-DEFAULT_RIG.lowerLeg*Math.cos(h+k)
   close(footZ,bf.z,.010);close(footY,bf.y,.010);if(bf.stance)close(h+k+yaw,0,.001)
  }
  maxReach=Math.max(maxReach,b.maxReachError);s=n
 }
 assert(contacts>180);assert(maxDrift<.001);assert(maxReach<.010)
 console.log('stance measurements',{contacts,maxDrift,maxReach})
})
test('substep collision: sofa and wall never crossed, blocked gait stops advancing',()=>{
 const b=toWorld({id:'s',asset:'sofa',x:500,y:500,scale:100}),stand=(x,z)=>canStand(x,z,[b])
 let s=createMotionState(0,2,Math.PI);let hits=false
 for(let i=0;i<180;i++){s=advanceMotion(s,{x:0,z:-1},1/15,stand);assert(stand(s.x,s.z));hits||=s.collision}
 assert(hits);close(s.speed,0,.001);assert(s.walkWeight<.001)
 const gate=advanceMotion(s,{x:0,z:-1},1/15,stand)
 close(gate.phase,s.phase,.06)
 let w=createMotionState(0,2.7,0);const wall=(x,z)=>canStand(x,z,[])
 for(let i=0;i<80;i++){w=advanceMotion(w,{x:0,z:1},1/15,wall);assert(wall(w.x,w.z))}
 assert(w.collision);assert(w.z<=3.49);close(w.speed,0,.002)
})
test('floor target brakes within tolerance, analogue speed is proportional',()=>{
 const target={x:1.2,z:-1}
 const state=simulate(createMotionState(0,1.7),{target},6,[.019,.04,.016])
 assert(Math.hypot(state.x-target.x,state.z-target.z)<.05);close(state.speed,0,.001)
 const analog=simulate(createMotionState(),{x:0,z:.35,strength:.35},2)
 close(analog.speed,MOTION.maxSpeed*.35,.002)
})
test('independent rig validation and pose binder preserve rest transform and allow swap',()=>{
 const node=()=>({isObject3D:true,rotation:{x:0,y:0,z:.1},position:{y:.12}})
 const make=()=>({avatar:node(),head:node(),body:node(),hips:node(),torsoRoot:node(),upperArms:[node(),node()],forearms:[node(),node()],upperLegs:[node(),node()],lowerLegs:[node(),node()],ankles:[node(),node()],motionConfig:{upperLeg:.23,lowerLeg:.20,hipY:.475,ankleY:.06,strideDistance:.70}})
 const a=make(),b=make();assert(validateRig(a));assert(validateRig(b));assert.throws(()=>validateRig({avatar:node()}));assert.throws(()=>validateRig({...a,motionConfig:{hipY:-1}}))
 let s=simulate(createMotionState(1,2,0,a.motionConfig),{x:0,z:1},1.5)
 let pose=sampleGait(s,a.motionConfig),bind=createPoseBinder(a)
 bind(pose);close(a.upperLegs[0].rotation.x,pose.leftHip,.001);close(a.upperArms[0].rotation.z,.1,.001)
 close(a.hips.position.y,.12+pose.bodyY,.001)
 const aBefore=a.upperLegs[0].rotation.x
 const other=createPoseBinder(b);other(sampleGait(s,b.motionConfig));close(a.upperLegs[0].rotation.x,aBefore,.00001);close(b.upperLegs[0].rotation.x,pose.leftHip,.001)
 assert.equal(s.strideDistance,.70)
})
