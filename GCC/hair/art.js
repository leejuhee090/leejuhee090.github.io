import { hair } from './shapes.js'
import { fit } from './fit.js'
const costume = new Image()
costume.src = fit
export const ready = costume.decode()
export const modes = ['소프트', '클레이', '스티커', '펜선', '도트']
const cake = '#ffabb1',
  garnet = '#ab304a'
const mix = (hex, t) => {
  const v = parseInt(hex.slice(1), 16)
  return (
    'rgb(' +
    [16, 8, 0]
      .map((k) => Math.round(((v >> k) & 255) * (1 - Math.abs(t)) + (t > 0 ? t * 255 : 0)))
      .join(',') +
    ')'
  )
}
function surface(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}
// 점눈과 마을 친구는 머리 재질을 바꿔도 크기와 위치가 같다.
function face(p, dot) {
  function oval(x, y, w, h, col) {
    p.fillStyle = col
    p.beginPath()
    p.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    p.fill()
  }
  const skin = p.createRadialGradient(252, 221, 4, 275, 284, 183)
  skin.addColorStop(0, '#fff2cf')
  skin.addColorStop(1, '#ffb181')
  oval(114, 300, 34, 33, '#fca674')
  oval(436, 300, 34, 33, '#fca674')
  oval(275, 273, 164, 144, skin)
  for (const s of [-1, 1]) {
    if (dot) oval(275 + s * 63, 292, 10, 10, '#382328')
    else {
      oval(275 + s * 73, 290, 28, 38, '#fffdf2')
      oval(275 + s * 66, 288, 20, 34, '#382328')
      oval(275 + s * 73, 274, 6, 7, 'white')
    }
    oval(275 + s * 110, 337, 21, 10, '#ff8b73')
    oval(275 + s * 113, 335, 3, 3, '#ffe3bf')
    oval(275 + s * 102, 332, 3, 3, '#ffe3bf')
  }
  p.save()
  if (!dot) {
    p.fillStyle = '#e97640'
    p.fill(new Path2D('M275 298L261 318H287Z'))
  }
  p.lineWidth = dot ? 6 : 5
  p.lineJoin = p.lineCap = 'round'
  p.strokeStyle = '#381e1e'
  p.stroke(new Path2D(dot ? 'M259 320l16 -11 16 11' : 'M259 351l16 -11 16 11'))
  p.restore()
}
// 앞·뒤 레이어를 따로 합성해 옷 위를 가리는 부분을 옆머리로 제한한다.
export function paint(canvas, id, { mode, color, dot, full }, size = 420) {
  const pixel = mode === 4,
    clay = mode === 1,
    sticker = mode === 2,
    pen = mode === 3
  const layer = surface(pixel ? 88 : 550, pixel ? 104 : 650)
  const p = layer.getContext('2d', { willReadFrequently: pixel })
  const art = surface(550, 875),
    ctx = art.getContext('2d')
  ctx.imageSmoothingEnabled = !pixel
  p.scale(layer.width / 550, layer.width / 550)
  p.lineCap = p.lineJoin = 'round'
  function merge() {
    if (pixel) {
      const im = p.getImageData(0, 0, 88, 104),
        a = im.data
      for (let n = 0; n < a.length; n += 4) {
        a[n + 3] = a[n + 3] < 128 ? 0 : 255
        for (let k = 0; k < 3; k++) a[n + k] = Math.round(a[n + k] / 18) * 18
      }
      p.putImageData(im, 0, 0)
    }
    ctx.drawImage(layer, 0, 0, 550, 650)
    p.clearRect(0, 0, 550, 650)
  }
  function body() {
    merge()
    ctx.drawImage(costume, 0, 0)
    face(ctx, dot)
  }
  function pair(draw, x = 550) {
    draw()
    p.save()
    p.translate(x, 0)
    p.scale(-1, 1)
    draw()
    p.restore()
  }
  function stroke(path, w, col = mix(color, -0.34)) {
    if (!path) return
    p.strokeStyle = col
    p.lineWidth = w
    p.stroke(new Path2D(path))
  }
  function shape(path, col, edge = 0, outline = mix(color, -0.6)) {
    p.fillStyle = col
    p.fill(path)
    if (edge) {
      p.strokeStyle = outline
      p.lineWidth = edge
      p.stroke(path)
    }
  }
  function grad(x, y, r, low = false) {
    const g = p.createRadialGradient(x, y, 2, x + r * 0.11, y + r * 0.11, r)
    for (const [t, v] of [
      [0, low ? 0 : 0.27],
      [0.5, low ? -0.2 : 0.06],
      [1, low ? -0.48 : -0.28],
    ])
      g.addColorStop(t, mix(color, v))
    return g
  }
  function tuft(x, y, w, h, r = 0) {
    const path = new Path2D()
    path.ellipse(x, y, w, h, r, 0, Math.PI * 2)
    shape(
      path,
      sticker ? color : pen ? mix(color, 0.12) : grad(x - w * 0.3, y - h * 0.4, Math.max(w, h) * 1.1),
      sticker ? 8 : pen ? 3 : pixel ? 6 : 0,
    )
    if (!clay && !pixel && w > 40) {
      p.beginPath()
      p.ellipse(x, y, w * 0.76, h * 0.76, r, 3.7, 4.6)
      p.strokeStyle = mix(color, 0.37)
      p.lineWidth = pen ? 3 : 7
      p.stroke()
    }
  }
  // 부드러운 안쪽 그림자로 점토처럼 둥근 테두리를 만든다.
  function bevel(path) {
    p.save()
    p.clip(path)
    const outside = new Path2D()
    outside.rect(-100, -100, 800, 900)
    outside.addPath(path)
    for (const [sx, sy, blur, c] of [
      [-7, -12, 24, '#19060ea6'],
      [5, 7, 19, '#fff0dc87'],
    ]) {
      p.shadowColor = c
      p.shadowBlur = blur
      p.shadowOffsetX = sx
      p.shadowOffsetY = sy
      p.fillStyle = '#000'
      p.fill(outside, 'evenodd')
    }
    p.restore()
  }
  function lock(data, line, back = false) {
    const path = new Path2D(data)
    const col =
      sticker || pen ? mix(color, back ? -0.23 : pen ? 0.12 : 0) : grad(231, 107, back ? 410 : 274, back)
    shape(path, col, sticker ? 10 : pen ? 4 : pixel ? 7 : 0)
    if (clay) {
      bevel(path)
      return
    }
    if (back) return
    p.save()
    p.clip(path)
    if (!sticker) {
      stroke(line, pen ? 3 : pixel ? 8 : 5, mix(color, pen ? -0.52 : -0.13))
      if (pen) {
        p.translate(9, -1)
        stroke(line, 1.8, mix(color, -0.42))
        p.translate(-9, 1)
      }
    }
    if (!pen && !back) {
      let a =
        'M113 167Q139 122 190 110L172 127L221 111L199 130Q150 142 126 174L132 157Z M368 130Q398 134 421 174L394 155L399 168Z'
      if (sticker) a = 'M128 157Q142 123 194 115Q165 135 151 160Q137 168 128 157'
      p.fillStyle = mix(color, sticker ? 0.32 : 0.42)
      p.fill(new Path2D(a))
      if (!sticker) stroke('M110 183L105 192M212 119l14 -3', 7, mix(color, 0.42))
    }
    p.restore()
  }
  function bow(x, y, k) {
    p.save()
    p.translate(x, y)
    p.scale(k, k)
    pair(() => {
      shape(new Path2D('M0 0L-27 52L-35 37L-49 42L-12 -4Z'), garnet, 3, '#70223b')
      shape(new Path2D('M0 0Q-64 -58 -53 0Q-65 47 0 5Z'), '#cf4361', 3, '#70223b')
      stroke('M-44 -17Q-32 -15 -21 -6', 5, cake)
    }, 0)
    shape(new Path2D('M-12 -10Q0 -15 12 -10L12 10Q0 16 -12 10Z'), '#ed6581', 3, '#70223b')
    p.restore()
  }
  function pin(x, y, star) {
    p.save()
    p.translate(x, y)
    if (star)
      shape(
        new Path2D('M0 -27L9 -9L30 -7L14 8L18 27L0 17L-18 27L-14 8L-30 -7L-9 -9Z'),
        '#ffe587',
        4,
        '#cc773e',
      )
    else {
      stroke('M-22 15L9 -10', 11, cake)
      stroke('M-9 29L22 4', 11, '#ffeaa5')
    }
    p.restore()
  }
  hair(id, { lock, pair, pin, bow, tuft, stroke }, body)
  merge()
  canvas.width = size
  canvas.height = Math.round(size * (full ? 875 / 550 : 1))
  const out = canvas.getContext('2d')
  out.imageSmoothingQuality = 'high'
  out.drawImage(
    art,
    0,
    0,
    550,
    full ? 875 : 620,
    full ? 0 : (size * 35) / 620,
    0,
    full ? size : (size * 550) / 620,
    full ? (size * 875) / 550 : size,
  )
}
