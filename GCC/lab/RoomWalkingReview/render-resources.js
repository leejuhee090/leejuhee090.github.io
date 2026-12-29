// Renderer-only lifetime and static batching helpers. No avatar design/network dependency.
export function collectResources(root){
 const resources=new Set(),instances=new Set()
 if(!root?.traverse)return {resources,instances}
 const material=m=>{
  if(!m||resources.has(m))return
  resources.add(m)
  for(const v of Object.values(m))if(v?.isTexture)resources.add(v)
  if(m.uniforms)for(const u of Object.values(m.uniforms)){
   const v=u?.value
   if(v?.isTexture)resources.add(v)
   else if(Array.isArray(v))for(const t of v)if(t?.isTexture)resources.add(t)
  }
 }
 root.traverse(o=>{
  if(o.geometry)resources.add(o.geometry)
  if(o.isInstancedMesh)instances.add(o)
  if(Array.isArray(o.material))o.material.forEach(material);else material(o.material)
 })
 return {resources,instances}
}
// Must be called after the retired root is detached and any replacement is in
// the scene. Shared resources in the scene/cache are never disposed.
export function releaseDetached(root,scene,pinned=new Set(),ownerDispose=null){
 const retired=collectResources(root),active=collectResources(scene)
 const keep=new Set([...pinned,...active.resources])
 const stats={geometries:0,materials:0,textures:0,instances:0,shared:0,ownerDisposal:false}
 const shared=[...retired.resources].filter(r=>keep.has(r));stats.shared=shared.length
 // An adapter's explicit dispose owns its resources only when none are
 // shared; otherwise prefer reference-safe generic release.
 if(typeof ownerDispose==='function'&&!shared.length){
  ownerDispose();stats.ownerDisposal=true;return stats
 }
 for(const instance of retired.instances)if(!active.instances.has(instance)){
  instance.dispose?.();stats.instances++
 }
 for(const res of retired.resources)if(!keep.has(res)&&typeof res.dispose==='function'){
  res.dispose()
  if(res.isTexture)stats.textures++
  else if(res.isMaterial)stats.materials++
  else if(res.isBufferGeometry)stats.geometries++
 }
 return stats
}
// Reuse identical opaque static render primitives within the room only.
// Batching retains each original world transform, material, geometry, flags,
// and triangle count. Avatar pivots/remote movement are never batched.
export function batchRoomMeshes(T,room){
 const groups=new Map(),inv=new T.Matrix4(),matrix=new T.Matrix4()
 room.updateMatrixWorld(true);inv.copy(room.matrixWorld).invert()
 room.traverse(mesh=>{
  if(!mesh.isMesh||mesh.isInstancedMesh||mesh.isSkinnedMesh||!mesh.visible||
    !mesh.geometry||!mesh.material||Array.isArray(mesh.material)||mesh.material.transparent||
    mesh.morphTargetInfluences?.length||mesh.matrixWorld.determinant()<0)return
  // Do not flatten a mesh hidden by an invisible ancestor.
  for(let p=mesh.parent;p&&p!==room;p=p.parent)if(!p.visible)return
  const key=[mesh.geometry.uuid,mesh.material.uuid,+mesh.castShadow,+mesh.receiveShadow,mesh.renderOrder,mesh.layers.mask].join('|')
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(mesh)
 })
 let batches=0,mergedMeshes=0,savedDraws=0
 for(const list of groups.values()){
  if(list.length<2)continue
  const source=list[0],batch=new T.InstancedMesh(source.geometry,source.material,list.length)
  batch.name='static room batch';batch.castShadow=source.castShadow;batch.receiveShadow=source.receiveShadow
  batch.renderOrder=source.renderOrder;batch.layers.mask=source.layers.mask
  list.forEach((mesh,i)=>{matrix.multiplyMatrices(inv,mesh.matrixWorld);batch.setMatrixAt(i,matrix)})
  batch.instanceMatrix.needsUpdate=true;batch.computeBoundingBox();batch.computeBoundingSphere()
  list.forEach(mesh=>mesh.removeFromParent());room.add(batch)
  batches++;mergedMeshes+=list.length;savedDraws+=list.length-1
 }
 return {batches,mergedMeshes,savedDraws}
}
