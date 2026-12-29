// Pure, deterministic garment-pattern router. Generic shape names, not photo IDs.
export const PATTERN_STYLES=Object.freeze({
 top:{'v-knit':'V넥 니트','crew-neck':'라운드넥','square-neck':'스퀘어넥','boat-neck':'보트넥','shirt-collar':'셔츠 카라','offshoulder-top':'오프숄더 상의','u-neck':'유넥','turtleneck':'터틀넥','sweetheart-neck':'하트넥','halter-neck':'홀터넥','one-shoulder':'원숄더','cowl-neck':'카울넥','asym-offshoulder':'비대칭 오프숄더','attached-scarf-v':'스카프 일체형 V넥 블라우스',camisole:'나시','tie-knit':'타이 레이어드','deep-v':'깊은 V넥','deep-v-layered':'깊은 V넥·이너·스카프','puff-knit':'퍼프 레이어드','round-knit':'얕은 V넥 니트','basic-tee':'기본 티셔츠','plain-blouse':'기본 블라우스','tie-knit-outer':'반소매 니트','deep-v-knit-outer':'깊은 V넥 니트','puff-knit-outer':'퍼프 니트','tie-blouse':'타이 블라우스','scarf-blouse-left':'스카프 블라우스 (왼쪽)','scarf-blouse-right':'스카프 블라우스 (오른쪽)'},
 outer:{'fur-high':'퍼 하이넥 재킷','lapel-coat':'버튼 코트','cardigan':'V넥 카디건','belted-high':'벨티드 하이넥','puffer':'패딩'},
 bottom:{'wide':'밴딩 와이드','crop':'크롭 팬츠','wash-denim':'워싱 데님','culotte':'랩 큐롯','high-denim':'하이웨이스트 데님'},
 skirt:{'straight':'H라인','slit':'슬릿·벨트','belt':'벨트 스커트','flare':'플레어','lace':'레이스'},
 dress:{'button':'버튼 플레어','bow':'리본 플레어','offshoulder':'오프숄더','bustier':'뷔스티에 슬릿','high':'하이넥'},
 shoes:{'tall':'롱부츠','buckle':'버클 미들','suede':'스웨이드 방한','flat':'플랫 롱부츠','gather':'셔링 미들'},
 bag:{'stripe':'스트라이프 토트','boston':'보스턴백','flap':'플랩 숄더','soft-flap':'스웨이드 플랩','fur':'퍼 숄더'},
 jewelry:{'pendant':'펜던트','hoop':'후프 귀걸이'},scarf:{'attached-scarf-v-front':'V넥 블라우스 연결 스카프','tie-blouse-front':'타이 스카프','scarf-blouse-left-front':'왼쪽으로 드레이프','scarf-blouse-right-front':'오른쪽으로 드레이프'}
})
const options={top:['v-knit','tie-knit','deep-v-layered','puff-knit','round-knit'],outer:['fur-high','lapel-coat','cardigan','belted-high','puffer'],bottom:['wide','crop','wash-denim','culotte','high-denim'],skirt:['straight','slit','belt','flare','lace'],dress:['button','bow','offshoulder','bustier','high'],shoes:['tall','buckle','suede','flat','gather'],bag:['stripe','boston','flap','soft-flap','fur'],jewelry:['pendant','hoop']}
export const stylesFor=cat=>PATTERN_STYLES[cat]||{}
export function patternStyle(recipe,cat){
 if(recipe?.style&&Object.hasOwn(stylesFor(cat),recipe.style))return recipe.style
 const byKind={top:{tee:'basic-tee',shirt:'plain-blouse',knit:'v-knit',cardigan:'v-knit',sleeveless:'basic-tee',sweatshirt:'round-knit',hoodie:'round-knit'},outer:{puffer:'puffer',cardigan:'cardigan',coat:'lapel-coat',trench:'belted-high',blazer:'lapel-coat',jacket:'fur-high',vest:'puffer'},bottom:{denim:'high-denim',slacks:'crop',cotton:'wide',jogger:'wide',shorts:'culotte'},skirt:{straight:'straight',flare:'flare',pleated:'flare',wrap:'slit'},dress:{shirt:'button',knit:'high',flare:'bow',straight:'bustier',formal:'bow'},shoes:{boots:'tall',heel:'flat',sneaker:'flat',loafers:'flat',sandals:'flat'},bag:{tote:'stripe',shoulder:'flap',crossbody:'flap',backpack:'boston',clutch:'soft-flap'},jewelry:{earrings:'hoop',necklace:'pendant'},scarf:{scarf:'scarf-blouse-left-front',muffler:'scarf-blouse-left-front'}}
 return byKind[cat]?.[recipe?.kind]||options[cat]?.[0]||null
}
export function patternId(cat,style){const i=options[cat]?.indexOf(style==='deep-v'?'deep-v-layered':style);return i>=0?'photo-'+cat+'-'+(i+1):null}
export function stockRecipe(id){const m=/^photo-([a-z]+)-(\d+)$/.exec(id||'');if(!m)return null;const [,cat,n]=m,style=options[cat]?.[+n-1];if(!style)return null
 const kinds={top:'knit',outer:[null,'jacket','coat','cardigan','coat','puffer'][+n],bottom:[null,'cotton','slacks','denim','shorts','denim'][+n],skirt:[null,'straight','straight','straight','flare','straight'][+n],dress:[null,'shirt','flare','knit','straight','knit'][+n],shoes:'boots',bag:+n===1?'tote':'shoulder',jewelry:+n===1?'necklace':'earrings'}
 const r={schema:1,category:cat,kind:kinds[cat],style,fit:'regular'};if(style==='puffer')r.puffer={quilt:'horizontal',shape:'regular'};return r
}
