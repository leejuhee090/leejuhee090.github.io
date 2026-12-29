import {renderWalkingArtwork} from '../../studio120.js?v=46-neck-layer'
import {hemY,sampleLength,drawFittedGarment} from '../../fitted-garments.js?v=photo38'
import {itemBackSprite,itemSprite} from '../../art.js?v=46-layered'
import {rearPlan} from '../../rear-garment.js?v=rear1'
// Optional Type2 sculpted 3D design review. Never replaces the approved art adapter by default.
export const VOLUMETRIC_V2_ADAPTER='studio120-type2-volumetric.v2'
const S=.0022,W=550,H=875,GROUND=811
const clamp=(a,b,v)=>Math.max(a,Math.min(b,v))
const color=(v,f)=>/^#[0-9a-f]{6}$/i.test(v||'')?v:f
function mask(canvas,face) {
  const result=document.createElement('canvas');result.width=W;result.height=H
  const p=result.getContext('2d');p.drawImage(canvas,0,0)
  p.globalCompositeOperation=face?'destination-in':'destination-out'
  p.beginPath()
  p.moveTo(139,213);p.bezierCurveTo(179,222,216,197,246,171)
  p.bezierCurveTo(241,190,230,201,228,213);p.bezierCurveTo(253,205,277,190,286,157)
  p.bezierCurveTo(315,192,360,208,396,212);p.bezierCurveTo(391,242,384,268,387,287)
  p.bezierCurveTo(385,307,397,326,410,334);p.bezierCurveTo(381,373,331,399,276,401)
  p.bezierCurveTo(217,400,165,377,137,334);p.bezierCurveTo(151,308,154,279,149,252)
  p.bezierCurveTo(145,235,142,220,139,213);p.closePath();p.fill()
  return result
}
function texture(T,canvas) {
  const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.minFilter=T.LinearFilter;t.magFilter=T.LinearFilter
  return t
}
function material(T,c,roughness=.72){return new T.MeshStandardMaterial({color:c,roughness,metalness:0})}
function profileFrom(canvas,y0,y1,minX,maxX,step=5) {
  const data=sourcePixels(canvas), rows=[]
  if(y1<y0)return rows
  y0=Math.round(y0);y1=Math.round(y1)
  for(const y of Array.from({length:Math.floor((y1-y0)/step)+1},(_,i)=>y0+i*step).concat((y1-y0)%step?[y1]:[])) {
    let lo=W,hi=-1, xr=typeof minX==='function'?minX(y):minX, xl=typeof maxX==='function'?maxX(y):maxX
    for(let x=Math.max(0,Math.floor(xr));x<=Math.min(W-1,Math.ceil(xl));x++) {
      if(data[(y*W+x)*4+3]>=90){lo=Math.min(lo,x);hi=Math.max(hi,x)}
    }
    if(hi>=lo) rows.push({y,c:(lo+hi)/2,r:Math.max(2,(hi-lo)/2)})
  }
  const copy=rows.map(p=>({...p}))
  return rows.map((p,i)=>{const a=copy[Math.max(0,i-1)],b=copy[Math.min(copy.length-1,i+1)];return {...p,c:(a.c+2*p.c+b.c)/4,r:(a.r+2*p.r+b.r)/4}})
}
function interpolate(points,step=4) {
  const out=[]
  for(let i=0;i<points.length-1;i++){
    const a=points[i], b=points[i+1], count=Math.max(1,Math.ceil((b[0]-a[0])/step))
    for(let j=0;j<count;j++){const t=j/count;out.push({y:a[0]+(b[0]-a[0])*t,c:a[1]+(b[1]-a[1])*t,r:a[2]+(b[2]-a[2])*t})}
  }
  const a=points.at(-1);out.push({y:a[0],c:a[1],r:a[2]});return out
}
// Real closed elliptical ring surface. The front uses orthographic projection of the approved artwork,
// while side/rear are smooth geometric sections with physically shaded materials. No extruded pixel cells.
function gauss(v,c,r){return Math.exp(-(((v-c)/r)**2))}
function lockPhase(t){return 1.25*Math.sin(t*3.5)-t*.60+2.5*smooth(.52,1,t)}
function smooth(a,b,v){const t=clamp(0,1,(v-a)/(b-a));return t*t*(3-2*t)}
const artworkPixels=new WeakMap()
function sourcePixels(image) {
  if(!artworkPixels.has(image))artworkPixels.set(image,image.getContext('2d',{willReadFrequently:true}).getImageData(0,0,W,H).data)
  return artworkPixels.get(image)
}
// Local rear image projection uses the actual isolated user back image when available.
const surface=(w,h)=>{const x=document.createElement('canvas');x.width=w;x.height=h;return x}
function pantsHem(item){
 if(!item)return null
 const n=Number(item.id?.split('-').pop());return item.id?.startsWith('photo-bottom-')?({1:789,2:727,3:783,4:649,5:783}[n]??769):769
}
function shoeStart(item){
 if(!item)return null
 const n=Number(item.id?.split('-').pop());return item.id?.startsWith('photo-shoes-')?({1:661,2:705,3:702,4:655,5:697}[n]??729):729
}
function rearTexture(T,item,plan,photo) {
 if(!item||!plan)return null
 const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;const g=canvas.getContext('2d')
 const bounds={top:[130,410,290,210],outer:[124,402,302,285],bottom:[177,565,196,Math.max(20,pantsHem(item)-565)],skirt:[164,550,222,Math.max(20,(plan.rearHem||684)-550)],dress:[133,409,284,Math.max(40,(plan.rearHem||727)-409)],set:[133,409,284,318],shoes:[175,665,200,147],bag:[340,496,112,131],jewelry:[180,390,190,120]}[item.cat]
 if(!bounds)return null
 if(plan.source==='photo'&&photo){
  g.drawImage(photo,...bounds);return canvas
 }
 if(plan.rule==='same-hem'){
  // Reuse the existing lower garment textile/detail layer for a same-length rear.
  // Do not copy upper dress buttons or front closures onto its back.
  const fitted=drawFittedGarment(item,surface,'skirt',itemSprite(item))
  if(fitted){g.save();g.beginPath();g.rect(0,550,W,H-550);g.clip();g.drawImage(fitted,fitted.left,fitted.top);g.restore();return canvas}
 }
 if(plan.rule!=='denim-pockets')return null
 // Jeans only: actual garment pigment, back pocket shape, contrast seams, same body anchors.
 const [x,y,w,h]=bounds;baseFill()
 function baseFill(){g.fillStyle=item.color;g.fillRect(x,y,w,h)}
 const color=new T.Color(item.color),stroke='#'+color.clone().multiplyScalar(.62).getHexString(),light='#'+color.clone().lerp(new T.Color('#ded0b7'),.32).getHexString(),fill='#'+color.clone().multiplyScalar(.86).getHexString()
 for(const center of [231,319]){
  const y0=609,half=24
  g.beginPath();g.moveTo(center-half,y0);g.lineTo(center+half,y0);g.lineTo(center+half-3,y0+37);g.lineTo(center,y0+48);g.lineTo(center-half+3,y0+37);g.closePath()
  g.fillStyle=fill;g.fill();g.strokeStyle=stroke;g.lineWidth=3;g.stroke()
  g.beginPath();g.moveTo(center-half+5,y0+8);g.lineTo(center+half-5,y0+8);g.quadraticCurveTo(center,y0+28,center-half+5,y0+8);g.strokeStyle=light;g.lineWidth=1.5;g.stroke()
 }
 return canvas
}
function buildRearSources(T,look){
 const maps={}
 for(const [key,item] of Object.entries(look)){
  const source=itemBackSprite(item),plan=rearPlan(source?item:{...item,backSprite:undefined})
  maps[key]={plan,canvas:rearTexture(T,item,plan,source),backPhotoDecodeFailed:!!item.backSprite&&!source}
 }
 return maps
}
// The texture is a local angular atlas: exact source pixels across the visible front,
// continuous pigment transition at the cheek/side, procedural back (not an observed back photo).
function ringAtlas(T,rows,source,baseColor,opts,minY,maxY) {
  const c=document.createElement('canvas');c.width=opts.remote?256:512;c.height=Math.min(opts.remote?300:600,Math.max(64,rows.length*(opts.remote?2:4)))
  const p=c.getContext('2d'),out=p.createImageData(c.width,c.height), src=sourcePixels(source.image),base=new T.Color(baseColor),rearSrc=opts.rearSource?sourcePixels(opts.rearSource):null
  const srgb=base.clone().convertLinearToSRGB(), rgb=[srgb.r*255,srgb.g*255,srgb.b*255]
  const rowColors=new Map()
  const cols=Array.from({length:c.width},(_,x)=>{const a=-Math.PI/2+2*Math.PI*x/(c.width-1);return {sin:Math.sin(a),front:smooth(.01,.35,Math.cos(a)),back:smooth(.02,.55,-Math.cos(a)),angle:a,hairAngle:8*a,rib:.93+.07*Math.cos(a*24)}})
  for(let y=0;y<c.height;y++){
    const index=y/(c.height-1)*(rows.length-1),i=Math.floor(index),a=rows[i],b=rows[Math.min(rows.length-1,i+1)],blend=index-i
    const row={y:a.y+(b.y-a.y)*blend,c:a.c+(b.c-a.c)*blend,r:a.r+(b.r-a.r)*blend}, t=clamp(0,1,(row.y-minY)/Math.max(1,maxY-minY))
    const py=Math.round(clamp(0,H-1,clamp(minY,maxY,row.y))),phase=lockPhase(t),hairShade=.77+.17*Math.sin(Math.PI*t)
    let rowRgb=rgb
    if(opts.rearColorForRow){const col=opts.rearColorForRow(py);if(!rowColors.has(col)){const k=new T.Color(col).convertLinearToSRGB();rowColors.set(col,[k.r*255,k.g*255,k.b*255])}rowRgb=rowColors.get(col)}
    for(let x=0;x<c.width;x++){
      const col=cols[x]
      const px=Math.round(clamp(0,W-1,row.c+row.r*col.sin))
      const si=(py*W+px)*4,di=(y*c.width+x)*4
      const front=col.front,alpha=src[si+3]/255
      const strand=col.hairAngle+phase
      const shade=opts.hair?hairShade+.18*Math.cos(strand)+.054*Math.cos(strand*2)+.025*Math.cos(strand*3):opts.quilt?.94-.14*Math.pow(Math.max(0,Math.cos(row.y/11*Math.PI)),12):opts.rib?col.rib:1
      const use=front*alpha
      const rearY=Math.round(clamp(0,H-1,row.y+(opts.backHemDelta||0)*col.back*smooth(0,1,t))),rearX=W-1-px,ri=(rearY*W+rearX)*4
      const rearUse=rearSrc?col.back*rearSrc[ri+3]/255:0
      for(let q=0;q<3;q++){const fallback=src[si+q]*use+rowRgb[q]*shade*(1-use);out.data[di+q]=Math.round(clamp(0,255,fallback*(1-rearUse)+(rearSrc?rearSrc[ri+q]:0)*rearUse))}
      out.data[di+3]=opts.head||opts.hair||opts.alphaSurface?Math.round(255*(1-front+front*alpha)):255
    }
  }
  p.putImageData(out,0,0);return texture(T,c)
}
// Real closed elliptical ring surface with smooth vertex normals: no raster-cell side walls.
function rounded(T,parent,rows,pivot,tex,backColor,opts={}) {
  if(rows.length<2)return null
  const N=opts.remote?40:80,pos=[],uv=[],idx=[],maxR=Math.max(...rows.map(r=>r.r))
  const first=rows[0],last=rows.at(-1), cap=opts.hair||opts.head?.6:4
  // Smooth caps extend into adjacent joint segments, except the grounded sole.
  const endCap=opts.floor?0:cap
  // A skirt/dress has a real continuous hem rim, not a rounded thigh-like taper.
  // Keep the final full-width ring through the hem, then close just inside the underside.
  const trailing=opts.hemPanel?[{...last,y:last.y+.02,r:last.r},{...last,y:last.y+.025,r:last.r*.92},{...last,y:last.y+.03,r:.08}]:
    [{...last,y:last.y+endCap*.55,r:last.r*.72},{...last,y:last.y+Math.max(.05,endCap),r:.08}]
  rows=[{...first,y:first.y-cap,r:.08},{...first,y:first.y-cap*.5,r:first.r*.72},...rows,...trailing]
  const minY=first.y,maxY=last.y
  for(let i=0;i<rows.length;i++){
    const row=rows[i],t=clamp(0,1,(row.y-minY)/Math.max(1,maxY-minY))
    for(let j=0;j<=N;j++){
      const angle=-Math.PI/2+2*Math.PI*j/N,f=Math.cos(angle),sx=Math.sin(angle)
      const strand=8*angle+lockPhase(t)
      const lowerCurl=opts.hair?gauss(t,.86,.14):0
      const ridge=opts.hair?(Math.cos(strand)*.029+Math.cos(strand*2)*.006)*(0.28+.72*Math.sin(Math.PI*t)) + lowerCurl*(.009+.026*Math.cos(strand)):opts.rib?Math.sin(angle*24)*.0015:0
      // Vertical cranial taper prevents the broad front bob silhouette becoming a rectangular profile.
      const cranial=opts.hair?.12+.88*Math.sqrt(Math.max(0,1-((t-.49)/.52)**2)):opts.head?.20+.80*Math.sqrt(Math.max(0,1-((t-.50)/.53)**2)):1
      const shape=opts.shoe?.68+.48*smooth(.24,.82,t):opts.torso?.83+.18*Math.sin(Math.PI*t):opts.sleeve?.88+.10*Math.sin(Math.PI*t)+.07*gauss(t,.89,.13):opts.hemPanel?.86+.18*t:1
      const depth=(opts.depth||.16)*Math.pow(Math.max(.001,row.r/maxR),.75)*cranial*shape
      const radialRidge=opts.hair ? ridge*clamp(0,1,-f)*cranial/S : 0
      const x=row.c+(row.r+radialRidge)*sx,y=row.y+(opts.backHemDelta||0)*smooth(.02,.70,-f)*smooth(0,1,t)
      const front=Math.max(0,f), rear=Math.max(0,-f)
      // Chin, cheeks, nose and lips are subtle sculpted relief, not new painted facial features.
      const relief=opts.head ? smooth(.20,.85,front)*(
        .028*gauss(x,275,19)*gauss(y,320,16) +
        .009*gauss(x,275,22)*gauss(y,345,8) +
        .012*(gauss(x,185,36)+gauss(x,365,36))*gauss(y,320,37) -
        .004*(gauss(x,212,27)+gauss(x,335,27))*gauss(y,285,24)
      ):0
      const center=(opts.centerZ||0)+(opts.hair?-.026*smooth(.64,1,t):opts.shoe?.055*smooth(.32,.9,t):0)
      const z=center+(depth+ridge*cranial)*f+relief-(opts.hair?.021*lowerCurl*rear:0)
      pos.push((x-pivot[0])*S,(pivot[1]-y)*S,z)
      uv.push(j/N,1-i/(rows.length-1))
    }
  }
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<N;j++){
    const a=i*(N+1)+j,b=a+N+1;idx.push(a,b,b+1,a,b+1,a+1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingSphere()
  // Smooth the shared wrapping seam normals (duplicated vertex only for UV stitching).
  const normals=geo.attributes.normal, tmp=new T.Vector3()
  for(let i=0;i<rows.length;i++){const a=i*(N+1),b=a+N;tmp.set(normals.getX(a)+normals.getX(b),normals.getY(a)+normals.getY(b),normals.getZ(a)+normals.getZ(b)).normalize();normals.setXYZ(a,tmp.x,tmp.y,tmp.z);normals.setXYZ(b,tmp.x,tmp.y,tmp.z)}
  normals.needsUpdate=true
  const atlas=ringAtlas(T,rows,tex,backColor,opts,minY,maxY)
  const mat=opts.remote?new T.MeshBasicMaterial({map:atlas,alphaTest:.15,side:T.DoubleSide}):new T.MeshStandardMaterial({map:atlas,roughness:opts.hair?.46:.82,alphaTest:.15,side:T.DoubleSide})
  // The original raster includes frontal lighting. Preserve its color in the frontal arc,
  // progressively use the room's physical lighting on newly modeled side/rear surfaces.
  if(!opts.remote)mat.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','float studioFront = smoothstep(0.12, 0.64, sin(vMapUv.x * 6.2831853)); outgoingLight = mix(outgoingLight, diffuseColor.rgb, studioFront);\n#include <opaque_fragment>')}
  if(!opts.remote)mat.customProgramCacheKey=()=> 'studio120-angular-atlas.v3'
  const mesh=new T.Mesh(geo,mat);mesh.name=opts.name||'rounded mesh';mesh.castShadow=true;mesh.receiveShadow=true
  parent.add(mesh);return mesh
}
function group(T,parent,x,y,px=275,py=GROUND,name=''){
  const g=new T.Group();g.position.set((x-px)*S,(py-y)*S,0);g.name=name;parent.add(g);return g
}
function sphere(T,p,c,x,y,z,sx,sy,sz){
  const o=new T.Mesh(new T.SphereGeometry(1,24,16),material(T,c,.48));o.position.set(x,y,z);o.scale.set(sx,sy,sz);p.add(o);return o
}
function* buildVolumetricRigV2(T,snapshot,artwork,options={}) {
  const sculpt=(...args)=>{const opts=args.pop();return rounded(...args,{...opts,remote:options.remote===true})}
  if(artwork?.avatarType!==2||!artwork.face||!artwork.body)throw Error('Type2 원본만 지원하는 3D 검토 모델이에요.')
  const mappedCats=new Set(['top','bottom','skirt','outer','dress','shoes','set','bag','jewelry'])
  const unsupportedGarmentIds=Object.entries(artwork.look||{}).filter(([cat])=>!mappedCats.has(cat)).map(([,item])=>item.id)
  const mappedLook=Object.fromEntries(Object.entries(artwork.look||{}).filter(([cat])=>mappedCats.has(cat)))
  if(unsupportedGarmentIds.length||mappedLook.bag||mappedLook.jewelry){artwork=renderWalkingArtwork(snapshot.appearance,Object.fromEntries(Object.entries(mappedLook).filter(([cat])=>!['bag','jewelry'].includes(cat))));artwork.look=mappedLook}
  const avatar=new T.Group(),body=new T.Group();avatar.add(body);avatar.name='Type2 sculpted detail study'
  const headY=388,head=group(T,body,275,headY,275,GROUND,'head')
  const skin='#e6bfad',hair='#744b3f',faceTex=texture(T,mask(artwork.face,true)),hairTex=texture(T,mask(artwork.face,false)),clothesTex=texture(T,artwork.body)
  // The visible face and attached hair are separate curved forms. Bob silhouette and face UV refer to actual Type2 PNG.
  sculpt(T,head,interpolate([[134,275,30],[158,275,99],[200,275,134],[240,275,143],[284,275,145],[322,275,140],[350,275,122],[375,275,89],[393,275,51],[401,275,3]]),[275,headY],faceTex,skin,{depth:.262,centerZ:.118,head:true,name:'cheek & face volume'})
  yield;
  const bobRows=profileFrom(artwork.face,30,410,43,508,4).map(row=>{
    const t=(row.y-30)/380
    // Only soften crown and underside; retain the dominant frontal silhouette.
    return {...row,r:row.r*(.36+.64*smooth(0,.105,t))*(1-.22*smooth(.91,1,t))}
  })
  sculpt(T,head,bobRows,[275,headY],hairTex,hair,{depth:.365,centerZ:-.047,hair:true,name:'sculpted bob shell'})
  yield;
  // Tiny original flower motif is dimensional, with a local original-art color palette.
  const fx=(404-275)*S,fy=(headY-173)*S
  for(let i=0;i<5;i++){const a=i*2*Math.PI/5;const petal=sphere(T,head,'#fff8ec',fx+Math.sin(a)*.038,fy+Math.cos(a)*.038,.294,.023,.037,.014);petal.rotation.z=-a}
  sphere(T,head,'#e4bb70',fx,fy,.31,.024,.024,.017)
  const look=artwork.look||{}, layer=look.outer||look.dress||look.set||look.top
  const rearSources=buildRearSources(T,look), rearOf=item=>item&&rearSources[item.cat]?.canvas
  const neck=sphere(T,body,skin,0,(GROUND-407)*S,.045,.057,.049,.055);neck.name='continuous neck bridge'
  const outerColor=color(layer?.color,'#eae0d7'), sleeveColor=layer&&layer.sleeve!=='none'?outerColor:skin, lowerSleeveColor=layer&& !['short','none'].includes(layer.sleeve)&&layer.id!=='photo-dress-5'?outerColor:skin, lowerColor=color((look.skirt||look.dress||look.set||look.bottom)?.color,'#ead0c1'),shoeColor=color(look.shoes?.color,'#eae0d7')
  const isCardigan=look.outer?.id==='photo-outer-3'
  const ribbed=['photo-outer-1','photo-outer-3'].includes(layer?.id)||(!look.outer&&/니트|knit/i.test(layer?.name||'')),quilt=look.outer?.id==='photo-outer-5'
  const pantEnd=pantsHem(look.bottom),shoeY=shoeStart(look.shoes)
  const legRearColor=y=>pantEnd!=null&&y<=pantEnd?lowerColor:shoeY!=null&&y>=shoeY?shoeColor:skin
  const torsoEnd=isCardigan?607:look.outer?620:look.dress||look.set?600:look.top?605:625
  const portrait=artwork.body
  // Each garment panel follows the fitted original alpha silhouette on the front and has a rounded back.
  const torsoRows=profileFrom(portrait,410,torsoEnd,183,367)
  sculpt(T,body,torsoRows,[275,GROUND],clothesTex,outerColor,{depth:.135,centerZ:0,torso:true,rib:ribbed,quilt,rearSource:rearOf(layer),name:'rounded tailored torso'})
  yield;
  // Physical cardigan placket and button domes. Coordinates are from the existing fitted pattern,
  // not a replacement garment or a new color guess. Other garments get no invented buttons.
  if(isCardigan&&torsoRows.length){
    const max=Math.max(...torsoRows.map(row=>row.r)), y0=torsoRows[0].y,y1=torsoRows.at(-1).y
    const zAt=(y)=>{const row=torsoRows.reduce((a,b)=>Math.abs(b.y-y)<Math.abs(a.y-y)?b:a);return .135*Math.pow(row.r/max,.75)*(.83+.18*Math.sin(Math.PI*(y-y0)/(y1-y0)))}
    const linePoints=[]
    for(let y=482;y<=595;y+=8)linePoints.push(new T.Vector3((273-275)*S,(GROUND-y)*S,zAt(y)+.002))
    const path=new T.CatmullRomCurve3(linePoints)
    const seam=new T.Mesh(new T.TubeGeometry(path,18,.0025,6,false),material(T,new T.Color(outerColor).multiplyScalar(.76),.94));body.add(seam)
    for(let y=486;y<=591;y+=21){
      const button=sphere(T,body,'#ead5a4',(278-275)*S,(GROUND-y)*S,zAt(y)+.0038,.0086,.0086,.0045)
      button.name='cardigan button '+y
    }
  }
  const hip=565,knee=684,ankle=760
  // The 2D fitting renderer owns the garment-length coordinate, not the motion rig hip.
  // Conflating hip=565 (articulation) with hemY's hip=613 cut 28px off dress-3.
  const hemItem=look.dress||look.skirt
  const hemRear=hemItem&&rearSources[hemItem.cat]?.plan
  const hem=hemItem?Math.round(hemY(sampleLength(hemItem))):look.set?727:565
  const skirtEnd=clamp(torsoEnd,810,hem)
  let hemMesh=null
  if((hemItem||look.set)&&hem>torsoEnd){
    // Overlap the waist beneath the upper layer so the skirt is continuous at front, side and rear.
    hemMesh=sculpt(T,body,profileFrom(portrait,torsoEnd-6,skirtEnd,172,378,2),[275,GROUND],clothesTex,lowerColor,{depth:.158,centerZ:.005,hemPanel:true,rearSource:rearOf(hemItem||look.set),backHemDelta:hemRear?hemRear.rearHem-hemRear.frontHem:0,name:'continuous skirt / dress hem'})
    yield;
  }
  // If an upper layer has a longer hem, don't invent a strip of a skirt beyond its user-selected length.
  const lowerCoverage={itemId:hemItem?.id||look.set?.id||null,hemY:hemItem||look.set?hem:null,torsoEnd,visibleHeight:hemMesh?Math.max(0,hem-torsoEnd):0,mesh:!!hemMesh,rearHemY:hemRear?.rearHem??(look.set?hem:null)}

  const upperArms=[],forearms=[],upperLegs=[],lowerLegs=[],ankles=[]
  for(let i=0;i<2;i++){
    const left=i===0,x=left?183:367,elbowX=left?155:395,side=(a,b)=>left?[a,b]:[W-b,W-a]
    const shoulder=group(T,body,x,435,275,GROUND,'upper arm '+i),elbow=group(T,shoulder,elbowX,535,x,435,'forearm '+i)
    upperArms.push(shoulder);forearms.push(elbow)

    const [l,r]=side(115,210),[ll,rr]=side(105,196)
    sculpt(T,shoulder,profileFrom(portrait,430,545,l,r),[x,435],clothesTex,sleeveColor,{depth:.077,sleeve:true,rib:ribbed,quilt,rearSource:rearOf(layer),name:'upper rounded sleeve'})
  yield;
    sculpt(T,elbow,profileFrom(portrait,531,613,ll,rr),[elbowX,535],clothesTex,lowerSleeveColor,{depth:.070,sleeve:true,rib:ribbed,quilt,rearSource:rearOf(layer),name:'lower rounded sleeve'})
  yield;
    sculpt(T,elbow,profileFrom(portrait,610,656,ll,rr),[elbowX,535],clothesTex,skin,{depth:.047,name:'rounded hand'})
  yield;
    const lx=left?232:318,u=group(T,body,lx,hip,275,GROUND,'hip '+i),k=group(T,u,lx,knee,lx,hip,'knee '+i),a=group(T,k,lx,ankle,lx,knee,'ankle '+i)
    upperLegs.push(u);lowerLegs.push(k);ankles.push(a)
    if(look.shoes?.id==='photo-shoes-1') {
      const bridge=sphere(T,a,shoeColor,0,0,0,.060,.029,.063);bridge.name='internal boot ankle articulation'
    }
    const [bl,br]=side(178,274), legStart=Math.max(hip,skirtEnd,torsoEnd-3)
    // Hidden upper legs retain rig pivots; visible lower-leg and boot surfaces move with their joints.
    sculpt(T,u,profileFrom(portrait,legStart,Math.min(knee+5,665),bl,br),[lx,hip],clothesTex,look.bottom?lowerColor:skin,{depth:.059,rearColorForRow:legRearColor,rearSource:rearOf(look.bottom),name:'upper thigh'})
  yield;
    sculpt(T,u,profileFrom(portrait,Math.max(legStart,665),knee+6,bl,br),[lx,hip],clothesTex,look.shoes?shoeColor:look.bottom?lowerColor:skin,{depth:.064,rearColorForRow:legRearColor,rearSource:rearOf(look.bottom||look.shoes),name:'boot top / thigh'})
  yield;
    sculpt(T,k,profileFrom(portrait,Math.max(knee-4,skirtEnd),ankle+4,bl,br),[lx,knee],clothesTex,look.shoes?shoeColor:look.bottom?lowerColor:skin,{depth:.065,rearColorForRow:legRearColor,rearSource:rearOf(look.bottom||look.shoes),name:'calf / boot'})
  yield;
    sculpt(T,a,profileFrom(portrait,Math.max(ankle-4,skirtEnd),GROUND,bl,br),[lx,ankle],clothesTex,shoeColor,{depth:.105,centerZ:.019,floor:true,shoe:true,rearColorForRow:legRearColor,rearSource:rearOf(look.bottom)||rearOf(look.shoes),name:'rounded shoe toe'})
  yield;
  }
  // Existing catalogue accessories use their own silhouettes and physical anchors,
  // never get mixed into torso/leg profiles. These are review approximations.
  if(look.bag){
    const c=document.createElement('canvas');c.width=W;c.height=H
    const surface=(w,h)=>{const x=document.createElement('canvas');x.width=w;x.height=h;return x}
    const item=look.bag,img=drawFittedGarment(item,surface)||itemSprite(item)
    if(img){const g=c.getContext('2d');if(Number.isFinite(img.left))g.drawImage(img,img.left,img.top);else g.drawImage(img,340,496,112,131)
      const tx=texture(T,c),rows=profileFrom(c,401,690,292,486,3)
      if(rows.length>1){const bag=sculpt(T,body,rows,[275,GROUND],tx,item.color,{depth:.065,centerZ:.14,rearSource:rearOf(item),alphaSurface:true,name:'separate bag volume'});if(bag)bag.userData.garmentId=item.id}
      tx.dispose()
    }
  yield;
  }
  if(look.jewelry){
   const item=look.jewelry,gold=material(T,item.color,.35);gold.metalness=.7
   if(item.id==='photo-jewelry-1'){
    const pts=[[-.10,.87,-.015],[-.09,.865,.09],[-.055,.77,.15],[0,.72,.16],[.055,.77,.15],[.09,.865,.09],[.10,.87,-.015]].map(x=>new T.Vector3(...x))
    const chain=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),35,.005,8,false),gold);chain.name='jewelry necklace';chain.userData.garmentId=item.id;body.add(chain)
    const heart=sphere(T,body,item.color,0,.71,.166,.024,.03,.012);heart.name='jewelry pendant';heart.userData.garmentId=item.id
   }else if(item.id==='photo-jewelry-2'){
    for(const sign of [-1,1]){const hoop=new T.Mesh(new T.TorusGeometry(.020,.0045,8,24),gold);hoop.position.set(sign*.285,.022,.12);hoop.rotation.y=sign*.18;hoop.name='jewelry earring';hoop.userData.garmentId=item.id;head.add(hoop)}
   }else unsupportedGarmentIds.push(item.id)
   yield;
  }
  faceTex.dispose();hairTex.dispose();clothesTex.dispose()
  const garmentIds=Object.values(look).map(i=>i.id).filter(id=>!unsupportedGarmentIds.includes(id))
  const metadata={lowerCoverage,rearRules:Object.fromEntries(Object.entries(rearSources).map(([cat,x])=>[cat,{...x.plan,backPhotoDecodeFailed:x.backPhotoDecodeFailed}])),rigContract:'pixelday.avatar-rig.v1',artAdapter:VOLUMETRIC_V2_ADAPTER,avatarType:2,garmentIds,unsupportedGarmentIds,renderProfile:options.remote?'remote-lod':'full-study',source:'Type2 relief sculpture with source front projection, curved bob locks, cardigan knit detail; sides/back approximated, review only',faceModel:artwork.faceModel,hairModel:artwork.hairModel}
  avatar.userData=metadata
  const dispose=()=>{const geometries=new Set(), materials=new Set(), textures=new Set();avatar.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m){materials.add(m);if(m.map)textures.add(m.map)}});for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose()}
  return {avatar,body,head,dispose,upperArms,forearms,upperLegs,lowerLegs,ankles,arms:upperArms,legs:upperLegs,metadata,
    motionConfig:{upperLeg:(knee-hip)*S,lowerLeg:(ankle-knee)*S,hipY:(GROUND-hip)*S,ankleY:(GROUND-ankle)*S,strideDistance:.60}}
}
// The asynchronous room path yields between meshes, allowing live-room heartbeats and UI to continue.
export function createVolumetricRigV2(T,snapshot,artwork,options={}) {
 const work=buildVolumetricRigV2(T,snapshot,artwork,options)
 let step;do{step=work.next()}while(!step.done)
 return step.value
}
export async function createVolumetricRigV2Async(T,snapshot,artwork,options={}) {
 const work=buildVolumetricRigV2(T,snapshot,artwork,options)
 let step;do{step=work.next();if(!step.done)await new Promise(resolve=>setTimeout(resolve,0))}while(!step.done)
 return step.value
}
