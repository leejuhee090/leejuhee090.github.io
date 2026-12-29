// Single V2 source family. The original D3-A face and body are never touched.
// IDs persist independently of retired Type1 model numbers.
export const V2_HAIRS=Object.freeze([
 {id:'original',name:'원본 롱 웨이브',shape:'chest',model:49},
 {id:'soft',name:'매끈한 내추럴 웨이브',shape:'chest',model:50},
 {id:'long',name:'롱 레이어드',shape:'waist',model:51},
 {id:'shoulder',name:'어깨선 미디엄',shape:'medium',model:25},
 {id:'bob',name:'턱선 보브',shape:'bob',model:13},
 {id:'short',name:'귀밑 숏컷',shape:'short',model:1},
 {id:'side',name:'사이드 레이어드',shape:'chest',model:52},
 {id:'bald',name:'민머리',shape:'short',model:0},
 {id:'navel-wave',name:'배꼽까지 긴 웨이브',shape:'waist',model:53},
 {id:'side-half-up',name:'높은 사이드 반묶음',shape:'waist',model:54}
])
const ids=new Set(V2_HAIRS.map(x=>x.id))
export const V2_DEFAULT_HAIR='#583932'
export const v2HairId=h=>ids.has(h?.variant)?h.variant:'original'
export const v2HairOption=id=>V2_HAIRS.find(x=>x.id===id)||V2_HAIRS[0]
export function normalizeV2Appearance(a={}){
 const option=v2HairOption(v2HairId(a.hair))
 return {...a,avatarType:2,avatarRevision:'v2-d3a',hair:{...a.hair,...(a.avatarRevision!=='v2-d3a'&&Number.isInteger(a.hair?.model)?{legacyModel:a.hair.model}:{}),variant:option.id,model:option.model,shape:option.shape,color:/^#[0-9a-f]{6}$/i.test(a.hair?.color||'')?a.hair.color:V2_DEFAULT_HAIR}}
}
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)}
// Mesh coordinates here are source-head local metres (head pivot = source chin/neck).
// Only hair below crown is deformed; the face mesh, body and eye atlas are untouched.
export function deformV2Hair(x,y,z,id,meshName=''){
 const lower=smooth((.39-y)/.42),edge=smooth((Math.abs(x)-.10)/.26)
 switch(id){
  case 'soft': return [x*(1-.085*lower*edge),y,z*(1-.055*lower)]
  case 'long': return [x*(1-.02*lower),y-.115*lower,z*(1+.035*lower)]
  case 'shoulder': return [x*(1-.035*lower),y+.075*lower,z]
  case 'bob':return [x*(1-.12*lower),y+.19*lower,z*(1-.075*lower)]
  case 'short':return [x*(1-.24*lower),y+.29*lower,z*(1-.15*lower)]
  case 'side':return [x*(1-.095*lower*(x>0?1:0)),y+.14*lower*(x>0?1:0),z]
  default:return[x,y,z]
 }
}

export function adaptSavedV2Hair(h={}){
 const id=ids.has(h.variant)?h.variant:({short:'short',bob:'bob',medium:'shoulder',chest:'original',waist:'long',long:'long'}[h.shape]||'original')
 const opt=v2HairOption(id);return {...h,legacyModel:h.legacyModel??h.model,variant:id,model:opt.model,shape:opt.shape,name:opt.name+' · '+(h.color||V2_DEFAULT_HAIR)}
}
