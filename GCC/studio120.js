import {loadApprovedGarmentArt,approvedGarmentArt} from './approved-garment-art.js?v=46'
import {outfitForDisplay} from './catalog.js?v=photo38'
import {drawFittedGarment,design,hemY} from './fitted-garments.js?v=46-neck-opening'
import {itemSprite,surface} from './art.js?v=46-layered'
import {V2_HAIRS,V2_DEFAULT_HAIR,v2HairId,v2HairOption,normalizeV2Appearance} from './v2-hair.js'
export {V2_HAIRS}
export const styles=V2_HAIRS.map(h=>h.name),types=['D3-A 원본'],moods=['기본 표정']
const make=surface,ctx=c=>c.getContext('2d',{willReadFrequently:true})
let kit,loading
const cache=new Map(),frames=new Map()
const img=async name=>{const i=new Image();i.src=new URL('./type2/'+name+'?v=41',import.meta.url);await i.decode();return i}
export async function loadType2WalkingAssets(){
 if(!kit)await (loading??=Promise.all(['base.png','torso.png','v2-head-atlas.webp','v2-back-atlas.webp','v2-mask-atlas.webp','v2-default-layered.webp','v2-neck-chest.webp'].map(img)).then(([base,torso,head,back,mask,originalOutfit,chest])=>{kit={base,torso,head,back,mask,originalOutfit,chest};return kit}).catch(e=>{loading=null;throw e}))
 await loadApprovedGarmentArt()
 return kit
}
export const loadStudio=loadType2WalkingAssets
export const hasType2=()=>!!kit
const validColor=(v,f=V2_DEFAULT_HAIR)=>/^#[0-9a-f]{6}$/i.test(v||'')?v.toLowerCase():f
const rgba=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16))
function frame(id,kind){
 const key=id+'|'+kind
 if(!frames.has(key)){
  const i=V2_HAIRS.findIndex(h=>h.id===id),c=make(550,875)
  ctx(c).drawImage(kit[kind],i%4*410,Math.floor(i/4)*520,410,520,70,0,410,520)
  frames.set(key,c)
 }
 return frames.get(key)
}
function headArt(spec={},rear=false){
 const id=v2HairId(spec),color=validColor(spec.color),end=validColor(spec.end,color),ombre=spec.ombre===true,kind=rear?'back':'head'
 const source=frame(id,kind)
 if(id==='bald'||color===V2_DEFAULT_HAIR&&!ombre)return source
 const key=[id,kind,color,end,ombre].join('|')
 if(cache.has(key))return cache.get(key)
 const c=make(550,875),p=ctx(c);p.drawImage(source,0,0)
 const pix=p.getImageData(0,0,550,520),mask=rear?null:ctx(frame(id,'mask')).getImageData(0,0,550,520).data
 const from=rgba(color),to=rgba(end)
 for(let i=0;i<pix.data.length;i+=4){
  const d=pix.data;if(!d[i+3])continue
  const y=Math.floor(i/4/550),t=ombre?Math.max(0,Math.min(1,(y-180)/220)):0
  const m=mask?mask[i]/255:((d[i]+d[i+1]+d[i+2])/3<165?1:0);if(m<.01)continue
  const lum=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2],shade=Math.max(.18,Math.min(1.83,lum/84))
  for(let j=0;j<3;j++){const target=(from[j]+(to[j]-from[j])*t)*shade;d[i+j]=Math.round(d[i+j]*(1-m)+Math.max(0,Math.min(255,target))*m)}
 }
 p.putImageData(pix,0,0);if(cache.size>=40)cache.delete(cache.keys().next().value);cache.set(key,c);return c
}
const faceOnlyCache=new WeakMap()
const HEAD_DROP=22
function faceOnly(spec={}){
 const art=headArt(spec),id=v2HairId(spec)
 if(faceOnlyCache.has(art))return faceOnlyCache.get(art)
 const out=make(550,875),p=ctx(out);p.drawImage(art,0,0)
 const d=p.getImageData(0,0,550,875),mask=ctx(frame(id,'mask')).getImageData(0,0,550,875).data
 for(let i=0;i<d.data.length;i+=4)d.data[i+3]=Math.round(d.data[i+3]*(1-Math.max(0,Math.min(1,mask[i]/228))))
 p.putImageData(d,0,0);faceOnlyCache.set(art,out);return out
}
const croppedItems=new WeakMap()
function inkBounds(image){
 if(!image)return null;if(croppedItems.has(image))return croppedItems.get(image)
 const c=make(image.width,image.height),p=ctx(c);p.drawImage(image,0,0);const d=p.getImageData(0,0,c.width,c.height).data
 let l=c.width,t=c.height,r=-1,b=-1;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]>20){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y)}
 const result=r>=l?[l,t,r-l+1,b-t+1]:null;croppedItems.set(image,result);return result
}
function paintHat(p, o) {
  if (o?.hat) {
    const s = itemSprite(o.hat),
      b = inkBounds(s, surface)
    if (b) p.drawImage(s, ...b, 99, 4, 352, 179)
  }
}
// 신발과 하의 위에 상의와 소품을 겹친다.

