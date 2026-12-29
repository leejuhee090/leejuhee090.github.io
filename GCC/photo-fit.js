import {alignNeckline} from './neckline-warp.js'
import {NECKLINE_ANCHORS,clampVTip} from './body-fit-anchors.mjs'
import {builtInInner} from './inner-recommendation.mjs'
import {tankPattern,uNeckPattern} from './camisole.mjs'
async function decodeAsset(img){try{await img.decode();return img}catch(first){const retry=new Image();retry.src=img.src;try{await retry.decode();return retry}catch(e){throw Error('Asset decode failed: '+img.src+' '+e.message)}}}
import {V_STYLES,vOpeningContains,vTemplate} from './neckline-fit.mjs'
import {completeSleeveCoverage,sleeveForStyle} from './sleeve-coverage.mjs'
import {opacityPercent} from './material-opacity.mjs'
import {layerDefinition,blouseFrontStyle} from './layer-decision.js?v=56'
// Deterministic on-device fit: category + chosen generic pattern, sampled photo color/texture,
// same V2 measurement-derived rest-pose alpha. No AI models, APIs or photo upload.
import {patternStyle,patternId} from './photo-fit-rules.js'
import {drawFittedGarment,sampleLength} from './fitted-garments.js?v=54-layers'
const make=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
const context=c=>c.getContext('2d',{willReadFrequently:true})
const names=['u-neck','turtleneck','sweetheart-neck','halter-neck','one-shoulder','cowl-neck','asym-offshoulder','attached-scarf-v','attached-scarf-v-front','attached-scarf-v-back','attached-scarf-v-scarf-back','v-neck-shallow','v-neck-standard','v-neck-plain','crew-neck','square-neck','boat-neck','shirt-collar','offshoulder-top','tie-knit-outer', 'deep-v-knit-outer', 'puff-knit-outer', 'tie-blouse', 'scarf-blouse-left', 'scarf-blouse-right', 'tie-blouse-front', 'scarf-blouse-left-front', 'scarf-blouse-right-front'] .concat(['v-knit','tie-knit','deep-v','deep-v-layered','puff-knit','basic-tee','fur-high','lapel-coat','belted-high','button','bow','offshoulder','bustier','high'])
const files=Object.fromEntries(names.map(s=>[s,'v2-pattern-'+s+'.webp']))
for(const shape of ['short','regular','long','vest'])for(const quilt of ['horizontal','diamond','vertical','seamless'])if(shape!=='regular'||quilt!=='horizontal')files['puffer-'+shape+'-'+quilt]='v2-pattern-puffer-'+shape+'-'+quilt+'.webp'
Object.assign(files,{'plain-blouse':'v2-pattern-tie-blouse.webp','round-knit':'v2-fit-knit.webp',cardigan:'v2-fit-cardigan.webp',puffer:'v2-fit-puffer.webp'})
let pending,bodyReference;const templates=new Map(),masks=new Map(),cache=new Map()
const clamp=n=>Math.max(0,Math.min(255,Math.round(n))),lum=(r,g,b)=>.2126*r+.7152*g+.0722*b
const rgb=s=>/^#[0-9a-f]{6}$/i.test(s||'')?[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)):[130,130,130]
const maskStyles=['tie-knit-outer', 'deep-v-knit-outer', 'puff-knit-outer', 'tie-blouse', 'scarf-blouse-left', 'scarf-blouse-right', 'tie-blouse-front', 'scarf-blouse-left-front', 'scarf-blouse-right-front'] .concat(['tie-knit','puff-knit','deep-v','deep-v-layered','bow','bustier','belted-high','lapel-coat','button','high'])
export function loadPhotoFitTemplates(){return pending??=Promise.all([
 (async()=>{let i=new Image();i.src=new URL('./type2/v2-reference-continuous-body.webp',import.meta.url);i=await decodeAsset(i);const c=make(i.width,i.height),g=context(c);g.drawImage(i,0,0);bodyReference=g.getImageData(0,0,c.width,c.height).data})(),
 ...Object.entries(files).map(async([k,v])=>{let i=new Image();i.src=new URL('./type2/'+v+'?v=52',import.meta.url);i=await decodeAsset(i);const c=make(i.width,i.height);context(c).drawImage(i,0,0);templates.set(k,c)}),
 ...maskStyles.map(async k=>{let i=new Image();i.src=new URL('./type2/v2-pattern-'+k+'-mask.webp?v=52',import.meta.url);i=await decodeAsset(i);const c=make(i.width,i.height);context(c).drawImage(i,0,0);masks.set(k,context(c).getImageData(0,0,c.width,c.height).data)})
 ]).catch(e=>{pending=null;templates.clear();masks.clear();throw e})}
