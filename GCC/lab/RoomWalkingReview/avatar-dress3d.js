// True 3D source-template conversion: original Blender Dress topology, sleeve and
// collar components are cloned and fitted to each stock item's 2D garment contour.
// No front plane, no redraw of body or face. Exact dress-3 remains original.
import {drawFittedGarment,hemY,sampleLength} from '../../fitted-garments.js?v=photo38'
import {surface,itemSprite} from '../../art.js?v=46-layered'
import {sourceSkirtY} from './avatar-skirt3d.js'
const S=.23045,FLOOR=-5.42,XP=.0022/S,waist=-2.915,top=-1.32219,oldHem=-3.68987,clamp=(a,b,v)=>Math.max(a,Math.min(b,v))
const ids=new Set(['photo-dress-1','photo-dress-2','photo-dress-4','photo-dress-5'])
const smooth=(a,b,v)=>{const t=clamp(0,1,(v-a)/(b-a));return t*t*(3-2*t)}
function sourceY(y){return y/S+FLOOR}
function worldY(y){return (y-FLOOR)*S}
function fittedWidths(item,end){
 const layer=drawFittedGarment(item,surface,'full',itemSprite(item)),d=layer.getContext('2d',{willReadFrequently:true}).getImageData(0,0,layer.width,layer.height).data,rows=[]
 for(let y=421;y<=end;y+=2){
  const py=y-layer.top;if(py<0||py>=layer.height)continue
  let lo=999,hi=-1
  const from=y<550?185:105,to=y<550?365:445
  for(let px=from;px<=to;px++){const x=px-layer.left;if(x<0||x>=layer.width)continue;if(d[(py*layer.width+x)*4+3]>90){lo=Math.min(lo,px);hi=Math.max(hi,px)}}
  if(hi>lo)rows.push({y,rx:(hi-lo)*XP/2,c:((hi+lo)/2-275)*XP})
 }
 if(rows.length<20)throw Error('Dress stock silhouette missing')
 const a=rows.map(x=>({...x}))
 return rows.map((r,i)=>{let w=0,x=0,c=0;for(let k=-6;k<=6;k++){const q=a[clamp(0,a.length-1,i+k)],m=Math.exp(-k*k/18);x+=m*q.rx;c+=m*q.c;w+=m}return {...r,rx:x/w,c:c/w}})
}
function at(rows,y,key='rx'){
 if(y<=rows[0].y)return rows[0][key];if(y>=rows.at(-1).y)return rows.at(-1)[key]
 for(let i=0;i<rows.length-1;i++)if(y>=rows[i].y&&y<rows[i+1].y){const a=rows[i],b=rows[i+1],t=(y-a.y)/(b.y-a.y);return a[key]*(1-t)+b[key]*t}
 return rows.at(-1)[key]
}
function sourceProfile(geometry){
 const p=geometry.attributes.position,rows=[]
 for(let i=0;i<p.count;i++){const y=sourceY(p.getY(i)),k=Math.round(y*50),cur=rows.find(r=>r.k===k);if(!cur)rows.push({k,y:k/50,rx:Math.abs(p.getX(i))/S});else cur.rx=Math.max(cur.rx,Math.abs(p.getX(i))/S)}
 rows.sort((a,b)=>a.y-b.y);return rows
}
function cloneMat(T,baseColor,rough=.83,metal=0){return new T.MeshStandardMaterial({color:baseColor,roughness:rough,metalness:metal,side:T.DoubleSide})}
function sphere(T,x,y,z,rx,ry,rz){const g=new T.SphereGeometry(1,24,16);g.scale(rx*S,ry*S,rz*S);g.translate(x*S,worldY(y),z*S);return g}
function tube(T,points,r){const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x*S,worldY(y),z*S)));return new T.TubeGeometry(curve,22,r*S,8,false)}
export function buildDressFromSource(T,item,sourceMeshes){
 if(!ids.has(item?.id)||item.cat!=='dress')throw Error('Unsupported dress template')
 const main=sourceMeshes.find(m=>m.name==='Dress');if(!main)throw Error('Original Blender dress mesh missing')
 const end=Math.round(hemY(sampleLength(item))),rows=fittedWidths(item,end),old=sourceProfile(main.geometry),style=Number(item.id.at(-1))
 const base=cloneMat(T,item.color,style===5?.91:.78),trim=cloneMat(T,new T.Color(item.color).multiplyScalar(.89),.86),dark=cloneMat(T,'#242329',.91),gold=cloneMat(T,'#bfa892',.45,.15)
 function morph(geometry,lowerOnly=false){
  const g=geometry.clone(),p=g.attributes.position
  for(let i=0;i<p.count;i++){
   const x=p.getX(i)/S,y=sourceY(p.getY(i)),z=p.getZ(i)/S
   const lower=y<waist,rel=lower?clamp(0,1,(waist-y)/(waist-oldHem)):clamp(0,1,(top-y)/(top-waist))
   const py=lower?551+(end-551)*rel:421+130*rel
   const yNew=lower?sourceSkirtY(py)+(y<oldHem?(y-oldHem)*.65:0):y
   const sourceRx=Math.max(.09,at(old,y))
   const desired=at(rows,py),blend=lower?1:smooth(.10,.60,rel)
   const factor=clamp(.72,1.55,1+(desired/sourceRx-1)*blend)
   const xNew=x*factor+at(rows,py,'c')*.4*blend
   const zNew=z*(1+(factor-1)*.60)
   p.setXYZ(i,xNew*S,worldY(yNew),zNew*S)
  }
  p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();return g
 }
 const parts=[{geometry:morph(main.geometry),material:base,name:item.id+' original topology dress shell',kind:'dress-shell'}]
 const edge=sourceMeshes.find(m=>m.name==='Dress edge')
 if(edge)parts.push({geometry:morph(edge.geometry),material:trim,name:item.id+' hem facing',kind:'dress-shell'})
 // Clone original sleeve components including their rounded mesh and original seam topology.
 for(const m of sourceMeshes.filter(m=>/^Knit sleeve|^Dress cuff/.test(m.name))){
  const g=m.geometry.clone(),p=g.attributes.position
  if(style===5){for(let i=0;i<p.count;i++){const x=p.getX(i)/S,y=sourceY(p.getY(i)),z=p.getZ(i)/S,side=x<0?-1:1; p.setXYZ(i,(side*.76+(x-side*.76)*.54)*S,worldY(-1.62+(y+1.62)*.54),z*S)}p.needsUpdate=true;g.computeVertexNormals()}
  const side=g.attributes.position.getX(0)<0?0:1
  parts.push({geometry:g,material:style===4?dark:base,name:item.id+' original sleeve '+m.name,kind:'arm',side})
 }
 const collar=sourceMeshes.find(m=>m.name==='Rib collar')
 if(collar){const g=collar.geometry.clone();if(style===5){g.scale(.91,1,.91);g.translate(0,.023,0)}parts.push({geometry:g,material:style===4?dark:trim,name:item.id+' neckline',kind:'static'})}
 if(style===1){
  for(const y of [-1.79,-2.04,-2.29])parts.push({geometry:sphere(T,0,y,.62,.031,.031,.025),material:gold,name:'white dress button',kind:'static'})
 }
 if(style===2){
  const ribbon=cloneMat(T,'#171723',.69)
  for(const s of [-1,1]){parts.push({geometry:sphere(T,s*.106,-1.80,.63,.115,.075,.043),material:ribbon,name:'navy ribbon loop',kind:'static'});parts.push({geometry:tube(T,[[s*.04,-1.80,.65],[s*.13,-1.96,.62],[s*.17,-2.10,.58]],.024),material:ribbon,name:'navy ribbon tail',kind:'static'})}
  parts.push({geometry:sphere(T,0,-1.80,.66,.047,.05,.035),material:ribbon,name:'ribbon knot',kind:'static'})
 }
 if(style===4){
  for(const sign of [-1,1])parts.push({geometry:tube(T,[[sign*.49,-1.37,.40],[sign*.51,-1.57,.56],[sign*.44,-1.87,.62]],.055),material:base,name:'bustier shoulder strap',kind:'static'})
  parts.push({geometry:tube(T,[[.31,sourceSkirtY(end-50),.61],[.32,sourceSkirtY(end-20),.65],[.34,sourceSkirtY(end),.66]],.008),material:trim,name:'bustier front slit seam approximation',kind:'dress-shell'})
 }
 if(style===5){
  const pts=Array.from({length:49},(_,i)=>{const a=i/48*Math.PI*2;return [.76*Math.sin(a),-2.77,.53*Math.cos(a)]});parts.push({geometry:tube(T,pts,.018),material:trim,name:'highneck dress waist seam',kind:'static'})
 }
 return {parts,frontHem:end,rearHem:end,source:'Original Blender dress topology cloned, stock 2D fitted outline/color, sleeve shape and trim adjusted; rear same length, geometry approximation'}
}
