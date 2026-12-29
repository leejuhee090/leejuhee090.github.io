import {d2Mode,loadD2Layers,paintD2Clothes} from './d2-preview-layers.js'
import {patternStyle} from './photo-fit-rules.js'
import {loadPhotoFitTemplates,photoFitLayer,photoFitScarfLayer,photoFitRearScarfBlouse} from './photo-fit.js?v=56'
import {loadApprovedGarmentArt,approvedGarmentArt,approvedScarfArt} from './approved-garment-art.js?v=56-sleeves'
import {outfitForDisplay} from './catalog.js?v=54-layers'
import {drawFittedGarment,design,hemY} from './fitted-garments.js?v=54-layers'
import {itemSprite,itemBackSprite,surface} from './art.js?v=56-color'
import {V2_HAIRS,V2_DEFAULT_HAIR,v2HairId,v2HairOption,normalizeV2Appearance} from './v2-hair.js'
export {V2_HAIRS}
export const styles=V2_HAIRS.map(h=>h.name),types=['D3-A 원본'],moods=['기본 표정']
const make=surface,ctx=c=>c.getContext('2d',{willReadFrequently:true})
let kit,loading
const cache=new Map(),frames=new Map()
const img=async name=>{const i=new Image();i.src=new URL('./type2/'+name+'?v=53',import.meta.url);try{await i.decode()}catch(e){throw Error('V2 asset decode failed: '+name+' ('+e.message+')')}return i}
export async function loadType2WalkingAssets(){
 if(!kit)await (loading??=Promise.all(['v2-reference-base.webp','v2-reference-continuous-body.webp','v2-reference-head-atlas.webp','v2-reference-back-atlas.webp','v2-reference-mask-atlas.webp','v2-reference-default-body.webp','v2-reference-default-sleeves.webp','v2-reference-chest.webp','v2-reference-default.webp'].map(img)).then(([base,continuous,head,back,mask,originalOutfit,defaultSleeves,chest,reference])=>{const next={base,continuous,head,back,mask,originalOutfit,defaultSleeves,chest,reference,extra:{}};return Promise.all([...['navel-wave','side-half-up'].flatMap(id=>['head','back','mask','backMask','front'].map(kind=>img('v2-extra-'+id+'-'+kind+'.webp').then(im=>{(next.extra[id]??={})[kind]=im})))]).then(()=>kit=next)}).catch(e=>{loading=null;throw e}))
 await Promise.all([loadApprovedGarmentArt(),loadPhotoFitTemplates(),loadD2Layers()])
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
  if(kit.extra?.[id])ctx(c).drawImage(kit.extra[id][kind],0,0);else ctx(c).drawImage(kit[kind],i%4*410,Math.floor(i/4)*520,410,520,70,0,410,520)
  frames.set(key,c)
 }
 return frames.get(key)
}
function headArt(spec={},rear=false){
 const id=v2HairId(spec),color=validColor(spec.color),end=validColor(spec.end,color),ombre=spec.ombre===true,kind=rear?'back':'head'
 const source=frame(id,kind)
 const extra=!!kit.extra?.[id];if(id==='bald'||color===(extra?'#262324':V2_DEFAULT_HAIR)&&!ombre)return source
 const key=[id,kind,color,end,ombre].join('|')
 if(cache.has(key))return cache.get(key)
 const c=make(550,875),p=ctx(c);p.drawImage(source,0,0)
 const H=extra?875:520,pix=p.getImageData(0,0,550,H),mask=rear?(extra?ctx(frame(id,'backMask')).getImageData(0,0,550,H).data:null):ctx(frame(id,'mask')).getImageData(0,0,550,H).data
 const from=rgba(color),to=rgba(end)
 for(let i=0;i<pix.data.length;i+=4){
  const d=pix.data;if(!d[i+3])continue
  const y=Math.floor(i/4/550),t=ombre?Math.max(0,Math.min(1,(y-180)/220)):0
  const m=mask?mask[i]/255:((d[i]+d[i+1]+d[i+2])/3<165?1:0);if(m<.01)continue
  const lum=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2],shade=Math.max(.18,Math.min(1.83,lum/(extra?70:110)))
  for(let j=0;j<3;j++){const target=(from[j]+(to[j]-from[j])*t)*shade;d[i+j]=Math.round(d[i+j]*(1-m)+Math.max(0,Math.min(255,target))*m)}
 }
 p.putImageData(pix,0,0);if(cache.size>=40)cache.delete(cache.keys().next().value);cache.set(key,c);return c
}
const faceOnlyCache=new WeakMap()
const HEAD_DROP=0
// Original Blender camera is the absolute reference. Legacy garment templates use the previous projection.
const CAMERA_SCALE=.9333208890548128,CAMERA_GROUND=808.5195530726257
const referenceTransform=p=>{p.translate(275,CAMERA_GROUND);p.scale(CAMERA_SCALE,CAMERA_SCALE);p.translate(-275,-811)}
// Map the entire legacy shoulder/collar zone onto the original body.
 // This is a continuous coordinate remap, never a crop or a neck/face mask.
 const alignedUpperCache=new WeakMap()
 function alignUpper(p,source,x,y,category,item,partial){
  const upper=['top','outer','dress','set'].includes(category)&&partial!=='skirt'
  const intentionalOffShoulder=category==='dress'&&[3,4].includes(design(item))
  if(!upper||intentionalOffShoulder){p.drawImage(source,x,y);return}
  const highNeck=(category==='outer'&&[1,4].includes(design(item)))||(category==='dress'&&design(item)===5)
  const top=395,pivot=560,shift=highNeck?44:31,sw=source.width,sh=source.height
  const mapped=pos=>Math.round(pos<=top?pos-shift:pos>=pivot?pos:pos-shift*(pivot-pos)/(pivot-top))
  const origin=mapped(y),key=[x,y,category,shift,partial].join('|')
  let layers=alignedUpperCache.get(source);if(!layers)alignedUpperCache.set(source,layers=new Map())
  let aligned=layers.get(key)
  if(!aligned){
    aligned=make(sw,mapped(y+sh)-origin);const g=ctx(aligned)
    const edges=[y,Math.max(y,Math.min(y+sh,top)),Math.max(y,Math.min(y+sh,pivot)),y+sh]
    for(let j=0;j<3;j++){
      const a=edges[j],b=edges[j+1];if(b<=a)continue
      g.drawImage(source,0,a-y,sw,b-a,0,mapped(a)-origin,sw,mapped(b)-mapped(a))
    }
    layers.set(key,aligned)
  }
  p.drawImage(aligned,x,origin)
 }
 const legacyTransform=p=>{p.translate(275,811);p.scale(1/CAMERA_SCALE,1/CAMERA_SCALE);p.translate(-275,-CAMERA_GROUND)}
