// Five exact stock bottom IDs. True volumetric fabric around original source-body anchors.
// Front silhouette comes from the existing deterministic fitted pattern, not a flat texture plane.
// Rear absent: standard jeans pockets per product policy; rear depth and pocket placement are review approximations.
import {validBackSprite,pantsStyle} from '../../rear-garment.js?v=rear1'
import {drawFittedGarment} from '../../fitted-garments.js?v=photo38'
import {surface} from '../../art.js?v=56-color'
export const PANTS_CONFIG=Object.freeze({
 'photo-bottom-1':{color:'#354757',hem:789,denim:false,style:'banding-wide'},
 'photo-bottom-2':{color:'#312a2a',hem:727,denim:false,style:'cropped'},
 'photo-bottom-3':{color:'#475872',hem:783,denim:true,style:'indigo-wide'},
 'photo-bottom-4':{color:'#343032',hem:649,denim:false,style:'wrap-culotte'},
 'photo-bottom-5':{color:'#495869',hem:783,denim:true,style:'midblue-wide'}
})
const S=.23045,XP=.0022/S,clamp=(a,b,v)=>Math.max(a,Math.min(b,v)),xSource=x=>(x-275)*XP
const anchors=[[551,-2.915],[565,-3.04],[684,-4.10],[760,-4.91],[783,-5.14],[811,-5.42]]
function ySource(y){let i=0;while(i<anchors.length-2&&y>anchors[i+1][0])i++;const [a,b]=anchors.slice(i,i+2),t=(y-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*t}
function fittedRows(item,config){
 const layer=drawFittedGarment(item,surface),data=layer.getContext('2d',{willReadFrequently:true}).getImageData(0,0,layer.width,layer.height).data
 const bounds=(py,minX,maxX)=>{
  const y=Math.round(py-layer.top);if(y<0||y>=layer.height)return null
  let lo=999,hi=-1
  for(let x=Math.max(0,minX-layer.left);x<=Math.min(layer.width-1,maxX-layer.left);x++)if(data[(y*layer.width+x)*4+3]>90){lo=Math.min(lo,x+layer.left);hi=Math.max(hi,x+layer.left)}
  return hi>lo?{py,c:xSource((lo+hi)/2),rx:(hi-lo)*XP/2}:null
 }
 const upper=[];for(let y=551;y<=625;y+=3){const r=bounds(y,135,415);if(r)upper.push({...r,rz:(.47+.035*Math.sin(Math.PI*(y-551)/74))*(1-.32*clamp(0,1,(y-610)/15))})}
 const legs=[[],[]]
 for(let side=0;side<2;side++)for(let y=607;y<=config.hem+3;y+=3){
  const r=bounds(y,side===0?135:275,side===0?274:415)
  if(r)legs[side].push({...r,rx:Math.max(.365,r.rx),rz:Math.max(config.style==='cropped'?.39:.405,r.rx*.91)})
 }
 if(upper.length<8||legs.some(x=>x.length<6))throw Error('원본 데님 실루엣을 읽지 못했습니다.')
 const soften=rows=>rows.map((r,i)=>{
  if(i===0||i===rows.length-1)return r
  let w=0,c=0,rx=0,rz=0
  for(let k=-4;k<=4;k++){const q=rows[clamp(0,rows.length-1,i+k)],a=Math.exp(-k*k/8);w+=a;c+=q.c*a;rx+=q.rx*a;rz+=q.rz*a}
  return {...r,c:c/w,rx:rx/w,rz:rz/w}
 })
 const full=[];for(let y=551;y<=config.hem+3;y+=3){const r=bounds(y,135,415);if(r)full.push({...r,rz:.43})}
 return {upper:soften(upper),legs:legs.map(soften),full:soften(full)}
}
const gauss=(x,c,w)=>Math.exp(-(((x-c)/w)**2))
function ring(T,rows,item,hem=false,denim=false){
 const N=72,p=[],colors=[],idx=[],uv=[],base=new T.Color(item.color),wash=new T.Color('#92a9be')
 for(let i=0;i<rows.length;i++){
  const r=rows[i],py=r.py
  for(let j=0;j<=N;j++){
   const a=2*Math.PI*j/N,f=Math.cos(a);p.push(r.c+r.rx*Math.sin(a),ySource(py),r.rz*f);uv.push(j/N,(py-551)/232)
   const tint=denim?clamp(0,.34,.29*Math.max(0,f)*gauss(py,638,52)+.045*Math.max(0,-f)*gauss(py,655,65)):0
   const c=base.clone().lerp(wash,tint).multiplyScalar(hem?.88:1)
   colors.push(c.r,c.g,c.b)
  }
 }
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<N;j++){const a=i*(N+1)+j,b=a+N+1;idx.push(a,b,a+1,a+1,b,b+1)}
 for(const end of [0,rows.length-1]){
  const r=rows[end],start=p.length/3
  for(let j=0;j<=N;j++){const a=2*Math.PI*j/N;p.push(r.c+(r.rx-.018)*Math.sin(a),ySource(r.py)+(end===0?-.014:.014),(r.rz-.018)*Math.cos(a));uv.push(j/N,(r.py-551)/232);const c=base.clone().multiplyScalar(.78);colors.push(c.r,c.g,c.b)}
  for(let j=0;j<N;j++){const a=end*(N+1)+j,b=start+j;idx.push(a,b,a+1,a+1,b,b+1)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g
}
// One joined trousers shell: a continuous pelvis contour pinches into two leg loops
// at the actual fitted-pattern crotch row. Removes overlapping horizontal waist/leg caps.
function pantsShell(T,upper,legs,item,config){
 const L=72,N=L*2,splitY=item._d2Pelvis?641:625,positions=[],colors=[],uv=[],indices=[],base=new T.Color(item.color),wash=new T.Color('#92a9be')
 const smooth=(a,b,v)=>{const t=clamp(0,1,(v-a)/(b-a));return t*t*(3-2*t)}
 const add=(x,py,z,u,f)=>{
  const id=positions.length/3;positions.push(x,ySource(py),z);uv.push(u,(py-551)/232)
  const tint=config.denim?clamp(0,.34,.29*Math.max(0,f)*gauss(py,638,52)+.045*Math.max(0,-f)*gauss(py,655,65)):0,c=base.clone().lerp(wash,tint)
  colors.push(c.r,c.g,c.b);return id
 }
 const legRow=(side,py,touch=false)=>{
  const r=rowAt(legs[side],py)
  if(touch){const outer=side===0?r.c-r.rx:r.c+r.rx;return {...r,c:outer/2,rx:Math.abs(outer)/2}}
  return r
 }
 const strip=(a,b)=>{for(let j=0;j<a.length;j++){const k=(j+1)%a.length;indices.push(a[j],b[j],a[k],a[k],b[j],b[k])}}
 const merged=[]
 const waistY=[...upper.map(r=>r.py).filter(y=>y<splitY)]
 if(item._d2Pelvis)for(let y=waistY.at(-1)+3;y<splitY;y+=3)waistY.push(y)
 waistY.push(splitY)
 for(const py of waistY){
  const w=rowAt(upper,py),f=smooth(item._d2Pelvis?615:600,splitY,py),ring=[],left=legRow(0,py,true),right=legRow(1,py,true)
  for(let j=0;j<N;j++){
   const a=-Math.PI/2+2*Math.PI*j/N,wx=w.c+w.rx*Math.sin(a),wz=w.rz*Math.cos(a)
   let r,b
   if(j<L/2){r=left;b=-Math.PI/2+Math.PI*j/(L/2)}
   else if(j<L){r=right;b=-Math.PI/2+Math.PI*(j-L/2)/(L/2)}
   else if(j<3*L/2){r=right;b=Math.PI/2+Math.PI*(j-L)/(L/2)}
   else{r=left;b=Math.PI/2+Math.PI*(j-3*L/2)/(L/2)}
   const lx=r.c+r.rx*Math.sin(b),lz=r.rz*Math.cos(b),x=wx+(lx-wx)*f,z=wz+(lz-wz)*f
   ring.push(add(x,py,z,j/N,Math.cos(a)))
  }
  // At the saddle the two centre points coincide; share the crotch vertex.
  if(py===splitY)ring[3*L/2]=ring[L/2]
  if(merged.length)strip(merged.at(-1),ring)
  merged.push(ring)
 }
 const split=merged.at(-1)
 // Waist opening has a narrow physical inner lip.
 const top=waistY[0],w=rowAt(upper,top),inner=[]
 for(let j=0;j<N;j++){const a=-Math.PI/2+2*Math.PI*j/N;inner.push(add(w.c+(w.rx-.017)*Math.sin(a),top+1,(w.rz-.017)*Math.cos(a),j/N,Math.cos(a)))}
 strip(inner,merged[0])
 for(let side=0;side<2;side++){
  let previous=[]
  for(let j=0;j<L;j++)previous.push(split[side===0?(j<=L/2?j:j+L):j+L/2])
  for(const r of legs[side].filter(r=>r.py>splitY)){
   const current=[]
   for(let j=0;j<L;j++){const a=-Math.PI/2+2*Math.PI*j/L;current.push(add(r.c+r.rx*Math.sin(a),r.py,r.rz*Math.cos(a),j/L,Math.cos(a)))}
   strip(previous,current);previous=current
  }
  const r=legs[side].at(-1),lip=[]
  for(let j=0;j<L;j++){const a=-Math.PI/2+2*Math.PI*j/L;lip.push(add(r.c+(r.rx-.018)*Math.sin(a),r.py-1,(r.rz-.018)*Math.cos(a),j/L,Math.cos(a)))}
  strip(previous,lip)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g
}
function rowAt(rows,py){let a=rows[0],b=rows.at(-1);for(let i=0;i<rows.length-1;i++)if(py>=rows[i].py&&py<=rows[i+1].py){a=rows[i];b=rows[i+1];break}const t=a===b?0:clamp(0,1,(py-a.py)/(b.py-a.py));return {c:a.c+(b.c-a.c)*t,rx:a.rx+(b.rx-a.rx)*t,rz:a.rz+(b.rz-a.rz)*t}}
function clothZ(rows,x,py,front,offset=.012){const r=rowAt(rows,py),u=clamp(-.98,.98,(x-r.c)/r.rx);return (front?1:-1)*(r.rz*Math.sqrt(1-u*u)+offset)}
function tube(T,pts,r=.009){return new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),Math.max(12,pts.length*4),r,8,false)}
function pocket(T,rows,points,item,front=false,tone=.78){
 // Tessellate each polygon sector onto the curved garment surface; no flat chord clipping.
 const cx=points.reduce((a,p)=>a+p[0],0)/points.length,cy=points.reduce((a,p)=>a+p[1],0)/points.length,pos=[],colors=[],idx=[],uv=[],base=new T.Color(item.color).multiplyScalar(tone)
 const add=(px,py)=>{const x=xSource(px),i=pos.length/3;pos.push(x,ySource(py),clothZ(rows,x,py,front,.022));uv.push((px-135)/280,(py-551)/232);colors.push(base.r,base.g,base.b);return i}
 const N=7
 for(let n=0;n<points.length;n++){
  const a=points[n],b=points[(n+1)%points.length],grid=[]
  for(let i=0;i<=N;i++){grid[i]=[];for(let j=0;j<=N-i;j++){const u=i/N,v=j/N;grid[i][j]=add(cx*(1-u-v)+a[0]*u+b[0]*v,cy*(1-u-v)+a[1]*u+b[1]*v)}}
  for(let i=0;i<N;i++)for(let j=0;j<N-i;j++){idx.push(grid[i][j],grid[i+1][j],grid[i][j+1]);if(j<N-i-1)idx.push(grid[i+1][j],grid[i+1][j+1],grid[i][j+1])}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g
}
function pocketOutline(rows,points,front=false){
 const out=[]
 for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];for(let j=0;j<7;j++){const t=j/7,px=a[0]+(b[0]-a[0])*t,py=a[1]+(b[1]-a[1])*t,x=xSource(px);out.push([x,ySource(py),clothZ(rows,x,py,front,.031)])}}
 out.push(out[0]);return out
}
function fabricTexture(T,denim){
 const c=document.createElement('canvas');c.width=c.height=64;const p=c.getContext('2d'),im=p.createImageData(64,64)
 for(let y=0;y<64;y++)for(let x=0;x<64;x++){
  const i=(y*64+x)*4,n=denim?248+3*Math.sin((x+y)*Math.PI/2)+2*Math.sin((x-y)*Math.PI/4)+1.8*Math.sin(x*12.37+y*7.91):251+1.2*Math.sin((x+y)*Math.PI/2)+.7*Math.sin(x*12.37+y*7.91)
  im.data[i]=im.data[i+1]=im.data[i+2]=clamp(235,255,Math.round(n));im.data[i+3]=255
 }
 p.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(6,14);t.anisotropy=4;t.minFilter=T.LinearMipmapLinearFilter;return t
}
export function buildPantsGeometry(T,item){
 const config=PANTS_CONFIG[item?.id]
 if(!config||item.color?.toLowerCase()!==config.color)throw Error('검토 등록된 실제 하의 ID/원본 색만 지원합니다.')
 const {upper,legs,full}=fittedRows(item,config),parts=[]
 const fabric=new T.MeshStandardMaterial({vertexColors:true,map:fabricTexture(T,config.denim),roughness:.91,metalness:0,side:T.DoubleSide})
 const stitch=new T.MeshStandardMaterial({color:config.denim?'#a58d75':new T.Color(item.color).multiplyScalar(.76),roughness:.94})
 const seam=new T.MeshStandardMaterial({color:new T.Color(item.color).multiplyScalar(.70),roughness:.92})
 const add=(geometry,material,name,kind='waist',side=0)=>parts.push({geometry,material,name,kind,side})
 // Continuous tapered pelvis shell meets the two leg volumes; no separate dark crotch patch.
 add(pantsShell(T,upper,legs,item,config),fabric,item.id+' joined pelvis and legs','pants-shell')
 add(ring(T,upper.filter(r=>r.py<=569).map(r=>({...r,rx:r.rx+.008,rz:r.rz+.008})),item,true,config.denim),fabric,item.id+' waistband')
 for(let i=0;i<2;i++){
  const rows=legs[i]
  add(ring(T,rows.slice(-3).map(r=>({...r,rx:r.rx+.009,rz:r.rz+.008})),item,true,config.denim),fabric,item.id+' hem welt '+i,'leg',i)
  add(tube(T,rows.map(r=>[r.c+(i===0?-r.rx:r.rx),ySource(r.py),.006]),.007),seam,item.id+' outer seam '+i,'leg',i)
 }
 if(config.denim){
  const frontCurve=[[201,568],[221,582],[241,561]]
  for(const sign of [-1,1]){
   const pts=frontCurve.map(([px,py])=>{const x=xSource(sign<0?px:550-px);return [x,ySource(py),clothZ(upper,x,py,true,.014)]})
   add(tube(T,pts,.006),stitch,item.id+' front pocket stitch '+sign)
  }
  // No rear photo for these actual stock jeans: standard two 3D rear patch pockets.
  if(!validBackSprite(item.backSprite)&&pantsStyle(item)!=='plain')for(const sign of [-1,1]){
   const pts=[[202,595],[252,595],[250,627],[228,641],[205,628]].map(([x,y])=>[sign<0?x:550-x,y])
   const rearRows=[...upper,...legs[sign<0?0:1].filter(r=>r.py>625)]
   add(pocket(T,rearRows,pts,item),fabric,'rear denim patch pocket '+sign)
   add(tube(T,pocketOutline(rearRows,pts),.0075),stitch,'rear denim pocket stitching '+sign)
  }
 }
 if(config.style==='wrap-culotte'){
  // Existing fitted source is an overlapping wrap panel on short culotte legs.
  const panel=[[200,554],[326,554],[302,643],[186,638]]
  add(pocket(T,full,panel,item,true,.94),fabric,'culotte curved front wrap panel')
  add(tube(T,pocketOutline(full,panel,true),.008),seam,'culotte wrap edge')
 }else if(config.style==='banding-wide'){
  for(let px=206;px<=345;px+=15){const x=xSource(px);add(tube(T,[553,561,568].map(py=>[x,ySource(py),clothZ(upper,x,py,true,.013)]),.006),seam,'banding waistband rib')}
 }else{
  add(tube(T,[556,577,599,610].map(py=>[0,ySource(py),clothZ(upper,0,py,true,.018)]),.008),seam,item.id+' fly')
 }
 let minY=Infinity
 for(const p of parts){p.geometry.computeBoundingBox();minY=Math.min(minY,p.geometry.boundingBox.min.y)}
 return {parts,frontSilhouette:{waistRows:upper.length,legRows:legs.map(r=>r.length),firstY:upper[0].py,lastY:legs[0].at(-1).py,sourcePatternHem:config.hem},rearPolicy:validBackSprite(item.backSprite)?'provided rear photo; no inferred pockets':config.denim&&pantsStyle(item)!=='plain'?'standard two rear pockets; no rear photo supplied':'plain rear; no rear pockets; no rear photo supplied',rearPocketCount:!validBackSprite(item.backSprite)&&config.denim&&pantsStyle(item)!=='plain'?2:0,sourceStyle:config.style,minSourceY:minY}
}
export const buildDenimGeometry=buildPantsGeometry