function material(image,base){
 const size=128,c=make(size,size),g=context(c);g.imageSmoothingQuality='high';g.drawImage(image,0,0,size,size);const data=g.getImageData(0,0,size,size).data
 // Only selected opaque pixels contribute. A dominant-color rejection prevents skin/background
 // at isolated boundaries from being smeared across a garment.
 const samples=[];for(let j=0;j<data.length;j+=4)if(data[j+3]>220){const d=Math.max(...base.map((v,k)=>Math.abs(v-data[j+k])));if(d<100)samples.push([data[j],data[j+1],data[j+2]])}
 const l=samples.map(v=>lum(...v)).sort((a,b)=>a-b),median=l[Math.floor(l.length/2)]??lum(...base)
 return {data,median,size}
}
function calibratePixels(data,semantic,base,accent){
 const zone=i=>semantic&&semantic[i+3]>128?(semantic[i]>170&&semantic[i+2]>170?'accent':semantic[i+1]>180?'trim':semantic[i+2]>180?'detail':'base'):'base'
 for(const [name,target] of [['base',base],['accent',accent]]){
  if(!target)continue
  const hist=Array.from({length:3},()=>new Uint32Array(256));let n=0
  for(let i=0;i<data.length;i+=4)if(data[i+3]>=245&&zone(i)===name){n++;for(let k=0;k<3;k++)hist[k][data[i+k]]++}
  if(!n)continue
  const median=hist.map(h=>{let total=0;for(let v=0;v<256;v++){total+=h[v];if(total>=Math.ceil(n/2))return v}return 0}),shift=target.map((v,k)=>v-median[k])
  for(let i=0;i<data.length;i+=4)if(data[i+3]>0&&zone(i)===name)for(let k=0;k<3;k++)data[i+k]=clamp(data[i+k]+shift[k])
 }
}
function bounds(d,w,h){
 let x0=w,y0=h,x1=-1,y1=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>32){x0=Math.min(x,x0);y0=Math.min(y,y0);x1=Math.max(x,x1);y1=Math.max(y,y1)}
 return x1<0?null:[x0,y0,x1,y1]
}
function refitted2D(item,style){
 let id=patternId(item.cat,style);if(!id)return null;
 const fake={...item,id,hemPct:Number.isFinite(item.hemPct)?item.hemPct:sampleLength({id,cat:item.cat})}
 let c;try{c=drawFittedGarment(fake,make)}catch{return null}
 if(!c)return null
 const out=make(550,875),g=context(out);g.translate(275,808.5195530726257);g.scale(.9333208890548128,.9333208890548128);g.translate(-275,-811);g.drawImage(c,c.left,c.top);return out
}
function fitShape(c,item,style){
 const r=item.garmentRecipe,fit=r?.fit||'regular',factor={slim:.96,regular:1,oversized:1.08,avantgarde:1.16}[fit]||1
 const upper=['top','outer','dress'].includes(item.cat)
 let out=c
 // Preserve the measured neckline, alter cloth ease only below it. The photo is
 // never cut by head coordinates. 2D projection of the authored 3D template.
 if(factor!==1&&upper){
  out=make(550,875);const g=context(out)
  for(let y=0;y<875;y++){const amt=Math.max(0,Math.min(1,(y-420)/105)),w=Math.round(550*(1+(factor-1)*amt));g.drawImage(c,0,y,550,1,Math.round((550-w)/2),y,w,1)}
 }
 if(item.cat==='dress'&&Number.isFinite(item.hemPct)){
  const g=context(out),d=g.getImageData(0,0,550,875).data,b=bounds(d,550,875)
  if(b&&b[3]>552){const pivot=550,target=Math.round(808.5195530726257+(613+71*item.hemPct/100-811)*.9333208890548128),n=make(550,875),p=context(n);p.drawImage(out,0,0,550,pivot,0,0,550,pivot);p.drawImage(out,0,pivot,550,b[3]-pivot+1,0,pivot,550,Math.max(5,target-pivot));out=n}
 }
 return out
}
export function photoFitLayer(item,image,routeOverride=null){
 if(builtInInner(item?.id))return item.garmentRecipe.style==='camisole'?tankPattern(item.color,false,100,item.necklineFit):uNeckPattern(item.color)
 if(!item?.garmentRecipe||!image||!item.cat)return null
 const style=patternStyle(item.garmentRecipe,item.cat);if(!style)return null
 if(style==='camisole')return tankPattern(item.color,false,opacityPercent(item.materialOpacity),item.necklineFit)
 const layered=layerDefinition(style)
 if(layered&&item.cat==='top'){
  const recipe={...item.garmentRecipe},c=make(550,875),g=context(c)
  const inner={...item,layerMode:undefined,layerRole:'inner',scarfAttachment:'none',color:item.accentColor||item.color,accentColor:undefined,materialOpacity:item.blouseOpacity,sleeve:'long',garmentRecipe:{...recipe,kind:'shirt',style:layered.blouse}}
  const knit={...item,layerMode:undefined,layerRole:'outer-knit',scarfAttachment:'none',accentColor:undefined,materialOpacity:100,sleeve:sleeveForStyle(layered.knit),garmentRecipe:{...recipe,kind:'knit',style:layered.knit}}
  const a=photoFitLayer(inner,image),b=photoFitLayer(knit,image)
  if(a)g.drawImage(a,0,0);if(b)g.drawImage(b,0,0)
  c.left=0;c.top=0;c.photoFit={style,template:style,source:'body-fit-3d-layer-composite',color:item.color};return c
 }

 const key=item.sprite?JSON.stringify([item.sprite,item.color,item.cat,item.garmentRecipe,item.hemPct,item.sleeve,item.accentColor,item.materialOpacity,item.colorAccuracy,item.necklineFit,routeOverride]):null
 if(key&&cache.has(key))return cache.get(key)
 const route=routeOverride||((V_STYLES.has(style)&&item.necklineFit?.opening==='v'&&item.cat==='top')?(style==='attached-scarf-v'&&item.necklineFit.tipY>=480?'attached-scarf-v':vTemplate(item.necklineFit)):style==='puffer'&&item.garmentRecipe.puffer?((item.garmentRecipe.puffer.shape==='regular'&&['horizontal','other'].includes(item.garmentRecipe.puffer.quilt))?'puffer':'puffer-'+item.garmentRecipe.puffer.shape+'-'+(item.garmentRecipe.puffer.quilt==='other'?'horizontal':item.garmentRecipe.puffer.quilt)):style)
 const template=templates.get(route)||templates.get(style),base=rgb(item.color),accent=/^#[0-9a-f]{6}$/i.test(item.accentColor||'')?rgb(item.accentColor):null,semantic=masks.get(style),m=material(image,base),source=template||refitted2D(item,style)
 if(!source)return null
 const c=make(550,875),g=context(c);g.drawImage(source,0,0)
 const pix=g.getImageData(0,0,550,875),d=pix.data,b=bounds(d,550,875)
 if(!b)return null
 const levels=[];for(let j=0;j<d.length;j+=16)if(d[j+3]>245)levels.push(lum(d[j],d[j+1],d[j+2]))
 levels.sort((a,b)=>a-b);const ref=levels[Math.floor(levels.length*.5)]||128
 for(let y=b[1];y<=b[3];y++)for(let x=b[0];x<=b[2];x++){
  const i=(y*550+x)*4;if(!d[i+3])continue
  const u=(x-b[0])/Math.max(1,b[2]-b[0])*(m.size-1),v=(y-b[1])/Math.max(1,b[3]-b[1])*(m.size-1),ux=Math.floor(u),vy=Math.floor(v),fx=u-ux,fy=v-vy
  const sample=[0,0,0];let weight=0
  for(const [sx,sy,w] of [[ux,vy,(1-fx)*(1-fy)],[Math.min(m.size-1,ux+1),vy,fx*(1-fy)],[ux,Math.min(m.size-1,vy+1),(1-fx)*fy],[Math.min(m.size-1,ux+1),Math.min(m.size-1,vy+1),fx*fy]]){
   const j=(sy*m.size+sx)*4,confidence=Math.max(0,Math.min(1,(m.data[j+3]-120)/110))*Math.max(0,Math.min(1,(110-Math.max(...base.map((z,k)=>Math.abs(z-m.data[j+k]))))/45))
   const ww=w*confidence;weight+=ww;for(let k=0;k<3;k++)sample[k]+=m.data[j+k]*ww
  }
  if(weight>0)for(let k=0;k<3;k++)sample[k]/=weight
  const valid=weight>.01,delta=valid?Math.max(-26,Math.min(26,lum(...sample)-m.median))*Math.min(1,weight):0
  const shading=Math.max(.46,Math.min(1.40,lum(d[i],d[i+1],d[i+2])/ref))
  for(let k=0;k<3;k++){
   const zone=semantic&&semantic[i+3]>128?(semantic[i]>170&&semantic[i+2]>170?'accent':semantic[i+1]>180?'trim':semantic[i+2]>180?'detail':'base'):'base';
   const target=zone==='accent'&&accent?accent[k]:zone==='detail'?base[k]*.60+180*.40:base[k];
   const color=(template||item.cat==='jewelry')?(target*(zone==='accent'&&accent?Math.max(.78,Math.min(1.15,shading*1.45)):shading)):d[i+k];
   const chroma=valid?Math.max(-26,Math.min(26,(sample[k]-base[k])-delta))*.17*Math.min(1,weight):0
   d[i+k]=clamp(color+(zone==='accent'&&accent?0:delta*.20+chroma))
  }
 }
 g.putImageData(pix,0,0)
 let result=fitShape(c,item,style);if(V_STYLES.has(style)&&item.necklineFit?.opening==='v'&&!routeOverride)result=alignNeckline(result,clampVTip(item.necklineFit.tipY));if(style==='u-neck')result=alignNeckline(result,NECKLINE_ANCHORS.uY,{halfWidth:48});const rg=context(result),rp=rg.getImageData(0,0,result.width,result.height),rd=rp.data
 // Long sleeves must cover the measured arm down to the wrist. Transparent
 // fabrics are applied only after completing the opaque garment geometry.
 let sleeveCheck
 if(item.colorAccuracy===1&&bodyReference&&['top','outer','dress'].includes(item.cat)&&item.sleeve==='long'&&!['tie-knit-outer','puff-knit-outer','halter-neck','one-shoulder'].includes(style)&&item.garmentRecipe?.puffer?.shape!=='vest'){
  const ref=templates.get(item.cat==='outer'?'cardigan':'tie-blouse')
  if(ref)sleeveCheck=completeSleeveCoverage(rd,bodyReference,context(ref).getImageData(0,0,550,875).data,550,875,base,{outer:item.cat==='outer'})
 }
 // The old template baked a solid triangle into the neckline. Open it for skin or inner fabric.
 if(style==='v-knit'&&route==='v-knit')for(let y=409;y<500;y++)for(let x=237;x<=313;x++)
  if(vOpeningContains(x,y,item.necklineFit))rd[4*(550*y+x)+3]=0
 if(item.colorAccuracy===1)calibratePixels(rd,semantic,base,accent)
 const opacity=opacityPercent(item.materialOpacity)/100
 if(opacity<1)for(let i=3;i<rd.length;i+=4)rd[i]=Math.round(rd[i]*opacity)
 rg.putImageData(rp,0,0)
 result.left=0;result.top=0;result.photoFit={style,template:route,source:template?'body-fit-3d-template':'body-coordinate-2d-template',color:item.color,...(sleeveCheck?{sleeveCoverage:sleeveCheck}: {})}
 if(key){if(cache.size>=48)cache.delete(cache.keys().next().value);cache.set(key,result)}
 return result
}

