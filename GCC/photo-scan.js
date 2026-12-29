let worker,sequence=0
const pending=new Map
function getWorker(){
 if(worker)return worker
 worker=new Worker(new URL('./photo-scan-worker.js?v=53',import.meta.url))
 worker.onmessage=e=>{const p=pending.get(e.data.id);if(!p)return;clearTimeout(p.timer);pending.delete(e.data.id);p.resolve(e.data)}
 worker.onerror=e=>{for(const p of pending.values()){clearTimeout(p.timer);p.resolve({ok:false,error:e.message||'Scan worker error'})}pending.clear();worker?.terminate();worker=null}
 return worker
}
export function scanGarment(photo,rect){
 const id=++sequence,w=photo.width,h=photo.height,rgba=new Uint8ClampedArray(photo.data)
 return new Promise(resolve=>{
  const timer=setTimeout(()=>{pending.delete(id);worker?.terminate();worker=null;resolve({ok:false,error:'Scan timed out'})},25000)
  pending.set(id,{resolve,timer})
  try{getWorker().postMessage({id,width:w,height:h,rgba,rect},[rgba.buffer])}catch(e){clearTimeout(timer);pending.delete(id);resolve({ok:false,error:e.message})}
 })
}
// Median of the homogeneous neighborhood around the point, not a single glint.
export function sampledSwatch(photo,x,y){
 const w=photo.width,h=photo.height,d=photo.data,c=(y*w+x)*4,seed=[d[c],d[c+1],d[c+2]],rows=[]
 const rad=Math.max(2,Math.min(5,Math.round(Math.max(w,h)/120)))
 for(let yy=Math.max(0,y-rad);yy<=Math.min(h-1,y+rad);yy++)for(let xx=Math.max(0,x-rad);xx<=Math.min(w-1,x+rad);xx++){
  const i=(yy*w+xx)*4;if(d[i+3]<128)continue;const p=[d[i],d[i+1],d[i+2]]
  if(Math.max(...p.map((q,j)=>Math.abs(q-seed[j])))<=45)rows.push(p)
 }
 return [0,1,2].map(j=>{const q=rows.map(v=>v[j]).sort((a,b)=>a-b);return q[Math.floor(q.length/2)]??seed[j]})
}
