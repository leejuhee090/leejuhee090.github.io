import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from './vendor/three.module.min.js'
import {collectResources,releaseDetached,batchRoomMeshes} from './render-resources.js'
const group=()=>new T.Group()
const probe=(obj)=>{let n=0;obj.addEventListener('dispose',()=>n++);return()=>n}
test('unique retired geometry/material/texture disposed once; active shared and pooled stay alive',()=>{
 const scene=group(),old=group(),fresh=group(),texture=new T.Texture(),shared=new T.MeshStandardMaterial({map:texture}),
   oldGeo=new T.BoxGeometry(),newGeo=new T.BoxGeometry(),pinnedGeo=new T.CircleGeometry(),
   privateTexture=new T.Texture(),privateMat=new T.MeshBasicMaterial({map:privateTexture}),privateGeo=new T.SphereGeometry(1,8,8)
 old.add(new T.Mesh(oldGeo,shared),new T.Mesh(pinnedGeo,shared),new T.Mesh(privateGeo,privateMat),new T.Mesh(privateGeo,privateMat))
 fresh.add(new T.Mesh(newGeo,shared))
 const disposals=[oldGeo,pinnedGeo,shared,texture,privateGeo,privateMat,privateTexture].map(probe)
 scene.add(old,fresh);scene.remove(old)
 const r=releaseDetached(old,scene,new Set([pinnedGeo]))
 assert.deepEqual(disposals.map(fn=>fn()),[1,0,0,0,1,1,1])
 assert.deepEqual([r.geometries,r.materials,r.textures],[2,1,1])
})
test('owner dispose called once when resource exclusive; shared protects from unsafe owner callback',()=>{
 const scene=group(),a=group(),b=group(),g=new T.BoxGeometry(),m=new T.MeshBasicMaterial()
 a.add(new T.Mesh(g,m));let calls=0
 const owner=()=>calls++
 assert(releaseDetached(a,scene,new Set(),owner).ownerDisposal);assert.equal(calls,1)
 b.add(new T.Mesh(g,m));scene.add(b)
 assert.equal(releaseDetached(a,scene,new Set(),owner).ownerDisposal,false);assert.equal(calls,1)
})
test('static instance batching preserves transforms, triangles and flags; transparent/other material remain separate',()=>{
 const room=group(),parent=group();room.position.set(1,0,2);parent.position.set(2,1,-1);parent.scale.set(1.3,1.3,1.3);room.add(parent)
 const g=new T.BoxGeometry(),m=new T.MeshStandardMaterial(),transparent=new T.MeshStandardMaterial({transparent:true})
 const list=[new T.Mesh(g,m),new T.Mesh(g,m),new T.Mesh(g,m)];list.forEach((o,i)=>{o.position.set(i*.7,.2,i);o.rotation.y=i*.2;o.castShadow=o.receiveShadow=true;parent.add(o)})
 parent.add(new T.Mesh(g,transparent),new T.Mesh(g,transparent));room.updateMatrixWorld(true)
 const expected=list.map(o=>o.matrixWorld.clone())
 const r=batchRoomMeshes(T,room);assert.equal(r.batches,1);assert.equal(r.savedDraws,2)
 const batch=room.children.find(o=>o.isInstancedMesh);assert(batch?.castShadow&&batch.receiveShadow&&batch.count===3)
 room.updateMatrixWorld(true)
 for(let i=0;i<3;i++){const matrix=new T.Matrix4();batch.getMatrixAt(i,matrix);matrix.premultiply(batch.matrixWorld);for(let k=0;k<16;k++)assert(Math.abs(matrix.elements[k]-expected[i].elements[k])<1e-6)}
 assert.equal(parent.children.filter(o=>o.material===transparent).length,2)
 assert.equal(batch.geometry.index.count*batch.count,g.index.count*list.length)
})
test('retired instance buffers disposed but cached geometry and material preserved',()=>{
 const scene=group(),old=group(),g=new T.BoxGeometry(),m=new T.MeshBasicMaterial()
 const i=new T.InstancedMesh(g,m,2);old.add(i);scene.add(old);scene.remove(old)
 const d=[i,g,m].map(probe),r=releaseDetached(old,scene,new Set([g,m]))
 assert.deepEqual(d.map(f=>f()),[1,0,0]);assert.equal(r.instances,1)
 assert(collectResources(old).resources.has(g))
})