function faceOnly(spec={}){
 const art=headArt(spec),id=v2HairId(spec)
 if(faceOnlyCache.has(art))return faceOnlyCache.get(art)
 const out=make(550,875),p=ctx(out);p.drawImage(art,0,0)
 const d=p.getImageData(0,0,550,875),mask=ctx(frame(id,'mask')).getImageData(0,0,550,875).data
 for(let i=0;i<d.data.length;i+=4)d.data[i+3]=Math.round(d.data[i+3]*(1-Math.max(0,Math.min(1,mask[i]/255))))
 p.putImageData(d,0,0);faceOnlyCache.set(art,out);return out
}
const extraFrontCache=new Map();
function extraFrontHair(spec){const id=v2HairId(spec),extra=kit.extra?.[id];if(!extra)return null;const key=JSON.stringify([id,spec.color,spec.end,spec.ombre]);if(extraFrontCache.has(key))return extraFrontCache.get(key);const c=make(550,875),p=ctx(c);p.drawImage(extra.front,0,0);const color=validColor(spec.color),end=validColor(spec.end,color),a=rgba(color),b=rgba(end),d=p.getImageData(0,0,550,875);if(color!=='#262324'||spec.ombre)for(let i=0;i<d.data.length;i+=4){if(!d.data[i+3])continue;const y=Math.floor(i/4/550),t=spec.ombre?Math.max(0,Math.min(1,(y-180)/350)):0,lum=.2126*d.data[i]+.7152*d.data[i+1]+.0722*d.data[i+2],s=Math.max(.18,Math.min(1.8,lum/70));for(let j=0;j<3;j++)d.data[i+j]=(a[j]+(b[j]-a[j])*t)*s}p.putImageData(d,0,0);if(extraFrontCache.size>20)extraFrontCache.clear();extraFrontCache.set(key,c);return c}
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

