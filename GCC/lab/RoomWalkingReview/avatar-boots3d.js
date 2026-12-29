// Actual original Blender boot topology, reshaped to the four remaining stock boots.
import {sourceSkirtY} from './avatar-skirt3d.js'
const S=.23045,FLOOR=-5.42,OLD_TOP=-3.87028,ANKLE=-4.91
const config={
 'photo-shoes-2':{top:705,wide:1.045,rough:.52,style:'buckle'},
 'photo-shoes-3':{top:702,wide:1.12,rough:.94,style:'winter'},
 'photo-shoes-4':{top:655,wide:1.025,rough:.68,style:'flat'},
 'photo-shoes-5':{top:697,wide:1.045,rough:.89,style:'shirring'}
}
const yWorld=y=>(y-FLOOR)*S
function mat(T,c,r,m=0){return new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,side:T.DoubleSide})}
function box(T,w,h,d,x,y,z){const g=new T.BoxGeometry(w*S,h*S,d*S);g.translate(x*S,yWorld(y),z*S);return g}
function ring(T,center,y,rx,rz,rad=.01){
 const points=Array.from({length:49},(_,i)=>{const a=i/48*2*Math.PI;return new T.Vector3((center+rx*Math.sin(a))*S,yWorld(y+.01*Math.cos(2*a)),rz*Math.cos(a)*S)})
 return new T.TubeGeometry(new T.CatmullRomCurve3(points),48,rad*S,8,false)
}
export function buildBootsFromSource(T,item,sourceMeshes){
 const c=config[item?.id];if(!c)throw Error('Unsupported source boot template')
 const target=sourceSkirtY(c.top),base=mat(T,item.color,c.rough),dark=mat(T,new T.Color(item.color).multiplyScalar(.55),.9),trim=mat(T,c.style==='winter'?'#987966':new T.Color(item.color).multiplyScalar(.83),c.rough)
 const parts=[]
 for(const m of sourceMeshes){
  const g=m.geometry.clone(),p=g.attributes.position,side=p.getX(0)<0?0:1,sign=side===0?-1:1,center=sign*.5
  for(let i=0;i<p.count;i++){
   const x=p.getX(i)/S,y=p.getY(i)/S+FLOOR,z=p.getZ(i)/S
   let ny=y,nx=x,nz=z
   if(y>ANKLE){
    const t=(y-ANKLE)/(OLD_TOP-ANKLE);ny=ANKLE+t*(target-ANKLE)
    const fold=c.style==='shirring'?1+.033*Math.sin((ny-target)*34)*Math.sin(Math.PI*Math.max(0,Math.min(1,t))):1
    nx=center+(x-center)*c.wide*fold;nz=z*c.wide*fold
   }else if(c.style==='winter'){nx=center+(x-center)*1.05;nz=z*1.04}
   if(c.style==='flat'&&m.name.startsWith('Sphere')&&y<-5.12)ny=FLOOR+(y-FLOOR)*.84
   p.setXYZ(i,nx*S,yWorld(ny),nz*S)
  }
  p.needsUpdate=true;g.computeVertexNormals()
  const sole=['Sphere.003','Sphere.005'].includes(m.name)
  parts.push({name:item.id+' '+m.name,geometry:g,material:sole?dark:m.name.startsWith('Top welt')?trim:m.name.startsWith('Detail')?trim:m.name.startsWith('Ankle seam')?dark:base,kind:m.name.startsWith('Sphere')?'ankle':'leg',side})
 }
 for(const side of [0,1]){
  const sign=side===0?-1:1,center=sign*.5
  if(c.style==='buckle'){
   const metal=mat(T,'#b6b6bd',.36,.63),y=-4.72,z=.40
   parts.push({name:'middle boot ankle strap',geometry:ring(T,center,y,.34,.39,.022),material:dark,kind:'leg',side})
   for(const [dx,dy,w,h]of [[0,.075,.20,.025],[0,-.075,.20,.025],[-.088,0,.025,.14],[.088,0,.025,.14]])parts.push({name:'metal rectangular buckle frame',geometry:box(T,w,h,.034,center+dx,y+dy,z),material:metal,kind:'leg',side})
  }
  if(c.style==='winter'){
   for(const off of [0,.035,.07])parts.push({name:'suede padded cuff',geometry:ring(T,center,target-off,.39,.39,.025),material:trim,kind:'leg',side})
  }
  if(c.style==='shirring'){
   for(const y of [-4.79,-4.59,-4.39])if(y<target-.06)parts.push({name:'soft shirring crease',geometry:ring(T,center,y,.32,.35,.014),material:trim,kind:'leg',side})
  }
 }
 return {parts,shoeTop:c.top,style:c.style,source:'Original Blender boot mesh topology with stock length, color and component details'}
}
