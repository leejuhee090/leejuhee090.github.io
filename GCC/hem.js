import { sample } from './catalog.js?v=photo38'
import { hip, knee, hemY, sampleLength } from './fitted-garments.js?v=photo38'
import { drawScene } from './studio120.js?v=46-neck-layer'
export const adjustable = (cat) => cat === 'skirt' || cat === 'dress'
const label = ['골반', '무릎', '밑단'],
  colors = ['#077456', '#2a52ab', '#b93044']
export const describe = (n) =>
  n === 100
    ? '무릎선'
    : n === 0
      ? '골반선'
      : '무릎 ' + (n < 100 ? '위' : '아래') + ' ' + Math.abs(n - 100) + '%'
// 새 옷 등록과 기존 옷 수정이 공유하는 기장 편집기다.
export function lengthControl(host, read) {
  host.innerHTML = `<div class="hemHeader"><b>밑단 위치</b><output></output></div>
 <div class="hemGrid"><canvas width="340" height="365" class="hemLook" aria-label="내 캐릭터 기장 미리보기"></canvas>
 <div><div class="hemSteps"></div><p class="hint">골반 0% · 무릎 100%<br>무릎 아래는 100%보다 크게 조절하세요.</p></div></div>
 <input type="range" min="0" max="250" step="1" aria-label="골반에서 밑단까지 기장 비율">
 <div class="hemScale"><span>골반</span><span>무릎</span><span>발목 아래</span></div>
 <details><summary>착용 사진에서 비율 재기</summary><p class="hint">서 있는 사진에서 같은 쪽 다리의 골반과 무릎, 옷의 밑단을 차례대로 눌러 주세요. 사진에 다리가 안 보이면 슬라이더로 맞추세요.</p>
 <div class="hemSteps mark"></div><p role="status" class="hemHint"></p>
 <canvas class="hemPhoto" tabindex="0" aria-label="사진에서 지점을 선택하세요. 방향키로 이동 후 Enter로 지정"></canvas>
 <button class="chip resetMarks" type="button">세 지점 다시 선택</button></details>`
  const q = (s) => host.querySelector(s),
    slider = q('input'),
    canvas = q('.hemPhoto'),
    preview = q('.hemLook')
  let item,
    photo,
    marks = [],
    active = 0,
    frame,
    cursor = 0.5
  const preset = q('.hemSteps'),
    step = q('.mark')
  function btn(text, fn) {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'chip'
    b.textContent = text
    b.onclick = fn
    return b
  }
  const values = [48, 80, 100, 150, 212]
  ;['미니', '무릎 위', '무릎선', '종아리', '발목'].forEach((s, i) =>
    preset.append(btn(s, () => set(values[i]))),
  )
  label.forEach((s, i) =>
    step.append(
      btn(i + 1 + ' ' + s, () => {
        active = i
        markDraw()
      }),
    ),
  )
  // 골반과 무릎은 고정하고 밑단만 움직인다.
  function draw() {
    if (host.hidden || !item) return
    const pct = +slider.value
    const look = item.cat === 'skirt' ? { top: sample('photo-top-1') } : {}
    look[item.cat] = { ...item, hemPct: pct }
    const c = document.createElement('canvas')
    drawScene(c, look, null, read())
    const d = preview.getContext('2d')
    d.clearRect(0, 0, 340, 365)
    d.drawImage(c, 122, 0, 371, 555, 0, 0, 244, 365)
    d.font = 'bold 16px sans-serif'
    d.textBaseline = 'middle'
    for (const [i, y] of [hip, knee, hemY(pct)].entries()) {
      const u = Math.round((y * 365) / 895)
      d.strokeStyle = colors[i]
      d.fillStyle = colors[i]
      d.lineWidth = i === 2 ? 2.6 : 1.6
      d.setLineDash(i === 2 ? [] : [5, 4])
      d.beginPath()
      d.moveTo(i === 2 ? 48 : 159, u)
      d.lineTo(250, u)
      d.stroke()
      d.fillText(label[i], i === 2 ? 6 : 259, u)
    }
  }
  // 슬라이더와 빠른 선택 버튼 값을 맞춘다.
  function set(n) {
    slider.value = String(n)
    const pct = +slider.value
    q('output').textContent = pct + '% · ' + describe(pct)
    slider.setAttribute('aria-valuetext', q('output').textContent)
    ;[...preset.children].forEach((b, i) => b.setAttribute('aria-pressed', values[i] === pct))
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(draw)
  }
  slider.oninput = () => set(+slider.value)
  // 원본 사진 위에 세 기준점을 표시한다.
  function markDraw(note) {
    if (!photo) return
    const w = canvas.width,
      h = canvas.height,
      d = canvas.getContext('2d'),
      scale = w / 320
    d.drawImage(photo, 0, 0, w, h)
    ;[...step.children].forEach((b, i) => {
      b.setAttribute('aria-pressed', active === i)
      b.textContent = (marks[i] != null ? '✓ ' : i + 1 + ' ') + label[i]
    })
    d.font = 'bold ' + 13 * scale + 'px sans-serif'
    for (let i = 0; i < 3; i++)
      if (marks[i] != null) {
        const y = marks[i] * h
        d.fillStyle = colors[i]
        d.fillRect(0, y - scale, w, 2 * scale)
        const x = i === 2 ? w - 49 * scale : 0
        d.fillRect(x, y - 11 * scale, 49 * scale, 22 * scale)
        d.fillStyle = '#fff'
        d.fillText(label[i], x + 10 * scale, y + 5 * scale)
      }
    q('.hemHint').textContent =
      note ||
      (active < 3
        ? label[active] + ' 높이를 사진에서 눌러 주세요.'
        : '원하는 지점 버튼을 눌러 다시 지정할 수 있어요.')
  }
  // 골반 0%, 무릎 100% 기준으로 밑단 위치를 계산한다.
  function place(y) {
    if (active >= 3) return
    const a = marks.slice()
    a[active] = Math.max(0, Math.min(1, y))
    const [h, k, e] = a
    if (h != null && k != null && k - h < 0.035) {
      markDraw('무릎을 골반보다 아래에 지정해 주세요.')
      return
    }
    if (h != null && e != null && e < h) {
      markDraw('밑단을 골반보다 아래에 지정해 주세요.')
      return
    }
    marks = a
    active = [0, 1, 2].find((i) => a[i] == null) ?? 3
    if (active === 3) {
      const ratio = Math.round((100 * (e - h)) / (k - h))
      set(Math.min(250, ratio))
      markDraw(
        '계산한 기장 ' +
          ratio +
          '%' +
          (ratio > 250 ? ' · 최대 250%로 표시합니다.' : ' · 슬라이더로 미세 조정할 수 있어요.'),
      )
    } else markDraw()
  }
  canvas.onclick = (e) => {
    let r = canvas.getBoundingClientRect()
    place((e.clientY - r.top) / r.height)
  }
  canvas.onkeydown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      place(cursor)
      return
    }
    if (!['ArrowUp', 'ArrowDown'].includes(e.key)) return
    e.preventDefault()
    cursor = Math.max(0, Math.min(1, cursor + (e.key === 'ArrowUp' ? -0.01 : 0.01)))
    markDraw()
    const d = canvas.getContext('2d')
    d.fillStyle = '#ffdc50'
    d.fillRect(0, cursor * canvas.height, canvas.width, 3)
  }
  q('.resetMarks').onclick = () => {
    marks = []
    active = 0
    markDraw()
  }
  return {
    show(next, img, clear = true) {
      if (!next || !adjustable(next.cat)) {
        host.hidden = true
        item = photo = null
        marks = []
        canvas.width = 1
        return
      }
      const reset = clear || !item || photo !== img || item.cat !== next.cat
      item = next
      photo = img
      host.hidden = false
      q('details').hidden = !photo
      if (reset) {
        marks = []
        active = 0
        cursor = 0.5
        q('details').open = false
        if (photo) {
          canvas.width = photo.width
          canvas.height = photo.height
          markDraw()
        }
      }
      set(reset ? sampleLength(item) : +slider.value)
    },
    value: () => +slider.value,
  }
}
