// Conservative, shoulder-aligned garment opening suggestion; not a classifier that overrides user choices.
const cap=x=>Math.max(0,Math.min(1,x));
export function suggestNeckShape({data,width:w,height:h},classes,base,anchors,innerPoint=null){
 if(!anchors||!classes||classes.length!==w*h||!/^#[0-9a-f]{6}$/i.test(base))return null;
 const color=[1,3,5].map(i=>parseInt(base.slice(i,i+2),16)),{center,u,v,width,torso}=anchors;
 if(!width||!torso)return null;
 const local=(x,y)=>({u:((x-center.x)*u.x+(y-center.y)*u.y)/width,v:((x-center.x)*v.x+(y-center.y)*v.y)/(width*torso)});
 if(innerPoint){const i=local(innerPoint.x,innerPoint.y);if(Math.abs(i.u)<.32&&i.v>.05&&i.v<.55)return {style:'v-knit',reason:'narrowing-front-opening',confidence:'suggestion'};}
 const main=(x,y)=>{x=Math.round(x);y=Math.round(y);if(x<0||x>=w||y<0||y>=h)return false;const i=y*w+x;return classes[i]===4&&data[i*4+3]>220&&color.every((c,k)=>Math.abs(c-data[i*4+k])<45)};
 const rows=[];
 for(const x of [-.4,-.3,-.2,-.1,0,.1,.2,.3,.4]){
  let first=null,run=0;
  for(let y=-.18;y<.64;y+=.012){
   const ix=center.x+u.x*x*width+v.x*y*width*torso,iy=center.y+u.y*x*width+v.y*y*width*torso;
   if(main(ix,iy)){if(++run>=3){first=y-.024;break}}else run=0;
  }
  rows.push(first);
 }
 if(rows.some(x=>x===null))return null;
 const edges=(rows[0]+rows[1]+rows[7]+rows[8])/4,mid=(rows[3]+rows[4]+rows[5])/3,range=Math.max(...rows)-Math.min(...rows);
 // Do not infer a shirt collar from silhouette: its folded fabric needs explicit shape choice.
 if(Math.min(...rows)>.08&&range<.13)return {style:'offshoulder-top',reason:'broad-low-horizontal-opening',confidence:'suggestion'};
 if(mid-edges>.16&&Math.abs(rows[1]-rows[7])<.12){
  const slope=(rows[4]-(rows[2]+rows[6])/2)/Math.max(.001,mid-edges);
  return {style:slope>.30?'v-knit':'square-neck',reason:'center-opening',confidence:'suggestion',...(slope>.30?{depthRatio:cap(rows[4])}:{})};
 }
 if(mid-edges>.035&&mid-edges<.15)return {style:'crew-neck',reason:'short-curved-opening',confidence:'suggestion'};
 return null;
}
