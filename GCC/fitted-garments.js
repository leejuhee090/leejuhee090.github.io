// 캐릭터와 옷은 550×875 기준 좌표를 공유한다.
import { relief } from './fabrics.js?v=photo38'
export const hip = 613,
  knee = 684
export const hemY = (value) => hip + ((knee - hip) * Math.max(0, Math.min(250, Number(value) || 0))) / 100
export const presets = { skirt: [207, 190, 196, 115, 92], dress: [166, 154, 43, 181, 54] }
export const sampleLength = (item) =>
  item.hemPct ??
  presets[item.cat]?.[Number(item.id?.split('-').pop()) - 1] ??
  (item.cat === 'skirt' ? 100 : 130)
// 종류별 패턴 수. 새 패턴을 등록할 때 상품 목록과 함께 수정한다.
export const patternCount = Object.freeze({
  top: 5,
  outer: 5,
  bottom: 5,
  skirt: 5,
  dress: 5,
  shoes: 5,
  bag: 5,
  jewelry: 2,
})
export function design(item) {
  const match = /^photo-([a-z]+)-([1-9][0-9]*)$/.exec(item?.id || '')
  if (!match || item.cat !== match[1]) return 0
  const index = Number(match[2])
  return index <= patternCount[item.cat] ? index : 0
}
const cache = new Map()
const black = '#241e22',
  gold = '#e4bc78',
  silver = '#eeede7',
  white = '#fffbef'
