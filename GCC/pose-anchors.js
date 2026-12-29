// Optional, on-device photo geometry estimation. No photo is uploaded.
// Model/runtime must be installed as local assets; never download during inference from third party.
let modelJob;
const local=(f)=>new URL('./assets/'+f,import.meta.url);
async function unpack(x){const b=Uint8Array.from(atob(x),c=>c.charCodeAt(0));return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())}
async function model(){
 return modelJob??=(async()=>{
 const [sdkRes,modelRes]=await Promise.all([fetch(local('segmenter.json')),fetch(local('pose-landmarker-lite.task'))]);
 if(!sdkRes.ok||!modelRes.ok)throw Error('Local posture model unavailable');
 const sdk=await sdkRes.json(),[module,loader,wasm,buffer]=await Promise.all([unpack(sdk.sdk),unpack(sdk.loader),unpack(sdk.wasm),modelRes.arrayBuffer()]);
 const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',buffer))].map(n=>n.toString(16).padStart(2,'0')).join('');if(hash!=='59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a')throw Error('Local pose model checksum mismatch');
 const url=(b,type)=>URL.createObjectURL(new Blob([b],{type}));
 const urls=[url(module,'text/javascript'),url(loader,'text/javascript'),url(wasm,'application/wasm')];
 try{const api=await import(urls[0]);if(!api.PoseLandmarker)throw Error('Pose model not in local SDK');
 return await api.PoseLandmarker.createFromOptions({wasmLoaderPath:urls[1],wasmBinaryPath:urls[2]},{baseOptions:{modelAssetBuffer:new Uint8Array(buffer),delegate:'CPU'},runningMode:'IMAGE',numPoses:1,minPoseDetectionConfidence:.5,minPosePresenceConfidence:.5})
 }finally{urls.forEach(URL.revokeObjectURL)}
 })().catch(err=>{modelJob=null;throw err});
}
export async function estimatePoseAnchors(image){
 const p=await model(),r=p.detect(image),row=r?.landmarks?.[0];
 if(!row)return null;
 const w=image.width,h=image.height,f=i=>({x:row[i].x*w,y:row[i].y*h,visibility:row[i].visibility??0});
 const L=f(11),R=f(12),lh=f(23),rh=f(24);
 let [left,right]=L.x<=R.x?[L,R]:[R,L];
 if(Math.min(left.visibility,right.visibility)<.6||Math.min(lh.visibility,rh.visibility)<.35)return null;
 const dx=right.x-left.x,dy=right.y-left.y,width=Math.hypot(dx,dy);
 if(width<w*.13||width>w*.9)return null;
 const center={x:(left.x+right.x)/2,y:(left.y+right.y)/2},hip={x:(lh.x+rh.x)/2,y:(lh.y+rh.y)/2};
 const u={x:dx/width,y:dy/width},v={x:-u.y,y:u.x};if((hip.x-center.x)*v.x+(hip.y-center.y)*v.y<0){v.x=-v.x;v.y=-v.y}
 const torso=((hip.x-center.x)*v.x+(hip.y-center.y)*v.y)/width;
 if(torso<.25||torso>2.2)return null;
 const arms=[[L,f(13),f(15)],[R,f(14),f(16)]].sort((a,b)=>a[0].x-b[0].x).map(([shoulder,elbow,wrist])=>({shoulder,elbow,wrist,confidence:Math.min(shoulder.visibility,elbow.visibility,wrist.visibility)}));
 return {schema:1,source:'local-pose-lite',left,right,center,hip,u,v,width,torso,angle:Math.atan2(dy,dx)*180/Math.PI,confidence:Math.min(left.visibility,right.visibility),arms};
}
// Use shoulder-normalized coordinates, not the image's top edge or raised sleeve.
export function normalizeAnchorPoint(anchors,point){
 if(!anchors?.width||!point)return null;
 const dx=point.x-anchors.center.x,dy=point.y-anchors.center.y;
 return {u:(dx*anchors.u.x+dy*anchors.u.y)/anchors.width,v:(dx*anchors.v.x+dy*anchors.v.y)/anchors.width};
}

export function manualPoseAnchors(points,w,h){
 if(!Array.isArray(points)||points.length!==3||points.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.x>w||p.y<0||p.y>h))return null;
 let [a,b,hip]=points;const [left,right]=a.x<=b.x?[a,b]:[b,a],dx=right.x-left.x,dy=right.y-left.y,width=Math.hypot(dx,dy);if(width<w*.10)return null;
 const center={x:(left.x+right.x)/2,y:(left.y+right.y)/2},u={x:dx/width,y:dy/width},v={x:-u.y,y:u.x};
 const torso=((hip.x-center.x)*v.x+(hip.y-center.y)*v.y)/width;if(torso<.22||torso>3)return null;
 return {schema:1,source:'manual',left,right,center,hip,u,v,width,torso,angle:Math.atan2(dy,dx)*180/Math.PI,confidence:1};
}

// Forearm and wrist coverage are only a suggestion from high-visibility
// shoulder/elbow/wrist landmarks. Occlusion, uneven sleeves or a flat product
// photo require the existing manual garment tag selection.
export function suggestSleeveFromPose(anchors,classes,w,h){
 if(!anchors?.arms||!classes||classes.length!==w*h||anchors.arms.length!==2||anchors.arms.some(a=>a.confidence<.55))return null
 const d=Math.max(2,Math.round(anchors.width*.04)),coverage=(p)=>{
  let n=0,total=0;for(let dy=-d;dy<=d;dy+=2)for(let dx=-d;dx<=d;dx+=2){
   if(dx*dx+dy*dy>d*d)continue;const x=Math.round(p.x+dx),y=Math.round(p.y+dy);if(x<0||x>=w||y<0||y>=h)continue
   total++;if(classes[y*w+x]===4)n++
  }return total?n/total:0
 };
 const between=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t})
 const arms=anchors.arms.map(a=>{
  const upper=coverage(between(a.shoulder,a.elbow,.55)),elbow=coverage(a.elbow),fore=coverage(between(a.elbow,a.wrist,.55)),wrist=coverage(between(a.elbow,a.wrist,.90))
  if(upper<.20)return {length:'none',upper,elbow,fore,wrist}
  return {length:wrist>.45&&fore>.45?'long':fore>.45?'three-quarter':upper>.45?'short':null,upper,elbow,fore,wrist}
 })
 if(!arms[0].length||arms[0].length!==arms[1].length)return null
 return {length:arms[0].length,source:'local-pose-and-cloth-mask',arms}
}
