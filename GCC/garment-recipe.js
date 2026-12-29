import {stylesFor} from './photo-fit-rules.js'
// Photo upload recipe metadata. Deterministic classification chosen by the wearer.
// Does not claim automatic photo-to-3D reconstruction.
export const GARMENT_KINDS=Object.freeze({
 top:{tee:'티셔츠',shirt:'셔츠·블라우스',knit:'니트',cardigan:'가디건',sweatshirt:'맨투맨',hoodie:'후드티',sleeveless:'민소매',other:'기타'},
 bottom:{denim:'청바지',slacks:'슬랙스·정장',cotton:'면바지',jogger:'조거·트레이닝',shorts:'반바지',leggings:'레깅스',other:'기타'},
 skirt:{straight:'H라인',flare:'A라인·플레어',pleated:'플리츠',wrap:'랩스커트',other:'기타'},
 outer:{puffer:'패딩',coat:'코트',cardigan:'가디건',jacket:'재킷',blazer:'블레이저',windbreaker:'바람막이',trench:'트렌치코트',vest:'조끼',other:'기타'},
 dress:{shirt:'셔츠형',knit:'니트형',flare:'플레어',straight:'일자형',formal:'드레스',other:'기타'},
 shoes:{sneaker:'스니커즈',loafers:'로퍼',boots:'부츠',heel:'힐',sandals:'샌들',other:'기타'},
 bag:{shoulder:'숄더백',crossbody:'크로스백',tote:'토트백',backpack:'백팩',clutch:'클러치',other:'기타'},
 set:{twoPiece:'투피스',suit:'정장 세트',tracksuit:'트레이닝 세트',other:'기타'},
 accessory:{umbrella:'우산',raincoat:'우비',gloves:'장갑',other:'기타'},
 hat:{cap:'캡',beanie:'비니',bucket:'버킷햇',beret:'베레모',other:'기타'},
 jewelry:{earrings:'귀걸이',necklace:'목걸이',bracelet:'팔찌',ring:'반지',watch:'시계',other:'기타'},
 scarf:{scarf:'스카프',muffler:'목도리',other:'기타'},
})
export const FITS=Object.freeze({slim:'슬림',regular:'기본',oversized:'오버핏',avantgarde:'아방가르드'})
export const PUFFER_QUILTS=Object.freeze({horizontal:'가로 퀼팅',diamond:'다이아 퀼팅',seamless:'무봉제',vertical:'세로 퀼팅',other:'기타'})
export const PUFFER_SHAPES=Object.freeze({short:'숏패딩',regular:'기본 기장',long:'롱패딩',vest:'패딩 조끼'})
export const FIT_CATEGORIES=new Set(['top','bottom','skirt','outer','dress','set'])
export function normalizeGarmentRecipe(value,category){
 if(!value||value.schema!==1||value.category!==category||!Object.hasOwn(GARMENT_KINDS[category]||{},value.kind))return null
 const fit=FIT_CATEGORIES.has(category)?value.fit:null
 if(fit!==null&&!Object.hasOwn(FITS,fit))return null
 const result={schema:1,category,kind:value.kind}
 if(fit!==null)result.fit=fit
 if(value.style&&Object.hasOwn(stylesFor(category),value.style))result.style=value.style
 if(category==='outer'&&value.kind==='puffer'){
  if(!Object.hasOwn(PUFFER_QUILTS,value.puffer?.quilt)||!Object.hasOwn(PUFFER_SHAPES,value.puffer?.shape))return null
  result.puffer={quilt:value.puffer.quilt,shape:value.puffer.shape}
 }
 return result
}
export function recipeTemplateKey(value){
 const r=normalizeGarmentRecipe(value,value?.category)
 return r?[r.category,r.kind,r.puffer?.quilt,r.puffer?.shape,r.fit,r.style].filter(Boolean).join(':'):null
}
