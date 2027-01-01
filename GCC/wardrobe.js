import {deepV} from './inner-recommendation.mjs'
import {createGarmentSegmenter,refinePersonClothing} from './garment-segmentation.mjs'
import {makeNativeSampler,rgbaHex,rgbaLabel,decodeStillPhoto} from './photo-colors.mjs'
import {opacityPercent} from './material-opacity.mjs'
import {setupLiveCamera} from './live-camera.js?v=56'
import {neckline,splitTank} from './camisole.mjs'
import {needsInnerConfirmation,measureVNeck,necklineFitFor,OPEN_STYLES} from './neckline-fit.mjs'
import {estimatePoseAnchors,manualPoseAnchors,suggestSleeveFromPose} from './pose-anchors.js'
import {suggestNeckShape} from './neck-shape-suggestion.mjs'
import {proposeLowerExclusion,previewExclusion} from './upper-boundary.mjs'
import {isLayeredStyle,isBlouseStyle,recommendLayers,splitLayerItems} from './layer-decision.js?v=56'
import {wearSlot} from './catalog.js?v=54-layers'
import {scanGarment} from './photo-scan.js?v=53'
import {drawFaceStudy} from './studio120.js?v=56-color'
import {setupGarmentTags} from './garment-tags.js?v=54'
import { lengthControl, adjustable } from './hem.js?v=54-layers'
import {denimHint,inferBackHemExtra} from './rear-garment.js?v=rear1'
import { categories, surface, tone } from './art.js?v=56-color'
const $ = (id) => document.getElementById(id)
let canvas,
  imageCanvas,
  source,
  mask,
  selectionPoints = [],
  mode = 'auto',
  generation = 0,
  engineJob,
  currentSprite,
  saving = false