// Actual continuous scarf front layer is always rendered AFTER knit and outerwear.
export function photoFitScarfLayer(item,image){
 if(!item?.garmentRecipe||item.cat!=='top'||!image||item.scarfAttachment==='none')return null
 const style=patternStyle(item.garmentRecipe,item.cat),def=layerDefinition(style),front=def?.scarf||blouseFrontStyle(style)
 if(!front)return null
 const color=item.scarfColor||(def?item.accentColor:item.color)||item.color
 return photoFitLayer({...item,cat:'scarf',layerRole:undefined,layerMode:undefined,scarfAttachment:'none',color,accentColor:undefined,materialOpacity:item.scarfOpacity,garmentRecipe:{schema:1,category:'scarf',kind:'scarf',style:front}},image)
}
export function photoFitDisplayLayer(item,image){
 const base=photoFitLayer(item,image),scarf=photoFitScarfLayer(item,image);if(!base)return scarf;if(!scarf)return base
 const c=make(550,875),g=context(c);g.drawImage(base,0,0);g.drawImage(scarf,0,0);c.left=0;c.top=0;return c
}

// From the authored continuous scarf/back blouse pattern, not a user-provided rear photo.
export function photoFitRearScarfBlouse(item,image){
 if(item?.garmentRecipe?.style!=='attached-scarf-v'||!image)return null;
 const base=photoFitLayer(item,image,'attached-scarf-v-back');if(!base)return null;
 if(item.scarfAttachment==='none')return base;
 const scarf={...item,cat:'scarf',color:item.scarfColor||item.color,materialOpacity:item.scarfOpacity,garmentRecipe:{schema:1,category:'scarf',kind:'scarf',style:'attached-scarf-v-front'}};
 const band=photoFitLayer(scarf,image,'attached-scarf-v-scarf-back');if(!band)return base;
 const c=make(550,875),g=context(c);g.drawImage(base,0,0);g.drawImage(band,0,0);return c;
}
