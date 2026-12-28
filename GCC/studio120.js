import { outfitForDisplay } from './catalog.js?v=photo38'
import { drawFittedGarment, design, hemY } from './fitted-garments.js?v=photo38'
import { itemSprite, surface } from './art.js?v=photo38'
const make = surface,
  ctx = (c) => c.getContext('2d', { willReadFrequently: true }),
  clamp = (a, b, t) => Math.max(a, Math.min(b, t))
const button = (s, fn) => {
  let b = document.createElement('button')
  b.textContent = s
  b.onclick = fn
  return b
}
const img = async (src) => {
  let i = new Image()
  i.src = src
  await i.decode()
  return i
}
let kit, draftType = 1
let heads,
  head = 12,
  root,
  preview,
  portrait,
  pieces
const el = (id) => root.getElementById(id),
  saveState = () => {}
const shapes = ['short', 'bob', 'medium', 'chest', 'waist']
const valid = (s, f) => (/^#[0-9a-f]{6}$/i.test(s) ? s : f)
// 저장한 얼굴과 머리 번호를 복원한다.
function restore(a) {
  const h = a?.hair || {},
    f = a?.face || {}
  const length = shapes.indexOf(h.shape)
  head =
    Number.isInteger(h.model) && h.model >= 0 && h.model < 60
      ? h.model
      : (length < 0 ? (h.shape ? 4 : 1) : length) * 12 +
        ({ straight: 1, wave: 2, bun: 6, pony: 7 }[h.finish] || 0)
  chosen = Number.isInteger(f.model) && f.model >= 0 && f.model < 60 ? f.model : 10
  ombre = !!h.ombre
  pal = [
    valid(h.color, '#583932'),
    valid(f.color, '#fbc59f'),
    valid(f.iris, '#724332'),
    valid(h.end, '#c27a65'),
  ]
}
function settings() {
  return {
    hairChanged: true,
    face: { model: chosen, color: pal[1], iris: pal[2], shape: 'soft' },
    hair: {
      model: head,
      shape: shapes[~~(head / 12)],
      color: pal[0],
      end: pal[3],
      ombre,
      name: lens[~~(head / 12)] + ' ' + styles[head % 12] + ' · ' + pal[0] + (ombre ? ' → ' + pal[3] : ''),
    },
  }
}
// The fixed Type2 room model only needs its three source images, not the 120 Type1 hairstyles.
let type2WalkingLoad
export async function loadType2WalkingAssets(){
 if(kit)return kit
 if(!type2WalkingLoad)type2WalkingLoad=Promise.all(['head','base','torso'].map(k=>img(new URL('./type2/'+k+'.png',import.meta.url).href))).then(([head,base,torso])=>kit={head,base,torso}).catch(e=>{type2WalkingLoad=null;throw e})
 return type2WalkingLoad
}
// 길이별 앞머리와 뒷머리를 분리해 읽는다.
export async function loadStudio() {
  const rows = await Promise.all(
    shapes.map(async (_, i) => {
      const r = await fetch(new URL('./looks120-' + i + '.json?v=photo38', import.meta.url))
      if (!r.ok) throw Error('캐릭터 데이터 로드 실패')
      return r.json()
    }),
  )
  // 타입 2 자산 로드 실패 시 기존 옷장은 계속 사용할 수 있다.
  try {
    await loadType2WalkingAssets()
  } catch { kit=null }
  origSkin = { base: await img(rows[0].base), torso: await img(rows[0].torso), arms: [], hands: [] }
  backs = await Promise.all(rows.flatMap((r) => r.back).map(img))
  heads = await Promise.all(rows.flatMap((r) => r.head).map(img))
}
const cache = new Map()
function tinted(i, back) {
  const key = [i, back, pal[0], pal[1], pal[3], ombre].join()
  if (!cache.has(key)) {
    if (cache.size >= 16) cache.delete(cache.keys().next().value)
    cache.set(key, tone((back ? backs : heads)[i]))
  }
  return cache.get(key)
}
function paintHat(p, o) {
  if (o?.hat) {
    const s = itemSprite(o.hat),
      b = inkBounds(s, surface)
    if (b) p.drawImage(s, ...b, 99, 4, 352, 179)
  }
}
// 신발과 하의 위에 상의와 소품을 겹친다.
export function hasType2(){return !!kit}
function paintClothes(p, o, second=false) {
  if (!second) bodyTone()
  const bare=second?kit.base:portrait
  const covered=second?kit.torso:pieces.torso
  const layer = o.outer || o.dress || o.set || o.top
  const shortSleeve = layer?.id === 'photo-dress-5' || ['short', 'none'].includes(layer?.sleeve)
  p.drawImage(layer && !shortSleeve ? covered : bare, 0, 0)
  // 샘플에는 전용 패턴을 쓰고 등록한 옷에는 분리한 사진을 입힌다.
  function wear(k, x, y, w, h, partial) {
    const item = o[k]
    if (!item) return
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
  if ((design(layer) || layer?.sleeve) && !shortSleeve && layer.id !== 'photo-outer-5') {
    for (const x of [139, 357]) p.drawImage(bare, x, 594, 54, 62, x, 590, 54, 62)
  }
  wear('shoes', 175, 729, 200, 93)
  wear('bottom', 177, 565, 196, 204)
  wear('skirt', 164, 550, 222, 176)
  if (!o.outer) {
    wear('top', 131, 411, 288, 195)
    if (design(o.top) && [2, 3].includes(design(o.skirt))) {
      p.save()
      p.beginPath()
      p.rect(193, 549, 164, 53)
      p.clip()
      wear('skirt')
      p.restore()
    }
  }
  wear('set', 133, 409, 284, 318)
  wear('dress', 133, 409, 284, 318, o.outer ? 'skirt' : 'full')
  wear('outer', 124, 402, 302, 220)
  wear('bag', 340, 496, 112, 131)
  if (o.jewelry?.id !== 'photo-jewelry-2') wear('jewelry', 244, 430, 62, 58)
  wear('scarf', 179, 407, 192, 68)
  wear('accessory', 366, 440, 131, 166)
}
// 설정 화면과 전신 화면에서 레이어 순서를 통일한다.
function paintCharacter(p, o, a, layer, drawFeatures = features) {
  const second=a?.avatarType===2 && !!kit
  p.canvas.dataset.avatarType=second?'2':'1'
  if (!second) p.drawImage(tinted(head, true), 0, 0)
  if (layer) p.drawImage(layer, 0, 0)
  else paintClothes(p, o, second)
  if(second) p.drawImage(kit.head,0,0)
  else {
    p.drawImage(tinted(head, false), 0, 0)
    drawFeatures(p, chosen)
  }
  if (o.jewelry?.id === 'photo-jewelry-2') {
    const studs = drawFittedGarment(o.jewelry, surface)
    p.drawImage(studs, studs.left, studs.top)
  }
  paintHat(p, o)
  for (const [k, x] of [
    ['coffee', 112],
    ['bag', 334],
  ]) {
    const part = a?.photoParts?.[k]
    if (k === 'coffee' && !o[k] && a?.reference?.[k]) {
      {
        p.fillStyle = '#634333'
        p.fillRect(x + 12, 545, 51, 67)
        p.fillStyle = '#fbf6e8'
        p.fillRect(x + 7, 538, 61, 10)
        p.fillRect(x + 12, 563, 51, 26)
        p.fillStyle = '#463c35'
        p.fillRect(x + 44, 513, 6, 25)
      }
    } else if (!o[k] && itemSprite(part)) p.drawImage(itemSprite(part), x, 517, 106, 128)
  }
}
// Room review: reuse the actual 550×875 Studio120 artwork without changing app rendering.
export function renderWalkingArtwork(appearance, outfit) {
  const saved = [head, chosen, pal, ombre]
  try {
    restore(appearance)
    const second = appearance?.avatarType === 2
    if (second && !kit) throw Error('타입 2 캐릭터 원본을 읽을 수 없어요.')
    const look = outfitForDisplay(outfit)
    const front = make(550, 875), body = make(550, 875), face = make(550, 875), back = make(550, 875)
    paintClothes(ctx(body), look, second)
    paintCharacter(ctx(front), look, appearance)
    const p = ctx(face)
    if (second) p.drawImage(kit.head, 0, 0)
    else {
      p.drawImage(tinted(head, false), 0, 0)
      features(p, chosen)
      ctx(back).drawImage(tinted(head, true), 0, 0)
    }
    if (look.jewelry?.id === 'photo-jewelry-2') {
      const studs = drawFittedGarment(look.jewelry, surface)
      p.drawImage(studs, studs.left, studs.top)
    }
    paintHat(p, look)
    return { front, body, face, back, look, avatarType: second ? 2 : 1, faceModel: chosen, hairModel: head }
  } finally {
    ;[head, chosen, pal, ombre] = saved
  }
}
// 미리보기를 그린 후 이전 캐릭터 상태를 복구한다.
export function drawScene(c, o, state, a) {
  const saved = [head, chosen, pal, ombre]
  try {
    restore(a)
    const small = c.closest('figure') || c.hasAttribute('aria-hidden')
    c.width = small ? 246 : 615
    c.height = small ? 222 : 555
    const p = ctx(c)
    p.scale(c.width / 992, c.width / 992)
    p.translate(221, 0)
    const look = outfitForDisplay(o)
    c.dataset.garments = Object.values(look)
      .map((i) => i.id)
      .filter(Boolean)
      .join(' ')
    paintCharacter(p, look, a)
    c.dataset.face = String(chosen)
    c.dataset.hair = String(head)
  } finally {
    ;[head, chosen, pal, ombre] = saved
  }
}
// 코디만 기억하고 다시 그릴 때 최신 외형을 읽는다.
export function bindCharacter(read) {
  const outfits = new WeakMap()
  function draw(canvas, outfit) {
    outfits.set(canvas, outfit)
    canvas.dataset.personal = ''
    drawScene(canvas, outfit, null, read())
  }
  function refresh() {
    for (const c of document.querySelectorAll('canvas[data-personal]')) {
      if (outfits.has(c)) draw(c, outfits.get(c))
    }
  }
  return { draw, refresh }
}
const croppedItems = new WeakMap()
function inkBounds(image, surface) {
  if (!image) return null
  if (croppedItems.has(image)) return croppedItems.get(image)
  const width = image.width,
    height = image.height
  const temp = surface(width, height),
    ctx = temp.getContext('2d')
  ctx.drawImage(image, 0, 0)
  const data = ctx.getImageData(0, 0, width, height).data
  let left = width,
    top = height,
    right = -1,
    bottom = -1
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] < 32) continue
      left = Math.min(left, x)
      top = Math.min(top, y)
      right = Math.max(right, x)
      bottom = Math.max(bottom, y)
    }
  }
  const bounds = right < left ? null : [left, top, right - left + 1, bottom - top + 1]
  croppedItems.set(image, bounds)
  return bounds
}

