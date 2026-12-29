import {armAlong,shoulderCoverage,shoulderAllowance,shoulderSurfaceLift} from '../../garment-guide.mjs'
import {NECKLINE_ANCHORS,clampVTip} from '../../body-fit-anchors.mjs'
// D2 deterministic fitted fabric shells; separate from selected skin. No remote generation.
// Actual registered photo colours and fitted texture are used as visual input; unobserved backs are estimated.
import {d2RegisteredSourceLayer} from '../../d2-preview-layers.js'
import {validBackSprite} from '../../rear-garment.js?v=rear1'
import {patternId,patternStyle} from '../../photo-fit-rules.js'
import {photoFitLayer,photoFitRearScarfBlouse} from '../../photo-fit.js?v=56'
import {drawFittedGarment} from '../../fitted-garments.js?v=photo38'
import {surface,itemSprite,itemBackSprite} from '../../art.js?v=56-color'
import {buildPantsGeometry,PANTS_CONFIG} from './avatar-pants3d.js'
import {buildSkirtGeometry} from './avatar-skirt3d.js'
import {buildDressFromSource} from './avatar-dress3d.js'
import {buildBootsFromSource} from './avatar-boots3d.js'
import {buildAccessory3D} from './avatar-accessories3d.js'
const PI=Math.PI,S=.23045,OLD_FLOOR=-5.42,AX=44*PI/180,SH=.66
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),sm=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
const rgb=v=>/^#[0-9a-f]{6}$/i.test(v||'')?[1,3,5].map(i=>parseInt(v.slice(i,i+2),16)):[125,110,100]
const yFromPixel=y=>-1.625-(y-437.5)*8.95/875
const pxFromSource=(x,y)=>[Math.round(275+x*875/8.95),Math.round(437.5+(-1.625-y)*875/8.95)]
const styleFor=i=>i.garmentRecipe?.style||({'photo-top-1':'v-knit','photo-top-2':'tie-knit','photo-top-3':'deep-v-layered','photo-top-4':'puff-knit','photo-top-5':'round-knit','photo-outer-1':'fur-high','photo-outer-2':'lapel-coat','photo-outer-3':'cardigan','photo-outer-4':'belted-high','photo-outer-5':'puffer'}[i.id]||'basic-tee')
function textureSampler(item){
 let front=null,back=null
 try{front=item.d2FittedLayer||d2RegisteredSourceLayer(item)||photoFitLayer(item,item.preview||itemSprite(item))||drawFittedGarment(item,surface)}catch{}
 try{const raw=itemBackSprite(item);back=raw?(photoFitLayer({...item,preview:raw},raw)||drawFittedGarment(item,surface,'full',raw)):photoFitRearScarfBlouse(item,item.preview||itemSprite(item))}catch{}
 const get=c=>{if(!c)return null;try{let g=c.getContext?.('2d',{willReadFrequently:true});if(!g){let tmp=surface(c.width,c.height);tmp.getContext('2d').drawImage(c,0,0);c=tmp;g=c.getContext('2d',{willReadFrequently:true})}return {d:g.getImageData(0,0,c.width,c.height).data,w:c.width,h:c.height,l:c.left||0,t:c.top||0}}catch{return null}}
 const f=get(front),b=get(back),base=rgb(item.color),read=(x,y,z)=>{
  const a=z<0?b:f;if(!a)return base;const [px,py]=pxFromSource(x,y),u=px-a.l,v=py-a.t;if(u<0||v<0||u>=a.w||v>=a.h)return base;const k=4*(v*a.w+u);if(a.d[k+3]<180)return base;let pixel=[a.d[k],a.d[k+1],a.d[k+2]];
  // Shoulder/collar texture uses confidence-weighted local smoothing. Do not
  // blur patterns or seams elsewhere on the actual garment.
  if(['top','outer'].includes(item.cat)&&y>-2.08&&y<-1.44&&Math.abs(x)>.30){
   let sum=0,acc=[0,0,0];const radius=2;
   for(let sy=-radius;sy<=radius;sy++)for(let sx=-radius;sx<=radius;sx++){
    const xx=u+sx,yy=v+sy;if(xx<0||yy<0||xx>=a.w||yy>=a.h)continue;
    const j=(yy*a.w+xx)*4;if(a.d[j+3]<190)continue;const rgb=[a.d[j],a.d[j+1],a.d[j+2]];
    const distance=Math.max(...rgb.map((c,k)=>Math.abs(c-base[k])));if(distance>85)continue;
    const weight=Math.exp(-(sx*sx+sy*sy)/4);sum+=weight;acc=acc.map((c,k)=>c+rgb[k]*weight)
   }
   if(sum)pixel=acc.map(c=>Math.round(c/sum));
  }
  if(item._textureMainOnly&&Math.max(...pixel.map((x,i)=>Math.abs(x-base[i])))>72)return base;return pixel
 }
 const profile=new Map();let hem=null;
 if(f){for(let py=430;py<=810;py++){let n=0;for(let px=260;px<=290;px+=3){let u=px-f.l,v=py-f.t;if(u>=0&&v>=0&&u<f.w&&v<f.h&&f.d[4*(v*f.w+u)+3]>150)n++}if(n>=3)hem=yFromPixel(py)}}
 const width=y=>{const [,py]=pxFromSource(0,y);if(profile.has(py))return profile.get(py);let lo=275,hi=275;if(f){const v=py-f.t;if(v>=0&&v<f.h)for(let p=192;p<=358;p++){const u=p-f.l;if(u>=0&&u<f.w&&f.d[4*(v*f.w+u)+3]>150){lo=Math.min(lo,p);hi=Math.max(hi,p)}}}const r=Math.max(0,(hi-lo)/2*8.95/875);profile.set(py,r);return r}
 return {read,base,front:!!f,back:!!b,hem,width}
}
function material(T,item,vertex=true){const opacity=clamp((item.materialOpacity??100)/100);return new T.MeshStandardMaterial({color:vertex?0xffffff:item.color,vertexColors:vertex,roughness:.82,metalness:0,side:T.DoubleSide,transparent:opacity<1,opacity,depthWrite:opacity===1})}
const sourcePoint=(p,i)=>[p.getX(i),-p.getZ(i),p.getY(i)]
const toGl=(x,y,z)=>[x,z,-y]
const nameFor=(rig,index)=>rig.skeleton.bones[index].name
function neckBoundary(item,x,z){
 const s=styleFor(item),u=Math.abs(x),front=z>0.08,vTip=yFromPixel(clampVTip(item.necklineFit?.tipY??(['deep-v','deep-v-layered','deep-v-knit-outer','attached-scarf-v'].includes(s)?NECKLINE_ANCHORS.vY:473)))
 if(s.includes('offshoulder')||s==='one-shoulder')return (-1.87+(s==='one-shoulder'&&x<0?.36:0))
 if(s==='halter-neck')return (-1.78+.35*sm(.18,.45,u))
 if(s==='camisole'||item.layerRole==='inner'&&item.garmentRecipe?.kind==='sleeveless'){
  if(!front)return -1.74
  const scoop=yFromPixel(NECKLINE_ANCHORS.camisoleY)
  return scoop+(.68*sm(.18,.56,u))
 }
 if(s.includes('v-')||s==='v-knit'||s==='round-knit'||s==='cardigan'||s==='attached-scarf-v'||s==='lapel-coat'){
  return front?vTip+(-1.36-vTip)*clamp(u/.44):-1.40
 }
 if(s==='square-neck')return (u<.37?-1.89:-1.42)
 if(s==='boat-neck')return -1.64+.15*sm(.32,.60,u)
 if(s==='u-neck')return front?yFromPixel(NECKLINE_ANCHORS.uY)+.26*sm(0,.43,u):-1.44
 if(s==='sweetheart-neck'||s==='cowl-neck')return front?-2.02+.54*sm(.0,.47,u):-1.44
 if(s.includes('high')||s==='turtleneck'||s==='puffer')return -1.23
 return front?-1.75+.31*sm(0,.43,u):-1.41
}
function sleeveLength(item){
 const s=styleFor(item)
 if(s==='camisole'||s==='halter-neck'||item.sleeve==='none'||item.garmentRecipe?.kind==='sleeveless')return 0
 if(item.sleeve==='short'||s==='puff-knit'||s==='tie-knit')return .48
 if(item.sleeve==='three-quarter')return 1.08
 return item.cat==='outer'?1.42:1.32
}
function torsoHem(item){const s=styleFor(item);if(item.cat==='outer')return s==='lapel-coat'?-3.65:s==='belted-high'?-3.48:s==='fur-high'?-3.40:-3.13;if(item.garmentRecipe?.fit==='crop')return -2.60;return s==='puff-knit'?-3.03:-3.10}
function armLocal(x,y){return armAlong(x,y)}
function garmentShell(T,rig,item){
 const source=rig.mesh.geometry,p=source.attributes.position,n=source.attributes.normal,si=source.attributes.skinIndex,sw=source.attributes.skinWeight,indices=source.index.array
 const style=styleFor(item),sleeve=sleeveLength(item),fit=item.garmentRecipe?.fit||'regular',outer=item.cat==='outer',tex=textureSampler(item),desiredHem=item._targetHem??(tex.hem&&tex.hem>=-4.05&&tex.hem<=-2.45?tex.hem:torsoHem(item)),hem=Math.max(desiredHem,-3.36)
 const hw=i=>{let a=0;for(let k=0;k<4;k++)if(/^Hand\./.test(nameFor(rig,si.array[i*4+k])))a+=sw.array[i*4+k];return a};
 const aw=i=>{let a=0;for(let k=0;k<4;k++)if(/^(Upper|Fore|Hand)\./.test(nameFor(rig,si.array[i*4+k])))a+=sw.array[i*4+k];return a}
 const bodyWidths=new Map(),topByX=new Map();for(let i=0;i<p.count;i++){const [x,y]=sourcePoint(p,i);if(y<-1.25&&y>-2.3&&Math.abs(x)>.30){const q=Math.round(Math.abs(x)*60);topByX.set(q,Math.max(topByX.get(q)??-3,y))}if(aw(i)<.18&&y>-3.5){const k=Math.round(y*30);bodyWidths.set(k,Math.max(bodyWidths.get(k)||0,Math.abs(x)))}}
 const ease=(item._ease??(outer?.13:item.layerRole==='inner'?.027:.058))+({slim:-.022,oversized:.075,avantgarde:.14}[fit]||0)+(style==='puffer'?.075:0)
 // Clip actual source triangle edges against an analytic neckline/hem/cuff
 // field. Interpolate weights at the exact crossing, avoiding stair-stepped necklines.
 const d=new Float32Array(p.count),records=[],cache=new Map(),positions=[],normals=[],weights=[],joints=[],colors=[],tri=[],c=new T.Color()
 for(let i=0;i<p.count;i++){const [x,y,z]=sourcePoint(p,i),arm=aw(i),t=armLocal(x,y);const torso=Math.min(y-hem,neckBoundary(item,x,z)-y),armField=sleeve>0?Math.min(sleeve-t,(style.includes('offshoulder')?-1.88:-1.31)-y):-1;d[i]=item._bodyRegion==='gloves'?(hw(i)-.20)*2:item._bodyRegion==='bottom'?Math.min(y+3.90,-3.02-y,.82-Math.abs(x),.22-arm):item._bodyRegion==='socks'?Math.min(-4.75-y,.80-Math.abs(x),.22-arm):shoulderCoverage(arm,torso,armField,sleeve)}
 const widthAt=y=>{let sum=0,count=0;for(let k=-3;k<=3;k++){const n=bodyWidths.get(Math.round(y*30)+k);if(n){sum+=n;count++}}return count?sum/count:.60}
 const topAt=x=>{const k=Math.round(Math.abs(x)*60);let max=-Infinity;for(let a=-2;a<=2;a++){const q=topByX.get(k+a);if(q!=null)max=Math.max(max,q)}return max};
 const photoWidthAt=y=>{let sum=0,count=0;for(const k of [-.05,0,.05]){const n=tex.width(y+k);if(n>0){sum+=n;count++}}return count?sum/count:0}
 function get(i){const [x,y,z]=sourcePoint(p,i),arm=aw(i),t=armLocal(x,y),torsoFactor=1-sm(.09,.38,arm),offset=ease+shoulderAllowance(style,fit,arm,x,y)+(outer&&desiredHem<-3.40&&arm<.18?(.115+.145*sm(.04,.36,-z))*sm(-2.58,-3.12,y):0)+(style==='puffer'?.026*(torsoFactor*Math.cos(y*16)+(1-torsoFactor)*Math.cos(t*16))*(.55+.45*sm(.20,.55,Math.abs(t))):0)+(style==='puff-knit'?.09*sm(.10,.40,arm)*Math.exp(-((t-.28)**2)/.06):0),p0=[p.getX(i)+n.getX(i)*(offset+(torsoFactor*sm(-1.78,-2.10,y)*clamp(photoWidthAt(y)-widthAt(y)-ease,0,.14))),p.getY(i)+n.getY(i)*offset,p.getZ(i)+n.getZ(i)*offset-shoulderSurfaceLift(x,y,topAt(x),sleeve,style)],nn=[n.getX(i),n.getY(i),n.getZ(i)],w=new Map();for(let j=0;j<4;j++)w.set(si.array[i*4+j],(w.get(si.array[i*4+j])||0)+sw.array[i*4+j]);const sample=tex.read(x,y,z);c.setRGB(sample[0]/255,sample[1]/255,sample[2]/255,T.SRGBColorSpace);return{p:p0,n:nn,w,c:[c.r,c.g,c.b]}}
 function emit(rec,key){if(cache.has(key))return cache.get(key);const k=positions.length/3;cache.set(key,k);positions.push(...rec.p);normals.push(...rec.n);colors.push(...rec.c);let w=[...rec.w].filter(x=>x[1]>1e-8).sort((a,b)=>b[1]-a[1]).slice(0,4),sum=w.reduce((a,b)=>a+b[1],0);for(let j=0;j<4;j++){joints.push(w[j]?.[0]??0);weights.push(w[j]?w[j][1]/sum:0)}return k}
 function point(i){return emit(get(i),'v'+i)}
 function edge(i,j){const key='e'+Math.min(i,j)+','+Math.max(i,j);if(cache.has(key))return cache.get(key);const a=get(i),b=get(j),t=d[i]/(d[i]-d[j]),mix=(l,r)=>l.map((v,k)=>v+(r[k]-v)*t),w=new Map();for(const [k,v] of a.w)w.set(k,v*(1-t));for(const [k,v] of b.w)w.set(k,(w.get(k)||0)+v*t);const nn=new T.Vector3(...mix(a.n,b.n)).normalize().toArray();return emit({p:mix(a.p,b.p),n:nn,w,c:mix(a.c,b.c)},key)}
 for(let k=0;k<indices.length;k+=3){const input=[indices[k],indices[k+1],indices[k+2]],poly=[];for(let i=0;i<3;i++){const a=input[i],b=input[(i+1)%3],inside=d[a]>=0,next=d[b]>=0;if(inside)poly.push(point(a));if(inside!==next)poly.push(edge(a,b))}for(let j=1;j<poly.length-1;j++)tri.push(poly[0],poly[j],poly[j+1])}
 if(!tri.length)throw Error('D2 garment shell empty '+item.id)
 // A real thickness lip joins exterior boundary to an inward rim while keeping the neckline/cuffs open.
 const edgeCounts=new Map();for(let i=0;i<tri.length;i+=3)for(const [a,b] of [[tri[i],tri[i+1]],[tri[i+1],tri[i+2]],[tri[i+2],tri[i]]]){const key=Math.min(a,b)+','+Math.max(a,b),r=edgeCounts.get(key);if(r)r.count++;else edgeCounts.set(key,{a,b,count:1})}
 const inner=new Map(),rim=id=>{if(inner.has(id))return inner.get(id);const k=positions.length/3;inner.set(id,k);for(let j=0;j<3;j++){positions.push(positions[id*3+j]-normals[id*3+j]*.018);normals.push(-normals[id*3+j]);colors.push(colors[id*3+j]*.87)}for(let j=0;j<4;j++){joints.push(joints[id*4+j]);weights.push(weights[id*4+j])}return k}
 for(const {a,b,count} of edgeCounts.values())if(count===1){const ia=rim(a),ib=rim(b);tri.push(a,b,ia,b,ib,ia)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(tri)
 const mesh=new T.SkinnedMesh(g,material(T,item));mesh.name=item.id+' D2 fitted fabric';mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;rig.visual.add(mesh);mesh.bind(rig.skeleton,new T.Matrix4())
 const meshes=[mesh];if((outer||item._longShell)&&desiredHem<-3.40)meshes.push(longLowerShell(T,rig,item,tex,desiredHem,ease,mesh));
 return {meshes,style,vertices:positions.length/3,source:'D2 surface fitted shell, actual registered photo palette/texture',textureFront:tex.front,textureBack:tex.back,opening:style,sleeveLength:sleeve}
}
function longLowerShell(T,rig,item,tex,end,ease,upper){
 // A long coat/dress falls as one fabric volume around pelvis and legs,
 // not a skin-tight projection of each thigh. Open bottom, real front/rear.
 const N=80,M=24,top=-3.20,p=[],normal=[],c=[],uv=[],ix=[],joints=[],weights=[],col=new T.Color(),idx=n=>rig.skeleton.bones.findIndex(b=>b.name===n)
 // Measure the actual upper shell cross-section at the overlap, excluding arms.
 // This joins the extended hem to the fitted torso rather than leaving a floating cylinder.
 const a=upper.geometry.attributes,profile=Array.from({length:N},()=>null)
 for(let i=0;i<a.position.count;i++){const x=a.position.getX(i),z=a.position.getY(i),y=-a.position.getZ(i);if(Math.abs(y-top)>.095)continue
  let arm=0;for(let j=0;j<4;j++)if(/^(Upper|Fore|Hand)\./.test(nameFor(rig,a.skinIndex.array[i*4+j])))arm+=a.skinWeight.array[i*4+j];if(arm>.20)continue
  const angle=(Math.atan2(x,z)+2*PI)%(2*PI),k=Math.round(angle/(2*PI)*N)%N,r=Math.hypot(x,z)
  if(!profile[k]||r>profile[k])profile[k]=r
 }
 const sampleRing=j=>{let sum=0,w=0,m=0;for(let k=-9;k<=9;k++){const r=profile[(j+k+N)%N];if(r){const a=Math.exp(-k*k/11);sum+=a*r;w+=a;m=Math.max(m,r*a)}}return w?Math.max(sum/w,m):null}
 for(let i=0;i<=M;i++){const t=i/M,y=top+(end-top)*t,rx=Math.max((item.cat==='outer'?.79:.65)+ease,tex.width(y)||.72)+.035*t,rz=(item.cat==='outer'?.70:.54)+ease+.045*t
  for(let j=0;j<=N;j++){const a=j/N*2*PI,join=sampleRing(j%N),blend=sm(0,.32,t),targetX=rx*Math.sin(a),targetZ=rz*Math.cos(a),clearance=item.cat==='outer'?(.035+.055*Math.max(0,-Math.cos(a))):.018,radius=join?join+clearance*sm(0,.16,t):null,x=radius?radius*Math.sin(a)*(1-blend)+targetX*blend:targetX,z=radius?radius*Math.cos(a)*(1-blend)+targetZ*blend:targetZ,sample=tex.read(x,y,z),sway=.34*sm(-3.35,-4.0,y),lr=sm(-.40,.40,x);p.push(...toGl(x,y,z));col.setRGB(sample[0]/255,sample[1]/255,sample[2]/255,T.SRGBColorSpace);c.push(col.r,col.g,col.b);joints.push(idx('Pelvis'),idx('Thigh.L'),idx('Thigh.R'),0);weights.push(1-sway,sway*(1-lr),sway*lr,0)}
 }
 for(let i=0;i<M;i++)for(let j=0;j<N;j++){let a=i*(N+1)+j,b=a+N+1;ix.push(a,b,a+1,b,b+1,a+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));g.setIndex(ix);g.computeVertexNormals();const m=new T.SkinnedMesh(g,material(T,item));m.name=item.id+' continuous long garment hem';m.frustumCulled=false;m.castShadow=true;rig.visual.add(m);m.bind(rig.skeleton,new T.Matrix4());return m
}
function attachedScarf(T,rig,item,color){
 const points=[[-.09,-2.55,.67],[-.22,-2.12,.61],[-.27,-1.68,.40],[-.30,-1.46,.16],[-.28,-1.42,-.13],[-.17,-1.42,-.29],[0,-1.43,-.34],[.17,-1.42,-.29],[.28,-1.42,-.13],[.30,-1.46,.16],[.24,-1.68,.40],[.15,-2.10,.63],[.16,-2.67,.69]]
 const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z+(z>.05?.11*sm(.05,.35,z):z<-.05?-.08*sm(.05,.30,-z):0)))),p=[],ix=[],joints=[],weights=[],C=48,W=7,idx=n=>rig.skeleton.bones.findIndex(b=>b.name===n)
 for(let i=0;i<=C;i++){const t=i/C,q=curve.getPointAt(t),tang=curve.getTangentAt(t),side=new T.Vector3(-tang.y,tang.x,0).normalize(),width=.075+.03*Math.abs(t-.5)*2;for(let j=0;j<=W;j++){const r=q.clone().addScaledVector(side,(j/W-.5)*2*width);p.push(...toGl(r.x,r.y,r.z));const w=sm(-1.85,-1.46,r.y);joints.push(idx('Chest'),idx('Neck'),0,0);weights.push(1-w,w,0,0)}}
 for(let i=0;i<C;i++)for(let j=0;j<W;j++){let a=i*(W+1)+j,b=a+W+1;ix.push(a,b,a+1,a+1,b,b+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));const m=new T.SkinnedMesh(g,material(T,{color,materialOpacity:item.scarfOpacity??100},false));m.name=item.id+' continuous neck scarf';m.frustumCulled=false;rig.visual.add(m);m.bind(rig.skeleton,new T.Matrix4());return m
}
function combinedTop(T,rig,item){
 const style=styleFor(item),innerColor=item.accentColor||item.scarfColor
 if(!innerColor||item.layerRole==='outer-knit')return garmentShell(T,rig,item)
 const inner={...item,id:item.id+'-blouse-inner',cat:'top',color:innerColor,materialOpacity:item.blouseOpacity??100,layerRole:'inner',sleeve:'long',garmentRecipe:{...item.garmentRecipe,kind:'shirt',style:'plain-blouse'},_ease:.032,d2FittedLayer:null}
 const outside={...item,_ease:.086,_textureMainOnly:true,sleeve:style==='deep-v-layered'?'long':'short',garmentRecipe:{...item.garmentRecipe,style:style==='deep-v-layered'?'deep-v':'crew-neck'}}
 const a=garmentShell(T,rig,inner),b=garmentShell(T,rig,outside),scarf=attachedScarf(T,rig,item,item.scarfColor||innerColor)
 return {style,source:'Independent inner blouse, knit and continuous attached scarf on same D2 skeleton',meshes:[...a.meshes,...b.meshes,scarf],textureFront:true}
}
function mapY(y){const a=[[-5.42,-5.35],[-4.91,-5.041],[-4.10,-4.26],[-3.50,-3.59],[-3.04,-2.91],[-2.915,-2.74],[-1.73,-1.73],[-1.13,-1.13]];let i=0;while(i<a.length-2&&y>a[i+1][0])i++;let [p,q]=a.slice(i,i+2);return p[1]+(q[1]-p[1])*(y-p[0])/(q[0]-p[0])}
function deformOld(x,y,z,cat,arm=false){
 if(arm){const side=x<0?-1:1,t=clamp((-1.62-y)/1.66),oldCenter=.76+.40*t,newT=1.41*t;return [side*(SH+newT*Math.sin(AX)+(Math.abs(x)-oldCenter)*.92),-1.73-newT*Math.cos(AX)+(Math.abs(x)-oldCenter)*.19,z]}
 if(cat==='bottom'||cat==='skirt'||cat==='shoes'||cat==='dress'){let yy=mapY(y),depth=1+.19*sm(-3.8,-3.0,y);return [cat==='shoes'?(x<0?-1:1)*.39+(x-(x<0?-1:1)*.5)*.92:cat==='bottom'?x-(x<0?-1:1)*.075*sm(-3.3,-4.1,y)*sm(.1,.4,Math.abs(x)):x,yy,z*depth+(cat==='skirt'?Math.sign(z)*.15*sm(3.9,4.85,-yy)*Math.min(1,Math.abs(z)/.30):0)]}
 return [x,y,z*1.14]
}
function weightsFor(rig,x,y,z,cat,arm=false){
 const side=x<0?'L':'R',idx=n=>rig.skeleton.bones.findIndex(b=>b.name===n)
 let list
 if(arm){const t=armLocal(x,y),e=sm(.64,.90,t);list=[['Upper.'+side,1-e],['Fore.'+side,e]]}
 else if(cat==='bottom'&&-y<4.03){
  // The continuous trouser saddle straddles both thigh roots. Do not assign
  // neighbouring centreline vertices abruptly to opposite moving legs.
  const hip=sm(3.30,3.86,-y),width=.22*(1-sm(3.64,4.03,-y))+.015,lr=sm(-width,width,x)
  list=[['Pelvis',1-hip],['Thigh.L',hip*(1-lr)],['Thigh.R',hip*lr]]
 }
 else if(cat==='shoes'||cat==='bottom'){const k=sm(4.08,4.48,-y),a=sm(4.9,5.12,-y),hip=sm(3.2,3.6,-y);list=[['Pelvis',1-hip],['Thigh.'+side,hip*(1-k)],['Shin.'+side,hip*k*(1-a)],['Foot.'+side,hip*k*a]]}
 else if(cat==='skirt'||cat==='dress'){const sway=.5*sm(3.10,3.8,-y),lr=sm(-.25,.25,x);list=[['Pelvis',1-sway],['Thigh.L',sway*(1-lr)],['Thigh.R',sway*lr]]}
 else if(cat==='bag'){list=[['Chest',.7],['Upper.R',.3]]}
 else if(cat==='handbag'){list=[['Hand.R',1]]}
 else list=[['Chest',1]]
 return list.filter(([n,w])=>w>1e-7).map(([n,w])=>[idx(n),w])
}
function bindExistingPart(T,rig,part,cat,scaled=false,tex=null,item=null){
 if(part.anchor==='head'){const geo=part.geometry.clone();geo.translate(0,(OLD_FLOOR+1.13)*S,0);const obj=new T.Mesh(geo,part.material);obj.name=part.name+' D2';rig.head.add(obj);return obj}
 const g=part.geometry.clone(),p=g.attributes.position,arm=cat==='dress'&&(part.kind==='arm'||/sleeve|cuff/i.test(part.name)),joints=[],weights=[],colors=[],paint=tex&&/joined pelvis|continuous tailored shell|original topology dress shell|^Dress$|Tall boot/.test(part.name||''),col=new T.Color()
 for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(scaled){x/=S;y=y/S+OLD_FLOOR;z/=S}if(paint){const sample=tex.read(x,y,z);col.setRGB(sample[0]/255,sample[1]/255,sample[2]/255,T.SRGBColorSpace);colors.push(col.r,col.g,col.b)}if(cat==='handbag'){x+=.44;y+=.20;z-=.17}let v=deformOld(x,y,z,cat,arm);
 // True D2 hips have greater depth than legacy trousers; reserve fabric ease
 // around both thigh roots without changing the approved body or photo color.
 if(cat==='bottom'){const ease=(1-sm(3.85,4.28,-v[1]))*sm(2.62,3.02,-v[1]);v[2]+=Math.sign(v[2])*(.105*ease*Math.min(1,Math.abs(v[2])/.20));v[0]+=Math.sign(v[0])*.035*ease*Math.min(1,Math.abs(v[0])/.20)}
 if(cat==='dress'&&validBackSprite(item?.backSprite)&&item.backHemExtra>0&&z<0&&!arm)v[1]-=item.backHemExtra*8.95/875*sm(.03,.62,-z)*sm(-3.03,-4.15,y);p.setXYZ(i,...toGl(...v));let ws=weightsFor(rig,...v,cat,arm);for(let j=0;j<4;j++){joints.push(ws[j]?.[0]??0);weights.push(ws[j]?.[1]??0)}}
 p.needsUpdate=true;g.computeVertexNormals();g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));let mat=part.material;if(paint){g.setAttribute('color',new T.Float32BufferAttribute(colors,3));mat=mat.clone();mat.color.set('#fff');mat.vertexColors=true}if(item?.materialOpacity===55||item?.materialOpacity===80){if(mat===part.material)mat=mat.clone();mat.transparent=true;mat.opacity=item.materialOpacity/100;mat.depthWrite=false}const mesh=new T.SkinnedMesh(g,mat);mesh.name=part.name+' D2';mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;rig.visual.add(mesh);mesh.bind(rig.skeleton,new T.Matrix4());return mesh
}

