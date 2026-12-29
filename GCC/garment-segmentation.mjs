// Replaceable garment segmentation provider. Its result is only a pixel mask;
// the photo color path always stays local and independent of the provider.
export const GARMENT_SEGMENTATION_PROVIDER='mediapipe-magictouch-v1-device'
export function createGarmentSegmenter({segment}){
 if(typeof segment!=='function')throw Error('Missing local garment segmenter')
 return async function(photo,x,y){
  const w=photo.width,h=photo.height
  const mask=await segment(photo,x,y)
  if(!(mask instanceof Uint8Array)||mask.length!==w*h||!mask[y*w+x])return null
  const count=mask.reduce((n,v)=>n+(v?1:0),0)
  if(count<12||count>mask.length*.94)return null
  return {provider:GARMENT_SEGMENTATION_PROVIDER,mask,count}
 }
}
export function refinePersonClothing(objectMask,classes,w,h,x,y,mode='auto',includeAccessories=false){
 if(!classes||classes.length!==w*h||!objectMask||objectMask.length!==classes.length)return {mask:mode==='wearing'?null:objectMask,person:false,removed:0}
 const counts=new Uint32Array(6);for(const c of classes)if(c<6)counts[c]++
 const n=w*h,allowed=includeAccessories==='accessory-only'?[5]:includeAccessories?[4,5]:[4]
 // Flat-lay products must not be mistaken for a worn garment. In automatic mode
 // require human-part evidence plus a meaningful clothing region.
 const human=(counts[3]>n*.002&&(counts[1]+counts[2])>n*.004)||counts[2]>n*.025&&counts[1]>n*.004||counts[2]>n*.07&&(counts[4]+counts[5])>n*.015
 const person=mode==='wearing'||human
 if(!person)return {mask:objectMask,person:false,removed:0}
 let removed=0;const selected=new Uint8Array(n)
 for(let i=0;i<n;i++)if(objectMask[i]){
  if(allowed.includes(classes[i]))selected[i]=1
  else removed++
 }
 // Use the selected garment only; do not join other garments on the person.
 let seed=y*w+x
 if(!selected[seed]){
  let best=Infinity,found=-1
  for(let iy=Math.max(0,y-8);iy<=Math.min(h-1,y+8);iy++)for(let ix=Math.max(0,x-8);ix<=Math.min(w-1,x+8);ix++){
   const d=(ix-x)**2+(iy-y)**2,i=iy*w+ix
   if(selected[i]&&d<best){best=d;found=i}
  }
  if(found<0)return {mask:null,person:true,removed}
  seed=found
 }
 const out=new Uint8Array(n),queue=new Int32Array(n);let front=0,end=1;queue[0]=seed;out[seed]=1
 const visit=i=>{if(selected[i]&&!out[i]){out[i]=1;queue[end++]=i}}
 while(front<end){const i=queue[front++],col=i%w;if(col)visit(i-1);if(col<w-1)visit(i+1);if(i>=w)visit(i-w);if(i+w<n)visit(i+w)}
 return {mask:end>=12?out:null,person:true,removed,clothesPixels:end}
}
