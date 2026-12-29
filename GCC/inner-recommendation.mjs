// Keep the recommendation separate from photo detection and explicit wardrobe registration.
// V2's virtual chest anchor is unchanged on D-2. No inference about the actual person's anatomy.
import {BODY_FIT,NECKLINE_ANCHORS} from './body-fit-anchors.mjs'
import {validNecklineFit} from './neckline-fit.mjs'
const OPEN_V=new Set(['v-knit','deep-v','deep-v-knit-outer','attached-scarf-v','round-knit','cardigan'])
const COMBINED=new Set(['deep-v-layered','tie-knit','puff-knit'])
const innerFit=Object.freeze({schema:1,opening:'v',tipY:NECKLINE_ANCHORS.vY,visiblePx:14,source:'default'})
const defaultItem=(id,name,kind,style,sleeve)=>Object.freeze({id,name,cat:'top',color:'#f6f6f4',layerRole:'inner',sleeve,materialOpacity:100,garmentRecipe:Object.freeze({schema:1,category:'top',kind,style,fit:'regular'}),necklineFit:innerFit})
export const DEFAULT_INNERS=Object.freeze([
 defaultItem('builtin-inner-u-neck','흰 U넥 티셔츠','tee','u-neck','short'),
 defaultItem('builtin-inner-camisole','흰 나시','sleeveless','camisole','none'),
])
export function builtInInner(id){return DEFAULT_INNERS.find(i=>i.id===id)||null}
export function deepV(item){
 if(!item||!['top','outer'].includes(item.cat)||item.layerRole==='inner')return false
 const style=item.garmentRecipe?.style
 if(COMBINED.has(style)||item.layerMode==='combined'&&item.layerRole!=='outer-knit')return false
 const f=item.necklineFit
 if(validNecklineFit(f))return f.opening==='v'&&f.tipY>=BODY_FIT.chestCenterY-2
 return ['deep-v','deep-v-knit-outer','attached-scarf-v'].includes(style)
}
export function innerRecommendation(look,inventory=[]){
 if(look?.inner||look?.dress||look?.set)return null
 const top=look?.top,outer=look?.outer
 // Existing top already acts as an inner beneath an outer.
 const item=deepV(top)?top:!top&&deepV(outer)?outer:null
 if(!item)return null
 const owned=inventory.filter(i=>i?.id&&i.ownership!=='wishlist'&&i.cat==='top'&&i.layerRole==='inner'&&!builtInInner(i.id)&&!deepV(i))
 const rank=i=>/^#(?:f[0-9a-f]){3}$/i.test(i.color||'')?0:1
 const choices=[...owned].sort((a,b)=>rank(a)-rank(b)).slice(0,4)
 for(const x of DEFAULT_INNERS)if(!choices.some(y=>y.garmentRecipe?.style===x.garmentRecipe.style))choices.push(x)
 return {garmentId:item.id,key:[item.id,item.necklineFit?.tipY||item.garmentRecipe?.style].join(':'),choices}
}