let chosen = 10,
  backs,
  origSkin,
  panelMode = 0,
  group = 1,
  target = 0,
  pal = ['#583932', '#fbc59f', '#724332', '#c27a65'],
  ombre = false,
  wigs = []
const types = ['동그란 눈', '고양이 눈', '나른한 눈', '반달 눈', '강아지 눈', '인형 눈'],
  lens = ['숏', '단발', '중단발', '가슴', '허리'],
  styles = [
    '클래식 뱅',
    '스트레이트',
    'S컬 웨이브',
    '시스루 뱅',
    '사이드 레이어',
    '보송 펌',
    '트윈 포니',
    '사이드 포니',
    '양갈래',
    '커튼 뱅',
    '브레이드',
    '히피 펌',
  ],
  moods = ['미소', '활짝', '새침', '놀람', '주근깨', '윙크', '수줍음', '호기심', '장난', '설렘']
const num = (n) => String(n + 1).padStart(2, '0'),
  rgb = (h) =>
    h
      .slice(1)
      .match(/../g)
      .map((x) => parseInt(x, 16)),
  hex = (a) =>
    '#' +
    a
      .map((v) =>
        Math.round(clamp(0, 255, v))
          .toString(16)
          .padStart(2, '0'),
      )
      .join(''),
  shade = (s, v) => hex(rgb(s).map((x) => x * v))
