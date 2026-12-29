// Canonical V2 body and sleeve projection share a 550×875 camera.
// The body is read for geometry only. No skin RGB is copied into clothing.
export const ARM_FRAME=Object.freeze({start:470,innerEnd:603,outerEnd:615,leftEdge:205,rightEdge:345})
const clamp=n=>Math.max(0,Math.min(255,Math.round(n)))
const luma=(r,g,b)=>.2126*r+.7152*g+.0722*b
export const sleeveForStyle=style=>['tie-knit-outer','puff-knit-outer','basic-tee'].includes(style)?'short':style==='puffer-vest'?'none':'long'
export function sleeveCoverage(data,body,w,h,{outer=false}={}){
 let required=0,uncovered=0
 const {start,innerEnd,outerEnd,leftEdge,rightEdge}=ARM_FRAME,end=outer?outerEnd:innerEnd
 for(let y=start;y<Math.min(end,h);y++)for(let x=0;x<w;x++)if((x<leftEdge||x>rightEdge)&&body[(y*w+x)*4+3]>=200){
  required++;if(data[(y*w+x)*4+3]<245)uncovered++
 }
 return {required,uncovered,coverage:required?(required-uncovered)/required:1}
}
function span(data,w,y,lo,hi,threshold=200){
 let a=hi,b=lo-1;for(let x=lo;x<hi;x++)if(data[(y*w+x)*4+3]>=threshold){a=Math.min(a,x);b=Math.max(b,x)}
 return b>=a?[a,b]:null
}
const midpoint=q=>(q[0]+q[1])/2
// Extend the existing garment's own sleeve rows along the measured arm axis.
// Keep the cuff texture and sleeve character; the authored long sleeve reference
// is a fallback for designs that have no source long-sleeve rows at all.
export function completeSleeveCoverage(data,body,reference,w,h,base,{outer=false}={}){
 const before=sleeveCoverage(data,body,w,h,{outer})
 if(!before.uncovered)return {before,after:before,added:0}
 const original=data.slice(),{start,innerEnd,outerEnd,leftEdge,rightEdge}=ARM_FRAME,end=Math.min(h,outer?outerEnd:innerEnd)
 const pivot=505,refLevels=[]
 for(let y=start;y<end;y++)for(let x=0;x<w;x++)if(x<leftEdge||x>rightEdge){const i=(y*w+x)*4;if(reference[i+3]>=245)refLevels.push(luma(reference[i],reference[i+1],reference[i+2]))}
 refLevels.sort((a,b)=>a-b);const neutral=refLevels[Math.floor(refLevels.length/2)]||128
 let added=0
 for(const [lo,hi] of [[0,leftEdge],[rightEdge+1,w]]){
  let gap=false,gapCount=0,last=-1
  for(let y=start;y<end;y++){
   const arm=span(body,w,y,lo,hi),sl=span(original,w,y,lo,hi,200)
   if(arm&&sl&&sl[1]-sl[0]>=5&&sl[1]>=arm[0]&&sl[0]<=arm[1])last=y
   if(arm)for(let x=arm[0];x<=arm[1];x++)if(body[(y*w+x)*4+3]>=200&&original[(y*w+x)*4+3]<245){gap=true;gapCount++}
  }
  if(!gap)continue
  const canStretch=last>=pivot+5&&gapCount>=25
  for(let y=start;y<end;y++){
   const arm=span(body,w,y,lo,hi);if(!arm)continue
   let gaps=false;for(let x=arm[0];x<=arm[1];x++)if(body[(y*w+x)*4+3]>=200&&original[(y*w+x)*4+3]<245)gaps=true
   // Smooth source stretch begins above the problematic wrist. Existing
   // shoulder rows stay unchanged; the target ends before the hand.
   const sy=canStretch&&y>=pivot?Math.round(pivot+(y-pivot)*(last-pivot)/Math.max(1,end-1-pivot)):y
   const srcArm=span(body,w,sy,lo,hi),srcSolid=span(original,w,sy,lo,hi,245),srcEdge=span(original,w,sy,lo,hi,32)
   if(canStretch&&srcSolid&&srcEdge&&srcArm&&(y>=pivot||gaps)){
    const dx=midpoint(arm)-midpoint(srcArm)
    const dstL=Math.max(lo,Math.min(Math.round(srcEdge[0]+dx),arm[0]-2)),dstR=Math.min(hi-1,Math.max(Math.round(srcEdge[1]+dx),arm[1]+2))
    for(let x=dstL;x<=dstR;x++){
     const i=(y*w+x)*4,u=(x-dstL)/Math.max(1,dstR-dstL),sx=Math.round(srcEdge[0]+u*(srcEdge[1]-srcEdge[0])),j=(sy*w+sx)*4,need=body[i+3]>=200
     let source=j;if(need&&original[j+3]<245){let solid=Math.min(srcSolid[1],Math.max(srcSolid[0],sx));source=(sy*w+solid)*4
       if(original[source+3]<245){solid=Math.round(midpoint(srcSolid));source=(sy*w+solid)*4}}
     if(need||original[j+3]>data[i+3]||y>=pivot&&original[j+3]>=245){
      if(need&&original[source+3]<245){for(let k=0;k<3;k++)data[i+k]=base[k]}
      else for(let k=0;k<3;k++)data[i+k]=original[source+k]
      const alpha=need?255:original[source+3];if(alpha>=data[i+3]||need)data[i+3]=alpha
      if(original[i+3]<245&&data[i+3]>=245)added++
     }
    }
   }
   // Any still uncovered arm pixel (e.g. a short pattern chosen as long)
   // uses authored fabric geometry/shading, never the body RGB.
   for(let x=lo;x<hi;x++){
    const i=(y*w+x)*4,need=body[i+3]>=200&&data[i+3]<245
    if(!need)continue
    const shade=reference[i+3]>32?Math.max(.72,Math.min(1.22,luma(reference[i],reference[i+1],reference[i+2])/neutral)):1
    for(let k=0;k<3;k++)data[i+k]=clamp(base[k]*shade)
    data[i+3]=255;added++
   }
  }
 }
 return {before,after:sleeveCoverage(data,body,w,h,{outer}),added}
}
