/* Local OpenCV foreground extraction. No network inference or image upload. */
let engine;
function cvReady(){
 if(engine)return engine
 engine=(async()=>{
  importScripts('./assets/opencv-4.12.0.js')
  const m=self.cv
  if(!m?.Mat&&typeof m?.then==='function')await new Promise(resolve=>m.then(()=>resolve()))
  if(!m?.Mat)throw Error('OpenCV runtime not ready')
  if(typeof m.grabCut!=='function')throw Error('GrabCut unavailable')
  return {cv:m}
 })()
 return engine
}
// Use color clustering only inside the explicit foreground mask; no learned model.
function palette(rgba,mask,w,h){
 const pts=[],step=Math.max(1,Math.floor(Math.sqrt(w*h/12000)))
 for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step){let i=y*w+x,j=i*4;if(mask[i]&&rgba[j+3]>127)pts.push([rgba[j],rgba[j+1],rgba[j+2],x,y])}
 if(!pts.length)return []
 // Deterministic farthest-point initialization, 6 clusters, fixed iterations.
 const dist=(a,b)=>2*(a[0]-b[0])**2+3*(a[1]-b[1])**2+(a[2]-b[2])**2
 const means=[pts[Math.floor(pts.length/2)].slice(0,3)]
 while(means.length<6){let far=-1,chosen;for(const p of pts){let q=Math.min(...means.map(m=>dist(p,m)));if(q>far){far=q;chosen=p}}if(far<120||!chosen)break;means.push(chosen.slice(0,3))}
 let bins
 for(let it=0;it<8;it++){
  bins=means.map(()=>({n:0,s:[0,0,0],x:0,y:0}))
  for(const p of pts){let j=0,best=Infinity;for(let i=0;i<means.length;i++){const q=dist(p,means[i]);if(q<best){best=q;j=i}}const b=bins[j];b.n++;for(let k=0;k<3;k++)b.s[k]+=p[k];b.x+=p[3];b.y+=p[4]}
  means.forEach((m,j)=>{if(bins[j].n)for(let k=0;k<3;k++)m[k]=bins[j].s[k]/bins[j].n})
 }
 return bins.map((b,i)=>({rgb:means[i].map(Math.round),coverage:b.n/pts.length,x:b.n?b.x/b.n/w:0,y:b.n?b.y/b.n/h:0})).filter(b=>b.coverage>=.025).sort((a,b)=>b.coverage-a.coverage)
}
self.onmessage=async({data})=>{
 const {id,width:w,height:h,rgba,rect}=data
 const t=performance.now();let rgb,src,mask,bgd,fgd
 try{
  const {cv}=await cvReady()
  src=cv.matFromImageData(new ImageData(new Uint8ClampedArray(rgba),w,h));rgb=new cv.Mat();cv.cvtColor(src,rgb,cv.COLOR_RGBA2RGB)
  mask=new cv.Mat();bgd=new cv.Mat();fgd=new cv.Mat()
  let x=Math.max(1,Math.min(w-3,Math.floor(rect.x))),y=Math.max(1,Math.min(h-3,Math.floor(rect.y))),rw=Math.max(2,Math.min(w-x-1,Math.round(rect.w))),rh=Math.max(2,Math.min(h-y-1,Math.round(rect.h)))
  cv.grabCut(rgb,mask,new cv.Rect(x,y,rw,rh),bgd,fgd,3,cv.GC_INIT_WITH_RECT)
  const out=new Uint8Array(w*h);let count=0
  for(let i=0;i<out.length;i++){out[i]=(mask.data[i]===cv.GC_FGD||mask.data[i]===cv.GC_PR_FGD)&&rgba[4*i+3]>127?1:0;count+=out[i]}
  if(count<12)throw Error('Foreground too small')
  const swatches=palette(rgba,out,w,h)
  self.postMessage({id,ok:true,mask:out,palette:swatches,pixels:count,elapsed:Math.round(performance.now()-t),engine:'opencv-grabcut-4.12.0'},[out.buffer])
 }catch(e){self.postMessage({id,ok:false,error:String(e?.message||e)})}
 finally{for(const m of [src,rgb,mask,bgd,fgd])try{m?.delete()}catch{}}
}