let outfitLayer = make(550, 875),
  lastSkin
function tone(src, body = false, all = false) {
  let c = make(src.width, src.height),
    p = ctx(c)
  p.drawImage(src, 0, 0)
  let im = p.getImageData(0, 0, c.width, c.height),
    d = im.data,
    S = rgb(pal[1]),
    H = rgb(pal[0]),
    E = rgb(pal[3])
  for (let j = 0; j < d.length; j += 4) {
    if (!d[j + 3]) continue
    let r = d[j],
      b = d[j + 2],
      m = d[j + 1]
    if (body) {
      if (all || (r - m > 29 && r > 125 && m > b + 13)) {
        for (let k = 0; k < 3; k++) d[j + k] *= S[k] / [255, 201, 158][k]
      }
      continue
    }
    let l = r + b,
      skin = clamp(0, 1, (r / (l || 1) - 0.26) * 2),
      t = ombre ? clamp(0, 1, (j / (4 * c.width) - 149) / 284) : 0
    let a = (skin * l) / 171,
      h = ((1 - skin) * l) / 147
    for (let k = 0; k < 3; k++)
      d[j + k] = a * S[k] + h * (H[k] + (E[k] - H[k]) * t) + Math.max(0, l - 148) * 0.44 * (1 - skin)
  }
  p.putImageData(im, 0, 0)
  return c
}
function bodyTone() {
  if (lastSkin === pal[1]) return
  lastSkin = pal[1]
  portrait = tone(origSkin.base, true)
  pieces = {
    torso: tone(origSkin.torso, true),
    arms: origSkin.arms.map((s) => tone(s, true, true)),
    hands: origSkin.hands.map((s) => tone(s, true, true)),
  }
}
function features(p, i) {
  let f = Math.floor(i / 10),
    v = i % 10
  p.save()
  p.translate(277, 293)
  p.rotate(-0.047)
  const ink = '#30202a',
    lip = '#803738'
  function oval(x, y, w, h, col) {
    p.fillStyle = col
    p.beginPath()
    p.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    p.fill()
  }
  function line(path, w, col = ink) {
    p.strokeStyle = col
    p.lineWidth = w
    p.lineCap = 'round'
    p.stroke(new Path2D(path))
  }
  function fill(path, col) {
    p.fillStyle = col
    p.fill(new Path2D(path))
  }
  function haze(x, y, w, h, col) {
    p.save()
    p.translate(x, y)
    p.scale(w, h)
    const z = p.createRadialGradient(0, 0, 0, 0, 0, 1)
    z.addColorStop(0, col)
    z.addColorStop(1, col.slice(0, 7) + '00')
    oval(0, 0, 1, 1, z)
    p.restore()
  }
  for (let side of [-1, 1]) {
    p.save()
    p.scale(side, 1)
    haze(94, 32, v === 6 ? 66 : 49, v === 6 ? 29 : 21, v === 6 ? '#ff5778aa' : '#ff72806a')
    if (v === 4)
      for (let [x, y] of [
        [78, 31],
        [100, 36],
        [90, 42],
        [114, 29],
      ])
        oval(x, y, 2.3, 2.3, '#9749379c')
    if (v === 6 || v === 9) line('M80 34l4 -7M91 35l4 -7M102 34l4 -7', 2.8, '#d6565885')
    p.translate([65, 69, 66, 68, 64, 64][f] + [0, 3, -4, 1, 5, 0, 4, -1, 2, 0][v], 0)
    p.save()
    p.translate(0, -[45, 41, 38, 38, 44, 48][f] + (v === 7 ? side * 7 : v === 3 ? -8 : 0))
    p.rotate([0, -0.08, 0.27, -0.08, -0.15, 0, -0.24, 0.14, 0.19, -0.11][v])
    line(
      'M-19 0Q-2 ' + [-10, -16, -1, -15, -4, -10, -6, -11, -5, -6][v] + ' 19 0',
      f === 5 ? 6 : 4.4,
      shade(pal[0], 0.86) + 'ce',
    )
    p.restore()
    p.rotate(
      [0, -0.15, -0.035, -0.05, 0.19, 0][f] +
        [0, 0.04, -0.072, 0, 0.03, -0.05, 0.07, -0.04, 0.02, -0.02][v],
    )
    p.scale(
      [1, 1.03, 0.93, 1.11, 0.87, 1, 0.95, 1.06, 0.92, 1.04][v],
      [1, 0.86, 0.76, 1.2, 0.94, 1, 0.82, 1.05, 0.91, 1.08][v],
    )
    if ((v === 5 && side > 0) || (f === 3 && v !== 5)) {
      let bend = [-32, -46, -15, 31, -25, -32, -38, side * 20, -12, -44][v]
      line('M-25 6Q0 ' + bend + ' 25 6', 6.5)
      if (v % 2 === 0) line('M20 1l10 -5', 4)
    } else {
      let top = [
        'M-27 1C-19 -34 18 -33 27 0',
        'M-33 4C-16 -23 14 -23 31 -3',
        'M-29 -5Q-5 -11 29 -8',
        'M-26 0Q0 -36 26 0',
        'M-29 1Q-2 -40 29 6',
        'M-23 0C-23 -38 23 -38 23 0',
      ][f]
      let eye =
        top +
        [
          'Q24 23 0 25Q-23 25 -27 1Z',
          'Q17 24 -12 16Q-27 13 -33 4Z',
          'Q25 20 0 20Q-23 21 -29 -5Z',
          'Q0 39 -26 0Z',
          'Q0 38 -29 1Z',
          'C24 36 -24 36 -23 0Z',
        ][f]
      fill(eye, '#fffaf0')
      p.save()
      p.clip(new Path2D(eye))
      let r = [21, 18, 18, 17, 20, 23][f] * (v === 3 ? 0.7 : v === 4 ? 0.84 : 1),
        x = v === 7 ? side * 8 : v === 8 ? -side * 5 : -2
      let grad = p.createLinearGradient(0, -15, 0, 25)
      grad.addColorStop(0, ink)
      grad.addColorStop(0.67, pal[2])
      grad.addColorStop(1, shade(pal[2], 1.85))
      oval(x, 0, r, r * 1.24, ink)
      oval(x, 0, r - 2, r * 1.24 - 2, grad)
      oval(x, -4, r * 0.61, r * 0.8, '#271b27')
      if (v === 9) {
        p.translate(x, 1)
        fill('M0 10L-10 -1Q-11 -11 0 -6Q11 -11 10 -1Z', '#fff4e5')
      } else {
        oval(x - side * 6, f === 2 ? -2 : -7, f === 5 ? 7 : 5, f === 5 ? 7 : 5, '#fffdf5')
        oval(x + side * 8, 9, 2.5, 2.5, '#ffdfa6')
      }
      p.restore()
      line(top, f === 1 ? 6 : 4.7)
      if (f === 1) fill('M10 -15Q29 -8 40 -13Q33 -2 26 0Z', ink)
      if (f === 5 || v === 2 || v === 9) line(f === 5 ? 'M20 -12l8 -6M16 -19l5 -7' : 'M25 -7l8 -6', 3.5)
      if (f === 2 || v === 4) line('M-14 22Q4 26 15 20', 2, '#b2635666')
    }
    p.restore()
  }
  haze(0, 28, 10, 5, '#bd604765')
  line('M-3 28Q0 30 3 28', 2.3, '#b86950bc')
  haze(0, 51, 22, 10, '#e85b6270')
  if ([1, 5, 8, 9].includes(v)) {
    fill(
      [
        '',
        'M-21 46Q0 49 21 46Q0 86 -21 46Z',
        '',
        '',
        '',
        'M-12 46H12Q0 78 -12 46Z',
        '',
        '',
        'M-16 46Q0 54 16 46Q0 69 -16 46Z',
        'M-16 44Q0 49 16 44Q0 73 -16 44Z',
      ][v],
      lip,
    )
    oval(0, v === 8 ? 57 : 56, v === 1 ? 9 : 6, v === 8 ? 6 : 3, '#ff8990')
  } else if (v === 3) oval(0, 51, 7, 9, lip)
  else
    line(
      [
        'M-16 47Q0 60 16 47',
        '',
        'M-8 53Q0 47 8 53',
        '',
        'M-18 46Q-9 57 0 49Q9 57 18 46',
        '',
        'M-8 49Q0 54 8 49',
        'M-9 53Q0 55 13 46',
      ][v],
      4,
      lip,
    )
  p.restore()
}