function d2PersonalAccessory(T,rig,item){
 const kind=item.garmentRecipe?.kind||(item.cat==='hat'?'cap':'umbrella'),mat=material(T,item,false),meshes=[];
 const at=(parent,g,name)=>{const m=new T.Mesh(g,mat);m.name=item.id+' '+name;m.castShadow=true;parent.add(m);meshes.push(m);return m}
 const ball=(parent,rx,ry,rz,x,y,z,name)=>{const g=new T.SphereGeometry(1,40,24);g.scale(rx,ry,rz);g.translate(x,y,z);return at(parent,g,name)}
 if(item.cat==='hat'){
  // The head bounds, not a fixed old raster collar, define headwear fit.
  rig.avatar.updateMatrixWorld(true)
  const face=rig.head.getObjectByName('exact master face'),bounds=new T.Box3().setFromObject(face,true),ctr=bounds.getCenter(new T.Vector3()),half=bounds.getSize(new T.Vector3()).multiplyScalar(.5);
  rig.head.worldToLocal(ctr);
  // Measure visible crown hair rather than burying the cap inside the scalp.
  let scalpTop=-Infinity,crownX=0,crownZ=0;const v=new T.Vector3(),faceTop=ctr.y+half.y;
  function scan(node){if(!node.visible)return;if(node.isMesh&&node.geometry?.attributes.position){const p=node.geometry.attributes.position;for(let i=0;i<p.count;i+=3){v.fromBufferAttribute(p,i);node.localToWorld(v);rig.head.worldToLocal(v);scalpTop=Math.max(scalpTop,v.y);if(v.y>faceTop-.25){crownX=Math.max(crownX,Math.abs(v.x-ctr.x));crownZ=Math.max(crownZ,Math.abs(v.z-ctr.z))}}}for(const child of node.children)scan(child)}
  for(const n of rig.head.children)if(!/hat|beret|cap/.test(n.name))scan(n)
  const top=Math.max(faceTop,scalpTop),rx=Math.max(half.x*1.08,crownX+.035),rz=Math.max(half.z*1.10,crownZ+.030),baseY=top-.145,crownH=.18
  if(kind==='beret'){ball(rig.head,rx*1.15,.075,rz*1.12,ctr.x,top+.018,ctr.z,'beret')}
  else {
   const dome=new T.SphereGeometry(1,48,24,0,2*PI,0,Math.PI*.58);dome.scale(rx,crownH,rz);dome.translate(ctr.x,baseY,ctr.z);at(rig.head,dome,'hat crown')
   if(kind==='cap'){ball(rig.head,rx*.83,.018,rz*.57,ctr.x,baseY-.018,ctr.z+rz*.74,'cap visor')}
   if(kind==='bucket'){const g=new T.CylinderGeometry(rx*1.04,rx*1.32,.052,48,1,true);g.translate(ctr.x,baseY-.028,ctr.z);at(rig.head,g,'bucket brim')}
   if(kind==='beanie'){const g=new T.CylinderGeometry(rx*.99,rx*1.02,.055,48,1,true);g.translate(ctr.x,baseY-.016,ctr.z);at(rig.head,g,'knit cuff')}
  }
 }else if(kind==='raincoat'){return garmentShell(T,rig,{...item,cat:'outer',sleeve:'long',garmentRecipe:{schema:1,category:'outer',kind:'windbreaker',style:'lapel-coat',fit:'oversized'}})}
 else if(kind==='gloves'){
  return {...garmentShell(T,rig,{...item,cat:'top',sleeve:'none',_bodyRegion:'gloves',_ease:.022,garmentRecipe:{schema:1,category:'top',kind:'other',style:'basic-tee',fit:'slim'}}),estimated:true}
 }else{
  // Keep the umbrella world-upright while the grip follows the animated hand.
  const shaft=new T.CylinderGeometry(.010,.010,1.16,12);shaft.translate(0,.58,0);const a=at(rig.body,shaft,'umbrella shaft');a.userData.holdAnchor='Hand.R';
  const cap=new T.SphereGeometry(.43,40,20,0,2*PI,0,Math.PI*.48);cap.scale(1,.48,1);cap.translate(0,1.10,0);const c=at(rig.body,cap,'umbrella canopy');c.userData.holdAnchor='Hand.R';rig.updateHeld?.()
 }
 return{source:'Estimated local accessory template based on chosen type and source color',meshes,estimated:true}
}

