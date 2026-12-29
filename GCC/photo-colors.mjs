// All values are decoded sRGB pixels, never invented by segmentation AI.
export const rgbaHex=rgba=>'#'+rgba.slice(0,3).map(n=>n.toString(16).padStart(2,'0')).join('').toUpperCase()
export const rgbaLabel=rgba=>'RGBA('+rgba.join(', ')+')'
export function maskedPositions(mask,w,h,limit=14000){
 const step=Math.max(1,Math.ceil(Math.sqrt(w*h/limit)))
 const find=interior=>{const pts=[];for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step){
  const i=y*w+x;if(!mask[i])continue
  if(interior&&(x<1||y<1||x>=w-1||y>=h-1||!mask[i-1]||!mask[i+1]||!mask[i-w]||!mask[i+w]))continue
  pts.push([x,y])
 }return pts}
 const pts=find(true);return pts.length>=8?pts:find(false)
}
const distance=(a,b)=>2*(a[0]-b[0])**2+3*(a[1]-b[1])**2+(a[2]-b[2])**2
export function pixelPalette(samples,limit=6){
 const pixels=samples.filter(p=>p&&p[3]>=128)
 if(!pixels.length)return []
 // Use only near-opaque interior where available; avoid premultiplied translucent edges.
 const opaque=pixels.filter(p=>p[3]>=245),pts=opaque.length>=Math.max(8,pixels.length*.3)?opaque:pixels
 let remaining=pts.slice(),result=[]
 while(remaining.length>=Math.max(1,pts.length*.025)&&result.length<limit){
  const bins=new Map()
  for(const p of remaining){const key=(p[0]>>4)*256+(p[1]>>4)*16+(p[2]>>4),b=bins.get(key)||[];b.push(p);bins.set(key,b)}
  const seed=[...bins.values()].sort((a,b)=>b.length-a.length)[0]
  const mean=seed[0].map((_,k)=>seed.reduce((a,p)=>a+p[k],0)/seed.length)
  const region=remaining.filter(p=>distance(p,mean)<=1300)
  const sorted=[0,1,2,3].map(k=>region.map(p=>p[k]).sort((a,b)=>a-b)),median=sorted.map(a=>a[a.length>>1])
  // Choose an observed pixel nearest the robust median (RGBA remains an actual pixel).
  let best=region[0],bestD=Infinity;for(const p of region){const d=distance(p,median)+(p[3]-median[3])**2;if(d<bestD){best=p;bestD=d}}
  result.push({rgba:best.slice(0,4),rgb:best.slice(0,3),coverage:region.length/pts.length})
  remaining=remaining.filter(p=>distance(p,mean)>1300)
 }
 return result.sort((a,b)=>b.coverage-a.coverage)
}
export function makeNativeSampler(image){
 const width=image.naturalWidth||image.width,height=image.naturalHeight||image.height
 const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true,colorSpace:'srgb'}),size=256
 function pixels(points){
  const groups=new Map(),output=Array(points.length)
  points.forEach(([x,y],i)=>{x=Math.max(0,Math.min(width-1,Math.floor(x)));y=Math.max(0,Math.min(height-1,Math.floor(y)));const tx=Math.floor(x/size)*size,ty=Math.floor(y/size)*size,key=tx+','+ty;const list=groups.get(key)||{tx,ty,entries:[]};list.entries.push([x-tx,y-ty,i]);groups.set(key,list)})
  for(const {tx,ty,entries} of groups.values()){
   c.width=Math.min(size,width-tx);c.height=Math.min(size,height-ty);g.imageSmoothingEnabled=false;g.drawImage(image,tx,ty,c.width,c.height,0,0,c.width,c.height);const d=g.getImageData(0,0,c.width,c.height).data
   for(const [x,y,i] of entries){const k=(y*c.width+x)*4;output[i]=Array.from(d.subarray(k,k+4))}
  }
  return output
 }
 const full={x:0,y:0,w:width,h:height}
 const mapped=(x,y,w,h,rect)=>[rect.x+(x+.5)*rect.w/w,rect.y+(y+.5)*rect.h/h]
 return {full,at:(x,y,w,h,rect=full)=>pixels([mapped(x,y,w,h,rect)])[0],
 palette:(mask,w,h,rect=full)=>pixelPalette(pixels(maskedPositions(mask,w,h).map(([x,y])=>mapped(x,y,w,h,rect)))),
 pointPalette:(mask,x,y,w,h,rect=full)=>{
  const radius=Math.max(4,Math.min(16,Math.round(Math.min(w,h)*.025))),pts=[]
  for(let iy=Math.max(0,y-radius);iy<=Math.min(h-1,y+radius);iy++)for(let ix=Math.max(0,x-radius);ix<=Math.min(w-1,x+radius);ix++){
   if(mask[iy*w+ix]&&(ix-x)**2+(iy-y)**2<=radius**2)pts.push(mapped(ix,iy,w,h,rect))
  }
  return pixelPalette(pixels(pts),5)
 }}

}
// Animated WebP/GIF must not advance between recognition, sampling and preview.
export async function decodeStillPhoto(file){
 if(globalThis.createImageBitmap){
  try{ return await createImageBitmap(file,{imageOrientation:'from-image',colorSpaceConversion:'default'}) }catch{}
 }
 const url=URL.createObjectURL(file)
 try{
  const im=new Image();im.src=url;await im.decode()
  if(im.naturalWidth*im.naturalHeight>20000000)throw Error('Photo too large for native fallback')
  const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight
  c.getContext('2d',{colorSpace:'srgb'}).drawImage(im,0,0)
  return c
 }finally{URL.revokeObjectURL(url)}
}
