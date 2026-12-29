import {D2_PUBLIC} from '../../release-mode.js'
import {installD3HairOptions} from './avatar-d3-hair.js'
// Fixed-outfit source master motion feasibility. Uses evaluated original Blender geometry at rest.
import {buildPantsGeometry,PANTS_CONFIG} from './avatar-pants3d.js'
import {buildSkirtGeometry,sourceSkirtY} from './avatar-skirt3d.js'
import {buildDressFromSource} from './avatar-dress3d.js'
import {buildBootsFromSource} from './avatar-boots3d.js'
import {buildAccessory3D} from './avatar-accessories3d.js'
import {buildTopGeometry,TOP_CONFIG} from './avatar-tops3d.js'
export const D3_NATIVE_WARDROBE_ADAPTER='studio120-d3-native-stock37.v1'
export const NATIVE_STOCK_IDS=Object.freeze(Object.entries({top:5,outer:5,bottom:5,skirt:5,dress:5,shoes:5,bag:5,jewelry:2}).flatMap(([cat,n])=>Array.from({length:n},(_,i)=>'photo-'+cat+'-'+(i+1))))
export const D3_SEPARABLE_ADAPTER='studio120-d3-separable.v1'
const ASSET=new URL('./assets/v2-execution.glb',import.meta.url)
const RUNTIME=new URL('../../type2/runtime-v2/',import.meta.url)
const S=.23045,FLOOR=-5.42
const EXACT_IDS=['photo-dress-3','photo-outer-3','photo-shoes-1']
let promise
async function originalBytes(){return promise??=(async()=>{
 if(D2_PUBLIC){const r=await fetch(ASSET);if(!r.ok)throw Error('V2 실행 모델 로드 실패');const raw=await r.arrayBuffer();if(raw.byteLength!==5424684)throw Error('V2 execution length');if(globalThis.crypto?.subtle){const d=await crypto.subtle.digest('SHA-256',raw);if([...new Uint8Array(d)].map(b=>b.toString(16).padStart(2,'0')).join('')!=='2ef5c6b8a19c2225cf03dcfb3b660b689489dfc49f0c60dde718bb484e2a7e92')throw Error('V2 execution hash')}return raw}

 const manifest=await fetch(new URL('manifest.json',RUNTIME)).then(r=>r.ok?r.json():null).catch(()=>null)
 if(manifest?.schema===1&&manifest.compression==='gzip'&&Array.isArray(manifest.parts)&&typeof DecompressionStream==='function'){
  if(manifest.parts.length>40||manifest.bytes>8e6||manifest.parts.some((p,i)=>p.name!=='part-'+String(i).padStart(2,'0')+'.bin'||p.bytes<=0||p.bytes>200000))throw Error('Invalid V2 runtime manifest')
  const arrays=await Promise.all(manifest.parts.map(async p=>{const r=await fetch(new URL(p.name,RUNTIME));if(!r.ok)throw Error('V2 runtime part missing');const b=await r.arrayBuffer();if(b.byteLength!==p.bytes)throw Error('V2 runtime part damaged');return b}))
  const blob=new Blob(arrays),raw=await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  if(raw.byteLength!==manifest.bytes)throw Error('V2 runtime size mismatch')
  if(globalThis.crypto?.subtle){const digest=await crypto.subtle.digest('SHA-256',raw);if([...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('')!==manifest.sha256)throw Error('V2 runtime checksum mismatch')}
  return raw
 }
 const r=await fetch(ASSET);if(!r.ok)throw Error('D3 원본 전체 모델 로드 실패');return r.arrayBuffer()
})().catch(e=>{promise=null;throw e})}

const hashBytes=bytes=>{let h=2166136261;for(const b of bytes)h=Math.imul(h^b,16777619);return (h>>>0).toString(16).padStart(8,'0')}
export function readGLB(raw){
 const v=new DataView(raw)
 if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==raw.byteLength)throw Error('Invalid local D3 GLB')
 let json,bin,offset=12
 while(offset+8<=raw.byteLength){const size=v.getUint32(offset,true),type=v.getUint32(offset+4,true);offset+=8;if(offset+size>raw.byteLength)throw Error('Truncated GLB')
  if(type===0x4e4f534a)json=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,offset,size)).trim())
  else if(type===0x004e4942)bin=raw.slice(offset,offset+size);offset+=size
 }
 if(!json||!bin||json.extensionsRequired?.length||json.buffers?.length!==1||json.buffers[0].uri||json.nodes.length>80)throw Error('Unsupported private D3 model')
 return {json,bin}
}
export function accessor(json,bin,id){
 const a=json.accessors[id],bv=json.bufferViews[a.bufferView],type={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],Ctor={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType]
 if(!a||!bv||!type||!Ctor||a.sparse||a.normalized)throw Error('Unsupported D3 accessor')
 const bytes=Ctor.BYTES_PER_ELEMENT,start=(bv.byteOffset||0)+(a.byteOffset||0),stride=bv.byteStride||bytes*type
 if(start+Math.max(0,a.count-1)*stride+bytes*type>bin.byteLength)throw Error('Invalid D3 accessor bounds')
 let arr
 if(stride===bytes*type)arr=new Ctor(bin.slice(start,start+a.count*stride))
 else{arr=new Ctor(a.count*type);const v=new DataView(bin);for(let i=0;i<a.count;i++)for(let j=0;j<type;j++){const p=start+i*stride+j*bytes;arr[i*type+j]=a.componentType===5126?v.getFloat32(p,true):a.componentType===5125?v.getUint32(p,true):a.componentType===5123?v.getUint16(p,true):v.getUint8(p)}}
 return {arr,type}
}
async function makeTexture(T,json,bin,index){
 const tex=json.textures[index],im=json.images[tex.source],view=json.bufferViews[im.bufferView]
 if(im.uri||!view||im.mimeType!=='image/png')throw Error('Unsupported D3 atlas')
 const raw=new Uint8Array(bin,view.byteOffset||0,view.byteLength),url=URL.createObjectURL(new Blob([raw],{type:'image/png'})),img=new Image()
 try{img.src=url;await img.decode()}finally{URL.revokeObjectURL(url)}
 const t=new T.Texture(img);t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.needsUpdate=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter
 const sampler=json.samplers?.[tex.sampler]
 if(sampler){t.wrapS=sampler.wrapS===33071?T.ClampToEdgeWrapping:T.RepeatWrapping;t.wrapT=sampler.wrapT===33071?T.ClampToEdgeWrapping:T.RepeatWrapping}
 return {texture:t,hash:hashBytes(raw)}
}
// The Blender original used neutral area lights and AgX. The room has warm directional lights.
// Compensate viewing light only on source-head materials; leave source UV, texture and PBR factors intact.
function calibrateHeadLighting(material,kind,enabled){
 if(!enabled)return
 material.onBeforeCompile=shader=>{
  const adjustment=kind==='skin'
   ? 'vec3 originalHeadLight=outgoingLight+diffuseColor.rgb*0.27; float headLuma=dot(originalHeadLight,vec3(0.2126,0.7152,0.0722)); outgoingLight=mix(originalHeadLight,vec3(headLuma),0.12);'
   : kind==='hair'
   ? 'vec3 hairLight=outgoingLight+diffuseColor.rgb*0.34; float softSpec=pow(max(0.0,dot(normal,normalize(vec3(-0.42,0.62,0.63)))),13.0); outgoingLight=hairLight+vec3(0.105*softSpec);'
   : ''
  // The old UV atlas repeats a thin face-paint seam across the side/back of a bald scalp.
  // Preserve the front face texture; neutralise only non-facial side/back pixels using
  // the original atlas's flat skin RGB (255, 200, 173), converted to linear space.
  if(material.name==='paint.001'&&material.map){
   shader.vertexShader='varying float d3FaceDepth;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nd3FaceDepth=position.z;');
   shader.fragmentShader='varying float d3FaceDepth;\n'+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb=mix(vec3(1.0,0.5775804,0.4178851),diffuseColor.rgb,smoothstep(0.085,0.155,d3FaceDepth));');
  }
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',adjustment+'\n#include <opaque_fragment>')
 }
 material.customProgramCacheKey=()=> 'd3-original-head-light-scalp-'+kind+'-'+material.name
}
// Blender's original knit is Wave X, SIN, Scale 13, Bump strength .19/distance .012.
// glTF cannot store the Blender node graph. This local rib shader is a review approximation;
// the .blend and actual Cycles render remain the material ground truth.
function knitReview(material){
 material.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float sourceGeneratedX; varying float d3RibX;\n'+shader.vertexShader
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nd3RibX=sourceGeneratedX;')
  shader.fragmentShader='varying float d3RibX;\n'+shader.fragmentShader
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nfloat d3h=0.5+0.5*sin(d3RibX*260.0); vec3 d3dx=dFdx(-vViewPosition),d3dy=dFdy(-vViewPosition),d3r1=cross(d3dy,normal),d3r2=cross(normal,d3dx); float d3det=dot(d3dx,d3r1); normal=normalize(normal-0.00052*sign(d3det)*(dFdx(d3h)*d3r1+dFdy(d3h)*d3r2)/max(abs(d3det),0.0000001));')
 }
 material.customProgramCacheKey=()=> 'd3-source-knit-review.v1'
}
export async function loadMaster(T){
 const {json,bin}=readGLB(await originalBytes()),textures=await Promise.all((json.textures||[]).map((_,i)=>makeTexture(T,json,bin,i)))
 const materials=(json.materials||[]).map(m=>{
  const p=m.pbrMetallicRoughness||{},f=p.baseColorFactor||[1,1,1,1],c=new T.Color().setRGB(f[0],f[1],f[2],T.LinearSRGBColorSpace)
  const mat=new T.MeshStandardMaterial({color:c,map:p.baseColorTexture?textures[p.baseColorTexture.index].texture:null,roughness:p.roughnessFactor??1,metalness:p.metallicFactor??1,side:m.doubleSided?T.DoubleSide:T.FrontSide});mat.name=m.name||''
  if(['paint.025','paint.026','paint.027'].includes(mat.name))knitReview(mat)
  else calibrateHeadLighting(mat,['paint.001','paint.019'].includes(mat.name)?'skin':['paint.020','paint.021','paint.022'].includes(mat.name)?'hair':'pin',true)
  return mat
 })
 const items=[]
 for(const node of json.nodes){
  const part=node.extras?.sourcePart;if(!['face','hair','pin','body-outfit'].includes(part)||node.mesh==null||node.children?.length)throw Error('Unexpected master node')
  const matrix=new T.Matrix4();if(node.matrix)matrix.fromArray(node.matrix);else matrix.compose(new T.Vector3().fromArray(node.translation||[0,0,0]),new T.Quaternion().fromArray(node.rotation||[0,0,0,1]),new T.Vector3().fromArray(node.scale||[1,1,1]))
  for(const primitive of json.meshes[node.mesh].primitives){
   if(primitive.mode!=null&&primitive.mode!==4)throw Error('Unsupported master primitive')
   const geom=new T.BufferGeometry()
   for(const [key,name] of [['POSITION','position'],['NORMAL','normal'],['TEXCOORD_0','uv']])if(primitive.attributes[key]!=null){const a=accessor(json,bin,primitive.attributes[key]);geom.setAttribute(name,new T.BufferAttribute(a.arr,a.type))}
   if(primitive.indices!=null){const a=accessor(json,bin,primitive.indices);geom.setIndex(new T.BufferAttribute(a.arr,1))}
   if(!geom.attributes.normal)geom.computeVertexNormals()
   geom.computeBoundingBox();const local=geom.boundingBox,position=geom.attributes.position,gx=new Float32Array(position.count),width=Math.max(.00001,local.max.x-local.min.x)
   for(let i=0;i<position.count;i++)gx[i]=(position.getX(i)-local.min.x)/width
   geom.setAttribute('sourceGeneratedX',new T.BufferAttribute(gx,1))
   geom.applyMatrix4(matrix);geom.computeBoundingBox()
   const bbox=geom.boundingBox.clone(),mat=materials[primitive.material];if(!mat)throw Error('Missing master material')
   items.push({name:node.name,part,geometry:geom,material:mat,bbox})
  }
 }
 return {items,atlasHash:textures[0]?.hash,materials}
}
const clamp=(a,b,v)=>Math.max(a,Math.min(b,v))
const blend=(a,b,x)=>{const t=clamp(0,1,(x-a)/(b-a));return t*t*(3-2*t)}
function sourceToWorld(T,x,y,z){return new T.Vector3(x*S,(y-FLOOR)*S,z*S)}
function bone(T,parent,source,parentSource,name){const b=new T.Bone();b.name=name;b.position.copy(sourceToWorld(T,...source).sub(sourceToWorld(T,...parentSource)));parent.add(b);return b}
function anchorRig(T){
 const avatar=new T.Group(),body=new T.Group();avatar.add(body)
 const rootBone=new T.Bone();rootBone.name='source pelvis root';body.add(rootBone)
 const base=[0,FLOOR,0],headSource=[0,-1.13,0],head=bone(T,rootBone,headSource,base,'source head pivot')
 const upperArms=[],forearms=[],upperLegs=[],lowerLegs=[],ankles=[]
 const shoulderY=-1.62,elbowY=-2.52,hipY=-3.04,kneeY=-4.10,ankleY=-4.91
 for(const sign of [-1,1]){
  const shoulder=[sign*.76,shoulderY,.06],elbow=[sign*1.12,elbowY,.06],hip=[sign*.50,hipY,0],knee=[sign*.50,kneeY,0],ankle=[sign*.50,ankleY,0]
  const u=bone(T,rootBone,shoulder,base,'source shoulder '+sign),f=bone(T,u,elbow,shoulder,'source elbow '+sign)
  const l=bone(T,rootBone,hip,base,'source hip '+sign),k=bone(T,l,knee,hip,'source knee '+sign),a=bone(T,k,ankle,knee,'source ankle '+sign)
  upperArms.push(u);forearms.push(f);upperLegs.push(l);lowerLegs.push(k);ankles.push(a)
 }
 const bones=[rootBone,head,...upperArms,...forearms,...upperLegs,...lowerLegs,...ankles],index=new Map(bones.map((b,i)=>[b,i]))
 return {avatar,body,head,rootBone,upperArms,forearms,upperLegs,lowerLegs,ankles,bones,index,headSource,sourceJoints:{shoulderY,elbowY,hipY,kneeY,ankleY},
  motionConfig:{upperLeg:(hipY-kneeY)*S,lowerLeg:(kneeY-ankleY)*S,hipY:(hipY-FLOOR)*S,ankleY:(ankleY-FLOOR)*S,strideDistance:.56}}
}
function weights(rig,kind,side,x,y,z){
 const j=rig.sourceJoints,sign=x<0?0:1
 if(kind==='body'){
  if(Math.abs(x)>.77&&y>-3.72&&y<-1.40)kind='arm',side=sign
  else if(y<-3.08&&Math.abs(x)<.90)kind='leg',side=sign
  else return [[rig.rootBone,1]]
 }
 if(kind==='arm'){
  const u=rig.upperArms[side],f=rig.forearms[side],elbow=1-blend(j.elbowY-.18,j.elbowY+.18,y)
  if(y>j.shoulderY&&Math.abs(x)<1.05){const w=blend(.55,1.02,Math.abs(x))* (1-blend(j.shoulderY,j.shoulderY+.30,y));return [[rig.rootBone,1-w],[u,w]]}
  return [[u,1-elbow],[f,elbow]]
 }
 if(kind==='leg'){
  const u=rig.upperLegs[side],k=rig.lowerLegs[side],a=rig.ankles[side],ankle=1-blend(j.ankleY-.11,j.ankleY+.13,y)
  if(ankle>0)return [[k,1-ankle],[a,ankle]]
  const knee=1-blend(j.kneeY-.20,j.kneeY+.20,y)
  if(y>j.hipY-.13){const w=1-blend(j.hipY-.22,j.hipY+.12,y);return [[rig.rootBone,1-w],[u,w]]}
  return [[u,1-knee],[k,knee]]
 }
 if(kind==='ankle')return [[rig.ankles[side],1]]
 return [[rig.rootBone,1]]
}
function kindOf(item){
 const name=item.name,b=item.bbox,c=b.getCenter(new (b.min.constructor)()),side=c.x<0?0:1
 if(name==='Body • continuous')return {kind:'body',side}
 if(/sleeve|cuff/i.test(name)||(/^Detail/.test(name)&&Math.abs(c.x)>.78&&c.y>-3.7))return {kind:'arm',side}
 if(/Tall boot|Top welt|Ankle seam/.test(name))return {kind:'leg',side}
 if(/^Sphere/.test(name)&&c.y<-4.75)return {kind:'ankle',side}
 return {kind:'static',side}
}
// Exact source membership from look1.blend's Olive cardigan collection and remaining source meshes.
const SOURCE_OUTER=new Set(['Balloon sleeve.001','Combed lock.010','Sphere.009','Sphere.013','Cuff','Cardigan','Combed lock.009','Cuff.001','Sphere.010','Balloon sleeve','Detail.005','Detail.006','Sphere.012','Hem','Detail.004','Sphere.011'])
const SOURCE_DRESS=new Set(['Dress','Rib collar','Knit sleeve','Knit sleeve.001','Dress edge','Dress cuff','Dress cuff.001','Sphere.006','Sphere.007','Sphere.008'])
const SOURCE_SHOES=new Set(['Tall boot','Tall boot.001','Top welt','Top welt.001','Sphere.002','Sphere.003','Sphere.004','Sphere.005','Ankle seam','Ankle seam.001','Detail.002','Detail.003'])
function sourceGroup(name){if(SOURCE_OUTER.has(name))return 'outer';if(SOURCE_DRESS.has(name))return 'dress';if(SOURCE_SHOES.has(name))return 'shoes';if(name==='Body • continuous')return 'body';throw Error('Unclassified exact source garment '+name)}
function validateSourceLook(look={},allowBare=false){
 const accepted={outer:'photo-outer-3',dress:'photo-dress-3',shoes:'photo-shoes-1',bottom:'photo-bottom-3'},out={}
 for(const [cat,item] of Object.entries(look||{})){
  if(!item)continue
  if(cat==='bottom'?!PANTS_CONFIG[item.id]:cat==='skirt'?!/^photo-skirt-[1-5]$/.test(item.id):cat==='dress'?!/^photo-dress-[1-5]$/.test(item.id):cat==='shoes'?!/^photo-shoes-[1-5]$/.test(item.id):cat==='bag'?!/^photo-bag-[1-5]$/.test(item.id):cat==='jewelry'?!/^photo-jewelry-[1-2]$/.test(item.id):(cat==='top'||cat==='outer'&&item.id!=='photo-outer-3')?!TOP_CONFIG[item.id]||item.cat!==cat||item.color?.toLowerCase()!==TOP_CONFIG[item.id].color:accepted[cat]!==item.id)throw Error('아직 원본/새 데님 검토에 등록되지 않은 의상입니다: '+item.id)
  if(cat==='dress'&&item.id==='photo-dress-3'&&Number(item.hemPct)!==43)throw Error('원본 원피스 기장은 43만 검토합니다.')
  if(cat==='bottom'&&item.color?.toLowerCase()!==PANTS_CONFIG[item.id].color)throw Error('데님은 실제 원본 상품 색상 #4e657f만 검토합니다.')
  out[cat]=item
 }
 if(out.top&&out.outer)throw Error('상의와 아우터 동시 레이어는 별도 검수 필요')
 if(out.dress&&out.top)throw Error('원피스와 상의 중복 착장 불가')
 if(out.dress&&out.outer&&(out.dress.id!=='photo-dress-3'||out.outer.id!=='photo-outer-3'))throw Error('원피스와 아우터 복합 착장은 원본 착장 외에는 검수하지 않았습니다.')
 if([out.dress,out.bottom,out.skirt].filter(Boolean).length>1)throw Error('원피스와 데님 동시 착장은 이 검토에서 지원하지 않습니다.')
 if(!allowBare&&(!out.dress&&!(out.top||out.outer)||!(out.dress||out.bottom||out.skirt)))throw Error('상의와 하의를 선택한 착장만 지원합니다.')
 return out
}
function attachPants(T,rig,skeleton,item){
 const made=buildPantsGeometry(T,item),meshes=[]
 for(const part of made.parts){
  const g=part.geometry,p=g.attributes.position,ix=new Uint16Array(p.count*4),wt=new Float32Array(p.count*4)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),sign=x<0?0:1
   const pelvis=.35*(1-blend(-3.62,-3.12,y))
   let ws=part.kind==='waist'?[[rig.rootBone,1-pelvis],[rig.upperLegs[sign],pelvis]]:weights(rig,'leg',part.kind==='pants-shell'?sign:part.side,x,y,z)
   if(part.kind==='pants-shell'&&y>-3.68){const join=blend(-3.68,-3.42,y),thigh=1-join*(1-pelvis),left=1-blend(-.13,.13,x);ws=[[rig.rootBone,1-thigh],[rig.upperLegs[0],thigh*left],[rig.upperLegs[1],thigh*(1-left)]]}
   if(part.kind==='leg'&&y>-3.68){const join=blend(-3.68,-3.42,y),thigh=1-join*(1-pelvis);ws=[[rig.rootBone,1-thigh],[rig.upperLegs[part.side],thigh]]}
   for(let q=0;q<ws.length;q++){ix[i*4+q]=rig.index.get(ws[q][0]);wt[i*4+q]=ws[q][1]}
  }
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ix,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(wt,4));g.scale(S,S,S);g.translate(0,-FLOOR*S,0)
  const mesh=new T.SkinnedMesh(g,part.material);mesh.name=part.name;mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true
  // Existing source skeleton inverse matrices are rest pose; use the same identity bind matrix.
  mesh.bind(skeleton,new T.Matrix4());rig.body.add(mesh);meshes.push(mesh)
 }
 return {...made,meshes}
}
function attachSkirt(T,rig,skeleton,item){
 const made=buildSkirtGeometry(T,item),meshes=[]
 for(const part of made.parts){
  const g=part.geometry,p=g.attributes.position,ix=new Uint16Array(p.count*4),wt=new Float32Array(p.count*4)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),side=clamp(0,1,.5+x*.55),sway=part.kind==='waist'?0:.28*(1-blend(-4.10,-3.04,y))
   const ws=[[rig.rootBone,1-sway],[rig.upperLegs[0],sway*(1-side)],[rig.upperLegs[1],sway*side]]
   for(let q=0;q<ws.length;q++){ix[i*4+q]=rig.index.get(ws[q][0]);wt[i*4+q]=ws[q][1]}
  }
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ix,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(wt,4));g.scale(S,S,S);g.translate(0,-FLOOR*S,0)
  const mesh=new T.SkinnedMesh(g,part.material);mesh.name=part.name;mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true
  mesh.bind(skeleton,new T.Matrix4());rig.body.add(mesh);meshes.push(mesh)
 }
 return {...made,meshes}
}
// Non-destructive fitted-clothing occlusion. Keep the original mesh and bones;
// only hide the part of the source body/boot under the currently worn long skirt.
// In a skirt with a separate photographed back the accepted stock path is still same-hem.
function sourceOcclusion(mesh,bodyOnly){
 const original=mesh.material,mat=original.clone(),uniforms={d3Cover:{value:0},d3Hem:{value:0},d3Waist:{value:0}}
 const prior=original.onBeforeCompile;mat.onBeforeCompile=shader=>{
  prior?.call(original,shader)
  Object.assign(shader.uniforms,uniforms)
  shader.vertexShader='varying vec3 d3RestPosition;\n'+shader.vertexShader
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nd3RestPosition=position;')
  shader.fragmentShader='varying vec3 d3RestPosition; uniform float d3Cover; uniform float d3Hem; uniform float d3Waist;\n'+shader.fragmentShader
  shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(d3Cover>0.5 && d3RestPosition.y>d3Hem && d3RestPosition.y<d3Waist'+(bodyOnly?' && abs(d3RestPosition.x)<0.185':'')+') discard;')
 }
 mat.customProgramCacheKey=()=> 'd3-native-occlusion-'+(bodyOnly?'body':'boot')
 mesh.material=mat;return uniforms
}
function attachDress(T,rig,skeleton,item,sourceMeshes){
 const made=buildDressFromSource(T,item,sourceMeshes),meshes=[]
 for(const part of made.parts){
  const g=part.geometry,p=g.attributes.position
  let mesh
  if(part.kind==='static')mesh=new T.Mesh(g,part.material)
  else{
   const ix=new Uint16Array(p.count*4),wt=new Float32Array(p.count*4)
   for(let i=0;i<p.count;i++){
    const x=p.getX(i)/S,y=p.getY(i)/S+FLOOR,z=p.getZ(i)/S
    const side=clamp(0,1,.5+x*.55),sway=.25*(1-blend(-4.10,-3.04,y))
    const ws=part.kind==='arm'?weights(rig,'arm',part.side,x,y,z):[[rig.rootBone,1-sway],[rig.upperLegs[0],sway*(1-side)],[rig.upperLegs[1],sway*side]]
    for(let q=0;q<ws.length;q++){ix[i*4+q]=rig.index.get(ws[q][0]);wt[i*4+q]=ws[q][1]}
   }
   g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ix,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(wt,4))
   mesh=new T.SkinnedMesh(g,part.material);mesh.bind(skeleton,new T.Matrix4());mesh.frustumCulled=false
  }
  mesh.name=part.name;mesh.castShadow=true;mesh.receiveShadow=true;rig.body.add(mesh);meshes.push(mesh)
 }
 return {...made,meshes}
}
function attachBoots(T,rig,skeleton,item,sourceMeshes){
 const made=buildBootsFromSource(T,item,sourceMeshes),meshes=[]
 for(const part of made.parts){
  const g=part.geometry,p=g.attributes.position,ix=new Uint16Array(p.count*4),wt=new Float32Array(p.count*4)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i)/S,y=p.getY(i)/S+FLOOR,z=p.getZ(i)/S,ws=weights(rig,part.kind,part.side,x,y,z)
   for(let q=0;q<ws.length;q++){ix[i*4+q]=rig.index.get(ws[q][0]);wt[i*4+q]=ws[q][1]}
  }
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ix,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(wt,4))
  const mesh=new T.SkinnedMesh(g,part.material);mesh.bind(skeleton,new T.Matrix4());mesh.frustumCulled=false;mesh.name=part.name;mesh.castShadow=true;mesh.receiveShadow=true;rig.body.add(mesh);meshes.push(mesh)
 }
 return {...made,meshes}
}
function attachAccessory(T,rig,skeleton,item){
 const made=buildAccessory3D(T,item),meshes=[]
 for(const part of made.parts){
  let mesh,g=part.geometry
  if(part.anchor==='head'){
   const pivot=sourceToWorld(T,...rig.headSource);g.translate(-pivot.x,-pivot.y,-pivot.z);mesh=new T.Mesh(g,part.material);rig.head.add(mesh)
  }else if(item.cat==='bag'){
   const p=g.attributes.position,ix=new Uint16Array(p.count*4),wt=new Float32Array(p.count*4)
   for(let i=0;i<p.count;i++){ix[i*4]=rig.index.get(rig.rootBone);ix[i*4+1]=rig.index.get(item.id==='photo-bag-2'?rig.forearms[1]:rig.upperArms[1]);wt[i*4]=item.id==='photo-bag-2'?.18:.85;wt[i*4+1]=1-wt[i*4]}
   g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ix,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(wt,4));mesh=new T.SkinnedMesh(g,part.material);mesh.bind(skeleton,new T.Matrix4());mesh.frustumCulled=false;rig.body.add(mesh)
  }else{mesh=new T.Mesh(g,part.material);rig.body.add(mesh)}
  mesh.name=part.name;mesh.castShadow=true;mesh.receiveShadow=true;meshes.push(mesh)
 }
 return {...made,meshes}
}
function attachTop(T,rig,skeleton,item){
 const made=buildTopGeometry(T,item),meshes=[]
 for(const part of made.parts){
  const g=part.geometry,p=g.attributes.position,ix=new Uint16Array(p.count*4),wt=new Float32Array(p.count*4)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),side=x<0?0:1
   const arm=part.kind==='top-shell'?blend(.67,1.0,Math.abs(x))*blend(-1.38,-1.68,y)*blend(-3.55,-3.25,y):0
   const elbow=1-blend(-2.71,-2.30,y),leg=part.kind==='top-shell'?.20*(1-arm)*(1-blend(-3.75,-3.10,y)):0
   const ws=[[rig.rootBone,1-arm-leg],[rig.upperArms[side],arm*(1-elbow)],[rig.forearms[side],arm*elbow],[rig.upperLegs[side],leg]]
   for(let q=0;q<ws.length;q++){ix[i*4+q]=rig.index.get(ws[q][0]);wt[i*4+q]=ws[q][1]}
  }
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ix,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(wt,4));g.scale(S,S,S);g.translate(0,-FLOOR*S,0)
  const mesh=new T.SkinnedMesh(g,part.material);mesh.name=part.name;mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;mesh.bind(skeleton,new T.Matrix4());rig.body.add(mesh);meshes.push(mesh)
 }
 return {...made,meshes}
}
export async function createD3NativeWardrobeRigAsync(T,snapshot,artwork,options={}){
 validateSourceLook(artwork.look,options.inspectBare===true)
 const source=await loadMaster(T),rig=anchorRig(T),skinned=[],sourceGarments={outer:[],dress:[],shoes:[],body:[]},originalHair=new T.Group(),originalPins=new T.Group(),faceGroup=new T.Group()
 originalHair.name='exact master hair';originalPins.name='exact master pins';faceGroup.name='exact master face';rig.head.add(faceGroup,originalHair,originalPins)
 let restVertices=0
 for(const item of source.items){
  const g=item.geometry;restVertices+=g.attributes.position.count
  if(item.part!=='body-outfit'){
   g.scale(S,S,S);g.translate(0,-FLOOR*S,0);const pivot=sourceToWorld(T,...rig.headSource);g.translate(-pivot.x,-pivot.y,-pivot.z)
   const mesh=new T.Mesh(g,item.material);mesh.name=item.name;mesh.castShadow=true;mesh.receiveShadow=true;({face:faceGroup,hair:originalHair,pin:originalPins})[item.part].add(mesh);continue
  }
  const {kind,side}=kindOf(item),p=g.attributes.position
  if(kind!=='static'){
   const ix=new Uint16Array(p.count*4),wt=new Float32Array(p.count*4)
   for(let i=0;i<p.count;i++){const ws=weights(rig,kind,side,p.getX(i),p.getY(i),p.getZ(i));for(let q=0;q<ws.length;q++){ix[i*4+q]=rig.index.get(ws[q][0]);wt[i*4+q]=ws[q][1]}}
   g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ix,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(wt,4))
  }
  g.scale(S,S,S);g.translate(0,-FLOOR*S,0)
  const mesh=kind==='static'?new T.Mesh(g,item.material):new T.SkinnedMesh(g,item.material)
  mesh.name=item.name;mesh.castShadow=true;mesh.receiveShadow=true;rig.body.add(mesh);sourceGarments[sourceGroup(item.name)].push(mesh);if(mesh.isSkinnedMesh){mesh.frustumCulled=false;skinned.push(mesh)}
 }
 if(sourceGarments.outer.length!==16||sourceGarments.dress.length!==10||sourceGarments.shoes.length!==12||sourceGarments.body.length!==1)throw Error('Source garment structure changed')
 const floorOffset=new T.Group();floorOffset.name='source foot-floor compensation';rig.avatar.remove(rig.body);rig.avatar.add(floorOffset);floorOffset.add(rig.body)
 rig.avatar.updateMatrixWorld(true)
 const skeleton=new T.Skeleton(rig.bones);skeleton.calculateInverses()
 for(const mesh of skinned)mesh.bind(skeleton)
 const metadata={rigContract:'pixelday.avatar-rig.v1',artAdapter:D3_NATIVE_WARDROBE_ADAPTER,avatarType:2,garmentIds:[],unsupportedGarmentIds:[],source:'Original look1.blend body, head and three separable source garments; all 37 stock IDs individually on source body; estimated 3D garment shapes and limited validated combinations',referenceFaceLocked:true,facePigmentHash:source.atlasHash,sourceMeshes:source.items.length,sourceVertices:restVertices,skinnedMeshes:skinned.length,sourceGarmentCounts:{outer:sourceGarments.outer.length,dress:sourceGarments.dress.length,shoes:sourceGarments.shoes.length},knitMaterial:'local approximation of original Blender procedural bump'}
 rig.avatar.userData=metadata;rig.metadata=metadata
 const occlusion=[...sourceGarments.body.map(m=>sourceOcclusion(m,true)),...sourceGarments.shoes.map(m=>sourceOcclusion(m,false))]
 const baseMotion={...rig.motionConfig},feetOffset=(5.42-5.1433)*S
 const pantsCache=new Map(),skirts=new Map(),dresses=new Map(),boots=new Map(),accessories=new Map(),topCache=new Map()
 rig.setSourceOutfit=look=>{
  const wanted=validateSourceLook(look,options.inspectBare===true)
  if(wanted.bottom&&!pantsCache.has(wanted.bottom.id))pantsCache.set(wanted.bottom.id,attachPants(T,rig,skeleton,wanted.bottom))
  const pants=wanted.bottom?pantsCache.get(wanted.bottom.id):null
  const topItem=wanted.top||(wanted.outer?.id!=='photo-outer-3'?wanted.outer:null)
  if(topItem&&!topCache.has(topItem.id))topCache.set(topItem.id,attachTop(T,rig,skeleton,topItem))
  const nativeTop=topItem?topCache.get(topItem.id):null
  for(const [id,part] of topCache)for(const mesh of part.meshes)mesh.visible=id===topItem?.id
  const accessoryIds=[wanted.bag?.id,wanted.jewelry?.id].filter(Boolean)
  for(const cat of ['bag','jewelry'])if(wanted[cat]&&!accessories.has(wanted[cat].id))accessories.set(wanted[cat].id,attachAccessory(T,rig,skeleton,wanted[cat]))
  for(const [id,part] of accessories)for(const mesh of part.meshes)mesh.visible=accessoryIds.includes(id)
  const bootKey=wanted.shoes&&wanted.shoes.id!=='photo-shoes-1'?wanted.shoes.id:null
  if(bootKey&&!boots.has(bootKey)){const made=attachBoots(T,rig,skeleton,wanted.shoes,sourceGarments.shoes);boots.set(bootKey,made);made.occlusion=made.meshes.map(m=>sourceOcclusion(m,false));occlusion.push(...made.occlusion)}
  for(const [key,part] of boots)for(const mesh of part.meshes)mesh.visible=key===bootKey
  const dressKey=wanted.dress&&wanted.dress.id!=='photo-dress-3'?JSON.stringify([wanted.dress.id,wanted.dress.hemPct]):null
  if(dressKey&&!dresses.has(dressKey))dresses.set(dressKey,attachDress(T,rig,skeleton,wanted.dress,sourceGarments.dress))
  for(const [key,part] of dresses)for(const mesh of part.meshes)mesh.visible=key===dressKey
  const skirtKey=wanted.skirt?JSON.stringify([wanted.skirt.id,wanted.skirt.hemPct,wanted.skirt.color]):null
  if(skirtKey&&!skirts.has(skirtKey))skirts.set(skirtKey,attachSkirt(T,rig,skeleton,wanted.skirt))
  for(const [key,part] of skirts)for(const mesh of part.meshes)mesh.visible=key===skirtKey
  const coverHem=skirtKey?skirts.get(skirtKey).frontSilhouette.frontHem:dressKey?dresses.get(dressKey).frontHem:null
  for(const u of occlusion){u.d3Cover.value=coverHem!=null?1:0;u.d3Hem.value=coverHem!=null?(sourceSkirtY(coverHem)-FLOOR)*S+.007:0;u.d3Waist.value=(sourceSkirtY(551)-FLOOR)*S}

  for(const cat of ['outer','dress','shoes'])for(const mesh of sourceGarments[cat])mesh.visible=!!wanted[cat]&&(cat!=='dress'||!dressKey)&&(cat!=='shoes'||!bootKey)&&(cat!=='outer'||wanted.outer.id==='photo-outer-3')
  for(const [id,entry] of pantsCache)for(const mesh of entry.meshes)mesh.visible=id===wanted.bottom?.id
  const offset=wanted.shoes?0:Math.min(feetOffset,pants?Math.max(0,(pants.minSourceY-FLOOR)*S):feetOffset)
  floorOffset.position.y=-offset
  rig.motionConfig={...baseMotion,hipY:baseMotion.hipY-offset,ankleY:baseMotion.ankleY-offset}
  rig.metadata={...metadata,garmentIds:Object.values(wanted).map(i=>i.id),generatedGarmentIds:[wanted.bottom?.id,wanted.skirt?.id,dressKey?wanted.dress.id:null,bootKey,topItem?.id,...accessoryIds].filter(Boolean),upperMeshCount:nativeTop?.meshes.length||0,upperProfile:nativeTop?.sourceStyle||null,accessoryMeshCount:accessoryIds.reduce((n,id)=>n+accessories.get(id).meshes.length,0),bootMeshCount:bootKey?boots.get(bootKey).meshes.length:12,bootStyle:bootKey?boots.get(bootKey).style:'original',bootTop:bootKey?boots.get(bootKey).shoeTop:661,dressMeshCount:dressKey?dresses.get(dressKey).meshes.length:10,dressHem:dressKey?dresses.get(dressKey).frontHem:644,skirtMeshCount:skirtKey?skirts.get(skirtKey).meshes.length:0,skirtSilhouette:skirtKey?skirts.get(skirtKey).frontSilhouette:null,skirtRearPolicy:skirtKey?skirts.get(skirtKey).rearPolicy:null,sourceGarmentVisibility:Object.fromEntries(['outer','dress','shoes'].map(cat=>[cat,!!wanted[cat]])),bottomMeshCount:pants?.meshes.length||0,bottomSilhouette:pants?.frontSilhouette||null,bottomRearPolicy:pants?.rearPolicy||'none',bottomRearPocketCount:pants?.rearPocketCount||0,bottomStyle:pants?.sourceStyle||null,rearPhotoSupport:false,footFloorOffset:floorOffset.position.y}
  function prune(cache,keep){
   for(const [id,entry] of cache)if(!keep.includes(id)){
    if(entry.occlusion)for(const u of entry.occlusion){const i=occlusion.indexOf(u);if(i>=0)occlusion.splice(i,1)}
    const geos=new Set(),mats=new Set()
    for(const mesh of entry.meshes){mesh.removeFromParent();geos.add(mesh.geometry);for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material])mats.add(m)}
    for(const g of geos)g.dispose();for(const m of mats)m.dispose();cache.delete(id)
   }
  }
  prune(pantsCache,wanted.bottom?[wanted.bottom.id]:[])
  prune(skirts,skirtKey?[skirtKey]:[])
  prune(dresses,dressKey?[dressKey]:[])
  prune(boots,bootKey?[bootKey]:[])
  prune(accessories,accessoryIds)
  prune(topCache,topItem?[topItem.id]:[])
  if(rig.hairVariant){rig.metadata.hairVariant=rig.hairVariant;for(const n of ['Combed lock.009','Combed lock.010']){const m=rig.body.getObjectByName(n);if(m&&['bob','short','bald'].includes(rig.hairVariant))m.visible=false}}
  rig.metadata.generatedCacheCount=pantsCache.size+skirts.size+dresses.size+boots.size+accessories.size+topCache.size
  rig.avatar.userData=rig.metadata;return {...rig.metadata}
 }
 rig.setSourceOutfit(artwork.look)
 installD3HairOptions(T,rig);rig.setHair?.(snapshot.appearance?.hair)

 rig.dispose=()=>{const g=new Set(),m=new Set(),t=new Set();rig.avatar.traverse(o=>{if(o.geometry)g.add(o.geometry);for(const mat of (Array.isArray(o.material)?o.material:[o.material]))if(mat){m.add(mat);if(mat.map)t.add(mat.map)}});for(const x of g)x.dispose();for(const x of m)x.dispose();for(const x of t)x.dispose();skeleton.dispose()}
 return rig
}
