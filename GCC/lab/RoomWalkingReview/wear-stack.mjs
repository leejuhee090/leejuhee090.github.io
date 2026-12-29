// Slot order matches the wardrobe painter. Short sleeves leave inner cuffs visible.
export function rearBands(look,skin){
 function band(part){
  let rgb=parse(skin),visible=null
  for(const slot of ['inner','top','set','dress','outer']){
   const item=look[slot]
   if(!item||!/^#[a-f0-9]{6}$/i.test(item.color))continue
   const length=item.id==='photo-dress-5'?'short':item.sleeve
   if(part!=='body'&&(length==='none'||(part==='cuff'&&length==='short')))continue
   const alpha=([55,80].includes(item.materialOpacity)?item.materialOpacity:100)/100
   const color=parse(item.color)
   rgb=rgb.map((x,i)=>Math.round(x*(1-alpha)+color[i]*alpha))
   visible=slot
  }
  return {slot:visible,color:'#'+rgb.map(x=>x.toString(16).padStart(2,'0')).join('')}
 }
 return {body:band('body'),upper:band('upper'),cuff:band('cuff')}
}
const parse=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16))
