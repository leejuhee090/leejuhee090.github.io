import { paint, modes, ready } from './art.js'
import { looks, lengths } from './shapes.js'
const $ = (id) => document.getElementById(id)
const modal = document.querySelector('dialog')
const bg = ['#ffe3da', '#ffecc6', '#e0f4ea', '#dfefff', '#efe4fb']
const palette = ['#241e26', '#492722', '#71392b', '#ad5737', '#dbac70', '#a44760', '#797394', '#adb3bd']
const colors = ['블랙', '다크 초코', '밤색', '구리색', '허니 블론드', '체리', '라벤더', '실버']
const number = (i) => String(i + 1).padStart(2, '0')
const opt = { mode: 0, dot: false, color: palette[2], full: false }
let pick = 7,
  group = 0,
  zoom = true
const all = looks.map((_, i) => i)
const visible = () => all.filter((i) => group === 0 || Math.floor(i / 5) === group - 1)
function picture(id, options = opt, width = 420) {
  const canvas = document.createElement('canvas')
  paint(canvas, id, options, width)
  canvas.setAttribute('aria-hidden', 'true')
  return canvas
}
function buttons(id, titles, fn) {
  $(id).replaceChildren(
    ...titles.map((title, i) => {
      const b = document.createElement('button')
      b.textContent = title
      b.onclick = () => fn(i)
      return b
    }),
  )
}
function mark(id, i) {
  Array.from($(id).querySelectorAll('button')).forEach((b, j) => b.setAttribute('aria-pressed', j === i))
}
function methods() {
  $('tip').textContent = number(pick) + ' ' + looks[pick][0] + ' · 그림체를 고르면 아래 머리도 함께 바뀝니다.'
  buttons('methods', modes, useMode)
  Array.from($('methods').children).forEach((b, i) => {
    b.style.setProperty('--bg', bg[i])
    b.prepend(picture(pick, { ...opt, mode: i, full: false }, 320))
  })
  mark('methods', opt.mode)
}
function refresh() {
  methods()
  mark('face', +!opt.dot)
  mark('filter', group)
  mark('size', +opt.full)
  mark('colors', palette.indexOf(opt.color))
  $('custom').classList.toggle('active', !palette.includes(opt.color))
  const ids = visible()
  $('count').textContent = ids.length
  $('catalog').replaceChildren(
    ...ids.map((id) => {
      const b = document.createElement('button')
      b.className = 'card'
      b.dataset.id = id
      b.setAttribute('aria-current', id === pick)
      b.style.setProperty('--bg', bg[id % 5])
      b.innerHTML =
        '<span class="photo"></span><span class="caption"><b>' +
        number(id) +
        '</b>' +
        looks[id][0] +
        '</span>'
      b.firstChild.append(picture(id))
      b.onclick = () => {
        pick = id
        zoom = opt.full
        detail()
      }
      return b
    }),
  )
}
function useMode(mode) {
  opt.mode = mode
  if (modal.open) detail()
  else refresh()
}
// 주소에는 시안 번호와 보이는 설정만 남긴다.
function detail() {
  $('name').textContent = number(pick) + '  ' + looks[pick][0] + ' · ' + lengths[Math.floor(pick / 5)]
  $('detail').style.setProperty('--bg', bg[pick % 5])
  $('detail').replaceChildren(picture(pick, { ...opt, full: zoom }, 550))
  mark('modalModes', opt.mode)
  $('toggle').textContent = zoom ? '얼굴 확대' : '전신 보기'
  if (!modal.open) modal.showModal()
  history.replaceState(
    null,
    '',
    '#' + [pick + 1, opt.mode + 1, +opt.dot, +zoom, opt.color.slice(1)].join('-'),
  )
}
function move(step) {
  const ids = visible()
  pick = ids[(ids.indexOf(pick) + step + ids.length) % ids.length]
  detail()
}
// 다운로드도 화면과 같은 모듈을 쓴다. 같은 기장끼리 한 줄에 배치한다.
function poster(compare = false) {
  const c = document.createElement('canvas')
  c.width = 1500
  c.height = compare ? 1770 : 2010
  const p = c.getContext('2d')
  p.fillStyle = '#fffcfa'
  p.fillRect(0, 0, c.width, c.height)
  function label(t, x, y, size, col = '#352735', align = 'center') {
    p.fillStyle = col
    p.textAlign = align
    p.font = 'bold ' + size + 'px "Noto Sans CJK KR",sans-serif'
    p.fillText(t, x, y)
  }
  label('PIXEL DAY    /    HAIR SALON', 36, 67, 29, '#a3315a', 'left')
  label(
    compare
      ? '그림체 5종    ·    점눈'
      : '헤어스타일 25종    ·    ' + modes[opt.mode] + '    ·    ' + (opt.dot ? '점눈' : '마을 친구'),
    1464,
    67,
    27,
    '#392735',
    'right',
  )
  for (let j = 0; j < 25; j++) {
    const row = Math.floor(j / 5),
      col = j % 5
    const id = compare ? [3, 7, 13, 18, 24][row] : j
    const x = 34 + col * 289,
      y = 110 + row * (compare ? 329 : 377)
    p.beginPath()
    p.roundRect(x, y, 276, compare ? 309 : 358, 22)
    p.fillStyle = bg[col]
    p.fill()
    p.save()
    p.clip()
    const src = picture(
      id,
      { ...opt, full: !compare, dot: compare || opt.dot, mode: compare ? col : opt.mode },
      540,
    )
    if (compare) p.drawImage(src, x + 2, y - 3, 272, 272)
    else p.drawImage(src, x + 33, y - 2, 210, 334)
    p.restore()
    label(
      compare ? number(id) + '   ' + modes[col] : number(id) + '   ' + looks[id][0],
      x + 138,
      y + (compare ? 292 : 338),
      22,
    )
  }
  c.toBlob((blob) => {
    const a = document.createElement('a')
    a.download = compare ? 'PIXEL-DAY-Hair-Art.png' : 'PIXEL-DAY-Hair-25.png'
    a.href = URL.createObjectURL(blob)
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  })
}
async function start() {
  await ready
  buttons('size', ['얼굴 확대', '전신 보기'], (i) => {
    opt.full = !!i
    refresh()
  })
  buttons('filter', ['전체', ...lengths], (i) => {
    group = i
    if (!visible().includes(pick)) pick = visible()[0]
    refresh()
  })
  buttons('face', ['점눈 •^•', '마을 친구'], (i) => {
    opt.dot = !i
    refresh()
  })
  buttons('modalModes', modes, useMode)
  buttons('colors', colors, (i) => {
    opt.color = palette[i]
    input.value = opt.color
    refresh()
  })
  Array.from($('colors').children).forEach((b, i) => {
    b.textContent = ''
    b.setAttribute('aria-label', colors[i])
    b.style.setProperty('--color', palette[i])
  })
  const custom = document.createElement('label')
  custom.className = 'custom'
  custom.id = 'custom'
  const input = document.createElement('input')
  input.type = 'color'
  input.value = opt.color
  input.setAttribute('aria-label', '직접 고르기')
  input.onchange = () => {
    opt.color = input.value
    refresh()
  }
  custom.append(input)
  $('colors').append(custom)
  $('download').disabled = false
  document.getElementById('saveArt').onclick = () => poster(true)
  $('download').onclick = () => poster()
  $('close').onclick = () => modal.close()
  $('toggle').onclick = $('detail').onclick = () => {
    zoom = !zoom
    detail()
  }
  $('prev').onclick = () => move(-1)
  $('next').onclick = () => move(1)
  modal.onkeydown = (e) => {
    if (e.key === 'ArrowLeft') move(-1)
    if (e.key === 'ArrowRight') move(1)
  }
  modal.onclose = () => {
    const top = $('catalog').querySelector('button:focus')?.getBoundingClientRect().top
    history.replaceState(null, '', location.pathname)
    refresh()
    if (top != null) $('catalog').querySelector('[aria-current=true]')?.focus({ preventScroll: true })
  }
  $('loading').hidden = true
  const link = location.hash.match(/^#([1-9]|1[0-9]|2[0-5])-([1-5])-([01])-([01])-([a-f0-9]{6})$/i)
  if (link) {
    pick = Number(link[1]) - 1
    opt.mode = Number(link[2]) - 1
    opt.dot = link[3] === '1'
    zoom = link[4] === '1'
    opt.color = input.value = '#' + link[5]
  }
  refresh()
  if (link) detail()
}
start().catch((e) => {
  console.error(e)
  $('loading').hidden = false
  $('loading').textContent = '머리를 그리지 못했어요. 새로고침해 주세요.'
})