const sourceByName=(rig,re)=>rig.source.items.filter(i=>re.test(i.name)).map(i=>({name:i.name,geometry:i.geometry.clone(),material:i.material}))
export function buildD2Garment(T,rig,item){
 if(!item?.id||!item.cat)throw Error('D2 item invalid')
 if(item.cat==='top'||item.cat==='outer'){const style=styleFor(item);if(['tie-knit','deep-v-layered','puff-knit'].includes(style)&&item.layerRole!=='outer-knit'&&item.layerMode!=='split')return combinedTop(T,rig,item);const made=garmentShell(T,rig,item);if(item.scarfAttachment==='attached'||style==='attached-scarf-v')made.meshes.push(attachedScarf(T,rig,item,item.scarfColor||item.color));return made}
 if(item.cat==='set'){
  const kind=item.garmentRecipe?.kind||'twoPiece',fit=item.garmentRecipe?.fit||'regular'
  const a=garmentShell(T,rig,{...item,cat:'top',sleeve:item.sleeve||'long',garmentRecipe:{schema:1,category:'top',kind:kind==='tracksuit'?'sweatshirt':'shirt',style:kind==='tracksuit'?'crew-neck':'shirt-collar',fit}})
  const cat=kind==='twoPiece'?'skirt':'bottom',id=cat==='skirt'?'photo-skirt-4':kind==='suit'?'photo-bottom-2':'photo-bottom-1'
  const b=buildD2Garment(T,rig,{...item,id,cat,garmentRecipe:undefined,sleeve:undefined})
  return {source:'Estimated two-piece template, separate upper/lower articulation',meshes:[...a.meshes,...b.meshes],estimated:true}
 }
 if(item.cat==='hat'||item.cat==='accessory')return d2PersonalAccessory(T,rig,item)
 if(item.cat==='scarf')return {source:'Continuous independent neck scarf',meshes:[attachedScarf(T,rig,item,item.color)]}
 if(!/^photo-/.test(item.id)){const template=patternId(item.cat,patternStyle(item.garmentRecipe,item.cat));if(!template)throw Error('가장 가까운 의상 종류를 먼저 골라 주세요.');item={...item,id:template,originalItemId:item.id}}
 if(item.cat==='bottom'){
  const cfg=PANTS_CONFIG[item.id];if(!cfg)throw Error('Unregistered pants template');const copy={...item,color:cfg.color,_d2Pelvis:true},made=buildPantsGeometry(T,copy)
  // Rebuild from the latest sampled source color without changing the original garment ID.
  if(item.color!==cfg.color){const from=new T.Color(cfg.color),to=new T.Color(item.color);for(const q of made.parts){const a=q.geometry.attributes.color;if(a)for(let i=0;i<a.count;i++)a.setXYZ(i,clamp(a.getX(i)*to.r/Math.max(.01,from.r)),clamp(a.getY(i)*to.g/Math.max(.01,from.g)),clamp(a.getZ(i)*to.b/Math.max(.01,from.b)));else if(q.material.color?.getHexString()===from.getHexString())q.material.color.copy(to)}}
  return {...made,meshes:made.parts.map(p=>bindExistingPart(T,rig,p,'bottom',false,textureSampler(item),item))}
 }
 if(item.cat==='skirt'){const made=buildSkirtGeometry(T,item);return {...made,meshes:made.parts.map(p=>bindExistingPart(T,rig,p,'skirt',false,textureSampler(item),item))}}
 if(item.cat==='dress'){const src=sourceByName(rig,/^Dress$|^Rib collar$|^Knit sleeve|^Dress edge|^Dress cuff|^Sphere\.00[678]$/);if(item.id==='photo-dress-3'){const tex=textureSampler(item),desired=tex.hem??-3.80;return garmentShell(T,rig,{...item,cat:'top',sleeve:'long',garmentRecipe:{...item.garmentRecipe,kind:'knit',style:'offshoulder-top',fit:'regular'},_longShell:'dress',_targetHem:desired,_ease:.055})}for(const i of src){i.geometry.scale(S,S,S);i.geometry.translate(0,-OLD_FLOOR*S,0)}
  const made=buildDressFromSource(T,item,src);return {...made,meshes:made.parts.map(p=>bindExistingPart(T,rig,p,'dress',true,textureSampler(item),item))}}
 if(item.cat==='shoes'){const src=sourceByName(rig,/Tall boot|Top welt|Ankle seam|^Sphere\.00[2345]$|^Detail\.00[23]$/);if(item.id==='photo-shoes-1'){for(const p of src){p.material=p.material.clone();if(/Tall boot/.test(p.name))p.material.color.set(item.color)}return {source:'Original boot topology remapped to D2',meshes:src.map(p=>bindExistingPart(T,rig,p,'shoes',false,textureSampler(item),item))}}for(const i of src){i.geometry.scale(S,S,S);i.geometry.translate(0,-OLD_FLOOR*S,0)}const made=buildBootsFromSource(T,item,src);return {...made,meshes:made.parts.map(p=>bindExistingPart(T,rig,p,'shoes',true,textureSampler(item),item))}}
 if(item.cat==='bag'||item.cat==='jewelry'){const made=buildAccessory3D(T,item);return {...made,meshes:made.parts.map(p=>bindExistingPart(T,rig,p,item.id==='photo-bag-2'?'handbag':item.cat,true))}}
 throw Error('Unverified D2 garment category '+item.cat)
}

