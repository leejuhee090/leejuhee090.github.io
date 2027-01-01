// Optional derived hair and face assets, never replaces original V2 defaults.
import {readGLB,accessor} from './avatar-d3-native-stock37.js'
import {HEAD_SHAPE_D,fitPosteriorHairGroup} from '../../appearance-v2/head-shape.mjs?v=gcc283-head'
import {v2HairId,V2_DEFAULT_HAIR} from '../../v2-hair.js'
const allowed=new Set(['navel-wave','side-half-up'])
const SCALE=.23045
async function load(T,id){
 if(!allowed.has(id))throw Error('Invalid derivative head option')
 const raw=await fetch(new URL('./assets/'+id+'.glb',import.meta.url)).then(r=>{if(!r.ok)throw Error('Head option missing');return r.arrayBuffer()})
 const {json,bin}=readGLB(raw),textures=[]
 for(const t of json.textures||[]){const im=json.images[t.source],bv=json.bufferViews[im.bufferView];if(im.uri||!bv)throw Error('External face texture rejected');const blob=new Blob([new Uint8Array(bin,bv.byteOffset||0,bv.byteLength)],{type:im.mimeType}),url=URL.createObjectURL(blob),img=new Image();img.src=url;try{await img.decode()}finally{URL.revokeObjectURL(url)}const tex=new T.Texture(img);tex.colorSpace=T.SRGBColorSpace;tex.flipY=false;tex.needsUpdate=true;textures.push(tex)}
 const materials=(json.materials||[]).map(m=>{const p=m.pbrMetallicRoughness||{},c=p.baseColorFactor||[1,1,1,1];return new T.MeshStandardMaterial({color:new T.Color().setRGB(c[0],c[1],c[2],T.LinearSRGBColorSpace),map:p.baseColorTexture?textures[p.baseColorTexture.index]:null,roughness:p.roughnessFactor??.55,metalness:p.metallicFactor??0,side:T.DoubleSide})})
 const group=new T.Group();group.name=id
 for(const n of json.nodes){if(n.mesh==null||n.children?.length)throw Error('Unexpected derivative mesh topology');let m=new T.Matrix4();if(n.matrix)m.fromArray(n.matrix);else m.compose(new T.Vector3().fromArray(n.translation||[0,0,0]),new T.Quaternion().fromArray(n.rotation||[0,0,0,1]),new T.Vector3().fromArray(n.scale||[1,1,1]));for(const p of json.meshes[n.mesh].primitives){const g=new T.BufferGeometry();for(const [a,k] of [['POSITION','position'],['NORMAL','normal'],['TEXCOORD_0','uv']])if(p.attributes[a]!=null){const x=accessor(json,bin,p.attributes[a]);g.setAttribute(k,new T.BufferAttribute(x.arr,x.type))}if(p.indices!=null)g.setIndex(new T.BufferAttribute(accessor(json,bin,p.indices).arr,1));g.applyMatrix4(m);g.rotateX(Math.PI/2);g.scale(SCALE,SCALE,SCALE);g.translate(0,1.13*SCALE,0);if(!g.attributes.normal)g.computeVertexNormals();const mesh=new T.Mesh(g,materials[p.material]);mesh.name=n.name;mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh)}}
 return group
}
export async function installD2AppearanceOptions(T,rig,appearance={}){
 const originalSetHair=rig.setHair,oldHair=rig.head.getObjectByName('exact master hair'),pins=rig.head.getObjectByName('exact master pins'),faceGroup=rig.head.getObjectByName('exact master face'),oldFace=faceGroup.getObjectByName('Face • unified')
 const groups=new Map(),deep=rig.metadata.headShape===HEAD_SHAPE_D
 if(deep)fitPosteriorHairGroup(T,pins)
 rig.setHair=spec=>{const id=originalSetHair(spec);if(deep)fitPosteriorHairGroup(T,oldHair);return id}
 async function group(id){if(!groups.has(id)){const g=await load(T,id);if(deep)fitPosteriorHairGroup(T,g);rig.head.add(g);g.visible=false;groups.set(id,g)}return groups.get(id)}
 function recolor(g,spec){const hex=/^#[0-9a-f]{6}$/i.test(spec?.color||'')?spec.color:V2_DEFAULT_HAIR,from=new T.Color(hex),to=new T.Color(spec?.ombre&&/^#[0-9a-f]{6}$/i.test(spec.end||'')?spec.end:hex)
  g.traverse(m=>{if(!m.isMesh||m.name==='Half-up elastic')return;const p=m.geometry.attributes.position;if(spec?.ombre){const col=new Float32Array(p.count*3),c=new T.Color();for(let i=0;i<p.count;i++){const t=Math.max(0,Math.min(1,(.32-p.getY(i))/.70));c.copy(from).lerp(to,t);col.set([c.r,c.g,c.b],i*3)}m.geometry.setAttribute('color',new T.Float32BufferAttribute(col,3));m.material.color.set(0xffffff);m.material.vertexColors=true}else{m.geometry.deleteAttribute('color');m.material.color.copy(from);m.material.vertexColors=false}m.material.needsUpdate=true})}
 rig.setHairAsync=async spec=>{const id=v2HairId(spec);for(const g of groups.values())g.visible=false
  if(id==='navel-wave'||id==='side-half-up'){const g=await group(id);g.visible=true;oldHair.visible=false;if(pins)pins.visible=false;recolor(g,spec);rig.hairVariant=id;rig.metadata.hairVariant=id;return id}
  return rig.setHair(spec)
 }
 rig.metadata.faceVariant='original'
 await rig.setHairAsync(appearance.hair)
}
