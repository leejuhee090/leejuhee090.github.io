// The approved posterior D scalp preserves the original frontal geometry and atlas.
// Keep hair near the neck and side crown fixed to avoid new sleeve/neckline crossings.
export const HEAD_SHAPE_D='posterior-d';
export const HEAD_SHAPE_ORIGINAL='original';
const smooth=(lo,hi,v)=>{const t=Math.max(0,Math.min(1,(v-lo)/(hi-lo)));return t*t*(3-2*t)};
export function posteriorDelta(y,z,hair=false){
 const d=smooth(.015,.200,-z)*(.014*Math.exp(-((y-.055)*(y-.055))/.0625)-.045*Math.exp(-((y-.39)*(y-.39))/.0576));
 // The scalp uses the approved exact D formula. Hair tapers in the posterior crown only.
 return hair?d*smooth(.035,.15,y)*smooth(.10,.17,-z):d;
}
// Use the delta in computed normals, not a complete normal replacement: exact original shading
// is retained outside the modified area, including custom split normals and all UVs.
export function warpPosteriorGeometry(T,g,{hair=false}={}){
 const p=g.attributes.position,n=g.attributes.normal;
 if(!p||!n)return 0;
 const ref=g.clone();ref.computeVertexNormals();const n0=new Float32Array(n.array);
 let changed=0;
 for(let i=0;i<p.count;i++){const z=p.getZ(i),d=posteriorDelta(p.getY(i),z,hair);if(d){p.setZ(i,z+d);if(p.getZ(i)!==z)changed++}}
 if(!changed){ref.dispose();return 0}
 p.needsUpdate=true;g.computeVertexNormals();
 const nr=ref.attributes.normal,nn=g.attributes.normal,v=new T.Vector3();
 for(let i=0;i<nn.count;i++){const dx=nn.getX(i)-nr.getX(i),dy=nn.getY(i)-nr.getY(i),dz=nn.getZ(i)-nr.getZ(i),k=i*3;
  if(dx===0&&dy===0&&dz===0)nn.setXYZ(i,n0[k],n0[k+1],n0[k+2]);
  else{v.set(n0[k]+dx,n0[k+1]+dy,n0[k+2]+dz).normalize();nn.setXYZ(i,v.x,v.y,v.z)}
 }
 nn.needsUpdate=true;ref.dispose();g.computeBoundingBox();g.computeBoundingSphere();return changed;
}
export function fitPosteriorHairGroup(T,group){
 let changed=0;group?.traverse(m=>{if(m.isMesh)changed+=warpPosteriorGeometry(T,m.geometry,{hair:true})});return changed;
}