function paintClothes(p, o) {
  const keys=Object.keys(o)
  if(keys.length===3&&o.outer?.id==='photo-outer-3'&&o.dress?.id==='photo-dress-3'&&Number(o.dress.hemPct??43)===43&&o.shoes?.id==='photo-shoes-1'){
   // The default approved outfit includes the dress under the cardigan; preserve it.
   p.drawImage(kit.originalOutfit,0,0);return
  }
  const bare=kit.base
  const covered=kit.torso
  const layer = o.outer || o.dress || o.set || o.top
  const shortSleeve = layer?.id === 'photo-dress-5' || ['short', 'none'].includes(layer?.sleeve)
  p.drawImage(layer && !shortSleeve && !approvedGarmentArt(layer) ? covered : bare, 0, 0)
  // Original cropped upper-body pixels are part of the body layer, not a faux skin fill.
  if (o.outer?.id==='photo-outer-3'||o.top?.id==='photo-top-5') p.drawImage(kit.chest,195,338)
  // 샘플에는 전용 패턴을 쓰고 등록한 옷에는 분리한 사진을 입힌다.
  function wear(k, x, y, w, h, partial) {
    const item = o[k]
    if (!item) return
    const approved=approvedGarmentArt(item);if(approved){p.drawImage(approved,0,0);return}
    const fabric =
      item.preview ||
      (item.sprite && ['top', 'skirt', 'dress', 'outer'].includes(k) ? itemSprite(item) : null)
    const fitted = drawFittedGarment(item, surface, partial, fabric)
    if (fitted) {
      p.drawImage(fitted, fitted.left, fitted.top)
      return
    }
    const s = item.preview || itemSprite(item),
      b = inkBounds(s, surface)
    if (!b) return
    if (['skirt', 'dress'].includes(k) && item.hemPct != null) {
      const end = hemY(item.hemPct)
      if (k === 'dress') {
        const [l, t, bw, bh] = b,
          cut = Math.max(1, Math.min(bh - 1, Math.round(bh * 0.42)))
        p.drawImage(s, l, t, bw, cut, x, y, w, 560 - y)
        p.drawImage(s, l, t + cut, bw, bh - cut, x, 559, w, end - 559)
        return
      }
      h = end - y
    }
    p.drawImage(s, ...b, x, y, w, h)
  }
  if ((design(layer) || layer?.sleeve) && !shortSleeve && !approvedGarmentArt(layer)) {
    for (const x of [139, 357]) p.drawImage(bare, x, 594, 54, 62, x, 590, 54, 62)
  }
  wear('shoes', 175, 729, 200, 93)
  wear('bottom', 177, 565, 196, 204)
  wear('skirt', 164, 550, 222, 176)
  {
    wear('top', 131, 411, 288, 195)
    if (!o.outer && design(o.top) && [2, 3].includes(design(o.skirt))) {
      p.save()
      p.beginPath()
      p.rect(193, 549, 164, 53)
      p.clip()
      wear('skirt')
      p.restore()
    }
  }
  wear('set', 133, 409, 284, 318)
  wear('dress', 133, 409, 284, 318, o.outer && o.outer.id!=='photo-outer-3' && o.outer.garmentRecipe?.kind!=='cardigan' ? 'skirt' : 'full')
  wear('outer', 124, 402, 302, 220)
  wear('bag', 340, 496, 112, 131)
  if (o.jewelry?.id !== 'photo-jewelry-2') wear('jewelry', 244, 430, 62, 58)
  wear('scarf', 179, 407, 192, 68)
  wear('accessory', 366, 440, 131, 166)
}

