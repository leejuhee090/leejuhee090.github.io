import {setupGarmentTags} from './garment-tags.js?v=46'
import { lengthControl, adjustable } from './hem.js?v=46-layered'
import {denimHint,inferBackHemExtra} from './rear-garment.js?v=rear1'
import { categories, surface, tone } from './art.js?v=46-layered'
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
let fullPhoto, focusStart, backPhoto=null, backPiece=null, backGeneration=0,backLoading=false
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
let hairJob
// 숨겨진 사진 부위 편집 기능에서만 모델을 불러온다.
async function engine(hair = false) {
  const existing = hair ? hairJob : engineJob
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
        k === 'model' && hair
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
    if (hair) hairJob = null
    else engineJob = null
    throw e
  })
  if (hair) hairJob = job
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
  mask = null
  currentSprite = null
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
// 비슷한 색이 연결된 부분을 찾는다. 옷 등록은 AI를 사용하지 않는다.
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
let lengths, garmentTags
// 원본 사진은 유지하고 기장과 소매 설정만 갱신한다.
function updateSaveState() {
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
          color: currentSprite?.color || '#939bad',
          preview: currentSprite?.preview,
        }
      : null,
    fullPhoto,
    clear,
  )
}

// 자동 선택과 직접 지정 결과를 같은 형식으로 변환한다.
function finish(next) {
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
  updateSaveState()
  selectionPoints = []
  redraw()
  message(garmentTags?.read()
    ? '선택한 부분을 확인하세요. 필요하면 윤곽을 직접 지정해 주세요.'
    : '옷 종류와 세부 특징을 선택한 뒤 저장해 주세요.')
}
async function pick(x, y) {
  if (!source) return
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
    if (token === generation) finish(result)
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
  $('tracePick').setAttribute('aria-pressed', String(next === 'trace'))
  redraw()
  message(
    next === 'focus'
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
  const url = URL.createObjectURL(file)
  source = null
  selectionPoints = []
  resetResult()
  $('photoWork').hidden = true
  message('사진을 여는 중이에요.')
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    if (token !== generation) return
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
    setMode('auto')
  } catch {
    if (token === generation) message('이 사진을 열 수 없어요. JPEG, PNG 또는 WebP 사진을 선택해 주세요.')
  } finally {
    URL.revokeObjectURL(url)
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
    updateLength(changed);updateSaveState()
    if(currentSprite)message(recipe?'선택한 특징과 옷 영역을 확인하고 저장하세요.':'옷 종류와 세부 특징을 선택해 주세요.')
  }})
  $('sleeveType').onchange = () => updateLength()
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
  $('undoFocus').onclick = () => {
    if (!fullPhoto) return
    showPhoto(fullPhoto)
    $('undoFocus').hidden = true
    setMode('auto')
  }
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
  $('saveItem').onclick = async () => {
    if (!currentSprite || $('saveItem').disabled || saving) return
    saving = true
    updateSaveState()
    const cat = $('itemCategory').value, recipe=garmentTags.read()
    if(!recipe){saving=false;updateSaveState();return}
    const item = {
      garmentRecipe:recipe,
      id: crypto.randomUUID(),
      cat,
      name: $('itemName').value.trim() || '내 ' + categories[cat],
      color: currentSprite.color,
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
    try {
      await onSave(item)
    } finally {
      saving = false
      updateSaveState()
    }
  }
  $('importDialog').addEventListener('close', () => {
    generation++
    source = null
    imageCanvas = null
    fullPhoto = null
    clearBackPhoto()
    $('pantsRearStyle').value='auto'
    garmentTags.reset();previousKind='';previousCategory='';$('sleeveType').disabled=false
    lengths.show(null)
    focusStart = null
    selectionPoints = []
    currentSprite = null
    mask = null
    canvas.width = 1
    canvas.height = 1
    $('photoWork').hidden = true
    $('saveItem').disabled = true
    message('')
    cursor = [0.5, 0.5]
  })
}
