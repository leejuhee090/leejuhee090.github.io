// Local proof of concept, intentionally not connected to wardrobe registration.
// It PROPOSES, never silently applies, a potentially extraneous lower region.
function lab(r,g,b){
 const f=v=>{v=v/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4};
 r=f(r);g=f(g);b=f(b);
 let x=(.4124564*r+.3575761*g+.1804375*b)/.95047,
  y=.2126729*r+.7151522*g+.072175*b,z=(.0193339*r+.119192*g+.9503041*b)/1.08883;
 const q=v=>v>.008856?Math.cbrt(v):7.787*v+16/116;x=q(x);y=q(y);z=q(z);
 return [116*y-16,500*(x-y),200*(y-z)]
}
export function proposeLowerExclusion({width:w,height:h,data},base,category){
 if(!['top','outer'].includes(category)||!Number.isInteger(w)||!Number.isInteger(h)||w<20||h<20||w*h>400000||data.length!==w*h*4||!Array.isArray(base)||base.length!==3)return null;
 const target=lab(...base);if(Math.hypot(target[1],target[2])<12)return null;
 const count=w*h,fg=new Uint8Array(count),near=new Uint8Array(count),seen=new Uint8Array(count),queue=new Uint32Array(count);let total=0,best=[];
 for(let i=0;i<count;i++){
  const j=i*4;if(data[j+3]<=160)continue;fg[i]=1;total++;const p=lab(data[j],data[j+1],data[j+2]);const chroma=Math.hypot(p[1]-target[1],p[2]-target[2]);
  if(chroma<12&&Math.hypot(p[0]-target[0],chroma)<20)near[i]=1;
 }
 if(total<100)return null;
 for(let i=0;i<count;i++){
  if(!near[i]||seen[i])continue;let a=0,o=1;queue[0]=i;seen[i]=1;
  while(a<o){const k=queue[a++],x=k%w,y=(k/w)|0;for(const n of [x>0?k-1:-1,x<w-1?k+1:-1,y>0?k-w:-1,y<h-1?k+w:-1])if(n>=0&&near[n]&&!seen[n]){seen[n]=1;queue[o++]=n}}
  if(o>best.length)best=Array.from(queue.subarray(0,o));
 }
 if(best.length<total*.35)return null;
 const ys=best.map(k=>(k/w)|0).sort((a,b)=>a-b);
 const boundary=Math.min(h-1,ys[Math.floor((ys.length-1)*.999)]+3);
 if(boundary<h*.35||boundary>h*.90)return null;
 let lower=0,similar=0;for(let i=boundary*w;i<count;i++){lower+=fg[i];similar+=near[i]}
 if(lower/total<.18||similar/Math.max(1,lower)>.02)return null;
 return {status:'suggestion',boundary,lowerFraction:lower/total,similarFraction:similar/Math.max(1,lower),requiresUserConfirmation:true};
}
export function previewExclusion({width:w,height:h,data},proposal,confirmed=false){
 if(!confirmed||proposal?.status!=='suggestion'||proposal.boundary<=0||proposal.boundary>=h)return null;
 const copy=new Uint8ClampedArray(data);for(let i=w*proposal.boundary;i<w*h;i++)copy[i*4+3]=0;
 return {width:w,height:h,data:copy}
}
