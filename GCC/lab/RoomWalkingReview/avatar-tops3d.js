// Stock fitted tops/outerwear: joined torso and tapered sleeves, no AI or arbitrary photo reconstruction.
import {drawFittedGarment} from '../../fitted-garments.js?v=photo38'
import {surface} from '../../art.js?v=46-layered'
export const TOP_CONFIG=Object.freeze({
 'photo-top-1':{color:'#652342',hem:593,style:'v-neck-pearl-knit',neck:'v',depth:-2.06,fit:.05},
 'photo-top-2':{color:'#212221',hem:593,style:'tie-layered-knit',neck:'round',layer:'#b5aa9c',fit:.035},
 'photo-top-3':{color:'#717b88',hem:581,style:'deep-v-knit',neck:'v',depth:-2.27,layer:'#e1dac7',fit:.04},
 'photo-top-4':{color:'#b4a99a',hem:593,style:'puff-layered-knit',neck:'round',layer:'#ece3d7',fit:.055},
 'photo-top-5':{color:'#ded5bb',hem:593,style:'ivory-v-knit',neck:'v',depth:-2.06,layer:'#452731',fit:.045},
 'photo-outer-1':{color:'#ddd0af',hem:669,style:'fur-high-neck',neck:'high',fit:.13},
 'photo-outer-2':{color:'#392e2b',hem:680,style:'button-coat',neck:'v',depth:-2.62,fit:.16},
 'photo-outer-4':{color:'#e4d8c4',hem:646,style:'belted-high-neck',neck:'high',fit:.12},
 'photo-outer-5':{color:'#c5d2dd',hem:628,style:'hooded-puffer',neck:'high',fit:.19},
})
const clamp=(a,b,v)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,v)=>{let t=clamp(0,1,(v-a)/(b-a));return t*t*(3-2*t)}
const XP=.0022/.23045
const anchors=[[421,-1.33],[439,-1.55],[490,-2.08],[551,-2.915],[593,-3.36],[625,-3.70],[680,-4.065]]
function ySource(y){let i=0;while(i<anchors.length-2&&y>anchors[i+1][0])i++;const [a,b]=anchors.slice(i,i+2);return lerp(a[1],b[1],(y-a[0])/(b[0]-a[0]))}
function rowAt(rows,y){let i=0;while(i<rows.length-2&&y<rows[i+1][0])i++;const a=rows[i],b=rows[i+1],t=clamp(0,1,(y-a[0])/(b[0]-a[0]));return lerp(a[1],b[1],t)}
function fittedProfile(item,cfg){
 const canvas=drawFittedGarment(item,surface),data=canvas.getContext('2d',{willReadFrequently:true}).getImageData(0,0,canvas.width,canvas.height).data
 const rows=[];let alpha=0
 for(let py=441;py<=cfg.hem;py+=4){
  const y=py-canvas.top;if(y<0||y>=canvas.height)continue
  let lo=275,hi=275
  // Center-connected front: shoulders and sleeves not misread as torso. Fit clipped to stock width range.
  for(let px=275;px>=155;px--){const x=px-canvas.left;if(x<0||x>=canvas.width||data[(y*canvas.width+x)*4+3]<90)break;lo=px}
  for(let px=275;px<=395;px++){const x=px-canvas.left;if(x<0||x>=canvas.width||data[(y*canvas.width+x)*4+3]<90)break;hi=px}
  const target=item.cat==='outer'?.94:.78,rx=clamp(target-.11,target+.10,(hi-lo)*XP/2)
  if(hi>lo){rows.push([ySource(py),rx]);alpha+=hi-lo+1}
 }
 if(rows.length<20)throw Error('의상 원본 패턴 윤곽 누락: '+item.id)
 return {rows,alpha,hem:cfg.hem,hemY:ySource(cfg.hem)}
}
const smax=(a,b,k)=>-smin(-a,-b,k)
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25}
function fieldFactory(cfg,front,outer){
 const end=front.hemY,wide=cfg.fit,baseDepth=.49+wide,neckTop=cfg.neck==='high'?-1.29:-1.37
 function torsoRad(x,y,z,inset=0){
  const shoulder=lerp(.54,1,smooth(-1.32,-1.78,y))
  let width=(rowAt(front.rows,y)+wide)*shoulder-inset
  width*=1-.055*smooth(end+.18,end,y)
  width=Math.max(.34,width)
  const depth=Math.max(.27,(baseDepth*(.75+.25*shoulder))-inset)
  const puffer=cfg.style==='hooded-puffer'?.025*Math.cos((y+1.7)*13):0
  return (Math.hypot(x/(width+puffer),z/(depth+puffer))-1)*Math.min(width,depth)
 }
 function sleeve(x,y,z,inner=false){
  const t=clamp(0,1,(-y-1.56)/1.76),cx=.68+.46*t,cz=.04+.15*t
  let radius=lerp(.33+wide,.235+wide*.45,t)
  radius+=cfg.style==='puff-layered-knit'?.12*Math.exp(-(((t-.30)/.22)**2)):0
  if(cfg.style==='hooded-puffer')radius+=.030*Math.cos((y+1.6)*12)
  if(inner)radius-=.066
  const q=(Math.hypot((Math.abs(x)-cx)/(radius*.91),(z-cz)/(radius*1.10))-1)*radius
  return smax(smax(q,y+1.49,.15),-3.27-y,.065)
 }
 function solid(x,y,z,inset=0){
  const r=torsoRad(x,y,z,inset),neckPlane=y-(neckTop-.16*smooth(.35,.82,Math.abs(x)))
  const body=smax(smax(r,neckPlane,.11),end-y,.055)
  const arm=sleeve(x,y,z,inset>0)
  return smin(body,arm,.08+.21*(1-smooth(-1.76,-2.24,y)))
 }
 // Subtract cavity. Neck hole opens on top and its original V / round front decolletage is cut geometrically.
 function neckline(x,y,z){
  const half=cfg.neck==='high'?.37:cfg.neck==='v'?.45:.37
  const floor=cfg.neck==='v'?lerp(cfg.depth,-1.39,smooth(0,half,Math.abs(x))):cfg.neck==='round'?-1.69+.31*smooth(0,half,Math.abs(x)):-1.39
  const frontOnly=cfg.neck==='v'||cfg.neck==='round'
  // source collar behind neck, front neckline lower than rear.
  const frontBlend=frontOnly?smooth(.04,.28,z):0,top=lerp(-1.42,floor,frontBlend)
  return Math.max((Math.abs(x)-half),top-y)
 }
 function outerField(x,y,z){return Math.max(solid(x,y,z),-neckline(x,y,z))}
 // Rounded closed exterior; hidden interior is not a physical cloth simulation.
 const field=(x,y,z)=>outerField(x,y,z)
 const frontZ=(x,y)=>{let prev=outerField(x,y,1);for(let z=.99;z>=0;z-=.012){const d=outerField(x,y,z);if(d<=0&&prev>0)return z+.012*(-d)/(prev-d);prev=d}return null}
 return {field,frontZ,outerField,end}
}
// March tetrahedra over a shared grid. Edge intersections welded; one continuous torso-sleeve shell.
function isoMesh(T,field,color){
 const step=.039,lo=[-1.85,-4.35,-1.0],hi=[1.85,-1.11,1.08],size=lo.map((a,i)=>Math.ceil((hi[i]-a)/step)+1),[nx,ny,nz]=size
 const vals=new Float32Array(nx*ny*nz),id=(x,y,z)=>x+nx*(y+ny*z),point=i=>{const x=i%nx,y=Math.floor(i/nx)%ny,z=Math.floor(i/(nx*ny));return [lo[0]+x*step,lo[1]+y*step,lo[2]+z*step]}
 for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)vals[id(x,y,z)]=field(lo[0]+x*step,lo[1]+y*step,lo[2]+z*step)
 let pos=[],norm=[],col=[],indices=[],edges=new Map()
 const ep=(a,b)=>{
  const min=Math.min(a,b),max=Math.max(a,b),key=min*vals.length+max;if(edges.has(key))return edges.get(key)
  const pa=point(a),pb=point(b),t=vals[a]/(vals[a]-vals[b]),p=pa.map((x,i)=>lerp(x,pb[i],t)),e=.004
  const [x,y,z]=p,n=new T.Vector3(field(x+e,y,z)-field(x-e,y,z),field(x,y+e,z)-field(x,y-e,z),field(x,y,z+e)-field(x,y,z-e)).normalize(),c=color(x,y,z)
  const i=pos.length/3;pos.push(...p);norm.push(n.x,n.y,n.z);col.push(c.r,c.g,c.b);edges.set(key,i);return i
 }
 function tri(a,b,c){
  const u=[pos[b*3]-pos[a*3],pos[b*3+1]-pos[a*3+1],pos[b*3+2]-pos[a*3+2]],v=[pos[c*3]-pos[a*3],pos[c*3+1]-pos[a*3+1],pos[c*3+2]-pos[a*3+2]],cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
  const dot=cross[0]*(norm[a*3]+norm[b*3]+norm[c*3])+cross[1]*(norm[a*3+1]+norm[b*3+1]+norm[c*3+1])+cross[2]*(norm[a*3+2]+norm[b*3+2]+norm[c*3+2])
  if(dot>=0)indices.push(a,b,c);else indices.push(a,c,b)
 }
 const tetra=[[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]]
 for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
  const c=[id(x,y,z),id(x+1,y,z),id(x+1,y+1,z),id(x,y+1,z),id(x,y,z+1),id(x+1,y,z+1),id(x+1,y+1,z+1),id(x,y+1,z+1)]
  const v=c.map(i=>vals[i]);if(v.every(x=>x>=0)||v.every(x=>x<0))continue
  for(const t of tetra){const inA=[],outA=[];for(const i of t)(v[i]<0?inA:outA).push(c[i]);if(inA.length===1){tri(...outA.map(b=>ep(inA[0],b)))}else if(inA.length===3){tri(...inA.map(a=>ep(a,outA[0])))}else if(inA.length===2){const a=ep(inA[0],outA[0]),b=ep(inA[0],outA[1]),c=ep(inA[1],outA[0]),d=ep(inA[1],outA[1]);tri(a,b,c);tri(b,d,c)}}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(indices);return g
}
function tube(T,p,r=.016){return new T.TubeGeometry(new T.CatmullRomCurve3(p.map(a=>new T.Vector3(...a))),Math.max(12,p.length*2),r,8,false)}
function meshMaterial(T,color,extra={}){return new T.MeshStandardMaterial({color,roughness:.91,metalness:0,...extra})}
function knitMaterial(T,cfg){const m=meshMaterial(T,'#ffffff',{vertexColors:true})
 if(cfg.style.includes('knit')||cfg.style.includes('fur')){
  m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vCloth;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCloth=position;');s.fragmentShader='varying vec3 vCloth;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat rib=0.94+0.06*sin(vCloth.x*260.0); diffuseColor.rgb*=rib;')};m.customProgramCacheKey=()=> 'native-top-rib-v1'
 }
 return m
}
function shellStats(g){
 const n=g.attributes.position.count,p=new Uint32Array(n);for(let i=0;i<n;i++)p[i]=i
 const find=i=>{while(p[i]!==i){p[i]=p[p[i]];i=p[i]}return i}
 const link=(a,b)=>{p[find(a)]=find(b)},edges=new Map(),ix=g.index.array
 for(let i=0;i<ix.length;i+=3){const a=ix[i],b=ix[i+1],c=ix[i+2];link(a,b);link(b,c);for(const [j,k] of [[a,b],[b,c],[c,a]]){const key=Math.min(j,k)*n+Math.max(j,k);edges.set(key,(edges.get(key)||0)+1)}}
 const comps=new Set();for(let i=0;i<n;i++)comps.add(find(i))
 let boundary=0,nonManifold=0;for(const count of edges.values()){if(count===1)boundary++;else if(count!==2)nonManifold++}
 return {components:comps.size,boundaryEdges:boundary,nonManifoldEdges:nonManifold,vertices:n,triangles:ix.length/3}
}
export function buildTopGeometry(T,item){
 const cfg=TOP_CONFIG[item.id];if(!cfg||item.color?.toLowerCase()!==cfg.color||!['top','outer'].includes(item.cat))throw Error('등록된 상의/겉옷 원본 색만 검토합니다.')
 const front=fittedProfile(item,cfg),f=fieldFactory(cfg,front,item.cat==='outer'),base=new T.Color(item.color),inner=new T.Color(cfg.layer||'#f5eee2'),parts=[]
 const color=(x,y,z)=>{
  const c=base.clone(),layered=cfg.style==='tie-layered-knit'||cfg.style==='puff-layered-knit'
  const arm=Math.abs(x)>.83&&y<-2.22;if(layered&&arm)c.copy(inner)
  const t=clamp(0,1,(-y-1.56)/1.76),armZone=Math.abs(x)>.82&&y<-2.30
  const ribBand=armZone?1-smooth(-3.16,-3.06,y):1-smooth(f.end+.09,f.end+.20,y)
  c.multiplyScalar(1-.095*ribBand)
  if(cfg.style==='hooded-puffer')c.multiplyScalar(.96+.04*Math.cos((y+1.6)*13))
  return c
 }
 const push=(g,m,name,kind='top-shell')=>{parts.push({geometry:g,material:m,name,kind})}
 const shell=isoMesh(T,f.field,color);push(shell,knitMaterial(T,cfg),item.id+' connected fabric')
 const solidUnder=cfg.neck==='v'||cfg.neck==='round'
 if(solidUnder){
  // A distinct rounded undershirt panel under the actual collar aperture.
  const w=cfg.neck==='v'?.43:.36,d=cfg.neck==='v'?cfg.depth:-1.70
  const g=new T.SphereGeometry(1,48,32);g.scale(w,cfg.style==='button-coat'?.91:Math.max(.30,(-d-1.25)/2+.10),cfg.style==='button-coat'?.48:.38);g.translate(0,cfg.style==='button-coat'?-2.0:(d-1.25)/2+.04,.10)
  push(g,meshMaterial(T,inner),item.id+' underlayer','torso')
 }
 const detailColor=base.clone().multiplyScalar(.83),mat=meshMaterial(T,detailColor)
 function line(points,r=.012,material=mat,name='seam'){const p=points.map(([x,y])=>{const z=f.frontZ(x,y);return z==null?null:[x,y,z+.014]}).filter(Boolean);if(p.length>1)push(tube(T,p,r),material,item.id+' '+name,'torso')}
 function dot(x,y,r,col){const z=f.frontZ(x,y);if(z==null)return;const g=new T.SphereGeometry(r,16,12);g.scale(1,1,.5);g.translate(x,y,z+.018);push(g,meshMaterial(T,col),item.id+' button','torso')}
 const end=f.end
 if(cfg.neck==='v'){const pts=[];for(let i=0;i<=24;i++){let x=lerp(-.43,.43,i/24),y=lerp(cfg.depth,-1.39,smooth(0,.45,Math.abs(x)))-.035;pts.push([x,y])}line(pts,.023,mat,'neck rib')}
 if(cfg.style==='v-neck-pearl-knit')for(const x of [-.24,-.16,-.08,0,.08,.16,.24]){
  const y=lerp(cfg.depth,-1.39,smooth(0,.45,Math.abs(x)))-.035,z=f.frontZ(x,y);if(z!=null)dot(x,y,.027,'#fbf4dd')
 }
 if(cfg.style==='tie-layered-knit'){
  const g=new T.SphereGeometry(1,24,16);g.scale(.10,.38,.034);g.rotateZ(-.25);g.translate(.24,-1.96,.55);push(g,meshMaterial(T,inner),item.id+' sculpted tie','torso')
  dot(.20,-1.58,.095,'#aca08f')
 }
 if(cfg.style==='deep-v-knit'){
  for(const x of [-.55,.55]){line([[x-.12,-2.12],[x+.12,-2.18]],.025,meshMaterial(T,'#efe5d6'),'sleeve stripe')}
 }
 if(cfg.style==='puff-layered-knit'){line([[-.16,-1.68],[-.16,end+.28]],.011);for(let y=-1.89;y>end+.30;y-=.25)dot(-.16,y,.024,'#fff8e6')}
 if(cfg.style==='ivory-v-knit')dot(.45,-1.94,.030,'#766858')
 if(cfg.neck==='high'){
  const g=new T.CylinderGeometry(.365,.433,.22,64,8,true);g.scale(1,1,.88);g.translate(0,-1.35,0)
  push(g,meshMaterial(T,base.clone().multiplyScalar(.94),{side:T.DoubleSide}),item.id+' raised collar','torso')
 }
 if(cfg.style==='button-coat'){
  for(const sign of [-1,1]){
   const points=[[.26,-1.45],[.62,-1.90],[.36,-1.93],[.47,-2.07],[.08,-2.60]].map(([x,y])=>[x*sign,y])
   const v=points.map(([x,y])=>[x,y,(f.frontZ(x,y)??.44)+.04]),g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(v.flat(),3))
   g.setIndex(T.ShapeUtils.triangulateShape(points.map(([x,y])=>new T.Vector2(x,y)),[]).flat());g.computeVertexNormals()
   push(g,meshMaterial(T,base.clone().multiplyScalar(1.10),{side:T.DoubleSide}),item.id+' folded lapel','torso')
   line(points,.018,mat,'lapel seam')
  }
  for(let y=-2.65;y>end+.20;y-=.32)dot(-.045,y,.055,'#80614e')
  line([[-.10,-2.61],[-.10,end+.05]],.016)
 }
 if(cfg.style==='fur-high-neck'||cfg.style==='hooded-puffer')line([[0,-1.54],[0,end+.06]],.016)
 if(cfg.style==='belted-high-neck'){
  const y=-2.64,p=[];for(let i=0;i<=72;i++){const a=i/72*Math.PI*2;let x=(rowAt(front.rows,y)+cfg.fit+.008)*Math.sin(a),z=(.49+cfg.fit+.018)*Math.cos(a);p.push([x,y,z])}push(tube(T,p,.065),meshMaterial(T,base.clone().multiplyScalar(.88)),item.id+' belt','torso')
  dot(-.06,y,.10,'#bdac94')
 }
 if(cfg.style==='hooded-puffer'){
  // Hood rests behind collar, physically rounded, not projected from front art.
  const g=new T.TorusGeometry(.465,.12,16,48,Math.PI*1.56);g.rotateX(.80);g.rotateZ(-Math.PI*.27);g.translate(0,-1.50,-.24);push(g,meshMaterial(T,base),item.id+' folded hood','torso')
 }
 return {parts,sourceStyle:cfg.style,frontSilhouette:{hem:front.hem,rows:front.rows.length,alpha:front.alpha},rearPolicy:'plain-pattern-derived',connectedShellVertices:shell.attributes.position.count,shellTopology:shellStats(shell)}
}