function shade(s, t) {
  const n = parseInt(s.slice(1), 16)
  return (
    'rgb(' +
    [n >> 16, (n >> 8) & 255, n & 255]
      .map((v) => Math.round(t > 0 ? v + (255 - v) * t : v * (1 + t)))
      .join(',') +
    ')'
  )
}
const sourceKeys = new WeakMap()
let nextKey = 1
// 상품과 밑단, 소매, 원단이 일치할 때만 캐시를 재사용한다.
export function drawFittedGarment(item, surface, partial = 'full', fabric = null) {
  const n = design(item)
  if (!n && !fabric) return null
  if (fabric && !sourceKeys.has(fabric)) sourceKeys.set(fabric, nextKey++)
  const cat = item.cat,
    col = item.color,
    hem = hemY(sampleLength(item))
  const key = [item.id, col, hem, partial, item.sleeve, sourceKeys.get(fabric)].join(':')
  if (cache.has(key)) return cache.get(key)
  const canvas = surface(550, 875),
    p = canvas.getContext('2d', { willReadFrequently: true })
  const dark = shade(col, -0.4),
    dim = shade(col, -0.19),
    lit = shade(col, 0.21)
  p.lineCap = p.lineJoin = 'round'
  const fill = (d, c, stroke, w = 2) => {
    let path = new Path2D(d)
    p.fillStyle = c
    p.fill(path)
    if (stroke) {
      p.strokeStyle = stroke
      p.lineWidth = w
      p.stroke(path)
    }
  }
  const line = (d, c, w = 2) => {
    p.strokeStyle = c
    p.lineWidth = w
    p.stroke(new Path2D(d))
  }
  const rect = (x, y, w, h, c, r = 0) => {
    p.fillStyle = c
    p.beginPath()
    p.roundRect(x, y, w, h, r)
    p.fill()
  }
  const oval = (x, y, w, h, c) => {
    p.fillStyle = c
    p.beginPath()
    p.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    p.fill()
  }
  const mirror = (fn) => {
    fn()
    p.save()
    p.translate(550, 0)
    p.scale(-1, 1)
    fn()
    p.restore()
  }
  const clip = (d, fn) => {
    p.save()
    p.clip(new Path2D(d))
    fn()
    p.restore()
  }
  const grad = (x, y, u, v, colors) => {
    let g = p.createLinearGradient(x, y, u, v)
    colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c))
    return g
  }
  const silk = (x, w, c = col) =>
    grad(
      x,
      0,
      x + w,
      0,
      [-0.26, 0.055, 0.12, 0, -0.075, 0.035, -0.28].map((k) => shade(c, k)),
    )
  const metal = (x = 250, w = 45, c = gold) =>
    grad(x, 0, x + w, 0, [shade(c, -0.35), white, c, shade(c, -0.29), white])
  const pleat = (d, y, end) =>
    clip(d, () => {
      for (let i = -3; i <= 3; i++)
        line('M' + (275 + 19 * i) + ' ' + y + 'l' + i * 8 + ' ' + (end - y), '#1b0e2021', 5)
    })
  const buttons = (start, end, step, c = gold, x = 275, r = 5) => {
    for (let y = start; y <= end; y += step) {
      oval(x, y + 1, r + 1, r + 1, '#24161e88')
      oval(x, y, r, r, c)
      oval(x - 1, y - 2, r * 0.45, r * 0.32, white)
    }
  }
  const rib = (d, c = '#ffffff24', s = 5) =>
    clip(d, () => {
      for (let x = 120; x < 439; x += s) line('M' + x + ' 401v344', c, 1.3)
    })
  const belt = (y, w = 158, c = black) => {
    rect(275 - w / 2, y, w, 12, c, 4)
    rect(260, y - 1, 28, 15, metal(260, 28, silver), 5)
    rect(264, y + 2, 20, 9, c, 3)
    rect(275, y + 5, 12, 2, silver)
  }
  const bow = (x, y, c) => {
    p.save()
    p.translate(x, y)
    mirrorBow()
    p.restore()
    function mirrorBow() {
      for (let sign of [-1, 1]) {
        p.save()
        p.scale(sign, 1)
        fill('M0 0 Q47 -40 43 0 Q43 25 0 5 L32 69 L16 63Z', c, '#22162266')
        line('M6 1Q26 -7 32 -5', '#ffffff36', 3)
        p.restore()
      }
      rect(-8, -7, 16, 17, c, 5)
    }
  }
  const puff = cat === 'outer' && n === 5
  function quilt(d, x, width, start, end) {
    clip(d, () => {
      for (let y = start; y < end; y += 29) {
        rect(x, y, width, 29, grad(0, y, 0, y + 29, ['#313c532b', '#ffffff61', '#f3f9ff11', '#31466838']))
        line('M' + x + ' ' + y + 'h' + width, '#53668160', 2)
      }
    })
  }
  // 어깨 기준으로 소매 위치를 맞춘다.
  function sleeves(c = col, bulk = 0, short = false) {
    if (partial === 'skirt') return
    mirror(() => {
      p.save()
      p.translate(210, 439)
      p.rotate(0.246)
      const h = short ? 57 : 175,
        w = 31 + bulk
      const d =
        'M-23 17Q-11 -10 20 -1Q31 5 28 29L' +
        (w - 2) +
        ' ' +
        (h - 27) +
        'Q' +
        w +
        ' ' +
        (h - 18) +
        ' ' +
        (w - 7) +
        ' ' +
        h +
        'L' +
        (-w + 6) +
        ' ' +
        h +
        'Q' +
        (-w - 4) +
        ' ' +
        (h - 12) +
        ' ' +
        -w +
        ' ' +
        (h - 35) +
        'Z'
      fill(d, silk(-w, 2 * w, c), shade(c, -0.34), 1.8)
      if (puff) quilt(d, -48, 96, 9, h)
      if (!short) {
        line('M-21 132q15 10 32 6M22 149q-15 2 -26 0', '#39212d27', 3)
      }
      rect(-w + 5, h - 15, 2 * w - 10, 20, silk(-w, 2 * w, c), 5)
      line('M' + (-w + 6) + ' ' + (h - 15) + 'h' + (2 * w - 12), shade(c, -0.3), 1.6)
      p.restore()
    })
  }
  function body(end, w = 82, c = col, start = 431) {
    const d =
      'M231 ' +
      start +
      'Q193 437 193 466L' +
      (275 - w) +
      ' ' +
      (end - 8) +
      'Q275 ' +
      (end + 6) +
      ' ' +
      (275 + w) +
      ' ' +
      (end - 8) +
      'L357 466Q357 437 319 ' +
      start +
      'Z'
    fill(d, silk(275 - w, w * 2, c), shade(c, -0.32))
    return d
  }
  function neck(c, under = white, depth = 495) {
    fill('M228 421L275 ' + depth + 'L322 421Z', under)
    line('M228 425L275 ' + depth + 'L322 425', c, 10)
    line('M225 430L275 ' + (depth + 6) + 'L325 430', '#221a252b', 2)
  }
  // 치마와 원피스가 같은 밑단 계산을 쓴다.
  function skirt(y, e, w, c = col, fold = false) {
    const d =
      'M199 ' +
      y +
      'L' +
      (275 - w) +
      ' ' +
      (e - 7) +
      'Q275 ' +
      (e + 7) +
      ' ' +
      (275 + w) +
      ' ' +
      (e - 7) +
      'L351 ' +
      y +
      'Z'
    fill(d, silk(275 - w, 2 * w, c), shade(c, -0.32))
    if (fold) pleat(d, y, e)
    clip(d, () => line('M145 ' + (e - 18) + 'Q275 ' + e + ' 405 ' + (e - 18), '#ffffff35', 2))
    return d
  }
  function top() {
    const inner = n === 2 ? '#b5aa9c' : n === 4 ? '#ece3d7' : col
    sleeves(inner, n === 2 || n === 4 ? 4 : 1)
    if (n === 2 || n === 4) sleeves(col, 7, true)
    let d = body(n === 3 ? 581 : 593, n === 1 ? 81 : 86)
    rib(d, '#ffffff16', n === 4 ? 4 : 6)
    rect(194, n === 3 ? 558 : 569, 162, 21, silk(194, 162, col), 6)
    if (n === 2) {
      rect(220, 424, 111, 27, silk(220, 111, inner), 10)
      fill('M302 436Q325 477 313 511L337 567L310 559Q285 487 291 438Z', silk(292, 46, inner), '#7b7061')
      oval(303, 443, 17, 12, '#aca08f')
    } else if (n === 4) {
      rect(237, 419, 76, 40, silk(237, 76, inner), 11)
      line('M256 444v108', '#61433155')
      buttons(465, 544, 23, white, 256, 3)
    } else {
      neck(col, n === 5 ? '#452731' : white, n === 3 ? 510 : 490)
      if (n === 1) {
        for (let x = 244; x <= 306; x += 9) oval(x, 454 + 5 * Math.cos(x * 0.31), 6, 6, white)
      }
      if (n === 3) {
        rect(237, 419, 76, 36, silk(237, 76, '#e1dac7'), 8)
        mirror(() => line('M202 505l-47 -13M198 520l-47 -13', '#f0e7d9', 8))
      }
      if (n === 5) {
        oval(322, 471, 7, 4, '#766858')
        line('M306 453L314 440', lit)
      }
    }
  }
  function outer() {
    sleeves(col, [0, 10, 7, 1, 7, 11][n])
    let end = [0, 669, 680, 603, 646, 628][n],
      w = [0, 100, 106, 83, 99, 97][n]
    let d = body(end, w)
    if (n === 1) {
      for (let i = 0; i < 82; i++) {
        let t = i / 82
        mirror(() => oval(195 - t * 19 + 2 * Math.cos(i), 448 + t * 208, 4, 6, i % 2 ? dim : col))
      }
      rect(211, 420, 128, 53, silk(211, 128), 13)
      line('M275 447V666', dim, 4)
      mirror(() => line('M194 581l24 39', dim, 4))
    } else if (n === 2) {
      mirror(() => {
        fill('M239 419L191 469L225 472L209 492L275 538Z', silk(191, 79), '#1e1416')
        line('M196 585l39 4', dark, 6)
      })
      line('M266 529V673', dark, 3)
      buttons(539, 650, 32, '#80614e', 270)
    } else if (n === 3) {
      rib(d, '#fff3af26', 6)
      neck(col, '#3b3133', 478)
      mirror(() => fill('M238 417L207 455L232 448L261 474Z', silk(200, 60), dim))
      line('M273 481v114', dark, 3)
      buttons(486, 591, 21, '#ead5a4', 278, 4)
    } else if (n === 4) {
      rect(217, 421, 114, 52, silk(217, 114), 9)
      line('M296 429L283 639', dim, 2)
      rect(186, 536, 178, 25, silk(186, 178), 5)
      fill('M254 550L242 654L262 651L273 555L304 624L318 617L280 540Z', silk(242, 76), dim)
      rect(246, 536, 37, 24, lit, 6)
    } else {
      quilt(d, 157, 235, 459, 641)
      mirror(() => {
        fill('M267 460Q200 468 173 438Q140 408 180 371Q209 364 232 403Z', silk(143, 105), dim)
        line('M197 586l20 -34', dim, 4)
      })
      line('M275 438V622', dim, 5)
      line('M278 440V621', lit, 2)
      rect(269, 453, 12, 20, '#8393a3', 3)
    }
  }
  // 양쪽 바지통을 대칭으로 그린다.
  function pants() {
    if (n === 4) {
      skirt(554, 649, 91)
      fill('M200 554L326 554L302 643L186 638Z', silk(185, 145), dark)
      line('M326 562L304 643', lit, 1.6)
      rect(199, 553, 152, 18, dim)
      return
    }
    const e = n === 2 ? 727 : n === 1 ? 789 : 783
    mirror(() => {
      const x = n === 2 ? 194 : 176
      const d =
        'M201 553H276V625L268 ' +
        (e - 5) +
        'Q229 ' +
        (e + 4) +
        ' ' +
        x +
        ' ' +
        (e - 5) +
        'Q' +
        (x - 8) +
        ' 671 201 553Z'
      fill(d, silk(x, 101), dim)
      clip(d, () => {
        if (n === 3 || n === 5) {
          let z = p.createRadialGradient(224, 638, 1, 224, 638, 55)
          z.addColorStop(0, '#b9d3eb80')
          z.addColorStop(1, '#ced8ec00')
          rect(172, 576, 100, 143, z)
          line('M201 568Q221 588 241 561 M203 565L185 783', '#c7b59eae', 2)
          for (let j = 0; j < 4; j++) line('M201 ' + (581 + j * 8) + 'q28 6 54 -1', '#d3d3cc35', 2.5)
        }
        line('M177 ' + (e - 18) + 'L267 ' + (e - 12), dim, 3)
        if (n === 1) line('M216 575Q207 676 222 780', dim, 3)
      })
    })
    rect(199, 551, 152, 20, silk(199, 152), 5)
    if (n === 1) {
      for (let i = 206; i < 345; i += 9) rect(i, 553, 3, 14, dim, 1)
    } else {
      line('M271 566v45q14 -1 14 -29', dark)
      buttons(561, 561, 20, silver)
    }
  }
  function bottom() {
    const w = [0, 83, 96, 88, 121, 89][n]
    if (n === 2) {
      const d =
        'M199 553L179 ' +
        (hem - 6) +
        'L231 ' +
        (hem - 2) +
        'L240 ' +
        (hem - 60) +
        'L253 ' +
        hem +
        'L371 ' +
        (hem - 5) +
        'L351 553Z'
      fill(d, silk(179, 192), dark)
      line('M240 561v' + (hem - 621), dim)
    } else skirt(553, hem, w, col, n === 4)
    rect(199, 551, 152, 18, silk(199, 152), 4)
    if (n === 2 || n === 3) belt(558, 154)
    if (n === 1) line('M275 568v' + (hem - 578), dim, 1)
    if (n === 5) {
      rect(188, hem - 30, 174, 24, '#ceaea999')
      for (let x = 196; x < 364; x += 15) {
        oval(x, hem - 7, 8, 6, '#dabdb7')
        for (let a = 0; a < 6; a++)
          oval(x + 4 * Math.sin(a * 1.05), hem - 17 + 4 * Math.cos(a * 1.05), 2.2, 2.2, '#ffe9e4')
      }
    }
  }
  // 겉옷이 있으면 원피스 하단만 그린다.
  function gown() {
    const sleeve = n === 4 ? '#1a1920' : col
    if (partial !== 'skirt') sleeves(sleeve, n === 3 ? 8 : 2, n === 5)
    if (partial !== 'bodice') {
      const w = [0, 121, 118, 81, 93, 80][n]
      const d = skirt(541, hem, w, col, n === 2)
      if (n === 4) fill('M306 ' + (hem - 2) + 'l4 -53l11 52Z', dark)
      if (n === 3 || n === 5) rib(d)
    }
    if (partial === 'skirt') return
    const d = body(n === 3 ? 573 : 558, n === 3 ? 87 : 77)
    if (n === 1) {
      buttons(460, 528, 23, '#bfa892', 275, 5)
      line('M199 543H351', dim, 3)
    }
    if (n === 2) {
      neck(col, '#c49982', 467)
      bow(275, 455, '#171723')
    }
    if (n === 3) {
      line('M204 438Q307 431 343 462', lit, 17)
      rib(d, '#e7e6ed24')
    }
    if (n === 4) {
      fill('M199 432H351V482Q310 458 275 489Q243 459 199 481Z', sleeve)
      mirror(() => line('M219 430L227 479', col, 12))
      rect(200, 537, 150, 16, dim, 5)
    }
    if (n === 5) {
      rib(d)
      rect(237, 417, 76, 33, silk(237, 76), 6)
      belt(542)
    }
  }
  function boots() {
    const y = [0, 661, 705, 702, 655, 697][n]
    mirror(() => {
      const wide = n === 1 || n === 4 ? 36 : 41
      const d =
        'M' +
        (232 - wide) +
        ' ' +
        y +
        'Q229 ' +
        (y + 12) +
        ' ' +
        (232 + wide) +
        ' ' +
        y +
        'L263 774Q273 799 266 812Q229 825 188 813Q178 789 199 774Z'
      fill(d, silk(191, 79), dark, 3)
      clip(d, () => {
        line('M198 ' + (y + 9) + 'L202 777', lit, 1.7)
        if (n === 1 || n === 4) line('M213 ' + (y + 15) + 'L216 750', '#fff6ee2b', 4)
        if (n === 3) {
          rect(185, y, 94, 28, silk(186, 90, '#87604f'))
          line('M194 740Q202 785 266 785', dim, 3)
        }
        if (n === 2 || n === 5)
          for (let i = 0; i < 3; i++)
            line('M189 ' + (730 + 13 * i) + 'Q231 ' + (742 + 12 * i) + ' 265 ' + (724 + 16 * i), dim, 5)
        if (n === 2) {
          rect(191, 755, 77, 12, dark)
          rect(212, 753, 25, 16, silver, 4)
          rect(215, 756, 19, 10, dark, 3)
          fill('M188 704L207 745L270 714L270 696Z', silk(191, 69), dark)
        }
        oval(226, 796, 43, 23, silk(185, 84))
        line('M200 792q27 -18 54 -4', '#fff4d32b', 3.7)
        if (n === 3) line('M191 799Q231 814 270 799', '#a7826b', 4)
      })
      rect(186, 804, 83, 14, n === 3 ? '#53382c' : shade(col, -0.53), 6)
      if (n === 3) for (let i = 193; i < 268; i += 9) rect(i, 811, 3, 7, '#28170e', 1)
    })
  }
  function bag() {
    const x = n === 1 ? 341 : 351,
      y = n === 1 ? 520 : 540
    p.save()
    p.translate(x, y)
    const edge = n === 5 ? '#201c20' : shade(col, -0.55)
    const strap =
      n === 2
        ? 'M7 19Q-7 -89 43 -87Q93 -84 85 20M17 18Q-4 -74 43 -73Q88 -76 75 18'
        : 'M5 14Q-5 -98 44 -88Q82 -82 85 18'
    line(strap, edge, n === 1 ? 11 : 7)
    line(strap, lit, 2)
    const d =
      n === 1
        ? 'M-6 -1L95 -1L104 112Q45 122 -15 110Z'
        : n === 4
          ? 'M-1 -6Q36 15 92 2L99 58Q41 82 -9 64Z'
          : 'M3 3Q40 -6 87 4Q98 10 95 57Q94 71 79 73H9Q-5 73 -6 57Q-9 10 3 3Z'
    fill(d, silk(-6, 107), edge, 2)
    if (n === 1) {
      clip(d, () => {
        for (let i = 0; i < 18; i++)
          rect(-16, i * 7, 136, 5, ['#e2dad0', '#9c3841', '#8499be', '#c2b9ab'][i % 4])
        rect(8, -4, 12, 130, '#222e4b')
        rect(70, -4, 12, 130, '#222e4b')
        rect(24, 45, 40, 48, silk(24, 40), 4)
        for (let i = 26; i < 64; i += 6) rect(i, 47, 2, 44, '#d3c9bf')
      })
    } else if (n === 2) {
      line('M-1 51V23Q0 6 14 6H84', edge, 4)
      line('M-1 38V22Q0 6 14 6H56', silver, 1)
      for (let i of [12, 75]) {
        oval(i, 19, 6, 6, metal(i - 6, 12, silver))
        rect(i - 3, -8, 6, 28, edge, 3)
      }
    } else if (n === 3 || n === 4) {
      fill('M0 3Q43 -3 90 3Q83 44 46 43Q6 44 0 3Z', silk(0, 90), dim, 3)
      oval(46, 33, n === 4 ? 9 : 6, 4, metal(38, 16))
    } else {
      for (let j = 0; j < 1900; j++) {
        let x = (Math.sin(j * 73.17) + 1) * 51 - 7,
          y = (Math.sin(j * 13.13) + 1) * 36
        if ((x - 45) ** 2 / 2800 + (y - 36) ** 2 / 1780 < 1.36)
          line('M' + x + ' ' + y + 'l' + 4 * Math.sin(j) + ' 8', j % 2 ? '#d3c6b030' : '#27191546', 1.8)
      }
    }
    p.restore()
  }
  function jewelry() {
    if (n === 1) {
      line('M225 427Q248 485 275 503Q302 485 325 427', '#5d3c2880', 5)
      line('M225 427Q248 485 275 503Q302 485 325 427', metal(226, 93), 3.4)
      fill('M275 504C263 489 249 510 275 525C301 510 287 489 275 504Z', metal(263, 25), '#865e2c')
      oval(269, 504, 3, 2, white)
    } else
      mirror(() => {
        oval(113, 366, 6, 6, silver)
        for (let x of [108, 118]) {
          oval(x, 378, 8, 13, metal(x - 8, 16, silver))
          line('M' + (x - 3) + ' 371l-1 10', white, 2)
        }
      })
  }
  // 원단은 사진에서 가져오고 팔과 밑단은 캐릭터에 맞춘다.
  function fromPhoto() {
    const sw = fabric.width,
      sh = fabric.height
    function fabricPanel(path, start, end, pad, x, y, width, height) {
      clip(path, () => {
        p.globalAlpha = 0.83
        p.imageSmoothingQuality = 'high'
        p.drawImage(
          fabric,
          sw * pad,
          sh * start,
          sw * (1 - pad * 2),
          sh * (end - start),
          x,
          y,
          width,
          height,
        )
        p.globalAlpha = 0.25
        rect(x, y, width, height, silk(x, width))
      })
    }
    if (cat === 'skirt' || cat === 'dress') {
      const start = cat === 'skirt' ? 552 : 541
      const d = skirt(start, hem, 99)
      fabricPanel(d, cat === 'skirt' ? 0 : 0.42, 1, 0.045, 175, start, 200, hem - start)
      if (cat === 'skirt') {
        rect(199, start, 152, 8, dim, 3)
        return
      }
      if (partial === 'skirt') return
    }
    if (item.sleeve !== 'none') sleeves(col, cat === 'outer' ? 5 : 1, item.sleeve === 'short')
    const end = cat === 'dress' ? 555 : cat === 'outer' ? 608 : 584
    const d = body(end, cat === 'outer' ? 92 : 80)
    fabricPanel(
      d,
      0,
      cat === 'dress' ? 0.43 : 1,
      item.sleeve === 'none' ? 0.03 : 0.18,
      182,
      428,
      186,
      end - 424,
    )
    line('M231 431Q275 447 319 431', dim, 3)
  }
  const openFront=item.id==='photo-outer-3'||item.id==='photo-top-5'
  if(openFront){
    const depth=item.id==='photo-outer-3'?477:490
    // Retain all collar surfaces. Only the garment's true front opening has no fabric.
    // This is an explicit open-front outline, not a cut based on head position.
    p.save();p.beginPath();p.rect(0,0,550,875)
    p.moveTo(228,417);p.lineTo(322,417);p.lineTo(275,depth);p.closePath();p.clip('evenodd')
  }
  if (fabric) fromPhoto()
  else ({ top, outer, bottom: pants, skirt: bottom, dress: gown, shoes: boots, bag, jewelry })[cat]()
  if(openFront)p.restore()
  if (relief[item.id]) {
    const tile = atob(relief[item.id]),
      amount = cat === 'outer' && n === 1 ? 1.45 : cat === 'bag' && n === 5 ? 1.65 : 0.52
    const box = p.getImageData(94, 400, 394, 438),
      px = box.data
    const axis = (i) => (i & 32 ? 31 - (i & 31) : i & 31)
    for (let j = 0; j < px.length; j += 4)
      if (px[j + 3]) {
        const i = j / 4,
          delta =
            (tile.charCodeAt(
              axis((i % 394) + Math.round(4 * Math.sin(i / 5411))) +
                32 * axis(~~(i / 394) + Math.round(3 * Math.sin((i % 394) / 14))),
            ) -
              128) *
            amount
        px[j] += delta
        px[j + 1] += delta
        px[j + 2] += delta
      }
    p.putImageData(box, 94, 400)
  }
  if (cache.size >= 54) cache.delete(cache.keys().next().value)
  const [x, y, w, h] = {
    top: [107, 372, 336, 270],
    outer: [96, 315, 358, 387],
    bottom: [135, 524, 280, 302],
    skirt: [126, 526, 298, 302],
    dress: [104, 373, 342, 455],
    shoes: [141, 563, 268, 298],
    bag: [292, 401, 194, 291],
    jewelry: [88, 343, 374, 196],
  }[cat]
  const layer = surface(w, h)
  layer.getContext('2d').drawImage(canvas, x, y, w, h, 0, 0, w, h)
  layer.left = x
  layer.top = y
  canvas.width = 1
  cache.set(key, layer)
  return layer
}