let currentLook = {},
  draftBase = {}
function draw() {
  const d = ctx(outfitLayer)
  d.clearRect(0, 0, 550, 875)
  paintClothes(d, currentLook,draftType===2)
  const p = ctx(preview)
  p.clearRect(0, 0, 550, 875)
  paintCharacter(p, currentLook, {...draftBase,avatarType:draftType}, outfitLayer)
  el('now').textContent = draftType===2?'웨이브 단발 · 고정 얼굴과 체형 · 타입 1의 설정은 유지됩니다':
    'F' +
    num(chosen) +
    ' · ' +
    types[~~(chosen / 10)] +
    ' / ' +
    moods[chosen % 10] +
    '　 H' +
    num(head) +
    ' · ' +
    lens[~~(head / 12)] +
    ' / ' +
    styles[head % 12]
  for (let t of el('samples').children)
    t.setAttribute('aria-pressed', +t.dataset.id === (panelMode ? head : chosen))
}
// 헤어 선택 목록에도 현재 옷을 적용한다.
function stamp(p, id, hair, x, y, w) {
  let n = hair ? id : head,
    face = hair ? chosen : id,
    c = make(550, 630),
    d = ctx(c)
  if (hair) {
    d.drawImage(tinted(n, true), 0, 0)
    d.drawImage(outfitLayer, 0, 0)
  }
  d.drawImage(tinted(n, false), 0, 0)
  features(d, face)
  if (hair) p.drawImage(c, 0, 0, 550, 630, x, y, w, (w * 630) / 550)
  else p.drawImage(c, 86, 113, 378, 378, x, y, w, w)
}
function openPanel(m) {
  panelMode = m
  group = m === 0 ? ~~(chosen / 10) : ~~(head / 12)
  Array.from(el('menu').children).forEach((b, i) => b.setAttribute('aria-pressed', m === i))
  el('picker').hidden = m !== 2
  el('looks').hidden = m === 2
  el('pin').hidden = m !== 1
  if (m === 2) {
    pick(target)
    return
  }
  showGrid()
}
function showGrid() {
  let n = panelMode ? 12 : 10,
    box = el('samples')
  box.replaceChildren()
  box.className = panelMode ? 'hair' : ''
  el('groups').replaceChildren(
    ...(panelMode ? lens : types).map((s, i) => {
      let t = button(s, () => {
        group = i
        showGrid()
      })
      t.setAttribute('aria-pressed', i === group)
      return t
    }),
  )
  for (let i = group * n; i < (group + 1) * n; i++) {
    let t = button(
      (panelMode ? 'H' : 'F') + num(i) + ' ' + (panelMode ? styles[i % 12] : moods[i % 10]),
      () => {
        if (panelMode) head = i
        else chosen = i
        saveState()
        draw()
      },
    )
    t.dataset.id = i
    t.setAttribute('aria-pressed', i === (panelMode ? head : chosen))
    let c = make(220, panelMode ? 252 : 220)
    stamp(ctx(c), i, panelMode, 0, 0, 220)
    t.prepend(c)
    box.append(t)
  }
  renderPins()
}
function renderPins() {}
let hue = 0,
  sat = 0,
  val = 0,
  frame,
  timer
