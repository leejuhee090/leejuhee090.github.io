// Offscreen 3D -> same-camera 2D garment preview. Deterministic local renderer.
import * as T from './vendor/three.module.min.js'
import {loadD2SelectedRig} from './avatar-d2-selected.js?v=gcc283-head'
import {buildD2Garment,buildD2Neutral} from './avatar-d2-clothing.js'
let setup
const pose={leftArm:0,rightArm:0,leftElbow:0,rightElbow:0,leftHip:0,rightHip:0,leftKnee:0,rightKnee:0,leftAnkle:0,rightAnkle:0,bodyY:0,headNod:0,headYaw:0,headRoll:0}
async function init(){
 const rig=await loadD2SelectedRig(T,{appearance:{hair:{variant:'bald'}}},{headShape:'original'}),scene=new T.Scene();scene.add(rig.avatar);rig.mesh.material.color.set('#e6c8bd');rig.head.visible=true;for(const name of ['exact master face','exact master hair','exact master pins']){const o=rig.head.getObjectByName(name);if(o)o.visible=false}
 scene.add(new T.HemisphereLight(0xffffff,0xc4b0a3,1.52));let l=new T.DirectionalLight(0xffffff,.90);l.position.set(-2,4,4);scene.add(l);l=new T.DirectionalLight(0xffffff,.35);l.position.set(2,2,-2);scene.add(l)
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setClearColor(0,0);renderer.setSize(550,875);renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.NoToneMapping
 const H=8.95*rig.S,W=H*550/875,targetY=(-1.625-rig.floor)*rig.S,camera=new T.OrthographicCamera(-W/2,W/2,H/2,-H/2,.01,20)
 camera.position.set(0,targetY,14*rig.S);camera.lookAt(0,targetY,0)
 return {rig,scene,renderer,camera,targetY}
}
function clean(meshes){const gm=new Set(),mm=new Set();for(const m of meshes){m.removeFromParent();if(m.geometry)gm.add(m.geometry);for(const a of Array.isArray(m.material)?m.material:[m.material])if(a)mm.add(a)}for(const g of gm)g.dispose();for(const a of mm)a.dispose()}
let queue=Promise.resolve()
export function renderD2Outfit(look,{rear=false,garmentOnly=false,neutral=true,neutralOnly=null}={}){
 const work=queue.then(async()=>{
  const {rig,scene,renderer,camera,targetY}=await(setup??=init().catch(e=>{setup=null;throw e}))
  const meshes=[];rig.mesh.visible=true;const skinMat=rig.mesh.material,previousColorWrite=skinMat.colorWrite;skinMat.colorWrite=!garmentOnly;skinMat.depthWrite=true;rig.mesh.renderOrder=-10
  try{
   if(neutralOnly){const a=buildD2Neutral(T,rig,neutralOnly);meshes.push(...a.meshes)}
   if(neutral&&!garmentOnly){for(const k of ['top','bottom','socks'])if(k==='top'?!(look.top||look.inner||look.outer||look.dress||look.set):k==='bottom'?!(look.bottom||look.skirt||look.dress||look.set):!look.shoes){const a=buildD2Neutral(T,rig,k);meshes.push(...a.meshes)}}
   // Build selected real pieces in layer order, preserving actual source data.
   for(const slot of ['shoes','bottom','skirt','inner','top','dress','set','outer','bag','jewelry','scarf','accessory','hat']){const item=look[slot];if(!item)continue;const a=buildD2Garment(T,rig,item);meshes.push(...a.meshes)}
   rig.poseBinder(pose);camera.position.set(0,targetY,(rear?-14:14)*rig.S);camera.lookAt(0,targetY,0);scene.updateMatrixWorld(true);renderer.render(scene,camera)
   const c=document.createElement('canvas');c.width=550;c.height=875;c.getContext('2d').drawImage(renderer.domElement,0,0);c.left=c.top=0;return c
  }finally{clean(meshes);rig.mesh.visible=true;skinMat.colorWrite=previousColorWrite;rig.mesh.renderOrder=0}
 })
 queue=work.catch(()=>{});return work
}
