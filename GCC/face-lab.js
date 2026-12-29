import { loadStudio, drawFaceStudy } from './studio120.js?v=46-neck-layer'
import { loadCatalog, sample } from './catalog.js?v=photo38'
import { paintFace, models, moods } from './face-models.js?v=1'
const $ = (id) => document.getElementById(id)
const modal = document.querySelector('dialog')
const number = (i) => String(i + 1).padStart(2, '0')
let current = 0,
  full = false,
  selected = 0,
  expression = 0,
  zoomed = false
const create = (type) => document.createElement(type)
function button(label, onClick) {
  const button = create('button')
  button.textContent = label
  button.onclick = onClick
  return button
}
function mark(group, index) {
  Array.from($(group).children).forEach((b, i) => b.setAttribute('aria-pressed', i === index))
}
// 고정된 착장을 카탈로그에서 읽는다. 비교실은 프로필 저장소를 열지 않는다.
const look = {}
const appearance = { hair: { model: 26, color: '#462a26' }, face: { color: '#ffc5a8' } }
// 고정된 옷과 머리는 한 번만 그리고 표정마다 같은 작업 캔버스를 재사용한다.
const base = create('canvas')
const frame = create('canvas')
let ready = false
function render(i, j) {
  if (!ready) {
    drawFaceStudy(base, look, appearance, () => {})
    frame.width = base.width
    frame.height = base.height
    ready = true
  }
  const p = frame.getContext('2d')
  p.clearRect(0, 0, frame.width, frame.height)
  p.drawImage(base, 0, 0)
  paintFace(p, i, j)
  return frame
}
// 확대와 전신은 같은 캔버스에서 표시 범위만 바꾼다.
function picture(i, j, whole = false, small = false) {
  const c = create('canvas')
  const w = whole ? 690 : 520,
    h = whole ? 875 : 495
  c.width = small ? 260 : w
  c.height = small ? 248 : h
  c.getContext('2d').drawImage(render(i, j), (550 - w) / 2, whole ? 0 : 5, w, h, 0, 0, c.width, c.height)
  c.setAttribute('aria-hidden', 'true')
  return c
}
function thumbnail(i, j, fn, label = false) {
  const b = button('', fn)
  b.setAttribute('aria-label', models[i][0] + ' ' + moods[j])
  b.style.setProperty('--bg', models[i][2])
  b.append(picture(i, j, false, true))
  if (label) {
    const s = create('span')
    s.textContent = moods[j]
    b.append(s)
  }
  return b
}
function compare() {
  mark('scale', Number(full))
  mark('moods', current)
  $('cards').replaceChildren(
    ...models.map(([name, info, color], i) => {
      const card = button('', () => show(i, current, full))
      card.className = 'card'
      card.style.setProperty('--bg', color)
      card.innerHTML =
        '<span class="art"><span class="count">' +
        number(i) +
        '</span><span class="expand" aria-hidden="true">↗</span></span><span><strong>' +
        name +
        '</strong><small>' +
        info +
        '</small></span>'
      card.firstChild.append(picture(i, current, full))
      card.setAttribute('aria-label', name + ' ' + moods[current] + ' 확대')
      return card
    }),
  )
}
function show(i, j, body) {
  selected = (i + models.length) % models.length
  expression = j
  zoomed = body
  const [name, , color] = models[selected]
  $('title').textContent = number(selected) + '  ' + name + ' · ' + moods[j]
  $('focus').style.setProperty('--bg', color)
  $('focus').replaceChildren(picture(selected, j, body))
  $('zoom').textContent = body ? '얼굴 확대' : '전신 보기'
  if (!modal.open) modal.showModal()
  if ($('choices').dataset.index !== String(selected)) {
    $('choices').dataset.index = selected
    $('choices').replaceChildren(
      ...moods.map((_, k) => thumbnail(selected, k, () => show(selected, k, zoomed), true)),
    )
  }
  mark('choices', j)
  history.replaceState(null, '', '#' + [selected + 1, j + 1, +body].join('-'))
}
// 별도 이미지 파일 없이 현재 렌더링 결과로 비교표를 내보낸다.
function sheet() {
  const c = create('canvas')
  c.width = 1600
  c.height = 1120
  const p = c.getContext('2d')
  p.fillStyle = '#fff'
  p.fillRect(0, 0, c.width, c.height)
  function text(str, x, y, size, bold = false, col = '#242036', align = 'center') {
    p.textAlign = align
    p.font = (bold ? '700 ' : '400 ') + size + 'px "Noto Sans CJK KR", sans-serif'
    p.fillStyle = col
    p.fillText(str, x, y)
  }
  text('PIXEL DAY    /    FACE LAB', 40, 67, 29, true, '#694bd3', 'left')
  text('얼굴 5종   ×   표정 5종', 1560, 67, 25, true, '#5a536e', 'right')
  const second = [4, 1, 3, 2, 1]
  models.forEach(([name, info, color], i) => {
    const x = 40 + i * 308
    const k = current === second[i] ? (current + 1) % 5 : second[i]
    function panel(y, h) {
      p.beginPath()
      p.roundRect(x, y, 288, h, 27)
      p.fillStyle = color
      p.fill()
      p.save()
      p.clip()
    }
    panel(108, 325)
    p.drawImage(render(i, current), x - 25, 105, 338, 538)
    p.restore()
    text(number(i) + '   ' + name, x + 144, 485, 32, true)
    text(info, x + 144, 526, 22, false, '#686278')
    panel(568, 498)
    p.drawImage(render(i, k), x + 3, 560, 282, 449)
    p.restore()
    text(moods[k], x + 144, 1035, 25, true)
  })
  text(
    '위  ·  ' + moods[current] + ' 표정      /      아래  ·  다른 표정으로 본 전신',
    800,
    1103,
    19,
    false,
    '#706980',
  )
  c.toBlob((blob) => {
    const a = create('a')
    a.download = 'PIXEL-DAY-FaceLab.png'
    a.href = URL.createObjectURL(blob)
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  })
}
async function start() {
  await Promise.all([loadStudio(), loadCatalog()])
  for (const id of ['top-1', 'bottom-4', 'shoes-2', 'jewelry-1']) {
    const item = sample('photo-' + id)
    look[item.cat] = item
  }
  $('scale').append(
    ...['얼굴 확대', '전신 보기'].map((t, i) =>
      button(t, () => {
        full = !!i
        compare()
      }),
    ),
  )
  $('moods').append(
    ...moods.map((t, j) =>
      button(t, () => {
        current = j
        compare()
      }),
    ),
  )
  compare()
  $('hint').hidden = true
  $('close').onclick = () => modal.close()
  modal.onclose = () => history.replaceState(null, '', location.pathname + location.search)
  $('focus').onclick = $('zoom').onclick = () => show(selected, expression, !zoomed)
  $('prev').onclick = () => show(selected - 1, expression, zoomed)
  $('next').onclick = () => show(selected + 1, expression, zoomed)
  modal.onkeydown = (e) => {
    if (e.key === 'ArrowLeft') $('prev').click()
    if (e.key === 'ArrowRight') $('next').click()
  }
  $('save').disabled = false
  $('save').onclick = sheet
  const match = location.hash.match(/^#([1-5])-([1-5])-([01])$/)
  if (match) show(+match[1] - 1, +match[2] - 1, match[3] === '1')
  for (const [j, name] of moods.entries()) {
    await new Promise(requestAnimationFrame)
    const row = create('div')
    row.className = 'expression'
    row.innerHTML = '<strong>' + name + '</strong><div class="strip"></div>'
    row.lastChild.append(...models.map((_, i) => thumbnail(i, j, () => show(i, j, false))))
    $('expressions').append(row)
  }
}
start().catch((e) => {
  console.error(e)
  if ($('hint')) {
    $('hint').hidden = false
    $('hint').textContent = '캐릭터를 불러오지 못했어요. 새로고침해 주세요.'
  }
})
