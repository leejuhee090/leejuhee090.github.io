import {photoFitDisplayLayer} from './photo-fit.js?v=56'
import {approvedGarmentArt,approvedScarfArt} from './approved-garment-art.js?v=56-sleeves'
import {validBackSprite} from './rear-garment.js?v=rear1'
import { garment } from './catalog.js?v=54-layers'
import { drawFittedGarment } from './fitted-garments.js?v=photo38'
const croppedItems = new WeakMap()
// 이미지마다 불투명한 영역을 한 번만 측정한다.
function inkBounds(image, surface) {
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

export { categories } from './catalog.js?v=54-layers'
export const shell = '#413e39'
export function surface(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}
export function tone(hex, amount) {
  const n = parseInt(hex.slice(1), 16)
  const rgb = [n >> 16, (n >> 8) & 255, n & 255].map((v) =>
    Math.round(amount >= 0 ? v + (255 - v) * amount : v * (1 + amount)),
  )
  return '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('')
}
function brush(c) {
  const ctx = c.getContext('2d')
  ctx.imageSmoothingEnabled = false
  const box = (x, y, w, h, color) => {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }
  function poly(points, color) {
    const ys = points.map((p) => p[1])
    for (let y = Math.min(...ys); y < Math.max(...ys); y++) {
      const xs = []
      const cy = y + 0.5
      for (let i = 0; i < points.length; i++) {
        const a = points[i],
          b = points[(i + 1) % points.length]
        if (a[1] > cy !== b[1] > cy) xs.push(a[0] + ((cy - a[1]) * (b[0] - a[0])) / (b[1] - a[1]))
      }
      xs.sort((a, b) => a - b)
      for (let i = 0; i < xs.length; i += 2) {
        const x = Math.ceil(xs[i] - 0.5)
        box(x, y, Math.ceil(xs[i + 1] - 0.5) - x, 1, color)
      }
    }
  }
  function line(x, y, x1, y1, color) {
    const n = Math.max(Math.abs(x - x1), Math.abs(y - y1), 1)
    for (let i = 0; i <= n; i++)
      box(Math.round(x + ((x1 - x) * i) / n), Math.round(y + ((y1 - y) * i) / n), 1, 1, color)
  }
  return { ctx, box, poly, line }
}
// 사진이 없으면 임의로 옷을 그리지 않는다.
export function itemSprite(item) {
  return photos.get(item?.sprite) || null
}
export function itemBackSprite(item){return photos.get(item?.backSprite)||null}
const photos = new Map()
// 같은 이미지의 중복 디코딩을 줄인다.
export async function loadItemImages(items) {
  await Promise.all(
    items
      .filter((i) => i?.sprite && !photos.has(i.sprite))
      .map(async (item) => {
        const img = new Image()
        img.src = item.sprite
        await img.decode()
        photos.set(item.sprite, img)
      }),
  )
  await Promise.all(items.filter(i=>validBackSprite(i?.backSprite)&&!photos.has(i.backSprite)).map(async item=>{try{const img=new Image();img.src=item.backSprite;await img.decode();photos.set(item.backSprite,img)}catch{}}))
}
// 단품에도 착용 화면과 같은 패턴을 쓴다.
export function drawThumb(canvas, source) {
  const item = garment(source)
  canvas.width = 248
  canvas.height = 228
  canvas.dataset.garments = item?.id || ''
  if (!item) return
  let fitted = approvedGarmentArt(item) || photoFitDisplayLayer(item,itemSprite(item)) || drawFittedGarment(item, surface) || itemSprite(item)
  if(fitted&&approvedScarfArt(item)){const c=surface(550,875),g=c.getContext('2d');g.drawImage(fitted,0,0);g.drawImage(approvedScarfArt(item),0,0);c.left=0;c.top=0;fitted=c}
  if (fitted) {
    const context = canvas.getContext('2d'),
      b = inkBounds(fitted, surface)
    if (!b) return
    if (item.id === 'photo-jewelry-2') {
      for (let i = 0; i < 2; i++)
        context.drawImage(
          fitted,
          (i ? 415 : 91) - fitted.left,
          353 - fitted.top,
          44,
          48,
          i ? 117 : 3,
          38,
          128,
          149,
        )
      canvas.style.imageRendering = 'auto'
      return
    }
    const scale = Math.min(216 / b[2], 196 / b[3]),
      w = b[2] * scale,
      h = b[3] * scale
    context.imageSmoothingQuality = 'high'
    context.drawImage(fitted, ...b, (248 - w) / 2, (228 - h) / 2, w, h)
    canvas.style.imageRendering = 'auto'
    return
  }
}
export function drawRoom(canvas) {
  canvas.width = 256
  canvas.height = 108
  const { box, line, poly } = brush(canvas)
  box(0, 79, 256, 29, '#f4f4f4')
  for (const y of [79, 87, 98, 107]) box(0, y, 256, 1, '#dadada')
  for (const [x, y] of [
    [17, 79],
    [73, 87],
    [190, 79],
    [222, 98],
  ])
    line(x, y, x - 4, y + 8, '#dadada')
  poly(
    [
      [56, 87],
      [138, 87],
      [160, 106],
      [38, 106],
    ],
    '#dddddd',
  )
  poly(
    [
      [58, 89],
      [137, 89],
      [153, 104],
      [44, 104],
    ],
    '#fafafa',
  )
  box(4, 52, 42, 2, '#a7a29a')
  box(6, 54, 38, 32, '#f6f5f3')
  for (const y of [55, 65, 75]) {
    box(7, y, 36, 9, '#c7c2ba')
    box(8, y + 1, 34, 7, '#efeeeb')
    box(23, y + 4, 5, 1, '#88837b')
  }
  box(9, 86, 3, 2, '#a7a29a')
  box(38, 86, 3, 2, '#a7a29a')
  box(13, 43, 10, 9, '#a5a29c')
  box(14, 44, 8, 7, '#dedbd5')
  poly(
    [
      [17, 43],
      [10, 36],
      [12, 32],
      [17, 35],
      [19, 42],
    ],
    '#82907b',
  )
  poly(
    [
      [18, 43],
      [19, 35],
      [23, 31],
      [26, 34],
      [23, 39],
    ],
    '#667b62',
  )
  box(22, 14, 16, 18, '#a7a29a')
  box(23, 15, 14, 16, '#f8f8f8')
  poly(
    [
      [24, 27],
      [28, 22],
      [31, 25],
      [36, 20],
      [36, 29],
      [24, 29],
    ],
    '#c0ccbc',
  )
}
// 날씨에 따라 창문 바깥 풍경을 바꾼다.
export function drawWindow(c, state) {
  c.width = 123
  c.height = 83
  const { box, poly, line } = brush(c)
  box(0, 0, 123, 83, state === 'hot' ? '#f2d7ac' : state === 'thunder' ? '#aab0c8' : '#dceaf3')
  poly(
    [
      [0, 79],
      [23, 60],
      [49, 76],
      [72, 63],
      [100, 76],
      [123, 59],
      [123, 83],
      [0, 83],
    ],
    '#b6c6ab',
  )
  function cloud(x, y, color) {
    box(x, y + 4, 25, 6, color)
    box(x + 4, y + 1, 16, 6, color)
    box(x + 8, y, 8, 5, color)
  }
  const rain = { drizzle: 10, rain: 20, downpour: 36, thunder: 40 }[state]
  const snow = { snow: 10, blizzard: 26 }[state]
  if (state === 'mild' || state === 'hot') {
    poly(
      [
        [91, 14],
        [101, 14],
        [105, 18],
        [105, 28],
        [101, 32],
        [91, 32],
        [87, 28],
        [87, 18],
      ],
      state === 'hot' ? '#ef9c3b' : '#e8b746',
    )
    for (const [x, y, dx, dy] of [
      [96, 7, 0, 4],
      [96, 35, 0, 4],
      [80, 23, 4, 0],
      [108, 23, 4, 0],
      [85, 12, 3, 3],
      [105, 13, 3, -3],
    ])
      line(x, y, x + dx, y + dy, '#d68e37')
    if (state === 'hot')
      for (let i = 0; i < 3; i++) {
        line(14 + i * 7, 43, 17 + i * 7, 38, '#e89966')
        line(17 + i * 7, 38, 15 + i * 7, 34, '#e89966')
      }
  }
  if (state === 'cloudy' || rain || snow) {
    cloud(85, 13, rain ? '#a4abb6' : '#ccd3dc')
    cloud(12, 23, '#d9e0e7')
  }
  if (rain)
    for (let i = 0; i < rain; i++) {
      const x = 7 + ((i * 31) % 110),
        y = 31 + ((i * 13) % 67)
      line(x, y, x - 2, y + (rain > 25 ? 7 : 4), '#78a9d2')
    }
  if (state === 'thunder')
    poly(
      [
        [101, 26],
        [95, 38],
        [101, 38],
        [96, 48],
        [110, 34],
        [103, 34],
        [108, 26],
      ],
      '#e2aa38',
    )
  if (snow)
    for (let i = 0; i < snow; i++) {
      const x = 7 + ((i * 29) % 109),
        y = 28 + ((i * 17) % 68)
      box(x, y, 2, 2, '#98bfd9')
      if (i % 3 === 0) {
        box(x - 1, y, 4, 1, '#98bfd9')
        box(x, y - 1, 1, 4, '#98bfd9')
      }
    }
  if (state === 'wind' || state === 'breeze')
    for (let i = 0; i < (state === 'wind' ? 6 : 3); i++) {
      const x = i % 2 ? 92 : 8,
        y = 29 + i * 12
      box(x, y, 22, 1, '#819eab')
      box(x + 21, y - 3, 3, 3, '#819eab')
      box(x + 8, y + 3, 10, 1, '#b2c5cd')
    }
}
export function wordmark(canvas) {
  const letters = {
    P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
    I: ['111', '010', '010', '010', '010', '010', '111'],
    X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
    E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
    L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
    D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
    A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
    Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  }
  canvas.width = 49
  canvas.height = 7
  const { box } = brush(canvas)
  let x = 0
  for (const ch of 'PIXEL DAY') {
    if (ch === ' ') {
      x += 4
      continue
    }
    const rows = letters[ch]
    rows.forEach((row, y) =>
      [...row].forEach((v, i) => {
        if (v === '1') box(x + i, y, 1, 1, '#313c34')
      }),
    )
    x += rows[0].length + 1
  }
}