const isReferenceOutfit=o=>Object.keys(o).length===3&&o.outer?.id==='photo-outer-3'&&o.dress?.id==='photo-dress-3'&&Number(o.dress.hemPct??43)===43&&o.shoes?.id==='photo-shoes-1'
function paintClothes(p, o) {
  if(paintD2Clothes(p,o))return
  if(isReferenceOutfit(o)){
   // The default approved outfit includes the dress under the cardigan; preserve it.
   p.drawImage(kit.originalOutfit,0,0);p.drawImage(kit.defaultSleeves,0,0);return
  }
  // The continuous source body is always rendered in front of back hair.
  // No selected garment can replace it with a cut-out torso or erase shoulders/arms.
  p.drawImage(kit.continuous,0,0)
  const upper=!!(o.inner||o.top||o.outer||o.dress||o.set)
  const lower=!!(o.bottom||o.skirt||o.dress||o.set)
  // The neutral default clothing is separate and only used when that region is undressed.
  if(!upper&&!lower&&!o.shoes)p.drawImage(kit.base,0,0)
  else {
    if(!upper)p.drawImage(kit.base,0,0,550,555,0,0,550,555)
    if(!lower)p.drawImage(kit.base,195,555,160,72,195,555,160,72)
    if(!o.shoes)p.drawImage(kit.base,0,690,550,185,0,690,550,185)
  }
  // 샘플에는 전용 패턴을 쓰고 등록한 옷에는 분리한 사진을 입힌다.
  function wear(k, x, y, w, h, partial) {
    const item = o[k]
    if (!item) return
    const approved=approvedGarmentArt(item);if(approved){p.drawImage(approved,0,0);return}
    const fit=photoFitLayer(item,item.preview||itemSprite(item));if(fit){p.drawImage(fit,0,0);return}
    p.save();referenceTransform(p);try{
    const fabric =
      item.preview ||
      (item.sprite && ['top', 'skirt', 'dress', 'outer'].includes(k) ? itemSprite(item) : null)
    const fitted = drawFittedGarment(item, surface, partial, fabric)
    if (fitted) {
      alignUpper(p,fitted,fitted.left,fitted.top,k,item,partial)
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
    }finally{p.restore()}
  }
  wear('shoes', 175, 729, 200, 93)
  wear('bottom', 177, 565, 196, 204)
  wear('skirt', 164, 550, 222, 176)
  {
    wear('inner', 131, 411, 288, 195)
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
  wear('dress', 133, 409, 284, 318, 'full')
  wear('outer', 124, 402, 302, 220)
  wear('bag', 340, 496, 112, 131)
  if (o.jewelry?.id !== 'photo-jewelry-2'&&patternStyle(o.jewelry?.garmentRecipe,'jewelry')!=='hoop') wear('jewelry', 244, 430, 62, 58)
  // Integrated scarf is separate from the blouse projection and stays in front.
  for(const item of [o.inner,o.top])if(item){const front=approvedScarfArt(item)||photoFitScarfLayer(item,item.preview||itemSprite(item));if(front)p.drawImage(front,0,0)}
  wear('scarf', 179, 407, 192, 68)
  wear('accessory', 366, 440, 131, 166)
}

function paintCharacter(p,o,a){
 const spec=normalizeV2Appearance(a)
 if(!kit)throw Error('V2 원본 자산을 불러오지 못했어요.')
 // Exact first approved reference is used only for the matching unchanged selected outfit.
 // All other outfits and hair variants remain live, using same-camera source layers.
 if(!d2Mode()&&isReferenceOutfit(o)&&v2HairId(spec.hair)==='original'&&validColor(spec.hair.color)===V2_DEFAULT_HAIR&&!spec.hair.ombre&&!spec.photoParts?.coffee&&!spec.photoParts?.bag){
  p.drawImage(kit.reference,102,78,347,732);p.drawImage(kit.defaultSleeves,0,0);return
 }
 // Rear hair is behind the body and clothes. Only the original face returns to the front.
 p.drawImage(headArt(spec.hair),0,HEAD_DROP);paintClothes(p,o);const frontHair=extraFrontHair(spec.hair);if(frontHair){p.save();p.beginPath();p.rect(0,385,550,490);p.clip();p.drawImage(frontHair,0,0);p.restore()}p.drawImage(faceOnly(spec.hair),0,HEAD_DROP)
 if(!d2Mode()&&(o.jewelry?.id==='photo-jewelry-2'||patternStyle(o.jewelry?.garmentRecipe,'jewelry')==='hoop')){const studs=approvedGarmentArt(o.jewelry)||photoFitLayer(o.jewelry,o.jewelry?.preview||itemSprite(o.jewelry))||drawFittedGarment(o.jewelry,surface);if(studs)p.drawImage(studs,studs.left,studs.top)}
 paintHat(p,o)
 for(const [k,x] of [['coffee',112],['bag',334]]){
  const part=spec.photoParts?.[k];if(!o[k]&&itemSprite(part))p.drawImage(itemSprite(part),x,517,106,128)
 }
}
export function renderWalkingArtwork(appearance,outfit){
 const a=normalizeV2Appearance(appearance),look=outfitForDisplay(outfit),front=make(550,875),body=make(550,875),face=make(550,875),back=make(550,875)
 // Public relief adapter still expects the legacy projection; use inverse camera mapping only at its boundary.
 legacyTransform(ctx(body));paintClothes(ctx(body),look);paintCharacter(ctx(front),look,a)
 legacyTransform(ctx(face));ctx(face).drawImage(headArt(a.hair),0,0);legacyTransform(ctx(back));ctx(back).drawImage(headArt(a.hair,true),0,0)
 // Keep the walking face and back pattern in exactly the same camera as the garment atlas.
 const faceLayer=make(550,875)
 legacyTransform(ctx(faceLayer));ctx(faceLayer).drawImage(faceOnly(a.hair),0,HEAD_DROP)
 const patternBack=make(550,875),innerBack=look.inner?.estimatedPattern&&itemBackSprite(look.inner)
 if(innerBack){legacyTransform(ctx(patternBack));ctx(patternBack).drawImage(innerBack,0,0)}
 const patternBacks={};for(const slot of ['inner','top']){const item=look[slot];if(!item||itemBackSprite(item))continue;const src=photoFitRearScarfBlouse(item,item.preview||itemSprite(item));if(src){const c=make(550,875);legacyTransform(ctx(c));ctx(c).drawImage(src,0,0);patternBacks[slot]=c}}
 return {front,body,face,faceLayer,patternBack,patternBacks,back,look,avatarType:2,faceModel:13,hairModel:a.hair.model,hairVariant:a.hair.variant}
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
 const style=`*{box-sizing:border-box}main{display:grid;grid-template-columns:minmax(200px,340px) minmax(0,1fr);gap:20px;font-family:system-ui,sans-serif;color:#313131}#model{width:100%;height:auto;max-height:440px;object-fit:contain;background:#f3f3f3;border-radius:20px}h1{font-size:23px;margin:8px 0}p{font-size:13px;color:#6f6f6f}button,input{font:inherit;min-height:44px;border:1px solid #e2e2e2;border-radius:12px;background:#fff;color:#5c5c5c;padding:8px;cursor:pointer}button[aria-pressed=true],#apply{background:#5c5c5c;color:white}#samples{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}#samples button{font-size:11px;display:flex;flex-direction:column;align-items:center;gap:4px;padding:4px;min-width:0}#samples canvas{width:100%;height:auto;aspect-ratio:1;object-fit:contain}#swatches{display:grid;grid-template-columns:repeat(5,1fr);gap:7px}#swatches button{min-height:40px;border:2px solid #fff;box-shadow:0 0 0 1px #d5d5d5}#swatches button[aria-pressed=true]{box-shadow:0 0 0 2px #5c5c5c}label{display:flex;align-items:center;gap:8px;font-size:13px;margin:10px 0}input[type=color]{width:65px;padding:4px}footer{display:flex;align-items:center;justify-content:space-between;gap:8px;position:sticky;bottom:0;background:#fff;padding:10px;margin-top:8px;border-top:1px solid #e6e6e6}#feedback{font-size:12px}#pinBtn{width:100%;margin-top:8px}button:focus-visible,input:focus-visible{outline:3px solid #a3a3a3;outline-offset:2px}@media(max-width:600px){main{grid-template-columns:minmax(0,1fr);gap:8px}#model{height:210px}#samples{grid-template-columns:repeat(4,minmax(0,1fr))}footer>*{min-width:0}}`
 root.innerHTML='<style>'+style+'</style><main><canvas id="model" width="550" height="875" aria-label="현재 V2 캐릭터"></canvas><article><h1>내 캐릭터 · V2</h1><p id="now" aria-live="polite"></p><h2>헤어 스타일</h2><div id="samples"></div><h2>헤어 색상</h2><div id="swatches"></div><label>직접 색상 선택 <input type="color" id="color"></label><label><input type="checkbox" id="blend"> 투톤 헤어 <input type="color" id="end" aria-label="머리 끝 색"></label><p>V2 원본 얼굴과 몸체는 유지하고 머리만 바꿔요.</p><button id="pinBtn">현재 헤어를 옷장에 저장</button></article></main><footer><button id="close">닫기</button><span id="feedback" role="status"></span><button id="apply">캐릭터 적용</button></footer>'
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