function pick(i) {
  target = i
  let [r, g, b] = rgb(pal[i]).map((a) => a / 255),
    m = Math.max(r, g, b),
    d = m - Math.min(r, g, b)
  if (d) hue = ((m === r ? (g - b) / d : m === g ? 2 + (b - r) / d : 4 + (r - g) / d) * 60 + 360) % 360
  sat = m ? d / m : 0
  val = m
  reflect()
}
function reflect() {
  el('sv').style.backgroundColor = 'hsl(' + hue + ' 100% 50%)'
  el('dot').style.left = sat * 100 + '%'
  el('dot').style.top = (1 - val) * 100 + '%'
  el('hue').value = hue
  el('code').value = pal[target].toUpperCase()
  el('blend').checked = ombre
  Array.from(el('targets').children).forEach((b, i) => {
    b.style.borderBottom = '6px solid ' + pal[i]
    b.setAttribute('aria-pressed', i === target)
  })
}
function updateColor() {
  let f = (n) => {
    let k = (n + hue / 60) % 6
    return 255 * val * (1 - sat * Math.max(0, Math.min(k, 4 - k, 1)))
  }
  pal[target] = hex([f(5), f(3), f(1)])
  if (target === 3) ombre = true
  reflect()
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(draw)
}
function initFace() {
  Array.from(el('menu').children).forEach((b, i) => (b.onclick = () => openPanel(i)))
  Array.from(el('targets').children).forEach(
    (b, i) =>
      (b.onclick = () => {
        pick(i)
        if (i === 1) {
          el('notice').hidden = false
          clearTimeout(timer)
          timer = setTimeout(() => (el('notice').hidden = true), 500)
        }
      }),
  )
  let sv = el('sv')
  function drag(e) {
    let z = sv.getBoundingClientRect()
    sat = clamp(0, 1, (e.clientX - z.left) / z.width)
    val = clamp(0, 1, 1 - (e.clientY - z.top) / z.height)
    updateColor()
  }
  sv.onpointerdown = (e) => {
    sv.setPointerCapture(e.pointerId)
    drag(e)
  }
  sv.onpointermove = (e) => {
    if (sv.hasPointerCapture(e.pointerId)) drag(e)
  }
  sv.onlostpointercapture = saveState
  sv.onkeydown = (e) => {
    let k = e.key
    if (!k.startsWith('Arrow')) return
    e.preventDefault()
    sat = clamp(0, 1, sat + (k === 'ArrowLeft' ? -0.01 : k === 'ArrowRight' ? 0.01 : 0))
    val = clamp(0, 1, val + (k === 'ArrowDown' ? -0.01 : k === 'ArrowUp' ? 0.01 : 0))
    updateColor()
    saveState()
  }
  el('hue').oninput = (e) => {
    hue = +e.target.value
    updateColor()
  }
  el('hue').onchange = saveState
  el('blend').onchange = (e) => {
    ombre = e.target.checked
    if (!ombre && target === 3) pick(0)
    draw()
    saveState()
  }
  function setColor(s) {
    if (/^#?[a-f0-9]{6}$/i.test(s)) {
      pal[target] = '#' + s.replace('#', '')
      if (target === 3) ombre = true
      pick(target)
      draw()
      saveState()
    } else reflect()
  }
  el('code').onchange = (e) => setColor(e.target.value.trim())
  for (let s of [
    '#241f24',
    '#583932',
    '#995642',
    '#ce9f79',
    '#f5d7af',
    '#ffcbab',
    '#d99169',
    '#985941',
    '#62372b',
    '#ed94af',
    '#9982ce',
    '#7397be',
  ]) {
    let b = button('', () => setColor(s))
    b.style.background = s
    b.title = s
    b.setAttribute('aria-label', s)
    el('swatches').append(b)
  }
  el('resetColors').onclick = () => {
    pal = ['#583932', '#fbc59f', '#724332', '#c27a65']
    ombre = false
    pick(0)
    saveState()
    draw()
  }
}

