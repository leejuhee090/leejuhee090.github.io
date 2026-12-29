// Wire vocabulary: only fixed reviewed geometry and indexed palette options, no photo/profile reads.
export const SHARED_MODEL='room-sample.v1'
export const PALETTES=Object.freeze({
 skin:Object.freeze(['#e9b996','#ac7456','#674735','#f5d4bc']),
 hair:Object.freeze(['#543e35','#262324','#b88a58','#ece6de']),
 top:Object.freeze(['#e9e3d2','#9a4651','#7594b5','#3c4f42']),
 bottom:Object.freeze(['#8aa482','#4b4a58','#bc9b80','#7594b5'])
})
export const DEFAULT_SHARED=Object.freeze({schema:1,model:SHARED_MODEL,skin:0,hair:0,top:0,bottom:0,garments:Object.freeze(['sample-sweater','sample-skirt'])})
// Second consent path for the actual fixed Type2 head and built-in (non-uploaded) clothes.
export const TYPE2_MODELS=Object.freeze(['studio120-extruded-art.v1','studio120-type2-volumetric.v1','studio120-type2-volumetric.v2','studio120-d2-articulated.v1'])
export const BUILTIN_SHARED=Object.freeze(Object.fromEntries(
  ['top','outer','bottom','skirt','dress','shoes'].flatMap(cat=>Array.from({length:5},(_,i)=>['photo-'+cat+'-'+(i+1),cat]))
))
const exact=(o,keys)=>Boolean(o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k)))
export function validateSharedAppearance(o){
 if(o?.schema===2){
  if(!exact(o,['schema','model','garments'])||!TYPE2_MODELS.includes(o.model)||!Array.isArray(o.garments)||o.garments.length>6)return null
  const seen=new Set(),garments=[]
  for(const item of o.garments){
   const cat=Object.hasOwn(BUILTIN_SHARED,item?.id)?BUILTIN_SHARED[item.id]:null
   if(!cat||seen.has(cat)||!exact(item,Object.hasOwn(item,'hemPct')?['id','hemPct']:['id']))return null
   if(Object.hasOwn(item,'hemPct')&&(!['dress','skirt'].includes(cat)||!Number.isInteger(item.hemPct)||item.hemPct<0||item.hemPct>250))return null
   seen.add(cat);garments.push(Object.hasOwn(item,'hemPct')?{id:item.id,hemPct:item.hemPct}:{id:item.id})
  }
  if(seen.has('dress')&&['top','bottom','skirt'].some(k=>seen.has(k))||seen.has('bottom')&&seen.has('skirt'))return null
  return {schema:2,model:o.model,garments}
 }
 if(!exact(o,['schema','model','skin','hair','top','bottom','garments'])||o.schema!==1||o.model!==SHARED_MODEL||
  !Object.keys(PALETTES).every(k=>Number.isInteger(o[k])&&o[k]>=0&&o[k]<PALETTES[k].length)||
  !Array.isArray(o.garments)||o.garments.length!==2||o.garments[0]!=='sample-sweater'||o.garments[1]!=='sample-skirt')return null
 return {schema:1,model:SHARED_MODEL,skin:o.skin,hair:o.hair,top:o.top,bottom:o.bottom,garments:['sample-sweater','sample-skirt']}
}
export function colorsForShared(o){
 const safe=validateSharedAppearance(o);return safe?.schema===1?Object.fromEntries(Object.entries(PALETTES).map(([k,v])=>[k,parseInt(v[safe[k]].slice(1),16)])):null
}
