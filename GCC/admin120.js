import {rearPlan} from './rear-garment.js?v=rear1'
import { loadCatalog, purchase } from './catalog.js?v=photo38'
import { dailyLooks } from './outfits.js?v=photo38'
import { example } from './weather.js?v=photo38'
import { categories, drawThumb } from './art.js?v=photo38'
import { lengths, finishes, tones, hairColors } from './onboarding.js?v=photo38'

import { styles, types, moods, drawScene, loadStudio } from './studio120.js?v=type2-room31'
await loadStudio()
const byId = (id) => document.getElementById(id)
import { readAppearance } from './storage.js?v=photo38'
const key =
  new URLSearchParams(location.search).get('profile') === 'test'
    ? 'pixelday.test.wardrobe.v1'
    : 'pixelday.web.v1'

let defaultFace, defaultHair
function defaults(profile) {
  defaultFace = profile?.appearance?.face || { model: 10, color: '#fbc59f' }
  defaultHair = profile?.appearance?.hair || { model: 12, color: '#583932' }
}
defaults(await readAppearance(key))
const garments = await loadCatalog()
const defaultLook = dailyLooks(garments, example('mild')).look
function options(id, entries) {
  byId(id).replaceChildren(...entries.map(([value, label]) => new Option(label, value)))
}
// 단품과 착용 미리보기의 공통 카드다.
function sample(title, detail, draw, thumbnail = false) {
  const card = document.createElement('figure')
  card.className = thumbnail ? 'sample sample--thumbnail' : 'sample'
  const pic = document.createElement('canvas')
  pic.setAttribute('aria-hidden', 'true')
  draw(pic)
  const caption = document.createElement('figcaption')
  const heading = document.createElement('strong')
  const secondary = document.createElement('small')
  heading.textContent = title
  secondary.textContent = detail
  caption.append(heading, secondary)
  card.append(pic, caption)
  return card
}
// 선택한 기장과 색으로 헤어 목록을 만든다.
function renderHair() {
  const length = byId('lengthFilter').value
  const color = byId('hairColorFilter').value
  const cards = []
  Object.keys(lengths).forEach((shape, i) => {
    if (length && shape !== length) return
    styles.forEach((name, j) => {
      const model = i * 12 + j
      cards.push(
        sample(
          'H' + String(model + 1).padStart(2, '0') + ' ' + name,
          lengths[shape] + ' · ' + (hairColors[color] || color),
          (c) =>
            drawScene(c, defaultLook, null, {
              face: defaultFace,
              hair: {
                ...defaultHair,
                model,
                color,
                ombre: color === defaultHair.color && defaultHair.ombre,
              },
            }),
        ),
      )
    })
  })
  byId('hairCards').replaceChildren(...cards)
}
options('lengthFilter', [['', '모든 길이'], ...Object.entries(lengths)])
// 외형 변경 시 헤어와 얼굴과 피부색을 함께 갱신한다.
function renderProfile() {
  options('hairColorFilter', [
    [defaultHair.color || '#583932', '내 머리색'],
    ...Object.entries(hairColors).filter(([v]) => v !== defaultHair.color),
  ])
  byId('hairColorFilter').value = defaultHair.color || '#583932'
  byId('faceCards').replaceChildren()

  renderHair()
  for (let model = 0; model < 60; model++) {
    byId('faceCards').append(
      sample(
        'F' + String(model + 1).padStart(2, '0') + ' ' + types[Math.floor(model / 10)],
        moods[model % 10],
        (c) => drawScene(c, defaultLook, null, { face: { ...defaultFace, model }, hair: defaultHair }),
      ),
    )
  }
  byId('skinCards').replaceChildren(
    ...tones.map((color, index) =>
      sample('피부색 ' + (index + 1), color.toUpperCase(), (canvas) =>
        drawScene(canvas, defaultLook, null, { face: { ...defaultFace, color }, hair: defaultHair }),
      ),
    ),
  )
}
for (const id of ['lengthFilter', 'hairColorFilter']) byId(id).addEventListener('change', renderHair)
renderProfile()
const updates = typeof BroadcastChannel === 'function' ? new BroadcastChannel('gcc.profile.' + key) : null
if (updates)
  updates.onmessage = async () => {
    defaults(await readAppearance(key))
    renderProfile()
    refreshGarments()
  }
let refreshGarments = () => {}
try {
  const available = new Set(garments.map((item) => item.cat))
  options('garmentFilter', [
    ['', '모든 종류'],
    ...Object.entries(categories).filter(([key]) => available.has(key)),
  ])
  // 단품과 착용 모드에 같은 상품 ID를 쓴다.
  function renderGarments() {
    const category = byId('garmentFilter').value
    const scope = byId('garmentScope').value, rear=byId('garmentRearFilter').value
    const visible = garments.filter((item) => (!category || item.cat === category)&&(!rear||rearPlan(item).rule===rear))
    byId('garmentStatus').textContent = visible.length + '개 · 전체 ' + garments.length + '개'
    const get = (cat, n) => garments.find((row) => row.id === 'photo-' + cat + '-' + n)
    const cards = visible.map((item) => {
      const look = { top: get('top', 1), skirt: get('skirt', 5) }
      if (['dress', 'bottom'].includes(item.cat)) delete look.skirt
      if (item.cat === 'dress') delete look.top
      if (item.cat === 'jewelry') look.top = get('top', 2)
      look[item.cat] = item
      return sample(
        item.name,
        purchase(item)+' · '+({'denim-pockets':'뒷주머니 2개','plain-pants':'후면 주머니 없음','same-hem':'앞뒤 동일 기장','plain-back':'기본 후면'}[rearPlan(item).rule]),
        (c) => {
          if (scope === 'flat') drawThumb(c, item)
          else drawScene(c, look, null, { face: defaultFace, hair: defaultHair })
        },
        scope === 'flat',
      )
    })
    byId('garmentCards').replaceChildren(...cards)
  }
  refreshGarments = renderGarments
  for (const id of ['garmentFilter', 'garmentScope','garmentRearFilter']) byId(id).addEventListener('change', renderGarments)
  renderGarments()
  if (location.hash === '#wardrobe') byId('wardrobe').scrollIntoView()
} catch {
  byId('garmentStatus').textContent = '의상·소품 샘플을 불러오지 못했어요.'
}