const markup = `<style>*{box-sizing:border-box}button,input{font:inherit;color:#344563;background:white;border:1px solid #d4ddea;border-radius:12px;padding:9px;cursor:pointer}button:hover{background:#edf4ff}nav,.pair,footer{display:flex;gap:6px;align-items:center;justify-content:space-between}nav button{flex:1}main{display:grid;grid-template-columns:36% 1fr;gap:16px;align-items:start}#model{width:100%;height:min(62vh,480px);object-fit:contain;border-radius:21px;background:linear-gradient(#e3efff,#f8fbff)}#cast{min-width:0;font-size:14px}h1{display:none}footer{position:sticky;bottom:0;background:white;padding:6px 0;font-size:14px}#apply{background:#304d93;color:white}#feedback{font-size:12px}#now{margin:5px 0 12px} @media(max-width:700px){main{display:block}#model{height:26dvh;position:sticky;top:0;z-index:3}#cast{font-size:12px}footer{z-index:4}}:root{--glow:#e1ecff}
#groups,#samples,#swatches{display:grid;gap:7px;margin:12px 0;grid-template-columns:repeat(5,minmax(0,1fr))}
#groups{grid-template-columns:repeat(3,1fr)}#groups:has(:nth-child(5):last-child){grid-template-columns:repeat(5,1fr)}
#samples.hair{grid-template-columns:repeat(4,minmax(0,1fr))}
#samples button,#groups button{padding:6px 0;font-size:12px}
#samples button{background:#f3f6fb;border:2px solid transparent;font-variant-numeric:tabular-nums}
#samples canvas{display:block;width:100%;height:auto}
#cast button[aria-pressed=true]{color:#fff;background:#304d93}
#samples button[aria-pressed=true]{background:#e0ebff;color:#1d408a;border-color:#325ab1}
#now{color:#445475}#notice{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);background:black;color:white;padding:12px 16px;white-space:nowrap;font-size:14px;z-index:99;pointer-events:none;border-radius:10px}
#sv{height:clamp(140px,25svh,280px);background-image:linear-gradient(transparent,#000),linear-gradient(90deg,#fff,transparent);touch-action:none;position:relative;cursor:crosshair;border-radius:13px}
#dot{position:absolute;transform:translate(-50%,-50%);width:20px;height:20px;border:3px solid white;border-radius:50%;box-shadow:0 0 4px black;pointer-events:none}
#hue{display:block;appearance:none;width:100%;margin:20px 0;padding:0;height:22px;background:linear-gradient(90deg,red,#ff0,lime,cyan,blue,magenta,red);accent-color:white}
#hue::-webkit-slider-thumb{appearance:none;width:21px;height:28px;background:transparent;border:4px solid white;border-radius:9px;box-shadow:0 1px 6px #0008}
#swatches{grid-template-columns:repeat(12,1fr);gap:4px}#swatches button{padding:0;height:30px}
#picker label{font-size:14px}#picker p,#saved{margin-top:12px}
@media(max-width:760px){#samples button{font-size:10px}#samples{gap:3px}#now{font-size:11px}#menu button,#targets button{padding:7px 1px;font-size:13px}#cast h1{display:none}#groups button{padding:5px 0}}
/* Keep all avatar selectors and the apply footer reachable on touch screens. */
main{grid-template-columns:minmax(0,36%) minmax(0,1fr)}
nav button,.pair>* ,#cast,#samples button,#groups button{min-width:0;overflow-wrap:anywhere}
#notice{max-width:calc(100vw - 32px);white-space:normal}
#feedback{min-width:0;overflow-wrap:anywhere}
@media(max-width:760px){
 nav button,footer button,#groups button,#pinBtn,#resetColors{min-height:44px}
 #samples button{font-size:11px;overflow-wrap:anywhere}
 #groups{grid-template-columns:repeat(3,minmax(0,1fr))}
 #groups:has(:nth-child(5):last-child){grid-template-columns:repeat(5,minmax(0,1fr))}
 #swatches{grid-template-columns:repeat(6,minmax(0,1fr));gap:6px}
 #swatches button{height:40px}
 .pair{flex-wrap:wrap;justify-content:flex-start}
 #code{max-width:100%}
}
@media(orientation:landscape) and (min-width:500px) and (max-height:500px){
 main{display:grid;grid-template-columns:minmax(0,30%) minmax(0,1fr);gap:10px}
 #model{position:sticky;top:0;height:min(56dvh,220px);z-index:3}
 #cast{min-width:0}
 footer{z-index:4}
}
</style><main><canvas width=550 height=875 id=model></canvas><article id="cast"><h1>내 캐릭터</h1><nav id=versions><button>타입 1 · 기존</button><button>타입 2 · 웨이브</button></nav><p id=now aria-live=polite></p>
<nav id=menu><button>얼굴 60</button><button>헤어 60</button><button>색상</button></nav>
<div id=looks><div id=groups></div><div id=samples></div>
<div id=pin><button id=pinBtn>＋ 현재 헤어와 색상 저장</button><div id=saved></div></div></div>
<div id=picker hidden><nav id=targets><button>머리</button><button>피부</button><button>눈동자</button><button>머리 끝</button></nav>
<div tabindex=0 aria-label="좌우로 채도, 위아래로 밝기 조절" id=sv><i id=dot></i></div>
<input id=hue type=range min=0 max=360 step=0.1 aria-label="색상환">
<div id=swatches></div><div class=pair><label>HEX <input id=code maxlength=7 size=8></label><label><input id=blend type=checkbox> 투톤 헤어</label></div>
<p>무지개 띠에서 색을 고른 뒤 위 사각형에서 농도와 밝기를 조절해 보세요. 머리 끝 색을 바꾸면 투톤이 켜져요.</p><button id=resetColors>기본 색상 복원</button></div>
<div hidden id=notice>손가락을 대서 피부색을 확인하세요</div></article>
</main><footer><button id=close>닫기</button><span id=feedback role=status></span><button id=apply></button></footer>`
// 초기 설정과 옵션에서 같은 편집기를 사용한다.
export function setupOnboarding({ read, save, storeHair, look }) {
  const dlg = document.getElementById('characterSetup')
  dlg.replaceChildren()
  dlg.removeAttribute('aria-labelledby')
  dlg.setAttribute('aria-label', '내 캐릭터')
  dlg.style.cssText = 'width:min(910px,96vw);padding:12px;max-height:96dvh;overflow:auto'
  root = dlg.appendChild(document.createElement('div')).attachShadow({ mode: 'open' })
  root.innerHTML = markup
  preview = el('model')
  let only = false
  function switchDraft(n){
    draftType=n
    for(const [i,b] of [...el('versions').children].entries()) b.setAttribute('aria-pressed',i+1===n)
    for(const id of ['menu','looks','picker']) el(id).style.display=n===2?'none':''
    draw()
  }
  el('versions').children[0].onclick=()=>switchDraft(1)
  el('versions').children[1].onclick=()=>switchDraft(2)
  el('versions').children[1].disabled=!kit
  el('close').onclick = () => dlg.close()
  el('apply').onclick = async () => {
    let b = el('apply')
    b.disabled = true
    try {
      if (await (only ? storeHair(settings().hair) : save(draftType===2?{avatarType:2}:{...settings(),avatarType:1}))) dlg.close()
    } finally {
      b.disabled = false
    }
  }
  el('pinBtn').onclick = async () => {
    el('feedback').textContent = (await storeHair(settings().hair)) ? '옷장에 저장했어요' : '저장 실패'
  }
  initFace()
  return (hairOnly = false) => {
    only = hairOnly === true
    restore(read())
    target = 0
    el('feedback').textContent = ''
    el('apply').textContent = only ? '옷장에 추가' : '캐릭터 적용'
    el('menu').children[0].hidden = only
    el('targets').children[1].hidden = el('targets').children[2].hidden = only
    el('pinBtn').hidden = only
    draftBase = read()
    currentLook = outfitForDisplay(look())
    preview.dataset.garments = Object.values(currentLook)
      .map((i) => i.id)
      .join(' ')
    el('versions').hidden=only
    switchDraft(!only && kit && read()?.avatarType===2?2:1)
    openPanel(only || !read()?.face ? 1 : 0)
    dlg.showModal()
    dlg.scrollTop = 0
  }
}

export { styles, types, moods }

// 비교 화면은 얼굴만 교체한다. 옷, 헤어, 착용 순서는 앱과 같다.
export function drawFaceStudy(canvas, outfit, appearance, drawFeatures) {
  const saved = [head, chosen, pal, ombre]
  try {
    restore(appearance)
    canvas.width = 550
    canvas.height = 875
    paintCharacter(ctx(canvas), outfitForDisplay(outfit), appearance, null, drawFeatures)
  } finally {
    ;[head, chosen, pal, ombre] = saved
  }
}
