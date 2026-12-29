import {sleeveForStyle} from './sleeve-coverage.mjs'
// Local, user-confirmed clothing-layer decision. Color similarity is a heuristic,
// not evidence that two physical garments are sewn together.
const LAYERS=Object.freeze({
 'tie-knit':{knit:'tie-knit-outer',blouse:'tie-blouse',scarf:'tie-blouse-front',knitLabel:'반소매 니트',blouseLabel:'타이 블라우스'},
 'deep-v-layered':{knit:'deep-v-knit-outer',blouse:'scarf-blouse-left',scarf:'scarf-blouse-left-front',knitLabel:'깊은 V넥 니트',blouseLabel:'스카프 블라우스'},
 'puff-knit':{knit:'puff-knit-outer',blouse:'scarf-blouse-right',scarf:'scarf-blouse-right-front',knitLabel:'퍼프 니트',blouseLabel:'스카프 블라우스'}
})
export const layerDefinition=style=>LAYERS[style]||null
export const isLayeredStyle=style=>!!layerDefinition(style)
export const isBlouseStyle=style=>style==='attached-scarf-v'||Object.values(LAYERS).some(v=>v.blouse===style)
export const blouseFrontStyle=style=>style==='attached-scarf-v'?'attached-scarf-v-front':Object.values(LAYERS).find(v=>v.blouse===style)?.scarf||null
const valid=v=>/^#[0-9a-f]{6}$/i.test(v||'')
function lab(hex){
 const p=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
 const [r,g,b]=p, f=t=>t>.008856?Math.cbrt(t):(903.3*t+16)/116
 const x=f((.4124564*r+.3575761*g+.1804375*b)/.95047),y=f(.2126729*r+.7151522*g+.072175*b),z=f((.0193339*r+.119192*g+.9503041*b)/1.08883)
 return [116*y-16,500*(x-y),200*(y-z)]
}
export function colorDistance(a,b){if(!valid(a)||!valid(b))return null;const x=lab(a),y=lab(b);return Math.hypot(...x.map((v,i)=>v-y[i]))}
export function recommendLayers(knit,blouse,scarf){
 const knitDistance=colorDistance(knit,blouse),scarfDistance=colorDistance(blouse,scarf||blouse)
 return { mode:knitDistance!=null&&knitDistance>12?'split':'combined',scarf:scarfDistance!=null&&scarfDistance>12?'separate':'attached',knitDistance,scarfDistance }
}
function layerSamples(item,main,hasScarf=false){
 const {colorSamples}=item;if(!colorSamples)return undefined
 const samples={};if(colorSamples[main])samples.main=colorSamples[main]
 if(hasScarf&&colorSamples.scarf)samples.scarf=colorSamples.scarf
 return samples
}
export function splitLayerItems(item,{mode,scarf},idFactory){
 const d=layerDefinition(item.garmentRecipe?.style);if(!d){
  const front=blouseFrontStyle(item.garmentRecipe?.style);if(!front)return [item]
  const blouse={...item,layerRole:'inner',scarfAttachment:scarf==='attached'?'attached':'none'};delete blouse.scarfSprite;delete blouse.accentSprite
  if(scarf==='attached')return [blouse]
  const separate={...item,id:idFactory(),cat:'scarf',name:(item.name||'내 옷')+' · 스카프',color:valid(item.scarfColor)?item.scarfColor:item.color,sprite:item.scarfSprite||item.sprite,garmentRecipe:{schema:1,category:'scarf',kind:'scarf',style:front},scarfAttachment:'none',layerGroupId:item.id};delete separate.layerRole;delete separate.sleeve;delete separate.accentColor;delete separate.accentSprite;delete separate.scarfSprite;delete separate.scarfColor;separate.materialOpacity=item.scarfOpacity;delete separate.scarfOpacity;separate.colorSamples=layerSamples(item,'scarf');delete blouse.scarfOpacity;blouse.colorSamples=layerSamples(item,'main');return [blouse,separate]
 }
 const blouseColor=valid(item.accentColor)?item.accentColor:item.color,scarfColor=valid(item.scarfColor)?item.scarfColor:blouseColor
 const group=item.id,make=(suffix,cat,kind,style,color,sprite,props={})=>({...item,id:idFactory(),cat,name:(item.name||'내 옷')+' · '+suffix,color,sprite:sprite||item.sprite,garmentRecipe:{schema:1,category:cat,kind,...(cat==='top'?{fit:item.garmentRecipe.fit||'regular'}:{}),style},layerGroupId:group,...props})
 const clean=row=>{delete row.accentSprite;delete row.scarfSprite;delete row.accentColor;delete row.scarfColor;delete row.blouseOpacity;return row}
 let rows=[]
 if(mode==='combined'){
  const combined={...item,layerGroupId:group,layerMode:'combined',scarfAttachment:scarf==='attached'?'attached':'none',accentColor:blouseColor,scarfColor,layerRole:undefined}
  delete combined.accentSprite;delete combined.scarfSprite
  rows.push(combined)
 }else{
  rows.push(clean(make(d.knitLabel,'top','knit',d.knit,item.color,item.sprite,{layerRole:'outer-knit',scarfAttachment:'none',sleeve:sleeveForStyle(d.knit),materialOpacity:100,scarfOpacity:undefined,colorSamples:layerSamples(item,'main')})))
  const blouse=clean(make(scarf==='attached'?d.blouseLabel:'블라우스','top','shirt',d.blouse,blouseColor,item.accentSprite||item.sprite,{layerRole:'inner',scarfAttachment:scarf==='attached'?'attached':'none',sleeve:'long',materialOpacity:item.blouseOpacity,scarfOpacity:scarf==='attached'?item.scarfOpacity:undefined,colorSamples:layerSamples(item,item.accentColor?'accent':'main',scarf==='attached')}));if(scarf==='attached')blouse.scarfColor=scarfColor;rows.push(blouse)
 }
 if(scarf==='separate'){
  const s=clean(make('스카프','scarf','scarf',d.scarf,scarfColor,item.scarfSprite||item.accentSprite||item.sprite,{scarfAttachment:'none',materialOpacity:item.scarfOpacity,scarfOpacity:undefined,colorSamples:layerSamples(item,item.scarfColor?'scarf':item.accentColor?'accent':'main')}))
  delete s.layerRole;delete s.sleeve;rows.push(s)
 }
 return rows
}