function paintCharacter(p,o,a){
 const spec=normalizeV2Appearance(a)
 if(!kit)throw Error('V2 원본 자산을 불러오지 못했어요.')
 // Rear hair is behind the body and clothes. Only the original face returns to the front.
 p.drawImage(headArt(spec.hair),0,HEAD_DROP);paintClothes(p,o);p.drawImage(faceOnly(spec.hair),0,HEAD_DROP)
 if(o.jewelry?.id==='photo-jewelry-2'){const studs=drawFittedGarment(o.jewelry,surface);if(studs)p.drawImage(studs,studs.left,studs.top)}
 paintHat(p,o)
 for(const [k,x] of [['coffee',112],['bag',334]]){
  const part=spec.photoParts?.[k];if(!o[k]&&itemSprite(part))p.drawImage(itemSprite(part),x,517,106,128)
 }
}
export function renderWalkingArtwork(appearance,outfit){
 const a=normalizeV2Appearance(appearance),look=outfitForDisplay(outfit),front=make(550,875),body=make(550,875),face=make(550,875),back=make(550,875)
 paintClothes(ctx(body),look);paintCharacter(ctx(front),look,a);ctx(face).drawImage(headArt(a.hair),0,0);ctx(back).drawImage(headArt(a.hair,true),0,0)
 return {front,body,face,back,look,avatarType:2,faceModel:13,hairModel:a.hair.model,hairVariant:a.hair.variant}
}
export function drawScene(c,o,state,a){
 const appearance=normalizeV2Appearance(a),look=outfitForDisplay(o),small=c.closest('figure')||c.hasAttribute('aria-hidden')
 c.width=small?246:615;c.height=small?222:555;const p=ctx(c);p.scale(c.width/992,c.width/992);p.translate(221,0);paintCharacter(p,look,appearance)
 c.dataset.garments=Object.values(look).map(i=>i.id).filter(Boolean).join(' ');c.dataset.avatarType='2';c.dataset.avatarRevision='v2-d3a';c.dataset.face='13';c.dataset.hair=String(appearance.hair.model);c.dataset.hairVariant=appearance.hair.variant
}
export function bindCharacter(read){
 const outfits=new WeakMap()
 const draw=(c,o)=>{outfits.set(c,o);c.dataset.personal='';drawScene(c,o,null,read())}
 return {draw,refresh(){for(const c of document.querySelectorAll('canvas[data-personal]'))if(outfits.has(c))draw(c,outfits.get(c))}}
}
export function drawFaceStudy(c,o,a){c.width=550;c.height=875;paintCharacter(ctx(c),outfitForDisplay(o),normalizeV2Appearance(a))}
const palette=['#583932','#262324','#745443','#b88a58','#e9d7b9','#c27a65','#8b6b8e','#777a84','#f2eee8','#202e46']
export function setupOnboarding({read,save,storeHair,look}){
 const dlg=document.getElementById('characterSetup');dlg.replaceChildren();dlg.removeAttribute('aria-labelledby');dlg.setAttribute('aria-label','내 캐릭터 V2')
 dlg.style.cssText='width:min(920px,96vw);padding:12px;max-height:94dvh;overflow:auto'
 const root=dlg.appendChild(document.createElement('div')).attachShadow({mode:'open'})
 const style=`*{box-sizing:border-box}main{display:grid;grid-template-columns:minmax(200px,340px) minmax(0,1fr);gap:20px;font-family:system-ui,sans-serif;color:#26352e}#model{width:100%;height:auto;max-height:440px;object-fit:contain;background:#f1f4ef;border-radius:20px}h1{font-size:23px;margin:8px 0}p{font-size:13px;color:#65736a}button,input{font:inherit;min-height:44px;border:1px solid #dce4de;border-radius:12px;background:#fff;color:#426455;padding:8px;cursor:pointer}button[aria-pressed=true],#apply{background:#426455;color:white}#samples{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}#samples button{font-size:11px;display:flex;flex-direction:column;align-items:center;gap:4px;padding:4px;min-width:0}#samples canvas{width:100%;height:auto;aspect-ratio:1;object-fit:contain}#swatches{display:grid;grid-template-columns:repeat(5,1fr);gap:7px}#swatches button{min-height:40px;border:2px solid #fff;box-shadow:0 0 0 1px #cfd7d1}#swatches button[aria-pressed=true]{box-shadow:0 0 0 2px #426455}label{display:flex;align-items:center;gap:8px;font-size:13px;margin:10px 0}input[type=color]{width:65px;padding:4px}footer{display:flex;align-items:center;justify-content:space-between;gap:8px;position:sticky;bottom:0;background:#fff;padding:10px;margin-top:8px;border-top:1px solid #e2e8e2}#feedback{font-size:12px}#pinBtn{width:100%;margin-top:8px}button:focus-visible,input:focus-visible{outline:3px solid #89ac96;outline-offset:2px}@media(max-width:600px){main{grid-template-columns:minmax(0,1fr);gap:8px}#model{height:210px}#samples{grid-template-columns:repeat(4,minmax(0,1fr))}footer>*{min-width:0}}`
 root.innerHTML='<style>'+style+'</style><main><canvas id="model" width="550" height="875" aria-label="현재 V2 캐릭터"></canvas><article><h1>내 캐릭터 · V2</h1><p id="now" aria-live="polite"></p><h2>헤어 스타일</h2><div id="samples"></div><h2>헤어 색상</h2><div id="swatches"></div><label>직접 색상 선택 <input type="color" id="color"></label><label><input type="checkbox" id="blend"> 투톤 헤어 <input type="color" id="end" aria-label="머리 끝 색"></label><p>V2 원본 얼굴·몸체는 유지하고 머리만 바꿔요.</p><button id="pinBtn">현재 헤어를 옷장에 저장</button></article></main><footer><button id="close">닫기</button><span id="feedback" role="status"></span><button id="apply">캐릭터 적용</button></footer>'
 const $=id=>root.getElementById(id),model=$('model');let draft,only=false
 const makeButton=(txt,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=txt;b.onclick=fn;return b}
 function redraw(){const a=normalizeV2Appearance(draft);const p=ctx(model);p.clearRect(0,0,550,875);paintCharacter(p,outfitForDisplay(look()),a);model.dataset.avatarType='2';model.dataset.avatarRevision='v2-d3a';model.dataset.hairVariant=a.hair.variant;model.dataset.garments=Object.values(outfitForDisplay(look())).map(i=>i.id).join(' ');$('now').textContent=v2HairOption(a.hair.variant).name+' · D3-A 원본 얼굴';$('color').value=validColor(a.hair.color);$('end').value=validColor(a.hair.end,a.hair.color);$('blend').checked=a.hair.ombre===true
  for(const b of $('samples').children)b.setAttribute('aria-pressed',String(b.dataset.variant===a.hair.variant));for(const b of $('swatches').children)b.setAttribute('aria-pressed',String(b.dataset.color===a.hair.color))
 }
 function chooseHair(h){draft=normalizeV2Appearance({...draft,hair:{...draft.hair,...h,variant:h.id}});redraw()}
 for(const h of V2_HAIRS){const b=makeButton(h.name,()=>chooseHair(h)),c=make(200,200);const g=ctx(c);g.drawImage(frame(h.id,'head'),70,0,410,500,0,0,164,200);b.prepend(c);b.dataset.variant=h.id;$('samples').append(b)}
 for(const c of palette){const b=makeButton('',()=>{draft.hair.color=c;redraw()});b.dataset.color=c;b.setAttribute('aria-label',c+' 머리색');b.style.background=c;$('swatches').append(b)}
 $('color').oninput=e=>{draft.hair.color=e.target.value;redraw()};$('end').oninput=e=>{draft.hair.end=e.target.value;draft.hair.ombre=true;redraw()};$('blend').onchange=e=>{draft.hair.ombre=e.target.checked;redraw()}
 const hair=()=>{const h=draft.hair;return {...h,name:v2HairOption(h.variant).name+' · '+h.color}}
 $('close').onclick=()=>dlg.close();$('apply').onclick=async()=>{const b=$('apply');b.disabled=true;try{if(await(only?storeHair(hair()):save({...draft,hair:hair(),avatarType:2,avatarRevision:'v2-d3a',hairChanged:true})))dlg.close()}finally{b.disabled=false}}
 $('pinBtn').onclick=async()=>{$('feedback').textContent=await storeHair(hair())?'옷장에 저장했어요.':'저장하지 못했어요.'}
 return (hairOnly=false)=>{only=hairOnly===true;draft=normalizeV2Appearance(read());$('apply').textContent=only?'옷장에 추가':'캐릭터 적용';$('feedback').textContent='';$('pinBtn').hidden=only;redraw();dlg.showModal();dlg.scrollTop=0}
}