let poseAnchors=null, shoulderPoints=null, tankPoint=null, neckSuggestionCache=null;
let lowerReview={owner:null,original:null,proposal:null,choice:null,category:null};
let fullPhoto, focusStart, recognizedClasses=null, stillImage=null, originalSampler=null, nativeRect=null, backPhoto=null, backPiece=null, backGeneration=0,backLoading=false
function message(text) {
  $('importStatus').textContent = text
}
function hex(rgb) {
  return (
    '#' +
    rgb
      .map((n) =>
        Math.max(0, Math.min(255, Math.round(n)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}
// 선택한 지점에 이어지는 영역만 남긴다.
function isolate(candidate, w, h, x, y) {
  const start = y * w + x
  if (!candidate[start]) return null
  const out = new Uint8Array(candidate.length),
    q = new Int32Array(candidate.length)
  let front = 0,
    end = 1
  q[0] = start
  out[start] = 1
  function visit(i) {
    if (candidate[i] && !out[i]) {
      q[end++] = i
      out[i] = 1
    }
  }
  while (front < end) {
    let i = q[front++],
      col = i % w
    if (col) visit(i - 1)
    if (col < w - 1) visit(i + 1)
    if (i >= w) visit(i - w)
    if (i + w < out.length) visit(i + w)
  }
  return end >= 12 ? out : null
}
let hairJob, clothingJob
// Publicly licensed model split into transport-sized parts, reconstructed locally,
// with exact original bytes and hash. No user photo leaves the device.
async function loadClothingModel(){
 const name='./assets/selfie-multiclass-256.tflite';
 const chunks=await Promise.all([0,1].map(async i=>{
   const r=await fetch(name+'.part'+i+'.bin');if(!r.ok)throw Error('model');return new Uint8Array(await r.arrayBuffer())
 }))
 if(chunks[0].length!==8185919||chunks[1].length!==8185918)throw Error('model length')
 const all=new Uint8Array(16371837);all.set(chunks[0]);all.set(chunks[1],chunks[0].length)
 if(globalThis.crypto?.subtle){
   const digest=await crypto.subtle.digest('SHA-256',all);const hash=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
   if(hash!=='c6748b1253a99067ef71f7e26ca71096cd449baefa8f101900ea23016507e0e0')throw Error('model checksum')
 }
 return all
}

// 사용자 선택 시 무료 모델을 로컬에서 불러온다. 외부 추론 없음.
async function engine(hair = false) {
  const clothing=hair==='clothing', existing = clothing ? clothingJob : hair ? hairJob : engineJob
  if (existing) return existing
  const job = (async () => {
    const resp = await fetch('./assets/segmenter.json')
    if (!resp.ok) throw Error('model')
    const assets = await resp.json()
    async function unpack(value) {
      const bytes = Uint8Array.from(atob(value), (ch) => ch.charCodeAt(0))
      return new Uint8Array(
        await new Response(
          new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')),
        ).arrayBuffer(),
      )
    }
    const [sdk, loader, wasm, modelAssetBuffer] = await Promise.all(
      ['sdk', 'loader', 'wasm', 'model'].map((k) =>
        k === 'model' && clothing ? loadClothingModel() : k === 'model' && hair
          ? fetch('./assets/hair-segmenter.tflite').then(async (r) => {
              if (!r.ok) throw Error('model')
              return new Uint8Array(await r.arrayBuffer())
            })
          : unpack(assets[k]),
      ),
    )
    const urls = []
    function url(bytes, type) {
      const u = URL.createObjectURL(new Blob([bytes], { type }))
      urls.push(u)
      return u
    }
    try {
      const sdkModule = await import(url(sdk, 'text/javascript'))
      const Segmenter = hair ? sdkModule.ImageSegmenter : sdkModule.InteractiveSegmenter
      return await Segmenter.createFromOptions(
        { wasmLoaderPath: url(loader, 'text/javascript'), wasmBinaryPath: url(wasm, 'application/wasm') },
        {
          baseOptions: { modelAssetBuffer, delegate: 'CPU' },
          outputCategoryMask: true,
          outputConfidenceMasks: false,
        },
      )
    } finally {
      urls.forEach((u) => URL.revokeObjectURL(u))
    }
  })().catch((e) => {
    if(clothing)clothingJob=null
    else if (hair) hairJob = null
    else engineJob = null
    throw e
  })
  if(clothing)clothingJob=job
  else if (hair) hairJob = job
  else engineJob = job
  return job
}
export async function selectMask(photo, x, y, hair = false) {
  const model = await engine(hair)
  let result
  const w = photo.width,
    h = photo.height
  const receive = (r) => {
    const m = r.categoryMask
    if (!m) throw Error('mask')
    const a = m.getAsUint8Array(),
      candidate = new Uint8Array(w * h)
    for (let iy = 0; iy < h; iy++)
      for (let ix = 0; ix < w; ix++) {
        const k =
          Math.min(m.height - 1, Math.floor(((iy + 0.5) * m.height) / h)) * m.width +
          Math.min(m.width - 1, Math.floor(((ix + 0.5) * m.width) / w))
        candidate[iy * w + ix] = (hair ? a[k] === 1 : a[k] === 0) ? 1 : 0
      }
    result = hair ? candidate : isolate(candidate, w, h, x, y)
  }
  if (hair) model.segment(photo, receive)
  else model.segment(photo, { keypoint: { x: (x + 0.5) / w, y: (y + 0.5) / h } }, receive)
  return result
}
export async function personClasses(photo){
 const model=await engine('clothing'),w=photo.width,h=photo.height
 let classes
 model.segment(photo,r=>{
  const m=r.categoryMask;if(!m)throw Error('clothing mask')
  const data=m.getAsUint8Array();classes=new Uint8Array(w*h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)classes[y*w+x]=data[Math.min(m.height-1,Math.floor((y+.5)*m.height/h))*m.width+Math.min(m.width-1,Math.floor((x+.5)*m.width/w))]
 })
 return classes
}
const garmentSegmenter=createGarmentSegmenter({segment:selectMask})
function redraw() {
  if (!source) return
  const ctx = canvas.getContext('2d')
  ctx.drawImage(imageCanvas, 0, 0)
  const w = canvas.width
  if (mask) {
    const overlay = ctx.getImageData(0, 0, w, canvas.height)
    for (let i = 0; i < mask.length; i++) {
      if (!mask[i]) {
        for (let ch = 0; ch < 3; ch++) overlay.data[i * 4 + ch] = overlay.data[i * 4 + ch] * 0.45 + 23
      }
    }
    ctx.putImageData(overlay, 0, 0)
  }
  if(poseAnchors){ctx.save();ctx.strokeStyle='#fff';ctx.lineWidth=Math.max(2,w/130);ctx.beginPath();ctx.moveTo(poseAnchors.left.x,poseAnchors.left.y);ctx.lineTo(poseAnchors.right.x,poseAnchors.right.y);ctx.moveTo(poseAnchors.center.x,poseAnchors.center.y);ctx.lineTo(poseAnchors.hip.x,poseAnchors.hip.y);ctx.stroke();for(const a of poseAnchors.arms||[])if(a.confidence>=.55){ctx.beginPath();ctx.moveTo(a.shoulder.x,a.shoulder.y);ctx.lineTo(a.elbow.x,a.elbow.y);ctx.lineTo(a.wrist.x,a.wrist.y);ctx.stroke();for(const p of [a.elbow,a.wrist]){ctx.beginPath();ctx.arc(p.x,p.y,3,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle='#111';ctx.stroke()}}for(const v of [poseAnchors.left,poseAnchors.right]){ctx.beginPath();ctx.arc(v.x,v.y,4,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle='#111';ctx.stroke()}ctx.restore()}
  if(shoulderPoints?.length){ctx.save();ctx.fillStyle='#fff';ctx.strokeStyle='#000';for(const p of shoulderPoints){ctx.beginPath();ctx.arc(p.x,p.y,5,0,Math.PI*2);ctx.fill();ctx.stroke()}ctx.restore()}
  if (focusStart) {
    ctx.strokeStyle = '#ffdf7b'
    ctx.lineWidth = 2
    ctx.strokeRect(focusStart[0] - 4, focusStart[1] - 4, 8, 8)
  }
  if (selectionPoints.length) {
    ctx.strokeStyle = '#ffdf7b'
    ctx.lineWidth = Math.max(2, w / 130)
    ctx.beginPath()
    selectionPoints.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    ctx.stroke()
    ctx.fillStyle = '#ffdf7b'
    selectionPoints.forEach(([x, y]) => ctx.fillRect(x - 2, y - 2, 5, 5))
  }
}
function resetResult() {
  poseAnchors=null;shoulderPoints=null;tankPoint=null;neckSuggestionCache=null;lowerReview={owner:null,original:null,proposal:null,choice:null,category:null};if($('lowerRegionReview'))$('lowerRegionReview').hidden=true
  clearTank();mask = null;recognizedClasses=null
  currentSprite = null
  layerChoice={style:'',mode:null,scarf:null,manualMode:false,manualScarf:false,confirmed:false};if($('layeredChoice'))$('layeredChoice').hidden=true;accentSelecting=false;if($('photoFitBlock'))$('photoFitBlock').hidden=true
  if($('sourceColorReadout'))$('sourceColorReadout').textContent='';if($('fabricTransparency'))$('fabricTransparency').hidden=true;
  if($('scanPalette')){$('scanPalette').replaceChildren();$('scanPaletteBlock').hidden=true;$('scanResult').textContent=''}
  $('saveItem').disabled = true
  $('itemOutput').getContext('2d').clearRect(0, 0, 144, 144)
  $('detectedColor').textContent = '옷을 선택하면 표시됩니다.'
}
// 선택한 영역의 대표색과 윤곽을 읽는다.
export function itemFromMask(source, mask, { preserveDetails = false } = {}) {
  const { width: w, height: h, data: p } = source
  let left = w,
    right = 0,
    top = h,
    bottom = 0,
    total = 0
  const colors = new Map()
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      if (!mask[i] || p[i * 4 + 3] < 80) continue
      left = Math.min(left, x)
      right = Math.max(right, x)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y)
      total++
      const rgb = [p[i * 4], p[i * 4 + 1], p[i * 4 + 2]]
      const bucket = rgb.map((v) => v >> 5).join(',')
      let b = colors.get(bucket)
      if (!b) {
        b = { rgb: [0, 0, 0], count: 0 }
        colors.set(bucket, b)
      }
      b.count++
      for (let k = 0; k < 3; k++) b.rgb[k] += rgb[k]
    }
  if (total < 12) return null
  const ranked = [...colors.values()]
    .sort((a, b) => b.count - a.count)
    .map((b) => ({ count: b.count, rgb: b.rgb.map((v) => v / b.count) }))
  const primary = ranked[0].rgb
  const contrast = ranked.find(
    (b) => b.count / total > 0.07 && b.rgb.reduce((s, v, k) => s + (v - primary[k]) ** 2, 0) > 7800,
  )
  const palette = preserveDetails
    ? ranked
        .filter(
          (swatch) =>
            swatch.count / total >= 0.012 &&
            swatch.rgb.reduce((sum, value, k) => sum + (value - primary[k]) ** 2, 0) > 4200,
        )
        .slice(0, 2)
    : contrast
      ? [contrast]
      : []
  const paletteColors = palette.map((swatch) => hex(swatch.rgb))
  const main = hex(primary),
    dark = tone(main, -0.5),
    light = tone(main, 0.22),
    shade = tone(main, -0.16)
  const c = surface(32, 32),
    ctx = c.getContext('2d'),
    bw = right - left + 1,
    bh = bottom - top + 1,
    scale = 28 / Math.max(bw, bh)
  const sw = Math.max(1, Math.round(bw * scale)),
    sh = Math.max(1, Math.round(bh * scale)),
    ox = Math.round((32 - sw) / 2),
    oy = Math.round((32 - sh) / 2)
  const shape = new Uint8Array(32 * 32),
    accent = new Uint8Array(32 * 32)
  for (let sy = 0; sy < sh; sy++)
    for (let sx = 0; sx < sw; sx++) {
      let fg = 0,
        samples = 0
      const colorVotes = [0, 0]
      for (let u = 0; u < 4; u++)
        for (let v = 0; v < 4; v++) {
          const x = Math.min(right, left + Math.floor(((sx + (u + 0.5) / 4) * bw) / sw)),
            y = Math.min(bottom, top + Math.floor(((sy + (v + 0.5) / 4) * bh) / sh)),
            i = y * w + x
          samples++
          if (!mask[i] || p[i * 4 + 3] < 80) continue
          fg++
          let nearest = -1
          let distance = primary.reduce((sum, value, k) => sum + (p[i * 4 + k] - value) ** 2, 0) * 0.78
          for (let color = 0; color < palette.length; color++) {
            const candidate = palette[color].rgb.reduce(
              (sum, value, k) => sum + (p[i * 4 + k] - value) ** 2,
              0,
            )
            if (candidate < distance) {
              distance = candidate
              nearest = color
            }
          }
          if (nearest >= 0) colorVotes[nearest]++
        }
      const i = (sy + oy) * 32 + sx + ox
      if (fg / samples >= 0.5) {
        shape[i] = 1
        const color = colorVotes[1] > colorVotes[0] ? 1 : 0
        if (colorVotes[color] > fg * (preserveDetails ? 0.32 : 0.58)) accent[i] = color + 1
      }
    }
  for (let y = 1; y < 31; y++)
    for (let x = 1; x < 31; x++) {
      const i = y * 32 + x
      if (!shape[i]) continue
      ctx.fillStyle =
        !shape[i - 1] || !shape[i + 1] || !shape[i - 32] || !shape[i + 32]
          ? dark
          : accent[i]
            ? paletteColors[accent[i] - 1]
            : !shape[i - 2] || !shape[i - 64]
              ? light
              : !shape[i + 2] || !shape[i + 64]
                ? shade
                : main
      ctx.fillRect(x, y, 1, 1)
    }
  return { sprite: c.toDataURL('image/png'), color: main, preview: c }
}
// 무료 AI를 사용할 수 없는 상황을 위한 결정론적 색 선택.
function fabricMask(photo, x, y) {
  const { width: w, height: h, data } = photo,
    candidate = new Uint8Array(w * h)
  const color = [0, 1, 2].map((k) => {
    let a = []
    for (let j = Math.max(0, y - 2); j <= Math.min(h - 1, y + 2); j++)
      for (let i = Math.max(0, x - 2); i <= Math.min(w - 1, x + 2); i++) a.push(data[4 * (j * w + i) + k])
    return a.sort((a, b) => a - b)[a.length >> 1]
  })
  for (let i = 0; i < w * h; i++) {
    if (data[i * 4 + 3] < 90) continue
    const r = data[4 * i] - color[0],
      g = data[4 * i + 1] - color[1],
      b = data[4 * i + 2] - color[2]
    const light = (r + 2 * g + b) / 4
    if (Math.abs(light) < 53 && Math.abs(r - g) + Math.abs(g - b) + Math.abs(r - b) < 73) candidate[i] = 1
  }
  return isolate(candidate, w, h, x, y)
}
// 투명 여백을 잘라 저장 크기를 줄인다.
function isolatedFabric(photo, mask) {
  const { width: w, height: h } = photo
  const tmp = surface(w, h),
    g = tmp.getContext('2d')
  const pixels = g.createImageData(w, h)
  pixels.data.set(photo.data)
  let x0 = w,
    y0 = h,
    x1 = 0,
    y1 = 0
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i]) {
      pixels.data[4 * i + 3] = 0
      continue
    }
    let x = i % w,
      y = ~~(i / w)
    x0 = Math.min(x, x0)
    y0 = Math.min(y, y0)
    x1 = Math.max(x, x1)
    y1 = Math.max(y, y1)
  }
  g.putImageData(pixels, 0, 0)
  const bw = x1 - x0 + 1,
    bh = y1 - y0 + 1,
    k = Math.min(1, 300 / Math.max(bw, bh))
  const piece = surface(Math.max(1, Math.round(bw * k)), Math.max(1, Math.round(bh * k)))
  const p = piece.getContext('2d')
  p.imageSmoothingQuality = 'high'
  p.drawImage(tmp, x0, y0, bw, bh, 0, 0, piece.width, piece.height)
  return piece
}
let lengths, garmentTags,fitAppearance,accentSelecting=false
let materialChoice={blouse:100,scarf:100}
function showRgba(){
 if(!currentSprite)return
 const roles=[['main','대표색',currentSprite.color],['accent','배색',currentSprite.accentColor],['scarf','스카프',currentSprite.scarfColor]]
 $('sourceColorReadout').textContent=roles.filter(([, ,v])=>v).map(([k,label,v])=>label+' '+v.toUpperCase()+' · '+(currentSprite.colorSamples?.[k]?rgbaLabel(currentSprite.colorSamples[k]):'직접 보정')).join(' / ')
}
function applyMeasuredColor(role,rgba){
 if(!currentSprite||!rgba||rgba[3]===0)return
 const value=rgbaHex(rgba).toLowerCase();currentSprite.colorSamples={...currentSprite.colorSamples,[role]:rgba}
 if(role==='main'){currentSprite.color=value;$('photoFitColor').value=value;$('detectedColor').textContent='대표색 '+value.toUpperCase()}
 else if(role==='accent'){currentSprite.accentColor=value;$('photoFitAccent').value=value;$('photoFitAccentOn').checked=true}
 else{currentSprite.scarfColor=value;$('photoFitScarfColor').value=value}
 showRgba()
}
function nativeColor(x,y){return originalSampler?.at(x,y,source.width,source.height,nativeRect)||Array.from(source.data.slice((y*source.width+x)*4,(y*source.width+x)*4+4))}
function nativePalette(m){return originalSampler?.palette(m,source.width,source.height,nativeRect)||[]}
function materialProps(r){
 const layered=isLayeredStyle(r?.style),directBlouse=r?.category==='top'&&(r.kind==='shirt'||isBlouseStyle(r.style)),scarf=r?.category==='scarf'&&r.kind==='scarf'
 return layered?{blouseOpacity:materialChoice.blouse,scarfOpacity:materialChoice.scarf}:directBlouse?{materialOpacity:materialChoice.blouse,...(isBlouseStyle(r.style)?{scarfOpacity:materialChoice.scarf}:{})}:scarf?{materialOpacity:materialChoice.scarf}:{}
}
function refreshMaterial(r,item){
 const layered=isLayeredStyle(r?.style),blouse=r?.category==='top'&&(r.kind==='shirt'||isBlouseStyle(r.style)),scarf=r?.category==='scarf'&&r.kind==='scarf'
 $('fabricTransparency').hidden=!(item&&(layered||blouse||scarf))
 $('materialBlouseField').hidden=!(layered||blouse);$('materialScarfField').hidden=!(layered||isBlouseStyle(r?.style)||scarf)
 for(const type of ['Blouse','Scarf'])for(const radio of $('material'+type+'Choices').querySelectorAll('input'))radio.checked=Number(radio.value)===materialChoice[type.toLowerCase()]
}
function setupMaterial(){
 for(const [type,key] of [['Blouse','blouse'],['Scarf','scarf']])for(const [value,label] of [[100,'불투명'],[80,'살짝 비침'],[55,'많이 비침']]){
  const wrapper=document.createElement('label'),radio=document.createElement('input'),span=document.createElement('span')
  wrapper.className='garment-tag';radio.type='radio';radio.name='material-'+key;radio.value=value;radio.checked=value===100;span.className='garment-tag-label';span.textContent=label+' '+value+'%'
  radio.onchange=()=>{materialChoice[key]=opacityPercent(Number(radio.value));updateFitPreview()}
  wrapper.append(radio,span);$('material'+type+'Choices').append(wrapper)
 }
}

let layerChoice={style:'',mode:null,scarf:null,manualMode:false,manualScarf:false,confirmed:false}
function renderScanPalette(colors){
 const list=$('scanPalette');list.replaceChildren();$('scanPaletteBlock').hidden=!colors?.length;const mainTarget=document.querySelector('input[name=scanColorTarget]:not(#scanAccentTarget)');if(mainTarget)mainTarget.checked=true
 for(const sw of colors||[]){const b=document.createElement('button'),v=hex(sw.rgb);b.type='button';b.className='scanSwatch';b.style.setProperty('--swatch',v);b.textContent=v.toUpperCase();b.setAttribute('aria-label',v+(sw.coverage===0?' · 선택 지점의 원본 색':' '+Math.round(sw.coverage*100)+'% 영역'))
  b.title=rgbaLabel(sw.rgba||[...sw.rgb,255]);b.onclick=()=>{if(!currentSprite)return;const role=$('scanScarfTarget')?.checked?'scarf':$('scanAccentTarget').checked?'accent':'main';applyMeasuredColor(role,sw.rgba||[...sw.rgb,255]);updateFitPreview()}
  list.append(b)
 }
}
function refreshLayerPanel(r,item){
 const style=r?.style||'',layered=isLayeredStyle(style),blouse=isBlouseStyle(style),visible=!!item&&(layered||blouse)
 $('layeredChoice').hidden=!visible;$('scanScarfOption').hidden=!visible
 if(!visible)return null
 if(style!==layerChoice.style)layerChoice={style,mode:null,scarf:null,manualMode:false,manualScarf:false,confirmed:false}
 $('knitLayerQuestion').hidden=!layered
 const blouseColor=layered?(currentSprite.accentColor||currentSprite.color):currentSprite.color,scarfColor=currentSprite.scarfColor||blouseColor
 const recommended=recommendLayers(currentSprite.color,blouseColor,scarfColor)
 if(!layerChoice.manualMode)layerChoice.mode=layered?recommended.mode:'combined'
 if(!layerChoice.manualScarf)layerChoice.scarf=recommended.scarf
 $('layerCombined').checked=layerChoice.mode==='combined';$('layerSeparate').checked=layerChoice.mode==='split'
 $('scarfAttached').checked=layerChoice.scarf==='attached';$('scarfSeparate').checked=layerChoice.scarf==='separate'
 $('photoFitScarfColor').value=scarfColor
 $('layerRecommendation').textContent=layered?(recommended.mode==='split'?'니트와 블라우스 색이 달라 두 벌로 분리하는 것을 추천해요.':'색이 비슷해 한 벌로 등록하는 것을 추천해요.'):'블라우스와 스카프 색을 비교했어요.'
 $('scarfRecommendation').textContent=recommended.scarf==='attached'?'색이 비슷해 연결된 스카프 블라우스로 추천해요.':'색이 달라 별도 스카프로 추천해요.'
 $('layerConfirm').hidden=!['deep-v-layered','attached-scarf-v'].includes(style);$('layerConfirm').setAttribute('aria-pressed',layerChoice.confirmed?'true':'false');
 const count=(layerChoice.mode==='split'?2:1)+(layerChoice.scarf==='separate'?1:0)
 $('layerCount').textContent='선택한 구성 · '+count+'벌 등록'
 return {...layerChoice,scarfColor}
}

let tankSource=null,tankColor=null,tankConsent=null,tankStyle='',tankMeasured=null,tankDepth='auto'
function clearTank(){
 if(accentSelecting==='tank')accentSelecting=false
 tankSource=null;tankColor=null;tankConsent=null;tankPoint=null;tankStyle='';tankMeasured=null;tankDepth='auto'
 $('tankPanel').hidden=true
}
function showTank(r,item){
 const active=!!item&&needsInnerConfirmation(r)
 if(!active){clearTank();return}
 $('tankPanel').hidden=false
 const off=OPEN_STYLES.has(r.style)
 if(tankSource!==currentSprite||tankStyle!==(r.style||r.kind)){
  tankSource=currentSprite;tankStyle=r.style||r.kind;tankConsent=null;tankDepth='auto'
  const pt=!off?neckline(source,recognizedClasses,item.color):null
  tankPoint=pt;tankColor=pt?nativeColor(pt.x,pt.y):null
  tankMeasured=pt?measureVNeck(source,recognizedClasses,item.color,pt,poseAnchors):null
  if(!pt&&!off){const opening=suggestNeckShape(source,recognizedClasses,item.color,poseAnchors,null);if(opening?.style==='v-knit'&&Number.isFinite(opening.depthRatio))tankMeasured={schema:1,opening:'v',tipY:Math.round(Math.max(454,Math.min(500,460+100*opening.depthRatio))),visiblePx:10,source:'photo',anchorMethod:'shoulder'}}
  if(pt&&!tankMeasured)tankMeasured={schema:1,opening:'v',tipY:488,visiblePx:10,source:'default'}
 }
 $('tankQuestion').hidden=false
 $('tankTitle').textContent=tankColor?'안에 나시도 있네요! 같이 담을까요?':'안에 나시도 입었나요?'
 $('tankHint').textContent=tankColor?'배색이나 카라일 수도 있어요. 맞다면 나시와 겉옷을 따로 담아요.':'브이넥이나 어깨가 드러나는 옷은 안에 입은 옷을 먼저 확인해요.'
 $('tankColorRow').hidden=!tankColor
 if(tankColor){$('tankColor').textContent=rgbaHex(tankColor).toUpperCase();$('tankChip').style.background=rgbaHex(tankColor)}
 $('tankYes').setAttribute('aria-pressed',tankConsent==='yes')
 $('tankNo').setAttribute('aria-pressed',tankConsent==='no')
 $('tankNo').textContent=r.category==='top'&&r.kind==='knit'?'니트만 저장':'겉옷만 저장'
 $('tankResult').textContent=tankConsent==='yes'?(tankColor?'나시와 겉옷을 따로 저장해요.':'사진에서 나시 원단의 색을 선택해 주세요.'):tankConsent==='no'?'선택한 옷 한 벌만 저장해요.':'두 가지 중 하나를 골라 주세요.'
 $('vDepthChoices').hidden=off
 const f=necklineFitFor(r,tankMeasured,tankDepth)
 const depthHint=f?.source==='photo'?'사진에서 확인한 브이넥 깊이를 반영했어요.':'필요하면 브이넥 깊이를 골라 주세요.'
 $('vDepthHint').textContent=depthHint+(tankConsent==='no'&&deepV({...item,garmentRecipe:r,necklineFit:f})?' 목선이 깊어 흰 U넥 티셔츠나 나시를 함께 입기를 추천해요.':'')
 for(const b of $('vDepthChoices').querySelectorAll('[data-neck-depth]'))b.setAttribute('aria-pressed',b.dataset.neckDepth===tankDepth)
}
function showLowerReview(r){
 const cat=r?.category;
 if(!currentSprite||!['top','outer'].includes(cat)){if(lowerReview.owner===currentSprite&&lowerReview.original){currentSprite.preview=lowerReview.original;currentSprite.sprite=currentSprite.preview.toDataURL('image/webp',.91)}lowerReview={owner:null,original:null,proposal:null,choice:null,category:null};$('lowerRegionReview').hidden=true;return}
 if(lowerReview.owner!==currentSprite||lowerReview.category!==cat){
  const img=currentSprite.preview, g=img.getContext('2d'), raw=g.getImageData(0,0,img.width,img.height),base=[1,3,5].map(i=>parseInt(currentSprite.color.slice(i,i+2),16));
  lowerReview={owner:currentSprite,original:img,proposal:proposeLowerExclusion(raw,base,cat),choice:null,category:cat}
 }
 $('lowerRegionReview').hidden=!lowerReview.proposal
 if(lowerReview.proposal){$('lowerOnly').setAttribute('aria-pressed',lowerReview.choice==='upper');$('lowerKeep').setAttribute('aria-pressed',lowerReview.choice==='keep');$('lowerStatus').textContent=lowerReview.choice==='upper'?'선택한 상의 원단만 사용해요.':lowerReview.choice==='keep'?'원래 선택한 부분을 그대로 사용해요.':'다른 하의나 배색이 포함됐을 수 있어요. 확인해 주세요.'}
}
function applyLowerChoice(choice){
 if(!lowerReview.proposal||lowerReview.owner!==currentSprite)return;
 lowerReview.choice=choice;let canvas=lowerReview.original;
 if(choice==='upper'){
  const raw=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height),result=previewExclusion(raw,lowerReview.proposal,true),c=surface(canvas.width,canvas.height),g=c.getContext('2d'),im=g.createImageData(canvas.width,canvas.height);im.data.set(result.data);g.putImageData(im,0,0);
  const crop=surface(c.width,lowerReview.proposal.boundary);crop.getContext('2d').drawImage(c,0,0);canvas=crop;
 }
 currentSprite.preview=canvas;currentSprite.sprite=canvas.toDataURL('image/webp',.91);
 const o=$('itemOutput').getContext('2d');o.clearRect(0,0,144,144);const k=Math.min(136/canvas.width,136/canvas.height);o.drawImage(canvas,(144-canvas.width*k)/2,(144-canvas.height*k)/2,canvas.width*k,canvas.height*k);
 updateFitPreview();
}
function composeSelectedLayers(item,decision,createId){
 const base=decision?splitLayerItems({...item,scarfColor:decision.scarfColor},decision,createId):[item];
 if(item.garmentRecipe?.style==='attached-scarf-v'&&tankConsent==='yes'&&tankColor){const i=base.findIndex(row=>row.cat==='top');if(i>=0){const pieces=splitTank(base[i],tankConsent,tankColor,createId);base.splice(i,1,...pieces)}return base}
 return decision?base:splitTank(item,tankConsent,tankColor,createId);
}
function updateFitPreview(){
 const c=$('photoFitPreview'),r=garmentTags?.read();if(!c)return
 showLowerReview(r);$('shoulderReview').hidden=!(currentSprite&&r&&['top','outer','dress'].includes(r.category));
 const armSuggestion=source&&poseAnchors?suggestSleeveFromPose(poseAnchors,recognizedClasses,source.width,source.height):null;
 $('shoulderStatus').textContent=poseAnchors?(poseAnchors.source==='manual'?'선택한 어깨와 밑단 위치를 사용해요.':'사진에서 어깨선을 찾았어요.'):'어깨선이 확실하지 않아요. 필요하면 직접 지정해 주세요.';
 if(armSuggestion)$('shoulderStatus').textContent+=' 소매 추천: '+({long:'긴팔',short:'반팔',none:'민소매','three-quarter':'7부'}[armSuggestion.length]||'확인 필요')+'.';
 if(currentSprite&&source&&poseAnchors&&r?.category&&['top','outer','dress'].includes(r.category)){
   if(neckSuggestionCache?.owner!==currentSprite||neckSuggestionCache?.anchors!==poseAnchors||neckSuggestionCache?.color!==currentSprite.color){const pt=neckline(source,recognizedClasses,currentSprite.color);neckSuggestionCache={owner:currentSprite,anchors:poseAnchors,color:currentSprite.color,result:suggestNeckShape(source,recognizedClasses,currentSprite.color,poseAnchors,pt)}}
   const suggested=neckSuggestionCache.result;
   if(suggested){const label={'v-knit':'V넥','crew-neck':'라운드넥','square-neck':'스퀘어넥','offshoulder-top':'오프숄더'}[suggested.style];$('shoulderStatus').textContent+=' '+label+'처럼 보여요. 목선은 선택해 주세요.';}
 }


 const item=currentSprite&&r?{cat:r.category,garmentRecipe:r,color:currentSprite.color,accentColor:currentSprite.accentColor,scarfColor:currentSprite.scarfColor,preview:currentSprite.preview,sleeve:$('sleeveType').value,colorAccuracy:1,...materialProps(r)}:null
 showTank(r,item)
 if(item&&needsInnerConfirmation(r))item.necklineFit=necklineFitFor(r,tankMeasured,tankDepth)
 $('photoFitBlock').hidden=!item;refreshMaterial(r,item);showRgba();if(!item){refreshLayerPanel(r,null);return}
 if(adjustable(item.cat))item.hemPct=lengths.value()
 const decision=refreshLayerPanel(r,item)
 const parts=composeSelectedLayers({...item,name:'미리보기'},decision,()=>undefined)
 const look=Object.fromEntries(parts.map(row=>[wearSlot(row),{...row,id:undefined,preview:currentSprite.preview}]))
 drawFaceStudy(c,look,fitAppearance?.())
}
// 원본 사진은 유지하고 기장과 소매 설정만 갱신한다.
function updateSaveState() {
  // Keep the selected photo and modal stable until the atomic save resolves.
  $('importDialog').querySelector('.dialog-head [data-close]').disabled=saving
  for(const child of $('importDialog').children)if(!child.matches('.dialog-head,#importStatus,#saveItem'))child.inert=saving
  $('saveItem').textContent=saving?'옷장에 담고 있어요…':'내 옷장에 담기'
  $('saveItem').disabled = saving || backLoading || !currentSprite || !garmentTags?.read()
}
function updateLength(clear = false) {
  const cat = $('itemCategory').value
  $('sleeveField').hidden = !['top', 'outer', 'dress'].includes(cat)
  $('pantsRearField').hidden = cat!=='bottom'
  lengths.show(
    fullPhoto
      ? {
          cat,
          sleeve: $('sleeveType').value,
          garmentRecipe:garmentTags?.read(),
          color: currentSprite?.color || '#939bad',
          preview: currentSprite?.preview,
        }
      : null,
    fullPhoto,
    clear,
  )
}

