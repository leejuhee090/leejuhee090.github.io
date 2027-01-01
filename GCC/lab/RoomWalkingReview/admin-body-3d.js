import * as T from 'three'
import {loadPublicReviewAvatar} from './avatar-state.js'
import {garment,catalogRows,categories} from '../../catalog.js?v=54-layers'
import {rearPlan} from '../../rear-garment.js?v=rear1'
import {createPoseBinder,createMotionState,advanceMotion,sampleGait} from './motion.js'
const stage=document.getElementById('bodyStage'),status=document.getElementById('bodyStatus'),slider=document.getElementById('bodyAngle'),overlayToggle=document.getElementById('toggleAnchors')
try{
 const {createD2WardrobeRig}=await import('./avatar-d2-wardrobe.js?v=gcc283-head')
 const data=await loadPublicReviewAvatar(2,{skipRaster:true}),rig=await createD2WardrobeRig(T,data.snapshot,data.artwork)
 const outfitMode=true,pins=rig.head.getObjectByName('exact master pins'),hair=rig.head.getObjectByName('exact master hair'),hairToggle=document.getElementById('toggleHair');if(!outfitMode){rig.setSourceOutfit({});if(pins)pins.visible=false}
 const bind=createPoseBinder(rig);let motion=createMotionState(0,0,0,rig.motionConfig)
 const renderer=new T.WebGLRenderer({antialias:true});renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05
 renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));stage.append(renderer.domElement);status.hidden=true
 const scene=new T.Scene();scene.background=new T.Color('#f5f4ed');scene.add(rig.avatar,new T.HemisphereLight(0xfffcf0,0x9ea99b,1.75))
 const sun=new T.DirectionalLight(0xfff3db,2.35);sun.position.set(1.8,9,4);scene.add(sun)
 const fill=new T.DirectionalLight(0xddeaff,1.1);fill.position.set(2,4,-6);scene.add(fill)
 const camera=new T.OrthographicCamera(-.605,.605,.9625,-.9625,.01,20),target=(811-437.5)*.0022
 camera.position.set(0,target,4);camera.lookAt(0,target,0)
 const group=new T.Group();scene.add(group);const dotMat=new T.MeshBasicMaterial({color:'#333333',depthTest:false}),lineMat=new T.LineBasicMaterial({color:'#333333',depthTest:false})
 const points=[rig.names.get('Neck'),rig.names.get('Chest'),...rig.upperArms,...rig.forearms,rig.names.get('Hand.L'),rig.names.get('Hand.R'),...rig.upperLegs,...rig.lowerLegs,...rig.ankles],dots=points.map(()=>{const m=new T.Mesh(new T.SphereGeometry(.014,12,10),dotMat);m.renderOrder=5;group.add(m);return m})
 const connections=[];for(let i=0;i<2;i++){connections.push([rig.head,rig.upperArms[i]],[rig.upperArms[i],rig.forearms[i]],[rig.upperArms[i],rig.upperLegs[i]],[rig.upperLegs[i],rig.lowerLegs[i]],[rig.lowerLegs[i],rig.ankles[i]])}connections.push([rig.upperLegs[0],rig.upperLegs[1]],[rig.forearms[0],rig.names.get('Hand.L')],[rig.forearms[1],rig.names.get('Hand.R')])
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
 hairToggle.onchange=()=>{if(hair)hair.visible=hairToggle.checked;if(pins)pins.visible=hairToggle.checked&&outfitMode;draw()}
 if(outfitMode){
  document.querySelector('h1').textContent='D-2 의상·관절 검수'
  document.querySelector('main>p').textContent='기존 V2 얼굴과 선택한 D-2 바디의 실제 입체 의상 37종을 확인합니다. 어깨와 소매, 관절 가이드를 비교할 수 있어요.'
  const control=document.getElementById('nativeOutfitControls'),select=document.getElementById('nativeOutfitSelect'),catSelect=document.getElementById('nativeCategory'),out=document.getElementById('nativeOutfitStatus'),stock=catalogRows(),fallbackBottom=garment({id:'photo-bottom-3',cat:'bottom'})
  let walkEpoch=0
  control.hidden=false
  function choices(){
   select.replaceChildren();select.add(new Option('원본 착장 3종','original'))
   const cats=catSelect.value?[catSelect.value]:['top','outer','bottom','skirt','dress','shoes','bag','jewelry']
   for(const category of cats){const group=document.createElement('optgroup');group.label=categories[category];for(const item of stock.filter(i=>i.cat===category))group.append(new Option(item.name,item.id));select.append(group)}
  }
  const choose=()=>{walkEpoch++;const id=select.value,cat=id.split('-')[1],item=stock.find(i=>i.id===id),base=data.artwork.look
   const look=id==='original'?base:cat==='top'?{top:item,bottom:fallbackBottom,shoes:base.shoes}:cat==='outer'?{outer:item,bottom:fallbackBottom,shoes:base.shoes}:cat==='bottom'||cat==='skirt'?{outer:base.outer,[cat]:item,shoes:base.shoes}:cat==='dress'?{dress:item,shoes:base.shoes}:{...base,[cat]:item}
   rig.setSourceOutfit(look);motion=createMotionState(0,0,0,rig.motionConfig);bind(sampleGait(motion,rig.motionConfig));draw()
   const rule=item?rearPlan(item).rule:'original'
   out.textContent=rule==='original'?'원본 Blender 착장':rule==='denim-pockets'?'후면 주머니 2개':rule==='plain-pants'?'후면 주머니 없음':rule==='same-hem'?'앞뒤 동일 기장':'기본 뒷면 / 입체 검수'
  }
  catSelect.onchange=()=>{choices();if(select.options.length>1)select.selectedIndex=1;choose()}
  select.onchange=choose;choices();choose()
  document.getElementById('nativeWalk').onclick=()=>{motion=createMotionState(0,0,0,rig.motionConfig);let n=0;const epoch=++walkEpoch;const step=()=>{if(epoch!==walkEpoch)return;motion=advanceMotion(motion,n<45?{x:0,z:1}:{},1/30,()=>true);bind(sampleGait(motion,rig.motionConfig));draw();if(++n<70)requestAnimationFrame(step)};step()}
 }
 new ResizeObserver(resize).observe(stage);resize()
 window.__adminBody={getState:()=>({angle:Number(slider.value),anchors:overlayToggle.checked,hair:hairToggle.checked,garments:rig.metadata.garmentIds,faceHash:rig.metadata.facePigmentHash,bodyVertices:rig.metadata.bodyVertices,boneCount:rig.metadata.boneCount,sourceGeometry:rig.metadata.sourceGeometry,headShape:rig.metadata.headShape})}
}catch(e){status.textContent='D-2 실행 모델을 불러오지 못했어요. 다시 열어 주세요.';console.warn(e.message)}
