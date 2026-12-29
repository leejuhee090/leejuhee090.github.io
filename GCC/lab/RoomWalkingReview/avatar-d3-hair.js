import {v2HairId,deformV2Hair,V2_DEFAULT_HAIR} from '../../v2-hair.js'
// Reversible geometry-only source hair variants; original vertices and material colors retained.
export function installD3HairOptions(T,rig){
 const hair=rig.head.getObjectByName('exact master hair'),pins=rig.head.getObjectByName('exact master pins')
 if(!hair)return
 const records=[];hair.traverse(m=>{if(!m.isMesh)return;const a=m.geometry.attributes.position;const original=m.material;m.material=original.clone();m.material.onBeforeCompile=original.onBeforeCompile;m.material.customProgramCacheKey=original.customProgramCacheKey;records.push({mesh:m,rest:new Float32Array(a.array),normals:new Float32Array(m.geometry.attributes.normal.array),color:m.material.color.clone()})})
 rig.setHair=spec=>{
  const id=v2HairId(spec),hex=/^#[0-9a-f]{6}$/i.test(spec?.color||'')?spec.color:V2_DEFAULT_HAIR,custom=hex.toLowerCase()!==V2_DEFAULT_HAIR
  hair.visible=id!=='bald';if(pins)pins.visible=id!=='bald'&&id!=='short'
  for(const {mesh,rest,normals,color} of records){
   const a=mesh.geometry.attributes.position
   for(let i=0;i<a.count;i++)a.setXYZ(i,...deformV2Hair(rest[i*3],rest[i*3+1],rest[i*3+2],id,mesh.name))
   a.needsUpdate=true;if(id==='original'){mesh.geometry.attributes.normal.array.set(normals);mesh.geometry.attributes.normal.needsUpdate=true}else mesh.geometry.computeVertexNormals();mesh.geometry.computeBoundingBox();mesh.geometry.computeBoundingSphere()
   const ombre=spec?.ombre===true&&/^#[0-9a-f]{6}$/i.test(spec.end||'')
   if(custom||ombre){
    const from=new T.Color(hex),to=new T.Color(ombre?spec.end:hex),arr=new Float32Array(a.count*3),c=new T.Color()
    for(let i=0;i<a.count;i++){const t=ombre?Math.max(0,Math.min(1,(.32-rest[i*3+1])/.50)):0;c.copy(from).lerp(to,t);arr.set([c.r,c.g,c.b],i*3)}
    mesh.geometry.setAttribute('color',new T.Float32BufferAttribute(arr,3));mesh.material.color.set('white');mesh.material.vertexColors=true
   }else{mesh.geometry.deleteAttribute('color');mesh.material.color.copy(color);mesh.material.vertexColors=false}
   mesh.material.needsUpdate=true
  }
  for(const n of ['Combed lock.009','Combed lock.010']){const m=rig.body.getObjectByName(n);if(m&&['bob','short','bald'].includes(id))m.visible=false}
  rig.hairVariant=id
  if(rig.metadata)rig.metadata.hairVariant=id
  return id
 }
 rig.setHair({variant:'original'})
}
