// Selected D-2 native body adapter: true GLB skeleton and original V2 face.
import {readGLB,accessor,loadMaster} from './avatar-d3-native-stock37.js'
import {installD2AppearanceOptions} from './avatar-d2-appearance-options.js?v=gcc283-head'
import {HEAD_SHAPE_D,HEAD_SHAPE_ORIGINAL,warpPosteriorGeometry} from '../../appearance-v2/head-shape.mjs?v=gcc283-head'
import {installD3HairOptions} from './avatar-d3-hair.js'
export const D2_ADAPTER='studio120-d2-articulated.v1'
const S=.23045,ASSET=new URL('./assets/d2-selected-body.glb',import.meta.url),BODY_HASH='67414c9d4933a033475816d7fe756c12c087f2d6ddf4d545c648d709e3e3c871'
const DEG=Math.PI/180
function nodeTransform(T,o,n){if(n.matrix){o.matrix.fromArray(n.matrix);o.matrix.decompose(o.position,o.quaternion,o.scale)}else{if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale)}}
async function bodySource(){const raw=await fetch(ASSET).then(r=>{if(!r.ok)throw Error('Selected D2 body missing');return r.arrayBuffer()});if(globalThis.crypto?.subtle){const d=await crypto.subtle.digest('SHA-256',raw);if([...new Uint8Array(d)].map(b=>b.toString(16).padStart(2,'0')).join('')!==BODY_HASH)throw Error('Selected D2 body checksum mismatch')}return readGLB(raw)}
export async function loadD2SelectedRig(T,snapshot={}, {headShape=HEAD_SHAPE_D}={}){
 if(![HEAD_SHAPE_D,HEAD_SHAPE_ORIGINAL].includes(headShape))throw Error('Unknown D2 head shape')
 const {json,bin}=await bodySource(),source=await loadMaster(T)
 if(json.skins?.length!==1||json.skins[0].joints.length!==20||json.meshes.length!==1)throw Error('D2 skeleton contract changed')
 const avatar=new T.Group(),body=new T.Group(),visual=new T.Group();avatar.add(body);body.add(visual)
 const skin=json.skins[0],names=new Map(),rests=new Map(),jointSet=new Set(skin.joints)
 const nodes=json.nodes.map((n,i)=>{const x=jointSet.has(i)?new T.Bone():new T.Group();x.name=n.name||'';nodeTransform(T,x,n);if(jointSet.has(i)){names.set(n.name,x);rests.set(n.name,x.quaternion.clone())}return x})
 json.nodes.forEach((n,i)=>{for(const c of n.children||[])nodes[i].add(nodes[c])})
 for(const i of json.scenes[json.scene].nodes)visual.add(nodes[i])
 const p=json.meshes[0].primitives[0],g=new T.BufferGeometry()
 for(const [key,out] of Object.entries({POSITION:'position',NORMAL:'normal',JOINTS_0:'skinIndex',WEIGHTS_0:'skinWeight'})){const a=accessor(json,bin,p.attributes[key]);g.setAttribute(out,new T.BufferAttribute(a.arr,a.type))}
 g.setIndex(new T.BufferAttribute(accessor(json,bin,p.indices).arr,1))
 const originalBody=source.items.find(i=>i.name==='Body • continuous')
 const mat=originalBody?.material??new T.MeshStandardMaterial({color:0xf2bda7,roughness:.72})
 const mesh=new T.SkinnedMesh(g,mat);mesh.name='D-2 selected continuous skin';mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true
 nodes[json.nodes.findIndex(n=>n.skin===0)].add(mesh);visual.updateMatrixWorld(true)
 // GLB accessor helper doesn't support MAT4; read the tightly packed inverse bind matrices explicitly.
 const a=json.accessors[skin.inverseBindMatrices],v=json.bufferViews[a.bufferView],arr=new Float32Array(bin,(v.byteOffset||0)+(a.byteOffset||0),20*16)
 const inverses=skin.joints.map((_,i)=>new T.Matrix4().fromArray(arr,16*i))
 const skeleton=new T.Skeleton(skin.joints.map(i=>nodes[i]),inverses);mesh.bind(skeleton,new T.Matrix4())
 g.computeBoundingBox();const floor=-g.boundingBox.max.z;visual.rotation.x=Math.PI/2;visual.scale.setScalar(S);visual.position.y=-floor*S
 const h=new T.Group();h.name='exact V2 head on selected D2';body.add(h);h.position.set(0,(-1.13-floor)*S,0)
 const face=new T.Group(),hair=new T.Group(),pins=new T.Group();face.name='exact master face';hair.name='exact master hair';pins.name='exact master pins';h.add(face,hair,pins)
 for(const item of source.items){if(item.part==='body-outfit')continue;const geo=item.geometry;geo.scale(S,S,S);geo.translate(0,1.13*S,0);const o=new T.Mesh(geo,item.material);o.name=item.name;o.castShadow=true;o.receiveShadow=true;({face,hair,pin:pins})[item.part].add(o)}
 if(headShape===HEAD_SHAPE_D)warpPosteriorGeometry(T,face.getObjectByName('Face • unified').geometry);
 const get=name=>{const bone=names.get(name);if(!bone)throw Error('D2 joint missing '+name);return bone}
 const upperArms=['L','R'].map(x=>get('Upper.'+x)),forearms=['L','R'].map(x=>get('Fore.'+x)),upperLegs=['L','R'].map(x=>get('Thigh.'+x)),lowerLegs=['L','R'].map(x=>get('Shin.'+x)),ankles=['L','R'].map(x=>get('Foot.'+x))
 body.updateMatrixWorld(true);const pos=b=>b.getWorldPosition(new T.Vector3()),leg=pos(upperLegs[0]).distanceTo(pos(lowerLegs[0])),shin=pos(lowerLegs[0]).distanceTo(pos(ankles[0]))
 const metadata={rigContract:'pixelday.avatar-rig.v1',artAdapter:D2_ADAPTER,avatarType:2,avatarRevision:'v2-d2-selected',sourceGeometry:true,referenceFaceLocked:true,headShape,facePigmentHash:source.atlasHash,bodySHA256:BODY_HASH,boneCount:names.size,bodyVertices:g.attributes.position.count,garmentIds:[],unsupportedGarmentIds:[]}
 const rig={avatar,body,head:h,visual,mesh,skeleton,names,rests,nodes,rootBone:get('Pelvis'),upperArms,forearms,upperLegs,lowerLegs,ankles,source,floor,S,metadata,headSource:[0,-1.13,0],motionConfig:{upperLeg:leg,lowerLeg:shin,hipY:pos(upperLegs[0]).y,ankleY:pos(ankles[0]).y,strideDistance:.56}}
 rig.updateHeld=()=>{const point=new T.Vector3();for(const mesh of rig.body.children)if(mesh.userData?.holdAnchor){rig.names.get(mesh.userData.holdAnchor).getWorldPosition(point);rig.body.worldToLocal(point);mesh.position.copy(point);mesh.position.x+=.045;mesh.position.z+=.025}}
 const qx=new T.Quaternion(),qz=new T.Quaternion(),axisX=new T.Vector3(1,0,0),axisZ=new T.Vector3(0,0,1)
 function rotate(name,x=0,z=0){get(name).quaternion.copy(rests.get(name)).multiply(qz.setFromAxisAngle(axisZ,z)).multiply(qx.setFromAxisAngle(axisX,x))}
 rig.poseBinder=pose=>{
  for(const [i,label,sign] of [[0,'L',-1],[1,'R',1]]){
   const l=i===0;rotate('Upper.'+label,l?pose.leftArm:pose.rightArm,-sign*28*DEG);rotate('Fore.'+label,l?pose.leftElbow:pose.rightElbow);rotate('Thigh.'+label,l?pose.leftHip:pose.rightHip);rotate('Shin.'+label,l?pose.leftKnee:pose.rightKnee);rotate('Foot.'+label,l?pose.leftAnkle:pose.rightAnkle)
  }
  body.position.y=pose.bodyY||0;h.rotation.set(pose.headNod||0,pose.headYaw||0,pose.headRoll||0);body.updateMatrixWorld(true);rig.updateHeld()
 }
 rig.setReviewPose=name=>{
  for(const [n,b] of names)b.quaternion.copy(rests.get(n));body.position.y=0;h.rotation.set(0,0,0);
  for(const [i,label,sign] of [[0,'L',-1],[1,'R',1]]){rotate('Upper.'+label,0,sign*({A:0,T:46,raise:96,bend:36}[name]||0)*DEG);rotate('Fore.'+label,0,sign*(name==='bend'?65:0)*DEG)}
  body.updateMatrixWorld(true);rig.updateHeld();return name
 }
 installD3HairOptions(T,rig);await installD2AppearanceOptions(T,rig,snapshot.appearance||{})
 avatar.userData=metadata
 rig.dispose=()=>{const ge=new Set(),ma=new Set(),te=new Set();avatar.traverse(o=>{if(o.geometry)ge.add(o.geometry);for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m){ma.add(m);if(m.map)te.add(m.map)}});for(const x of ge)x.dispose();for(const x of ma)x.dispose();for(const x of te)x.dispose();skeleton.dispose()}
 return rig
}
