import * as T from 'three'
import {loadPublicReviewAvatar} from './avatar-state.js'
import {garment} from '../../catalog.js?v=photo38'
import {createPoseBinder,createMotionState,advanceMotion,sampleGait} from './motion.js'
const stage=document.getElementById('bodyStage'),status=document.getElementById('bodyStatus'),slider=document.getElementById('bodyAngle'),overlayToggle=document.getElementById('toggleAnchors')
try{
 const {createD3NativeWardrobeRigAsync}=await import('./avatar-d3-native-wardrobe.js')
 const data=await loadPublicReviewAvatar(2),rig=await createD3NativeWardrobeRigAsync(T,data.snapshot,data.artwork,{inspectBare:true})
 const outfitMode=new URL(location.href).searchParams.get('mode')==='outfit',pins=rig.head.getObjectByName('exact master pins');if(!outfitMode){rig.setSourceOutfit({});if(pins)pins.visible=false}
 const bind=createPoseBinder(rig);let motion=createMotionState(0,0,0,rig.motionConfig)
 const renderer=new T.WebGLRenderer({antialias:true});renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05
 renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));stage.append(renderer.domElement);status.hidden=true
 const scene=new T.Scene();scene.background=new T.Color('#f5f4ed');scene.add(rig.avatar,new T.HemisphereLight(0xfffcf0,0x9ea99b,1.75))
 const sun=new T.DirectionalLight(0xfff3db,2.35);sun.position.set(1.8,9,4);scene.add(sun)
 const fill=new T.DirectionalLight(0xddeaff,1.1);fill.position.set(2,4,-6);scene.add(fill)
 const camera=new T.OrthographicCamera(-.605,.605,.9625,-.9625,.01,20),target=(811-437.5)*.0022
 camera.position.set(0,target,4);camera.lookAt(0,target,0)
 const group=new T.Group();scene.add(group);const dotMat=new T.MeshBasicMaterial({color:'#2f8c73',depthTest:false}),lineMat=new T.LineBasicMaterial({color:'#2f8c73',depthTest:false})
 const points=[rig.head,...rig.upperArms,...rig.forearms,...rig.upperLegs,...rig.lowerLegs,...rig.ankles],dots=points.map(()=>{const m=new T.Mesh(new T.SphereGeometry(.014,12,10),dotMat);m.renderOrder=5;group.add(m);return m})
 const connections=[];for(let i=0;i<2;i++){connections.push([rig.head,rig.upperArms[i]],[rig.upperArms[i],rig.forearms[i]],[rig.upperArms[i],rig.upperLegs[i]],[rig.upperLegs[i],rig.lowerLegs[i]],[rig.lowerLegs[i],rig.ankles[i]])}connections.push([rig.upperLegs[0],rig.upperLegs[1]])
 const lgeo=new T.BufferGeometry();lgeo.setAttribute('position',new T.BufferAttribute(new Float32Array(connections.length*6),3));const lines=new T.LineSegments(lgeo,lineMat);lines.renderOrder=6;group.add(lines)
 function draw(){
  rig.avatar.rotation.y=Number(slider.value)*Math.PI/180;rig.avatar.updateMatrixWorld(true)
  group.visible=overlayToggle.checked
  if(group.visible){for(let i=0;i<points.length;i++)dots[i].position.copy(points[i].getWorldPosition(new T.Vector3()));const a=lgeo.attributes.position;connections.forEach(([x,y],i)=>{const u=x.getWorldPosition(new T.Vector3()),v=y.getWorldPosition(new T.Vector3());a.setXYZ(i*2,u.x,u.y,u.z);a.setXYZ(i*2+1,v.x,v.y,v.z)});a.needsUpdate=true}
  renderer.render(scene,camera)
 }
 function resize(){const w=stage.clientWidth,h=stage.clientHeight,aspect=w/h,halfH=.98;camera.left=-halfH*aspect;camera.right=halfH*aspect;camera.top=halfH;camera.bottom=-halfH;camera.updateProjectionMatrix();renderer.setSize(w,h,false);draw()}
 slider.oninput=()=>{for(const b of document.querySelectorAll('[data-angle]'))b.setAttribute('aria-pressed',String(b.dataset.angle===slider.value));draw()}
 for(const b of document.querySelectorAll('[data-angle]'))b.onclick=()=>{slider.value=b.dataset.angle;slider.oninput()}
 overlayToggle.onchange=draw
 if(outfitMode){
  document.querySelector('h1').textContent='원본 바디 입체 의상 검수 · D3-A'
  document.querySelector('main>p').textContent='원본 가디건/원피스/부츠와 원본 바디에 맞춘 5종 바지·5종 치마 개선 후보입니다. 확정되지 않은 의상은 기존 37종 검수표에서 확인하세요.'
  const control=document.getElementById('nativeOutfitControls'),select=document.getElementById('nativeOutfitSelect'),out=document.getElementById('nativeOutfitStatus')
  control.hidden=false
  select.add(new Option('원본 착장 3종','original'))
  for(const cat of ['bottom','skirt'])for(let i=1;i<=5;i++){const item=garment({id:'photo-'+cat+'-'+i,cat});select.add(new Option(item.name,item.id))}
  const choose=()=>{const id=select.value,cat=id.split('-')[1],look=id==='original'?data.artwork.look:{outer:data.artwork.look.outer,shoes:data.artwork.look.shoes,[cat]:garment({id,cat})};rig.setSourceOutfit(look);motion=createMotionState(0,0,0,rig.motionConfig);bind(sampleGait(motion,rig.motionConfig));draw();out.textContent=id==='original'?'원본 Blender 착장':cat==='bottom'?(rig.metadata.bottomRearPocketCount? '후면 주머니 2개':'후면 주머니 없음'):'앞뒤 동일 기장'}
  select.onchange=choose;choose()
  document.getElementById('nativeWalk').onclick=()=>{motion=createMotionState(0,0,0,rig.motionConfig);let n=0;const step=()=>{motion=advanceMotion(motion,n<45?{x:0,z:1}:{},1/30,()=>true);bind(sampleGait(motion,rig.motionConfig));draw();if(++n<70)requestAnimationFrame(step)};step()}
 }

 new ResizeObserver(resize).observe(stage);resize()
 window.__adminBody={getState:()=>({angle:Number(slider.value),anchors:overlayToggle.checked,garments:rig.metadata.garmentIds,faceHash:rig.metadata.facePigmentHash,sourceMeshes:rig.metadata.sourceMeshes})}
}catch(e){status.textContent='비공개 원본 모델을 불러오지 못했어요. 관리자 바디 이미지에서 확인해 주세요.';console.warn(e.message)}
