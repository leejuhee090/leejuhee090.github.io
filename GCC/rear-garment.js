// Deterministic, local-only rear fit rules. A selected rear photo always wins over guessed details.
import {hemY,sampleLength} from './fitted-garments.js?v=photo38'
const image=/^data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/
export function validBackSprite(value){return typeof value==='string'&&value.length<=2_000_000&&image.test(value)}
export function pantsStyle(item){
 if(item?.cat!=='bottom')return null
 if(item.rearStyle==='denim'||item.rearStyle==='plain')return item.rearStyle
 const name=String(item.name||'')
 if(/정장|슬랙스|dress\s*pants|slacks|tailored/i.test(name))return 'plain'
 return /청바지|데님|진즈|jeans|denim/i.test(name)||item.denimHint===true?'denim':'plain'
}
export function rearPlan(item){
 if(!item)return null
 if(item.estimatedPattern&&item.garmentRecipe?.style==='camisole')return {source:'estimated',rule:'camisole',extra:0,frontHem:null,rearHem:null}
 const photo=validBackSprite(item.backSprite)
 const category=item.cat
 const hem=['skirt','dress'].includes(category)?Math.round(hemY(sampleLength(item))):null
 // A photo can indicate more length in back. Never invent a train from a front-only photo.
 const extra=photo&&hem!==null&&Number.isFinite(item.backHemExtra)?Math.max(0,Math.min(100,Math.round(item.backHemExtra))):0
 return {source:photo?'photo':'automatic',rule:photo?'photo':category==='bottom'?(pantsStyle(item)==='denim'?'denim-pockets':'plain-pants'):hem!==null?'same-hem':'plain-back',frontHem:hem,rearHem:hem===null?null:Math.round(Math.min(810,hem+extra)),extra}
}
// Conservative fabric hint: strong cool blue plus local luminance variation. Never classifies neutral/black pants by hue alone.
export function denimHint(pixels){
 const {data,width:w,height:h}=pixels||{}
 if(!data||w<4||h<4)return false
 let blue=0,n=0,texture=0,edges=0
 for(let y=1;y<h;y+=2)for(let x=1;x<w;x+=2){
  const i=(y*w+x)*4,j=i-4;if(data[i+3]<200||data[j+3]<200)continue
  const r=data[i],g=data[i+1],b=data[i+2]
  n++;if(b-r>=14&&g-r>=5&&b<=210&&r<=145)blue++
  const d=Math.abs((r+g+b)-(data[j]+data[j+1]+data[j+2]))/3
  if(d>=3&&d<=30)texture++;edges++
 }
 return n>=60&&blue/n>.68&&texture/Math.max(1,edges)>.19
}
// Relative garment silhouette is an estimate, available only when the rear photo has been selected.
export function inferBackHemExtra(front,rear,category,frontHemPct){
 if(!['skirt','dress'].includes(category)||!front?.width||!rear?.width)return 0
 const ratio=(rear.height/rear.width)/(front.height/front.width)
 return ratio>1.08?Math.round(Math.min(100,Math.max(0,(Math.min(1.55,ratio)-1)*(category==='dress'?220:110)))):0
}