export function buildD2Neutral(T,rig,which){const item={id:'d2-neutral-'+which,cat:'top',color:'#dce0e1',sleeve:'none',materialOpacity:100,_ease:0.027,_bodyRegion:which==='top'?null:which,garmentRecipe:{schema:1,category:'top',kind:'sleeveless',fit:'regular',style:'camisole'}};return garmentShell(T,rig,item)}

// Dynamic cloth ease for long hems: precompute deformation once, then animate
// with gait weight. Rest geometry, photo color and actual garment length stay unchanged.
export function prepareD2HemMotion(T,meshes,cat){
 if(!['skirt','dress','outer'].includes(cat))return false
 let end=0;for(const m of meshes){const p=m.geometry?.attributes.position;if(!m.isSkinnedMesh||!p)continue;for(let i=0;i<p.count;i++)end=Math.max(end,p.getZ(i))}
 if(end<4.60)return false
 for(const m of meshes){const p=m.geometry?.attributes.position;if(!m.isSkinnedMesh||!p)continue;const delta=new Float32Array(p.count*3);let changed=false
  for(let i=0;i<p.count;i++){const d=p.getZ(i),x=p.getX(i),z=p.getY(i),a=sm(3.60,end,d);if(a<1e-6)continue
   // Open outward along the longitudinal and lateral axes as the feet swing.
   delta[i*3]=x*.15*a;delta[i*3+1]=Math.sign(z)*(1.03*a*Math.min(1,Math.abs(z)/.35));changed=true
  }
  if(changed){m.geometry.morphAttributes.position=[new T.Float32BufferAttribute(delta,3)];m.geometry.morphTargetsRelative=true;m.updateMorphTargets();m.userData.d2HemMotion=true}
 }
 return true
}
export function applyD2HemMotion(meshes,pose){const weight=clamp(pose?.walkWeight||0);for(const m of meshes)if(m.userData.d2HemMotion&&m.morphTargetInfluences)m.morphTargetInfluences[0]=weight}
