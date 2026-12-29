// Deterministic 3D tailored skirt panels on the ORIGINAL D3 source body coordinates.
// Front alpha derives from actual stock garment pattern. Depth and construction details are review estimates.
import {drawFittedGarment,hemY,sampleLength} from '../../fitted-garments.js?v=photo38'
import {surface,itemSprite,itemBackSprite} from '../../art.js?v=46-layered'
import {rearPlan} from '../../rear-garment.js?v=rear1'
const S=.23045,XP=.0022/S,clamp=(a,b,v)=>Math.max(a,Math.min(b,v))
const anchors=[[551,-2.915],[565,-3.04],[684,-4.10],[760,-4.91],[783,-5.14],[811,-5.42]]
export function sourceSkirtY(y){let i=0;while(i<anchors.length-2&&y>anchors[i+1][0])i++;const[a,b]=anchors.slice(i,i+2),t=(y-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*t}
const smooth=(a,b,x)=>{const t=clamp(0,1,(x-a)/(b-a));return t*t*(3-2*t)}
const ids=new Set(['photo-skirt-1','photo-skirt-2','photo-skirt-3','photo-skirt-4','photo-skirt-5'])
function sampleRows(item){
 const layer=drawFittedGarment(item,surface,'full',itemSprite(item))
 if(!layer)throw Error('No fitted skirt source')
 const data=layer.getContext('2d',{willReadFrequently:true}).getImageData(0,0,layer.width,layer.height).data
 const end=Math.round(hemY(sampleLength(item))),start=551,rows=[]
 for(const y of Array.from({length:Math.floor((end-start)/2)+1},(_,i)=>start+i*2).concat((end-start)%2?[end]:[])){
  const py=y-layer.top;if(py<0||py>=layer.height)continue
  let lo=999,hi=-1
  for(let x=0;x<layer.width;x++)if(data[(py*layer.width+x)*4+3]>85){lo=Math.min(lo,x+layer.left);hi=Math.max(hi,x+layer.left)}
  if(hi>lo)rows.push({py:y,c:((lo+hi)/2-275)*XP,rx:(hi-lo)*XP/2})
 }
 if(rows.length<8)throw Error('Invalid skirt silhouette')
 // Preserve the documented outer garment shape but avoid tiny antialias spikes.
 const copy=rows.map(x=>({...x}))
 return {layer,end,rows:rows.map((v,i)=>{
  let rx=0,c=0,sum=0
  for(let k=-7;k<=7;k++){const a=copy[Math.max(0,Math.min(copy.length-1,i+k))],w=Math.exp(-k*k/22);rx+=a.rx*w;c+=a.c*w;sum+=w}
  rx/=sum;c/=sum
  // A small fit allowance wraps the native D3 hips and gives a rounded side silhouette.
  rx=Math.max(.70,rx+.025)
  return {...v,c,rx,rz:Math.max(.58,rx*(.83+.08*smooth(start,end,v.py)))}
 })}
}
function point(row,a,detail,backDelta,start,end,inner=false){
 const t=clamp(0,1,(row.py-start)/Math.max(1,end-start)),f=Math.cos(a),rear=smooth(.02,.72,-f),fold=detail.flare?(detail.flare*.35+detail.flare*.65*t)*Math.cos(a*8+Math.sin(t*2)*.35):.009*Math.cos(a*5)
 const scallop=detail.lace?.011*Math.cos(a*18)*smooth(.93,1,t):0
 const rx=row.rx+fold-(inner?.018:0),rz=row.rz+fold*.72-(inner?.018:0)
 return [row.c+rx*Math.sin(a),sourceSkirtY(row.py+backDelta*rear*smooth(0,1,t))+scallop,rz*f]
}
function shape(T,rows,item,detail,backDelta,inner=false){
 const N=96,p=[],c=[],uv=[],idx=[],base=new T.Color(item.color),start=rows[0].py,end=rows.at(-1).py
 for(let i=0;i<rows.length;i++)for(let j=0;j<=N;j++){
  const a=2*Math.PI*j/N,t=i/(rows.length-1),v=point(rows[i],a,detail,backDelta,start,end,inner);p.push(...v);uv.push(j/N,t)
  const shade=(inner?.83:1)*(1+.004*Math.sin(a*37)+.003*Math.sin(a*17+t*.3))
  const col=base.clone().multiplyScalar(shade)
  if(detail.lace&&t>.80){const motif=.065*Math.max(0,Math.sin(a*18+rows[i].py*.32))*Math.max(0,Math.cos(rows[i].py*.43));col.lerp(new T.Color('#f8e8e7'),motif)}
  c.push(col.r,col.g,col.b)
 }
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<N;j++){const a=i*(N+1)+j,b=a+N+1;idx.push(a,b,a+1,a+1,b,b+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
 const norm=g.attributes.normal
 for(let i=0;i<rows.length;i++){const a=i*(N+1),b=a+N,n=new T.Vector3(norm.getX(a)+norm.getX(b),norm.getY(a)+norm.getY(b),norm.getZ(a)+norm.getZ(b)).normalize();norm.setXYZ(a,n.x,n.y,n.z);norm.setXYZ(b,n.x,n.y,n.z)}
 return g
}
function seam(T,points,r=.007){return new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),Math.max(24,points.length*2),r,7,false)}
function band(T,rows,item,detail,backDelta,offset=.013){
 const N=96,idx=[],p=[],s=rows[0].py,e=rows.at(-1).py
 for(const row of rows)for(let j=0;j<=N;j++){const a=2*Math.PI*j/N;p.push(...point({...row,rx:row.rx+offset,rz:row.rz+offset},a,detail,backDelta,s,e))}
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<N;j++){const a=i*(N+1)+j,b=a+N+1;idx.push(a,b,a+1,a+1,b,b+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();return g
}
export function buildSkirtGeometry(T,item){
 if(!ids.has(item?.id)||item.cat!=='skirt')throw Error('Skirt template is for the 5 existing stock IDs only')
 const {rows,end}=sampleRows(item),style=Number(item.id.at(-1)),detail={flare:style===4?.045:style===5?.024:.006,lace:style===5}
 const plan=rearPlan(itemBackSprite(item)?item:{...item,backSprite:undefined}),backDelta=(plan.rearHem-plan.frontHem)||0
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.83,metalness:0,side:T.DoubleSide})
 const darker=new T.MeshStandardMaterial({color:new T.Color(item.color).multiplyScalar(style===5?.83:.79),roughness:.9,side:T.DoubleSide})
 const trim=new T.MeshStandardMaterial({color:new T.Color(item.color).lerp(new T.Color('#e5c6ba'),style===5?.38:.06),roughness:.84,side:T.DoubleSide})
 const parts=[]
 parts.push({name:item.id+' continuous tailored shell',geometry:shape(T,rows,item,detail,backDelta),material,kind:'skirt'})
 // Inner facing and narrow hem welt: visible from below, never a solid block.
 parts.push({name:item.id+' lower inner facing',geometry:shape(T,rows.slice(-5),item,detail,backDelta,true),material,kind:'skirt'})
 const last=rows.at(-1),angles=Array.from({length:97},(_,j)=>2*Math.PI*j/96)
 parts.push({name:item.id+' continuous stitched hem',geometry:seam(T,angles.map(a=>point(last,a,detail,backDelta,rows[0].py,end)),.007),material:trim,kind:'skirt'})
 // Waistband on actual waist even if currently hidden by cardigan.
 parts.push({name:item.id+' waistband',geometry:band(T,rows.slice(0,5),item,detail,0,.012),material:darker,kind:'waist'})
 if(style===2||style===3){
  const belt=rows.slice(1,5);parts.push({name:item.id+' belt',geometry:band(T,belt,item,detail,0,.025),material:darker,kind:'waist'})
  const r=rows[2],g=new T.BoxGeometry(.17,.08,.033);g.translate(r.c,sourceSkirtY(r.py),r.rz+.049);parts.push({name:item.id+' front belt buckle',geometry:g,material:new T.MeshStandardMaterial({color:'#aa9c7e',roughness:.42,metalness:.55}),kind:'waist'})
 }
 if(style===1||style===2){
  const a=style===1?0:.38,selected=rows.filter(r=>r.py>rows[0].py+14)
  parts.push({name:item.id+' front tailoring seam',geometry:seam(T,selected.map(r=>point({...r,rz:r.rz+.008},a,detail,backDelta,rows[0].py,end)),.0045),material:darker,kind:'skirt'})
 }
 if(style===5){
  const lace=rows.slice(-Math.max(5,Math.round(rows.length*.23)));parts.push({name:item.id+' lace hem trim',geometry:band(T,lace,item,detail,backDelta,.011),material:trim,kind:'skirt'})
  const dots=[]
  // A subtle scalloped hem follows true round geometry rather than a rectangular sheet.
  for(let j=0;j<18;j++){const a=2*Math.PI*j/18,v=point(last,a,detail,backDelta,rows[0].py,end),g=new T.SphereGeometry(.018,8,6);g.translate(v[0],v[1],v[2]);parts.push({name:item.id+' lace scallop '+j,geometry:g,material:trim,kind:'skirt'})}
 }
 return {parts,frontSilhouette:{rows:rows.length,frontHem:end,rearHem:end+backDelta,firstY:rows[0].py,actualColor:item.color},rearPolicy:plan.rule,source:'actual 2D stock alpha contour and #RGB, estimated true 3D depth and garment construction'}
}