// 자동 선택과 직접 지정 결과를 같은 형식으로 변환한다.
function finish(next,point=null) {
  if (!next) {
    message('옷을 찾지 못했어요. 옷 안쪽을 다시 누르거나 윤곽을 직접 지정해 주세요.')
    return
  }
  mask = next
  currentSprite = itemFromMask(source, mask, { preserveDetails: true })
  if (!currentSprite) {
    resetResult()
    message('선택 영역이 너무 작아요. 다시 선택해 주세요.')
    redraw()
    return
  }
  let measured=nativePalette(mask)
  if(measured.length){
    const target=point?nativeColor(...point):null
    const local=point&&originalSampler?originalSampler.pointPalette(mask,point[0],point[1],source.width,source.height,nativeRect):[]
    const candidates=local.length?local:measured
    const chosen=local[0]||(target?candidates.reduce((a,b)=>{const d=q=>q.rgba.slice(0,3).reduce((u,v,k)=>u+(v-target[k])**2,0);return d(a)<=d(b)?a:b}):measured[0])
    if(!measured.some(c=>rgbaHex(c.rgba)===rgbaHex(chosen.rgba)))measured=[{...chosen,coverage:0},...measured].slice(0,7)
    currentSprite.color=rgbaHex(chosen.rgba).toLowerCase();currentSprite.colorSamples={main:chosen.rgba}
  }
  currentSprite.preview = isolatedFabric(source, mask)
  currentSprite.sprite = currentSprite.preview.toDataURL('image/webp', 0.91)
  updateLength()
  const out = $('itemOutput').getContext('2d'),
    piece = currentSprite.preview
  out.canvas.width = 144
  out.canvas.height = 144
  const k = Math.min(136 / piece.width, 136 / piece.height)
  out.drawImage(
    piece,
    (144 - piece.width * k) / 2,
    (144 - piece.height * k) / 2,
    piece.width * k,
    piece.height * k,
  )
  $('detectedColor').textContent = '대표색 ' + currentSprite.color.toUpperCase()
  $('photoFitColor').value=currentSprite.color;$('photoFitAccent').value='#c6bba8';$('photoFitAccentOn').checked=false
  updateSaveState();updateFitPreview()
  if(measured.length){renderScanPalette(measured);$('scanResult').textContent='원본 sRGB 픽셀 · '+measured.length+'개 색 후보'}
  showRgba();selectionPoints = []
  redraw()
  message(garmentTags?.read()
    ? '선택한 부분을 확인하세요. 필요하면 윤곽을 직접 지정해 주세요.'
    : '옷 종류와 세부 특징을 선택한 뒤 저장해 주세요.')
}
async function pick(x, y) {
  if (!source) return
  if(shoulderPoints){
   shoulderPoints.push({x,y});redraw();
   if(shoulderPoints.length<3){message(shoulderPoints.length===1?'반대쪽 어깨 위치를 눌러 주세요.':'몸통의 밑단 가운데를 눌러 주세요.');return}
   const p=manualPoseAnchors(shoulderPoints,source.width,source.height);shoulderPoints=null;
   if(!p){message('어깨와 밑단 위치를 다시 확인해 주세요.');redraw();return}
   poseAnchors=p;if(tankPoint)tankMeasured=measureVNeck(source,recognizedClasses,currentSprite.color,tankPoint,poseAnchors)??tankMeasured;
   redraw();updateFitPreview();message('어깨선과 몸통 기준을 반영했어요.');return
  }
  if(accentSelecting==='tank'&&currentSprite){
    const cl=recognizedClasses?.[y*source.width+x],pixel=nativeColor(x,y)
    if(!pixel[3]||(recognizedClasses&&cl!==4)){message('피부·배경·머리카락을 피해 나시의 원단 안쪽을 선택하세요.');return}
    tankPoint={x,y};tankColor=pixel;if(!OPEN_STYLES.has(tankStyle))tankMeasured=measureVNeck(source,recognizedClasses,currentSprite.color,{x,y},poseAnchors)??tankMeasured;accentSelecting=false;updateFitPreview();$('tankTitle').focus();return
  }
  if(accentSelecting&&currentSprite){
    const role=accentSelecting===true?'accent':accentSelecting,rgba=nativeColor(x,y);const cl=recognizedClasses?.[y*source.width+x];if(recognizedClasses&&cl!==4&&cl!==5){message('피부나 머리카락 대신 원단 안쪽의 색을 눌러 주세요.');return}if(rgba[3]===0){message('완전히 투명한 픽셀이에요. 원단 안쪽을 다시 눌러 주세요.');return}
    if(role!=='main'){let fabric;try{let m=fabricMask(source,x,y);if(m&&recognizedClasses){for(let i=0;i<m.length;i++)if(![4,5].includes(recognizedClasses[i]))m[i]=0}if(m?.some(Boolean))fabric=isolatedFabric(source,m).toDataURL('image/webp',.91)}catch{}
      if(fabric)currentSprite[role+'Sprite']=fabric}
    applyMeasuredColor(role,rgba);accentSelecting=false;updateFitPreview();message('원본 픽셀 '+rgbaLabel(rgba)+' 선택');return
  }
  if(mode==='ai'){
    const token=++generation;resetResult();redraw();$('scanVisual').hidden=false;message('무료 AI로 옷 영역을 기기 안에서 찾는 중이에요.')
    let found=null,skinRemoved=false,personFailure=false
    try{
      found=(await garmentSegmenter(imageCanvas,x,y))?.mask||null
      if(token!==generation)return
      const category=$('itemCategory').value,photoType=document.querySelector('input[name=garmentPhotoType]:checked')?.value||'auto'
      if(found&&photoType!=='product'&&['top','outer','bottom','skirt','dress','set','scarf','shoes','bag','jewelry','hat','accessory'].includes(category)){
        let classes=null;try{classes=await personClasses(imageCanvas)}catch{}
        if(token!==generation)return
        const refined=refinePersonClothing(found,classes,source.width,source.height,x,y,photoType,['bag','jewelry'].includes(category)?'accessory-only':['scarf','shoes','hat','accessory'].includes(category))
        found=refined.mask;skinRemoved=refined.person;if(refined.person&&found)recognizedClasses=classes;personFailure=!found&&refined.person||!classes&&photoType==='wearing';if(personFailure)found=null
        poseAnchors=null;if(refined.person&&found&&['top','outer','dress'].includes(category)){try{poseAnchors=await estimatePoseAnchors(imageCanvas)}catch{}if(token!==generation)return}
      }
    }catch{}
    if(token!==generation)return
    $('scanVisual').hidden=true
    if(!found){message(personFailure?'착용 사진에서 옷과 피부를 확실히 분리하지 못했어요. 윤곽을 직접 지정해 주세요.':'무료 AI가 옷 영역을 찾지 못했어요. 비슷한 색 선택 또는 정밀 스캔으로 진행해 주세요.');return}
    finish(found,[x,y]);$('scanResult').textContent='무료 AI 옷 영역 · '+(skinRemoved?'피부·머리카락 제외 · ':'')+'원본 sRGB 색상';message('선택한 옷 영역을 확인하고 실제 색 후보를 고르세요.');return
  }
  if(mode==='scan'){
    if(!focusStart){focusStart=[x,y];redraw();message('옷을 포함하는 반대쪽 모서리를 눌러 주세요.');return}
    const [sx,sy]=focusStart;focusStart=null;const rect={x:Math.min(sx,x),y:Math.min(sy,y),w:Math.abs(x-sx),h:Math.abs(y-sy)};if(rect.w<12||rect.h<12){message('스캔 영역이 너무 작아요.');return}
    const token=++generation;$('scanVisual').hidden=false;message('옷의 경계와 색상을 기기에서 스캔하는 중이에요.');
    const result=await scanGarment(source,rect);if(token!==generation){$('scanVisual').hidden=true;return}$('scanVisual').hidden=true;
    if(!result.ok){message('정밀 스캔에서 옷을 찾지 못했어요. 색 영역 선택 또는 윤곽 직접 지정을 사용하세요.');return}
    finish(result.mask);$('scanResult').textContent='OpenCV 정밀 스캔 · 원본 sRGB 픽셀';message('스캔 결과를 확인하세요. 감지한 색 중 대표색과 배색을 고를 수 있어요.');return
  }
  if (mode === 'focus') {
    if (!focusStart) {
      focusStart = [x, y]
      redraw()
      message('선택할 물건을 둘러싸도록 반대쪽 모서리를 눌러 주세요.')
      return
    }
    const [firstX, firstY] = focusStart
    const width = Math.abs(x - firstX) + 1,
      height = Math.abs(y - firstY) + 1
    if (width < 8 || height < 8) {
      focusStart = null
      redraw()
      message('영역이 너무 작아요. 두 모서리를 다시 선택해 주세요.')
      return
    }
    const scale = 600 / Math.max(width, height)
    const crop = surface(Math.round(width * scale), Math.round(height * scale))
    crop
      .getContext('2d')
      .drawImage(
        imageCanvas,
        Math.min(x, firstX),
        Math.min(y, firstY),
        width,
        height,
        0,
        0,
        crop.width,
        crop.height,
      )
    if(nativeRect){const r=nativeRect;nativeRect={x:r.x+Math.min(x,firstX)*r.w/imageCanvas.width,y:r.y+Math.min(y,firstY)*r.h/imageCanvas.height,w:width*r.w/imageCanvas.width,h:height*r.h/imageCanvas.height}}
    showPhoto(crop)
    $('undoFocus').hidden = false
    setMode('auto')
    message('확대한 사진에서 모자나 티셔츠 안쪽을 눌러 주세요.')
    return
  }
  if (mode === 'trace') {
    selectionPoints.push([x, y])
    $('closeOutline').disabled = selectionPoints.length < 3
    redraw()
    return
  }
  const token = ++generation
  resetResult()
  redraw()
  message('사진에서 이어지는 색 영역을 찾고 있어요.')
  try {
    const result = fabricMask(source, x, y)
    if (token === generation) finish(result,[x,y])
  } catch {
    if (token === generation) {
      setMode('trace')
      message('자동 분리를 실행할 수 없어요. 옷 둘레를 차례로 누른 뒤 윤곽 완성을 선택해 주세요.')
    }
  }
}
function setMode(next) {
  generation++
  mode = next
  resetResult()
  focusStart = null
  $('focusPick').setAttribute('aria-pressed', String(next === 'focus'))
  selectionPoints = []
  $('closeOutline').hidden = next !== 'trace'
  $('closeOutline').disabled = true
  $('autoPick').setAttribute('aria-pressed', String(next === 'auto'))
  $('aiPick').setAttribute('aria-pressed',String(next==='ai'))
  $('tracePick').setAttribute('aria-pressed', String(next === 'trace'))
  $('scanPick').setAttribute('aria-pressed',String(next==='scan'));$('scanVisual').hidden=true;
  redraw()
  message(
    next === 'ai' ? '옷 안쪽을 누르면 무료 AI가 영역을 찾습니다. 사진은 서버로 전송하지 않아요.' : next === 'scan' ? '옷 전체가 들어가도록 영역의 첫 모서리를 선택하세요.' : next === 'focus'
      ? '원하는 물건이 들어갈 사각형의 첫 번째 모서리를 눌러 주세요.'
      : next === 'auto'
        ? '사진 속 옷 안쪽을 눌러 주세요.'
        : '옷 둘레를 차례로 눌러 주세요. 마지막 점을 찍은 뒤 윤곽 완성을 선택하세요.',
  )
}
function showPhoto(photo) {
  imageCanvas = photo
  canvas.width = photo.width
  canvas.height = photo.height
  source = photo.getContext('2d').getImageData(0, 0, photo.width, photo.height)
  resetResult()
}
// 새 사진을 열면 이전 작업 결과는 무시한다.
async function chooseFile(file) {
  if (!file) return
  const token = ++generation
  stillImage?.close?.();stillImage=null;originalSampler=null;nativeRect=null
  source = null
  selectionPoints = []
  resetResult()
  $('photoWork').hidden = true
  message('사진을 여는 중이에요.')
  try {
    const image=await decodeStillPhoto(file)
    if (token !== generation){image.close?.();return}
    stillImage=image
    originalSampler=makeNativeSampler(image);nativeRect=originalSampler.full;materialChoice={blouse:100,scarf:100}
    const k = Math.min(1, 600 / Math.max(image.width, image.height))
    canvas.width = Math.max(1, Math.round(image.width * k))
    canvas.height = Math.max(1, Math.round(image.height * k))
    imageCanvas = surface(canvas.width, canvas.height)
    const g = imageCanvas.getContext('2d', { willReadFrequently: true })
    g.drawImage(image, 0, 0, canvas.width, canvas.height)
    const picked=garmentTags?.selection()
    $('sleeveType').value = picked?.kind==='tee'?'short':['sleeveless','vest'].includes(picked?.kind)||picked?.shape==='vest'?'none':'long'
    fullPhoto = imageCanvas
    showPhoto(fullPhoto)
    updateLength(true)
    $('undoFocus').hidden = true
    $('photoWork').hidden = false
    $('itemName').value = ''
    setMode('ai')
  } catch {
    if (token === generation) message('이 사진을 열 수 없어요. JPEG, PNG 또는 WebP 사진을 선택해 주세요.')
  }
}
// Optional independent back photo. No AI; crop selected connected fabric locally.
function clearBackPhoto(){
 backGeneration++;backPhoto=null;backPiece=null;backLoading=false;updateSaveState()
 $('backPhotoWork').hidden=true;$('removeBackPhoto').hidden=true;$('backPhotoFile').value=''
 const c=$('backPhotoCanvas');c.width=1;c.height=1
 $('backPhotoStatus').textContent=''
}
// For standard flat-lay product photos remove a connected uniform edge background,
// keeping contrast details (including denim pockets) inside the garment.
function rearForeground(photo,x,y){
 const {width:w,height:h,data}=photo,corners=[0,w-1,w*(h-1),w*h-1].map(i=>[data[i*4],data[i*4+1],data[i*4+2]])
 const near=(a,b)=>a.reduce((n,v,k)=>n+(v-b[k])**2,0)
 if(corners.some(c=>near(c,corners[0])>2500))return null
 const background=new Uint8Array(w*h),q=new Int32Array(w*h);let read=0,end=0
 function push(i){if(background[i])return;const a=[data[i*4],data[i*4+1],data[i*4+2]]
  if(data[i*4+3]<80||corners.some(c=>near(a,c)<2500)){background[i]=1;q[end++]=i}}
 for(let i=0;i<w;i++){push(i);push(w*(h-1)+i)}
 for(let j=0;j<h;j++){push(j*w);push(j*w+w-1)}
 while(read<end){const i=q[read++],c=i%w;if(c)push(i-1);if(c<w-1)push(i+1);if(i>=w)push(i-w);if(i+w<w*h)push(i+w)}
 const fg=Uint8Array.from(background,(b,i)=>!b&&data[i*4+3]>80?1:0)
 return isolate(fg,w,h,x,y)
}
function pickBack(x,y){
 if(!backPhoto)return
 const photo=backPhoto.getContext('2d',{willReadFrequently:true}).getImageData(0,0,backPhoto.width,backPhoto.height)
 let m=rearForeground(photo,x,y)||fabricMask(photo,x,y)
 if(!m){$('backPhotoStatus').textContent='옷을 찾지 못했어요. 뒷면 옷 안쪽을 다시 눌러 주세요.';return}
 const count=m.reduce((n,v)=>n+v,0)
 const w=photo.width,h=photo.height,edges=[m.slice(0,w).some(Boolean),m.slice(w*(h-1)).some(Boolean),Array.from({length:h},(_,i)=>m[i*w]).some(Boolean),Array.from({length:h},(_,i)=>m[i*w+w-1]).some(Boolean)].filter(Boolean).length
 if((count>m.length*.94||edges>=3)&&photo.data[3]>200){$('backPhotoStatus').textContent='배경까지 선택되었어요. 옷 안쪽을 눌러 주세요.';return}
 backPiece=isolatedFabric(photo,m)
 const c=$('backPhotoCanvas'),g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);g.drawImage(backPhoto,0,0);g.globalCompositeOperation='source-over'
 const o=g.getImageData(0,0,c.width,c.height)
 for(let i=0;i<m.length;i++)if(!m[i])for(let ch=0;ch<3;ch++)o.data[i*4+ch]*=.5
 g.putImageData(o,0,0)
 $('backPhotoStatus').textContent='뒷면 영역을 선택했어요. 사진을 우선 반영합니다. 필요하면 다시 누르세요.'
}
async function chooseBackFile(file){
 if(!file)return;const token=++backGeneration,url=URL.createObjectURL(file);backPhoto=null;backPiece=null;backLoading=true;updateSaveState();$('backPhotoStatus').textContent='뒷면 사진을 여는 중이에요.'
 try{
  const image=new Image();image.src=url;await image.decode();if(token!==backGeneration)return
  const k=Math.min(1,600/Math.max(image.width,image.height))
  backPhoto=surface(Math.max(1,Math.round(image.width*k)),Math.max(1,Math.round(image.height*k)))
  backPhoto.getContext('2d').drawImage(image,0,0,backPhoto.width,backPhoto.height);backPiece=null
  const c=$('backPhotoCanvas');c.width=backPhoto.width;c.height=backPhoto.height;c.getContext('2d').drawImage(backPhoto,0,0)
  $('backPhotoWork').hidden=false;$('removeBackPhoto').hidden=false
  $('backPhotoStatus').textContent='뒷면 옷 안쪽을 눌러 영역을 확인해 주세요. 선택하지 않으면 자동 생성됩니다.'
  // A transparent cutout can safely be used immediately. For opaque photos choose the garment area.
  const q=backPhoto.getContext('2d').getImageData(0,0,c.width,c.height)
  if(q.data.some((v,i)=>i%4===3&&v<80)){
   const m=Uint8Array.from({length:c.width*c.height},(_,i)=>q.data[i*4+3]>80?1:0)
   if(m.reduce((n,v)=>n+v,0)>=12){backPiece=isolatedFabric(q,m);$('backPhotoStatus').textContent='투명 배경 뒷면 사진을 반영합니다.'}
  }else{
   // Seed off-center so a pants photo may have a central gap.
   const sx=Math.round(c.width*.43),sy=Math.round(c.height*.48);pickBack(sx,sy)
  }
 }catch{$('backPhotoStatus').textContent='뒷면 사진을 열지 못했어요. 다시 선택하거나 자동 생성을 사용할 수 있어요.'}
 finally{URL.revokeObjectURL(url);if(token===backGeneration){backLoading=false;updateSaveState()}}
}
// 카메라와 앨범 사진을 같은 경로로 등록한다.
export function setupImport(onSave, read) {
 window.addEventListener('pixelday:d2preview',()=>{if($('importDialog')?.open&&currentSprite)updateFitPreview()})
  fitAppearance=read
  setupMaterial()
  setupLiveCamera({dialog:$('importDialog'),onCapture:chooseFile})
  $('layerConfirm').onclick=()=>{layerChoice.confirmed=true;updateFitPreview()}
  $('layerCombined').onclick=()=>{layerChoice.confirmed=true}
  $('layerSeparate').onclick=()=>{layerChoice.confirmed=true}
  $('layerCombined').onchange=()=>{layerChoice.mode='combined';layerChoice.manualMode=true;updateFitPreview()}
  $('layerSeparate').onchange=()=>{layerChoice.mode='split';layerChoice.manualMode=true;updateFitPreview()}
  $('scarfAttached').onclick=()=>{layerChoice.confirmed=true}
  $('scarfSeparate').onclick=()=>{layerChoice.confirmed=true}
  $('scarfAttached').onchange=()=>{layerChoice.scarf='attached';layerChoice.manualScarf=true;updateFitPreview()}
  $('scarfSeparate').onchange=()=>{layerChoice.scarf='separate';layerChoice.manualScarf=true;updateFitPreview()}
  $('photoFitScarfColor').oninput=e=>{if(currentSprite){currentSprite.scarfColor=e.target.value;delete currentSprite.colorSamples?.scarf;updateFitPreview()}}
  $('scarfPick').onclick=()=>{if(currentSprite){accentSelecting='scarf';message('사진에서 스카프 색을 눌러 주세요.')}}
  $('photoFitColor').oninput=e=>{if(currentSprite){currentSprite.color=e.target.value;delete currentSprite.colorSamples?.main;$('detectedColor').textContent='대표색 '+currentSprite.color.toUpperCase();updateFitPreview()}}
  $('photoFitAccentOn').onchange=e=>{if(currentSprite){currentSprite.accentColor=e.target.checked?$('photoFitAccent').value:undefined;if(!e.target.checked)delete currentSprite.colorSamples?.accent;updateFitPreview()}}
  $('photoFitAccent').oninput=e=>{if(currentSprite){$('photoFitAccentOn').checked=true;currentSprite.accentColor=e.target.value;delete currentSprite.colorSamples?.accent;updateFitPreview()}}
  $('lowerOnly').onclick=()=>applyLowerChoice('upper')
  $('lowerKeep').onclick=()=>applyLowerChoice('keep')
  $('shoulderPick').onclick=()=>{shoulderPoints=[];accentSelecting=false;message('사진의 왼쪽 어깨에서 시작해 주세요.');$('photoCanvas').scrollIntoView({block:'center'})}
  $('tankPick').onclick=()=>{accentSelecting='tank';message('사진에서 안에 입은 나시의 색을 눌러 주세요.');$('photoCanvas').scrollIntoView({block:'center'})}
  for(const [id,value] of [['tankYes','yes'],['tankNo','no']])$(id).onclick=()=>{tankConsent=value;accentSelecting=false;updateFitPreview();if(value==='yes'&&!tankColor)$('tankPick').focus()}
  for(const b of $('vDepthChoices').querySelectorAll('[data-neck-depth]'))b.onclick=()=>{tankDepth=b.dataset.neckDepth;updateFitPreview()}
  $('accentPick').onclick=()=>{if(currentSprite){accentSelecting='accent';message('사진에서 배색 부분을 한 번 눌러 주세요.')}}
  $('mainColorPick').onclick=()=>{if(currentSprite){accentSelecting='main';message('원본 사진에서 원하는 색의 픽셀을 눌러 주세요.')}}
  lengths = lengthControl($('importLength'), read)
  $('openBackPhoto').onclick=()=>$('backPhotoFile').click()
  $('removeBackPhoto').onclick=clearBackPhoto
  $('backPhotoFile').onchange=e=>{void chooseBackFile(e.target.files[0]);e.target.value=''}
  $('backPhotoCanvas').onclick=e=>{const c=$('backPhotoCanvas'),r=c.getBoundingClientRect();pickBack(Math.max(0,Math.min(c.width-1,Math.floor((e.clientX-r.left)*c.width/r.width))),Math.max(0,Math.min(c.height-1,Math.floor((e.clientY-r.top)*c.height/r.height))))}
  $('backPhotoCanvas').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();const c=$('backPhotoCanvas');pickBack(Math.round(c.width*.43),Math.round(c.height*.48))}}

  canvas = $('photoCanvas')
  let previousKind='',previousCategory=''
  garmentTags=setupGarmentTags({root:$('garmentTags'),select:$('itemCategory'),categories,onChange:(recipe,state)=>{
    const changed=previousCategory!==state.category
    if(changed||previousKind!==state.kind){
      if(['tee'].includes(state.kind))$('sleeveType').value='short'
      else if(['sleeveless','vest'].includes(state.kind))$('sleeveType').value='none'
      else $('sleeveType').value='long'
      if(state.category==='bottom')$('pantsRearStyle').value=state.kind==='denim'?'denim':['slacks','cotton'].includes(state.kind)?'plain':'auto'
    }
    previousCategory=state.category;previousKind=state.kind
    $('sleeveType').disabled=state.kind==='puffer'
    if(state.kind==='puffer')$('sleeveType').value=state.shape==='vest'?'none':'long'
    updateLength(changed);updateSaveState();updateFitPreview()
    if(currentSprite)message(recipe?'선택한 특징과 옷 영역을 확인하고 저장하세요.':'옷 종류와 세부 특징을 선택해 주세요.')
  }})
  $('sleeveType').onchange = () => {updateLength();updateFitPreview()}
  for (const id of ['camera', 'album'])
    $(id).onchange = (e) => {
      chooseFile(e.target.files[0])
      e.target.value = ''
    }
  canvas.onclick = (e) => {
    const r = canvas.getBoundingClientRect()
    pick(
      Math.max(0, Math.min(canvas.width - 1, Math.floor(((e.clientX - r.left) * canvas.width) / r.width))),
      Math.max(
        0,
        Math.min(canvas.height - 1, Math.floor(((e.clientY - r.top) * canvas.height) / r.height)),
      ),
    )
  }
  let cursor = [0.5, 0.5]
  canvas.onkeydown = (e) => {
    const dirs = {
      ArrowLeft: [-0.035, 0],
      ArrowRight: [0.035, 0],
      ArrowUp: [0, -0.035],
      ArrowDown: [0, 0.035],
    }
    if (dirs[e.key]) {
      e.preventDefault()
      cursor = cursor.map((v, k) => Math.min(0.99, Math.max(0.01, v + dirs[e.key][k])))
      redraw()
      const g = canvas.getContext('2d')
      g.strokeStyle = '#ffdc6e'
      g.strokeRect(cursor[0] * canvas.width - 3, cursor[1] * canvas.height - 3, 6, 6)
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      pick(Math.floor(cursor[0] * canvas.width), Math.floor(cursor[1] * canvas.height))
    }
  }
  $('focusPick').onclick = () => setMode('focus')
  $('scanPick').onclick=()=>setMode('scan')
  $('undoFocus').onclick = () => {
    if (!fullPhoto) return
    nativeRect=originalSampler?.full;showPhoto(fullPhoto)
    $('undoFocus').hidden = true
    setMode('auto')
  }
  document.querySelectorAll('input[name=garmentPhotoType]').forEach(input=>input.onchange=()=>{if(source)setMode('ai')})
  $('aiPick').onclick = () => setMode('ai')
  $('autoPick').onclick = () => setMode('auto')
  $('tracePick').onclick = () => setMode('trace')
  $('closeOutline').onclick = () => {
    if (selectionPoints.length < 3) return
    const c = surface(canvas.width, canvas.height),
      ctx = c.getContext('2d')
    ctx.beginPath()
    selectionPoints.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    ctx.closePath()
    ctx.fill()
    const data = ctx.getImageData(0, 0, c.width, c.height).data
    finish(Uint8Array.from({ length: c.width * c.height }, (_, i) => (data[i * 4 + 3] > 127 ? 1 : 0)))
    $('closeOutline').disabled = true
  }
  $('importDialog').addEventListener('cancel', event=>{if(saving)event.preventDefault()})
  $('saveItem').onclick = async () => {
    if (!currentSprite || $('saveItem').disabled || saving) return
    if(!$('lowerRegionReview').hidden&&!lowerReview.choice){$('lowerStatus').textContent='겉옷만 남길지 먼저 확인해 주세요.';$('lowerOnly').focus();return}
    if(!$('tankPanel').hidden&&(!tankConsent||tankConsent==='yes'&&!tankColor)){$('tankResult').textContent=tankConsent==='yes'?'사진에서 나시 원단의 색을 선택해 주세요.':'안에 입은 옷이 있는지 먼저 확인해 주세요.';(tankConsent==='yes'?$('tankPick'):$('tankTitle')).focus();return}
    const cat = $('itemCategory').value, recipe=garmentTags.read()
    if(!recipe)return
    if(['deep-v-layered','attached-scarf-v'].includes(recipe.style)&&!layerChoice.confirmed){$('layerConfirm').focus();message('안에 입은 옷 구성을 먼저 확인해 주세요.');return}
    saving=true
    updateSaveState()
    message('옷장에 담고 있어요…')
    try{
    const item = {
      garmentRecipe:recipe,
      ...(needsInnerConfirmation(recipe)?{necklineFit:necklineFitFor(recipe,tankMeasured,tankDepth)}:{}),
      id: crypto.randomUUID(),
      cat,
      name: $('itemName').value.trim() || '내 ' + categories[cat],
      color: currentSprite.color,
      colorAccuracy:1,...materialProps(recipe),...(currentSprite.colorSamples?{colorSamples:currentSprite.colorSamples}:{}),
      ...(currentSprite.accentColor?{accentColor:currentSprite.accentColor}:{}),
      sprite: currentSprite.sprite,
    }
    if (adjustable(cat)) item.hemPct = lengths.value()
    if(cat==='bottom'){
      const style=$('pantsRearStyle').value
      if(style!=='auto')item.rearStyle=style
      const piece=currentSprite.preview
      if(piece)item.denimHint=denimHint(piece.getContext('2d').getImageData(0,0,piece.width,piece.height))
    }
    if(backPiece){
      item.backSprite=backPiece.toDataURL('image/webp',.91)
      const extra=inferBackHemExtra(currentSprite.preview,backPiece,cat,item.hemPct)
      if(extra)item.backHemExtra=extra
    }
    if (!$('sleeveField').hidden) item.sleeve = recipe.puffer?(recipe.puffer.shape==='vest'?'none':'long'):$('sleeveType').value
    if (fullPhoto) {
      const scale = Math.min(1, 240 / Math.max(fullPhoto.width, fullPhoto.height))
      const photo = surface(
        Math.max(1, Math.round(fullPhoto.width * scale)),
        Math.max(1, Math.round(fullPhoto.height * scale)),
      )
      photo.getContext('2d').drawImage(fullPhoto, 0, 0, photo.width, photo.height)
      item.photo = photo.toDataURL('image/webp', 0.76)
    }
      const decision=refreshLayerPanel(recipe,item)
      let saved
      if(decision){item.scarfColor=decision.scarfColor;item.accentSprite=currentSprite.accentSprite;item.scarfSprite=currentSprite.scarfSprite;saved=await onSave(composeSelectedLayers(item,decision,()=>crypto.randomUUID()))}
      else if(tankConsent==='yes'&&tankColor)saved=await onSave(splitTank(item,tankConsent,tankColor,()=>crypto.randomUUID()))
      else saved=await onSave(item)
      if(saved===false)message('옷을 담지 못했어요. 저장 공간을 확인해 주세요.')
    }catch(error){message('옷을 담지 못했어요. 다시 시도해 주세요.')}
    finally {
      saving = false
      updateSaveState()
    }
  }
  $('importDialog').addEventListener('close', () => {
    generation++
    source = null
    imageCanvas = null
    fullPhoto = null;stillImage?.close?.();stillImage=null;originalSampler=null;nativeRect=null;materialChoice={blouse:100,scarf:100}
    clearBackPhoto()
    $('pantsRearStyle').value='auto'
    document.querySelector('input[name=garmentPhotoType][value=auto]').checked=true;garmentTags.reset();previousKind='';previousCategory='';$('sleeveType').disabled=false
    lengths.show(null)
    focusStart = null
    selectionPoints = []
    currentSprite = null;layerChoice={style:'',mode:null,scarf:null,manualMode:false,manualScarf:false,confirmed:false};$('layeredChoice').hidden=true
    mask = null
    canvas.width = 1
    canvas.height = 1
    $('photoWork').hidden = true
    $('saveItem').disabled = true
    message('')
    cursor = [0.5, 0.5]
  })
}
