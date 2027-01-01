// Private selected body adapter, actual registered item objects, no change to profile.
import {loadD2SelectedRig,D2_ADAPTER} from './avatar-d2-selected.js?v=gcc283-head'
import {buildD2Garment,prepareD2HemMotion,applyD2HemMotion} from './avatar-d2-clothing.js'
export async function createD2WardrobeRig(T,snapshot,artwork,options={}){
 const rig=await loadD2SelectedRig(T,snapshot,options)
 const baseMotion={...rig.motionConfig};let parts=[],soleSets=[];const tmp=new T.Vector3()
 const dispose=rows=>{const g=new Set(),m=new Set();for(const row of rows)for(const o of row.meshes||[]){o.removeFromParent();if(o.geometry)g.add(o.geometry);for(const a of Array.isArray(o.material)?o.material:[o.material])if(a)m.add(a)}for(const o of g)o.dispose();for(const o of m)o.dispose()}
 rig.setSourceOutfit=look=>{
  const next=[],issues=[]
  try{for(const [slot,item] of Object.entries(look||{})){if(!item)continue;try{const fit=buildD2Garment(T,rig,item);const longHem=prepareD2HemMotion(T,fit.meshes,item.cat);next.push({...fit,id:item.id,slot,longHem})}catch(e){issues.push({id:item.id,error:e.message})}}
   if(issues.length)throw Error('D2 garments not yet verified: '+issues.map(x=>x.id+' '+x.error).join(', '))
  }catch(e){dispose(next);throw e}
  dispose(parts);parts=next
  rig.setReviewPose('A');rig.avatar.updateMatrixWorld(true)
  // Ground support is based on actual skin and shoe mesh extents, not arbitrary old floor offset.
  let minY=0
  for(const p of parts.filter(x=>x.slot==='shoes'))for(const m of p.meshes){m.computeBoundingBox?.();const b=new T.Box3().setFromObject(m,true);minY=Math.min(minY,b.min.y)}
  const lift=-minY;rig.floorLift=lift;rig.motionConfig={...baseMotion,hipY:baseMotion.hipY+lift,ankleY:baseMotion.ankleY+lift,strideDistance:parts.some(x=>x.longHem)?.32:baseMotion.strideDistance}
  // Precompute actual rest sole vertices for each side. This is not a synthetic ankle-only offset.
  soleSets=[rig.mesh,...parts.filter(x=>x.slot==='shoes').flatMap(x=>x.meshes)].map(mesh=>{const p=mesh.geometry.attributes.position,side=[[],[]];let yMin=[Infinity,Infinity];for(let i=0;i<p.count;i++){const k=p.getX(i)<0?0:1,y=-p.getZ(i);if(y<-4.5){side[k].push(i);yMin[k]=Math.min(yMin[k],y)}}const full=side.map((ids,k)=>ids.filter(i=>-p.getZ(i)<yMin[k]+.33)),sample=full.map(ids=>ids.filter((_,i)=>i%Math.max(1,Math.floor(ids.length/72))===0));return {mesh,full,sample}})
  rig.metadata={...rig.metadata,garmentIds:parts.map(x=>x.id),unsupportedGarmentIds:[],clothMeshCount:parts.reduce((n,x)=>n+x.meshes.length,0),selectedSlots:parts.map(x=>x.slot),actualNativeD2:true,source:'Selected D2 GLB skin skeleton + registered source garment meshes',floorLift:lift,previewFit:true}
  rig.avatar.userData=rig.metadata;return rig.metadata
 }
 rig.soleOffsets=(sample=false)=>{
  rig.avatar.updateMatrixWorld(true);rig.skeleton.update();const out=[Infinity,Infinity]
  for(const x of soleSets)for(let side=0;side<2;side++)for(const i of (sample?x.sample:x.full)[side]){x.mesh.getVertexPosition(i,tmp);x.mesh.localToWorld(tmp);out[side]=Math.min(out[side],tmp.y-rig.avatar.position.y)}
  return out
 }
 const oldPose=rig.poseBinder;rig.poseBinder=pose=>{
  oldPose(pose);for(const part of parts)applyD2HemMotion(part.meshes,pose);rig.body.position.y+=(rig.floorLift||0);rig.body.updateMatrixWorld(true)
  // Real sole support adjustment, bounded by the actual stance feet. Never use hidden geometry deletion.
  const stance=[pose.leftFoot?.stance,pose.rightFoot?.stance],low=rig.soleOffsets(true).filter((_,k)=>stance[k]===true)
  if(low.length){const value=Math.min(...low);if(Number.isFinite(value)&&Math.abs(value)<.16){rig.body.position.y-=value;rig.body.updateMatrixWorld(true)}}
 }
 rig.setSourceOutfit(artwork.look)
 return rig
}
