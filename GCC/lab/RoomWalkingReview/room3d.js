import * as T from 'three'
import {ROOM_W as W,ROOM_D as D,SAMPLE,validateLayout,toWorld,canStand,locateStart} from './layout.js'
import {MOTION,DEFAULT_RIG,createMotionState,advanceMotion,sampleGait,createPoseBinder,validateRig} from './motion.js'
const $=s=>document.getElementById(s)
const mount=$('stage'),status=$('status')
let renderer,scene,camera,world,avatar,body,layout,bounds=[],target=null,view=0
let locomotion,activeRig,poseBinder,lastPose,artRig=false
const analog={right:0,forward:0}
const remoteRigs=new Map()
const cameraModes=[{x:10.2,y:9.0,z:12.7},{x:4.3,y:9.0,z:13.8},{x:4.4,y:3.45,z:5.6}]
const cameraAngle=()=>Math.atan2(cameraModes[view].x,cameraModes[view].z)
const pressed=new Set(),pad=new Map()
let moving=false, collision=false, lastFrame=0, frames=0
const palettes={white:0xf3f3ea,sage:0xdce7d8,gray:0xe1e3e4}, floorPalette={oak:[0xc49c6d,0xe7c89b,0xddbd91,0xe2c399,0xd7b489],stone:[0xb8bcb9,0xcad1cd,0xd4d5ce,0xc1c8c2],white:[0xe4e3dc,0xf0eee8,0xeae8e0,0xf4f2eb]}
const M=new Map()
function mat(color,rough=.82){let key=color+':'+rough;if(!M.has(key))M.set(key,new T.MeshStandardMaterial({color,roughness:rough}));return M.get(key)}
const shapes=new Map()
function geoBox(w,h,d,r=.025){
 const key=[w,h,d,r].join(',')
 if(!shapes.has(key)){
  if(!r)shapes.set(key,new T.BoxGeometry(w,h,d))
  else{
   r=Math.min(r,w/3,h/3,d/3)
   const s=new T.Shape(),x=-w/2+r,y=-h/2+r
   s.moveTo(x,y);s.lineTo(w/2-r,y);s.lineTo(w/2-r,h/2-r);s.lineTo(x,h/2-r);s.closePath()
   const g=new T.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:r,bevelThickness:r,curveSegments:1})
   g.translate(0,0,-d/2+r)
   shapes.set(key,g)
  }
 }
 return shapes.get(key)
}
const sph=new T.SphereGeometry(1,16,12)
function mesh(g,m,p,x=0,y=0,z=0,scale){const o=new T.Mesh(g,m);o.position.set(x,y,z);if(scale)o.scale.set(...scale);o.castShadow=true;o.receiveShadow=true;p.add(o);return o}
const box=(p,w,h,d,x,y,z,c,r=.025)=>mesh(geoBox(w,h,d,r),mat(c),p,x,y,z)
const ball=(p,sx,sy,sz,x,y,z,c)=>mesh(sph,mat(c),p,x,y,z,[sx,sy,sz])
const cylinder=(p,r1,r2,h,x,y,z,c,n=28)=>mesh(new T.CylinderGeometry(r1,r2,h,n),mat(c),p,x,y,z)
function group(p,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);p.add(g);return g}
function tube(p,points,r,c){return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),16,r,8,false),mat(c),p)}
function furniture(type,p){
 const wood=0xc19c73, dark=0x7c644e,green=0x7d9b79,ivory=0xe7e5d9
 const legs=(w,d,y=.115)=>{for(const x of [-w/2,w/2])for(const z of [-d/2,d/2])cylinder(p,.046,.038,y*2,x,y,z,dark,12)}
 switch(type){
 case 'sofa':
   legs(2.15,.83,.15);box(p,2.69,.32,1.17,0,.39,0,0x9caf90,.105)
   box(p,2.7,.99,.27,0,.83,-.455,0x9caf90,.12)
   for(const x of [-.6,.6])box(p,1.13,.23,.78,x,.66,.075,0xb8c6a8,.10)
   for(const x of [-1.22,1.22])box(p,.25,.62,1.09,x,.72,0,0x9caf90,.11)
   let a=box(p,.58,.48,.20,-.81,1.005,-.275,0xe8c07e,.08);a.rotation.z=.15
   a=box(p,.55,.46,.19,.81,.99,-.25,ivory,.09);a.rotation.z=-.13
   break
 case 'cabinet':
   legs(1.47,.47,.14);box(p,1.77,1.22,.70,0,.88,0,wood,.06);box(p,1.84,.10,.75,0,1.53,0,0xe0c7a3)
   for(const x of [-.43,.43]){box(p,.78,1.03,.07,x,.87,.37,0xd7b58c);box(p,.045,.18,.045,x+(x<0?.26:-.26),.91,.43,0x76604e)}
   box(p,.35,.31,.33,-.45,1.72,.03,0xc8d0bd,.045)
   box(p,.28,.08,.36,-.45,1.91,.03,0xe5e4dc,.025)
   box(p,.38,.055,.42,.45,1.62,-.03,0x91ad91);box(p,.34,.045,.38,.45,1.68,-.02,0xe0b88c)
   break
 case 'plant':
   cylinder(p,.32,.25,.46,0,.25,0,0xd2a07c);cylinder(p,.284,.284,.04,0,.5,0,0x725b44,28);cylinder(p,.33,.33,.065,0,.46,0,0xe2b38e)
   for(let i=0;i<8;i++){const ang=i*2.399,dx=Math.cos(ang)*(.21+.035*i),dz=Math.sin(ang)*(.21+.025*i),y=.80+(i%4)*.16
    tube(p,[[0,.5,0],[dx*.5,(y+.5)/2,dz*.5],[dx,y,dz]],.018,0x65846c)
    const leaf=ball(p,.15,.33,.068,dx,y+.08,dz,i%2?0x789e69:0x9fbd83);leaf.rotation.set(Math.cos(ang)*.48,ang,Math.sin(ang)*.41)
   }break
 case 'lamp':
   cylinder(p,.28,.28,.085,0,.047,0,dark);cylinder(p,.037,.041,1.55,0,.84,0,0xb59c7b)
   cylinder(p,.23,.40,.40,0,1.67,0,0xf0e5cd);cylinder(p,.29,.29,.04,0,1.48,0,0xfff4d1)
   break
 case 'rug': {
   const r=mesh(new T.CylinderGeometry(1,1,.025,48),mat(0xe1d2b7),p,0,.015,0,[1.45,1,1.2]);r.castShadow=false
   const trim=mesh(new T.TorusGeometry(1,.014,8,72),mat(0xf1e8d7),p,0,.032,0,[1.3,1.08,1]);trim.rotation.x=-Math.PI/2;trim.castShadow=false
   break}
 case 'picture':
   for(const x of [-.26,.26]){const pole=box(p,.055,.78,.055,x,.4,0,wood);pole.rotation.z=x<0?-.055:.055}
   box(p,.69,.75,.08,0,.81,0,wood,.025);box(p,.59,.65,.025,0,.81,.055,0xf8f4e5,0)
   ball(p,.19,.16,.018,0,.70,.079,0xacb99c);ball(p,.14,.115,.017,.07,.79,.080,0xcbd7b3);ball(p,.085,.085,.024,.16,.99,.084,0xe4b971)
   break
 case 'shelf':
   box(p,1.19,.08,.63,0,.095,0,dark);for(const x of [-.55,.55])box(p,.10,1.59,.63,x,.91,0,wood)
   for(let i=0;i<4;i++)box(p,1.11,.075,.63,0,.26+i*.44,0,wood)
   for(let level=0;level<3;level++)for(let i=0;i<4;i++){let col=[0xc9a77d,0xa8bbad,0xe7d8b8,0xa98a7d][(i+level)%4];box(p,.14,.25+(i%2)*.07,.33,-.38+i*.19,.43+level*.44+(i%2)*.035,.02,col)}
   box(p,.28,.2,.3,.0,1.76,0,ivory)
   break
 case 'chair':
   legs(.69,.67,.22);box(p,.86,.18,.81,0,.53,0,green,.06);box(p,.86,.7,.17,0,.85,-.375,0x8eab86,.05);box(p,.71,.12,.67,0,.68,.0,ivory,.05)
   break
 case 'table': {
   for(const x of [-.46,.46])for(const z of [-.28,.28])cylinder(p,.044,.032,.52,x,.26,z,dark)
   box(p,1.25,.10,.95,0,.57,0,0xd7b990,.055)
   box(p,.32,.05,.36,-.25,.65,.08,0x9ab1a8,.018);box(p,.29,.04,.33,-.25,.70,.08,0xf1e9d9,.01)
   cylinder(p,.105,.08,.15,.28,.695,-.04,0xf2e8d5)
   cylinder(p,.072,.072,.015,.28,.775,-.04,0xa88862)
   const cup=mesh(new T.TorusGeometry(.065,.014,8,16),mat(0xf2e8d5),p,.39,.7,-.04);cup.rotation.y=0
   break}
 }
}
function buildRoom(input){
 layout=validateLayout(input)
 clearRemoteAvatars()
 if(world){scene.remove(world)}
 world=group(scene);bounds=layout.objects.map(toWorld)
 box(world,10.4,.24,8.4,0,-.24,0,0xaaa99a,.115)
 box(world,10.12,.12,8.12,0,-.065,0,0xeae7dd,.035)
 const floors=floorPalette[layout.floor]
 if(layout.floor==='oak'){
   for(let i=0;i<10;i++)for(let j=0;j<4;j++){const x=-4.5+i,z=-3+j*2;box(world,.982,.028,1.982,x,.014,z,floors[(i*3+j*7)%floors.length],0)}
 }else{
   for(let i=0;i<5;i++)for(let j=0;j<4;j++)box(world,1.978,.027,1.978,-4+i*2,.014,-3+j*2,floors[(i*3+j)%floors.length],0)
 }
 const wc=palettes[layout.wall]
 box(world,.18,3.32,8.02,-5.03,1.67,0,wc,.015)
 box(world,.11,.15,8.0,-4.91,.084,0,0xf5f2e7,.012);box(world,.20,.12,8.03,-5.03,3.39,0,0xfcfaf2,.02)
 if(layout.window==='none')box(world,10.18,3.32,.18,0,1.67,-4.04,wc,.01)
 else{
  // Genuine recessed 3D opening, not an image drawn on the wall.
  const ww=2.7,wh=1.62,cx=-1.03,cy=2.02,l=cx-ww/2,r=cx+ww/2,bot=cy-wh/2,top=cy+wh/2
  box(world,l+5.09,3.32,.18,(-5.09+l)/2,1.67,-4.04,wc,.01)
  box(world,5.09-r,3.32,.18,(r+5.09)/2,1.67,-4.04,wc,.01)
  box(world,ww,bot,.18,cx,bot/2,-4.04,wc,0);box(world,ww,3.32-top,.18,cx,(3.32+top)/2,-4.04,wc,0)
  const ww2=ww+.1,zz=-3.9,chrome=0xf7f5ed
  box(world,ww2,.13,.16,cx,bot,zz,chrome,.015);box(world,ww2,.13,.16,cx,top,zz,chrome,.015)
  for(const x of [l,r])box(world,.12,wh,.16,x,cy,zz,chrome,.015)
  box(world,.085,wh,.07,cx,cy,zz+.02,chrome,.01);box(world,ww,.085,.07,cx,cy,zz+.02,chrome,.01)
  box(world,ww2+.20,.11,.36,cx,bot-.09,zz+.07,0xf4eee0)
  const glass=box(world,ww-.13,wh-.12,.04,cx,cy,-4.14,0xb1d2e6,0);glass.castShadow=false
  ball(world,.23,.23,.03,cx+.76,cy+.46,-4.105,0xf5d486).castShadow=false
  for(let i=0;i<3;i++)ball(world,.33+(i%2)*.06,.14,.025,cx-.66+i*.36,cy-.18+Math.sin(i)*.12,-4.10,0xe9f1f1).castShadow=false
  if(layout.window==='arch'){
   const arc=Array.from({length:17},(_,i)=>{let a=i/16*Math.PI;return[cx+Math.cos(a)*(ww/2),cy+.15+Math.sin(a)*(wh*.40),zz+.12]})
   tube(world,arc,.065,0xf7f5ed)
  }
 }
 box(world,10.12,.15,.11,0,.084,-3.92,0xf5f2e7,.012);box(world,10.25,.12,.22,0,3.39,-4.04,0xfcfaf2,.02)
 // Low silver-white diorama edging is visual; hidden movement limits keep character inside.
 box(world,10.16,.12,.12,0,.045,4.02,0xe2e5dd,.02);box(world,.12,.12,8.08,5.02,.045,0,0xe2e5dd,.02)
 for(const b of bounds){
   const g=group(world,b.x,.03,b.z);g.scale.setScalar(b.s);furniture(b.asset,g)
 }
 renderer.shadowMap.needsUpdate=true;setInfo(); resetPawn()
}
function makeAvatar(){
 const avatar=group(scene)
 const torsoRoot=group(avatar,0,.62,0),body=group(torsoRoot,0,-.62,0);const hips=group(avatar);const skin=0xe9b996,hair=0x543e35,shirt=0xe9e3d2
 // Head and face are all geometry, as are the arms, legs, clothes and shoes.
 const head=group(body,0,1.04,0)
 ball(head,.367,.405,.33,0,.25,0,skin)
 ball(head,.388,.411,.338,0,.32,-.072,hair)
 ball(head,.367,.368,.318,0,.22,.07,skin)
 for(const x of [-.35,.35])ball(head,.09,.104,.08,x,.18,.015,skin)
 ball(head,.205,.106,.115,-.17,.49,.28,hair).rotation.z=-.27
 ball(head,.265,.115,.11,.10,.50,.265,hair).rotation.z=.23
 for(const x of [-.34,.34])ball(head,.074,.285,.17,x,.22,-.03,hair).rotation.z=x<0?-.07:.07
 for(const x of [-.116,.116]){
   ball(head,.033,.047,.016,x,.251,.383,0x2f3029)
   ball(head,.011,.013,.006,x-.009,.267,.396,0xfef6e5)
   ball(head,.048,.023,.009,x*1.6,.154,.365,0xdf9985)
 }
 ball(head,.034,.028,.02,0,.197,.401,0xdca182)
 tube(head,[[-.045,.132,.378],[0,.12,.39],[.045,.132,.378]],.008,0xa36a55)
 // Neck, sweater, moss-green skirt / waist
 cylinder(body,.09,.10,.13,0,1,0,skin)
 ball(body,.25,.245,.17,0,.80,0,shirt)
 box(body,.38,.22,.25,0,.70,0,shirt,.07)
 cylinder(body,.193,.29,.32,0,.525,0,0x8aa482,28)
 box(body,.34,.035,.27,0,.675,0,0x78966f,.016)
 for(let y of [.85,.76])ball(body,.018,.018,.011,0,y,.169,0x9c8267)
 const arms=[],elbows=[],legs=[],knees=[],ankles=[]
 for(const side of [-1,1]){
   // Two pivots per limb, with the clothing meshes attached to these exact pivots.
   const a=group(body,.245*side,.92,0);a.rotation.z=side*.14
   ball(a,.092,.113,.090,0,-.081,0,shirt)
   const elbow=group(a,0,-.170,0)
   ball(elbow,.081,.104,.080,0,-.050,0,shirt)
   ball(elbow,.065,.072,.064,0,-.148,.008,skin)
   arms.push(a);elbows.push(elbow)
   const l=group(hips,.126*side,DEFAULT_RIG.hipY,0)
   cylinder(l,.081,.074,DEFAULT_RIG.upperLeg,0,-DEFAULT_RIG.upperLeg/2,0,0xe8bea1,18)
   const k=group(l,0,-DEFAULT_RIG.upperLeg,0)
   ball(k,.074,.073,.074,0,0,0,0xe8bea1)
   cylinder(k,.073,.064,DEFAULT_RIG.lowerLeg,.0,-DEFAULT_RIG.lowerLeg/2,0,0xe8bea1,18)
   const f=group(k,0,-DEFAULT_RIG.lowerLeg,0)
   box(f,.152,.073,.17,0,.026,.014,0xf3eada,.024)
   box(f,.191,.101,.255,0,.001,.052,0x89674b,.033)
   legs.push(l);knees.push(k);ankles.push(f)
 }
 const halo=mesh(new T.CircleGeometry(.43,48),new T.MeshBasicMaterial({color:0x788c79,transparent:true,opacity:.16,depthWrite:false}),avatar,0,.033,0);halo.rotation.x=-Math.PI/2;halo.castShadow=false;halo.receiveShadow=false
 return {avatar,body,hips,torsoRoot,arms,elbows,legs,knees,ankles,head,motionConfig:DEFAULT_RIG,metadata:{kind:'temporary-original'}}
}
function rigConfig(){return activeRig?.motionConfig??DEFAULT_RIG}
function updatePose(){lastPose=sampleGait(locomotion,rigConfig());poseBinder?.(lastPose)}
// A rig adapter may replace the temporary art while preserving movement state.
// It does not load, mutate or infer the user's profile or clothing.
function installArtRig(rig){
 validateRig(rig)
 const old=avatar,visible=old?.visible!==false
 const position=old?.position.clone()??new T.Vector3(0,.027,0)
 if(old&&old!==rig.avatar)scene.remove(old)
 avatar=rig.avatar;body=rig.body??avatar;activeRig=rig;poseBinder=createPoseBinder(rig);artRig=true
 if(avatar.parent!==scene)scene.add(avatar)
 avatar.position.copy(position);avatar.rotation.y=locomotion?.heading??0;avatar.visible=visible
 avatar.traverse(o=>{if(o.isMesh)o.castShadow=false})
 if(locomotion){locomotion.strideDistance=createMotionState(0,0,0,rigConfig()).strideDistance;updatePose()}
 return true
}
// Render-only live adapter. No transport, identity lookup or artwork mutation.
function removeRemoteAvatar(id){
 const entry=remoteRigs.get(id);if(!entry)return false
 scene.remove(entry.rig.avatar);remoteRigs.delete(id);entry.rig.dispose?.();return true
}
function clearRemoteAvatars(){for(const id of [...remoteRigs.keys()])removeRemoteAvatar(id)}
function createRemoteAvatar(id,rig=null){
 if(typeof id!=='string'||!id.length||id.length>128)throw new TypeError('Remote member ID required')
 if(rig){
  validateRig(rig)
  if(rig.avatar===avatar)throw new TypeError('Local rig cannot be a remote rig')
  for(const [key,value] of remoteRigs)if(key!==id&&value.rig.avatar===rig.avatar)throw new TypeError('Give every remote member a separate rig root')
 }
 if(remoteRigs.has(id))removeRemoteAvatar(id)
 rig=rig??makeAvatar()
 if(rig.avatar.parent!==scene)scene.add(rig.avatar)
 rig.avatar.visible=false;rig.avatar.traverse(o=>{if(o.isMesh)o.castShadow=false})
 const state=createMotionState(0,0,0,rig.motionConfig??DEFAULT_RIG)
 remoteRigs.set(id,{rig,bind:createPoseBinder(rig),state})
 return true
}
function updateRemoteAvatar(id,pose){
 const entry=remoteRigs.get(id)
 if(!pose||!entry||!Number.isFinite(pose.x)||!Number.isFinite(pose.z)||!Number.isFinite(pose.heading)||!canStand(pose.x,pose.z,bounds))return false
 const state=entry.state,dist=entry.rig.avatar.visible?Math.hypot(pose.x-state.x,pose.z-state.z):0
 Object.assign(state,{x:pose.x,z:pose.z,heading:Math.atan2(Math.sin(pose.heading),Math.cos(pose.heading)),
  speed:Number.isFinite(pose.speed)?Math.max(0,Math.min(2.5,pose.speed)):0,
  phase:Number.isFinite(pose.phase)?((pose.phase%1)+1)%1:(state.phase+dist/state.strideDistance)%1,
  walkWeight:Number.isFinite(pose.walkWeight)?Math.max(0,Math.min(1,pose.walkWeight)):(pose.moving?1:0),
  turnRate:Number.isFinite(pose.turnRate)?Math.max(-20,Math.min(20,pose.turnRate)):0,
  idleTime:Number.isFinite(pose.idleTime)?Math.max(0,Math.min(300,pose.idleTime)):state.idleTime})
 entry.rig.avatar.position.set(state.x,.027,state.z);entry.rig.avatar.rotation.y=state.heading;entry.rig.avatar.visible=true
 entry.bind(sampleGait(state,entry.rig.motionConfig??DEFAULT_RIG));return true
}
function setLocalPose(pose){
 if(!locomotion||!pose||!Number.isFinite(pose.x)||!Number.isFinite(pose.z)||!canStand(pose.x,pose.z,bounds))return false
 const corrected=Math.hypot(pose.x-locomotion.x,pose.z-locomotion.z)>.15
 locomotion.x=pose.x;locomotion.z=pose.z
 if(Number.isFinite(pose.heading))locomotion.heading=Math.atan2(Math.sin(pose.heading),Math.cos(pose.heading))
 if(corrected){locomotion.vx=0;locomotion.vz=0;locomotion.speed=0;target=null}
 avatar.position.x=locomotion.x;avatar.position.z=locomotion.z;avatar.rotation.y=locomotion.heading;updatePose()
 return true
}
function resetPawn(){
 if(!avatar)return
 const s=locateStart(bounds)
 if(!s){status.textContent='빈 바닥이 부족합니다.';avatar.visible=false;return}
 avatar.visible=true;avatar.position.set(s.x,.027,s.z);avatar.rotation.y=0
 target=null;locomotion=createMotionState(s.x,s.z,0,rigConfig());updatePose()
}
function setInfo(){
 $('wallDot').style.background='#'+palettes[layout.wall].toString(16)
 $('wallName').textContent={white:'흰 벽',sage:'세이지',gray:'옅은 회색'}[layout.wall]
 $('floorName').textContent={oak:'밝은 오크',stone:'석재',white:'화이트'}[layout.floor]
 $('objectCount').textContent='가구 '+layout.objects.length+'개'
}
function init(){
 scene=new T.Scene();scene.background=new T.Color(0xe6eadf)
 scene.fog=new T.Fog(0xe6eadf,24,55)
 renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.35))
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05
 mount.prepend(renderer.domElement)
 camera=new T.PerspectiveCamera(38,1,.1,100)
 scene.add(new T.HemisphereLight(0xfffcf0,0x9ea99b,1.75))
 const sun=new T.DirectionalLight(0xfff3db,2.35);sun.position.set(1.8,9.0,4);sun.castShadow=true
 sun.shadow.mapSize.set(512,512);Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:.4,far:25})
 sun.shadow.normalBias=.026;sun.shadow.bias=-.0004;scene.add(sun)
 const fill=new T.DirectionalLight(0xddeaff,1.1);fill.position.set(2,4,-6);scene.add(fill)
 const ground=mesh(new T.PlaneGeometry(150,150),mat(0xe2e6dc),scene,0,-.37,0);ground.rotation.x=-Math.PI/2;ground.castShadow=false
 activeRig=makeAvatar();avatar=activeRig.avatar;body=activeRig.body;poseBinder=createPoseBinder(activeRig);avatar.traverse(o=>{if(o.isMesh)o.castShadow=false});buildRoom(SAMPLE)
 // 기존 GCC 홈에서 저장한 배치만 로컬 세션으로 한 번 전달한다.
 try {
   const handoff=sessionStorage.getItem('pixelday.room3d.handoff.v1')
   sessionStorage.removeItem('pixelday.room3d.handoff.v1')
   if(handoff){buildRoom(JSON.parse(handoff));status.textContent='저장한 내 방으로 들어왔어요. 임시 3D 캐릭터로 검수하세요.'}
 }catch{status.textContent='방을 불러오지 못해 기본 시험방을 열었어요. 저장된 방은 변경하지 않았어요.'}

 const size=()=>{const w=mount.clientWidth,h=mount.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.fov=camera.aspect<1.1?43:36;camera.updateProjectionMatrix();renderer.setSize(w,h,false)}
 new ResizeObserver(size).observe(mount);size()
 const movementKey={ArrowUp:'up',w:'up',W:'up',ArrowDown:'down',s:'down',S:'down',ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right'}
 window.addEventListener('keydown',e=>{const dir=movementKey[e.key];if(dir&&!['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName)){e.preventDefault();pressed.add(dir);target=null;analog.right=analog.forward=0}})
 window.addEventListener('keyup',e=>{const dir=movementKey[e.key];if(dir)pressed.delete(dir)})
 const releaseAll=()=>{pressed.clear();pad.clear();analog.right=analog.forward=0;target=null;for(const b of document.querySelectorAll('[data-dir]'))b.dataset.active='false';lastFrame=0;if(locomotion){locomotion.vx=0;locomotion.vz=0;locomotion.speed=0}}
 window.addEventListener('blur',releaseAll);document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseAll()})
 for(const b of document.querySelectorAll('[data-dir]')){
  const clear=e=>{pad.delete(e.pointerId);b.dataset.active='false'}
  b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);pad.set(e.pointerId,b.dataset.dir);b.dataset.active='true';target=null;analog.right=analog.forward=0})
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,clear)
 }
 const ray=new T.Raycaster(),floor=new T.Plane(new T.Vector3(0,1,0),-.03),hit=new T.Vector3()
 renderer.domElement.addEventListener('pointerdown',e=>{const r=renderer.domElement.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camera);if(ray.ray.intersectPlane(floor,hit)&&canStand(hit.x,hit.z,bounds)){analog.right=analog.forward=0;target={x:hit.x,z:hit.z}}})
 $('reset').onclick=resetPawn;$('sample').onclick=()=>buildRoom(SAMPLE);$('camera').onclick=()=>{view=(view+1)%cameraModes.length}
 $('import').onchange=async e=>{const f=e.target.files[0];if(f){try{if(f.size>200000)throw Error('JSON 파일이 너무 큽니다.');buildRoom(JSON.parse(await f.text()));status.textContent='방 불러오기 완료'}catch(err){alert(err.message)}}e.target.value=''}
 window.__room3d={
  getState:()=>({x:avatar.position.x,z:avatar.position.z,rotation:avatar.rotation.y,moving,collision,frames,avatarVisible:avatar.visible,view,
   arms:(activeRig.upperArms??activeRig.arms??[]).map(x=>x.rotation.x),legs:(activeRig.upperLegs??activeRig.legs??[]).map(x=>x.rotation.x),
   knees:(activeRig.lowerLegs??activeRig.knees??[]).map(x=>x.rotation.x),ankles:(activeRig.ankles??[]).map(x=>x.rotation.x),
   motion:{...locomotion},pose:lastPose,artRig,rig:activeRig.metadata??{kind:'art-adapter'},motionConfig:{...rigConfig()},
   bounds:bounds.map(b=>({...b})),schema:layout.schema,webgl:renderer.getContext() instanceof WebGL2RenderingContext,renderInfo:renderer.info.render,layout}),
  getMotionState:()=>({...locomotion}),installArtRig,
  live:{applyLayout:input=>buildRoom(input),pose:()=>({...locomotion}),setLocalPose,createRemoteAvatar,updateRemoteAvatar,removeRemoteAvatar,remoteIds:()=>[...remoteRigs.keys()],remotePose:id=>{const e=remoteRigs.get(id);return e?{...e.state,x:e.rig.avatar.position.x,z:e.rig.avatar.position.z,visible:e.rig.avatar.visible}:null}},
  // Camera-space analogue direction. Joystick UI can be swapped independently.
  setAnalogInput:(right,forward)=>{
   if(!Number.isFinite(right)||!Number.isFinite(forward))throw new TypeError('Joystick expects numeric x/y')
   const norm=Math.hypot(right,forward),scale=norm>1?1/norm:1
   analog.right=norm<.08?0:right*scale;analog.forward=norm<.08?0:forward*scale
   if(norm>=.08)target=null
  },
  clearAnalogInput:()=>{analog.right=analog.forward=0},
  loadLayout:input=>buildRoom(input),
  floorToClient:(x,z)=>{const v=new T.Vector3(x,.03,z).project(camera),r=renderer.domElement.getBoundingClientRect();return{x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2}}
 }
 const curTarget=new T.Vector3(0,.3,0), desired=new T.Vector3()
 const loop=t=>{
   requestAnimationFrame(loop);const dt=Math.min(lastFrame?(t-lastFrame)/1000:1/60,MOTION.maxFrame);lastFrame=t;frames++
   let intent=null
   const dirs=new Set([...pressed,...pad.values()])
   if(avatar.visible){
    if(dirs.size){
     const up=(dirs.has('up')?1:0)-(dirs.has('down')?1:0),right=(dirs.has('right')?1:0)-(dirs.has('left')?1:0)
     const angle=cameraAngle()
     const dx=right*Math.cos(angle)-up*Math.sin(angle),dz=-right*Math.sin(angle)-up*Math.cos(angle)
     if(dx||dz)intent={x:dx,z:dz}
    }else if(Math.hypot(analog.right,analog.forward)>.001){
     const angle=cameraAngle()
     intent={x:analog.right*Math.cos(angle)-analog.forward*Math.sin(angle),z:-analog.right*Math.sin(angle)-analog.forward*Math.cos(angle),strength:Math.hypot(analog.right,analog.forward)}
    }else if(target)intent={target}
    locomotion=advanceMotion(locomotion,intent,dt,(x,z)=>canStand(x,z,bounds))
    avatar.position.x=locomotion.x;avatar.position.z=locomotion.z;avatar.rotation.y=locomotion.heading
    if(target&&(locomotion.collision||locomotion.arrived))target=null
    moving=locomotion.moving;collision=locomotion.collision
    updatePose()
   }else{moving=false;collision=false}
   // Isometric-like perspective camera, softly follows the room position, no flat sprite.
   const close=view===2, v=cameraModes[view]
   curTarget.lerp(new T.Vector3(avatar.position.x*(close?1:.11),close?.81:.62,avatar.position.z*(close?1:.10)),1-Math.exp(-dt*(close?5:3)))
   const distance=camera.aspect<1?1.20:1
   desired.set(v.x*distance+curTarget.x,v.y*distance+(close?curTarget.y:0),v.z*distance+curTarget.z)
   if(frames===1)camera.position.copy(desired);else camera.position.lerp(desired,Math.min(1,dt*3.7))
   camera.lookAt(curTarget)
   if(frames%9===0||frames===1)status.textContent=avatar.visible?(collision?'가구/벽에서 멈춤':moving?'이동 중':'이동 가능')+' · 실제 3D':'빈 공간 부족'
   renderer.render(scene,camera)
 }
 requestAnimationFrame(loop)
}
try{init()}catch(err){$('error').style.display='grid';$('error').textContent='이 환경에서는 WebGL 2를 실행할 수 없어요. 실제 3D는 WebGL 2 지원 브라우저에서 열어 주세요.';status.textContent='WebGL 미지원';console.error(err)}
