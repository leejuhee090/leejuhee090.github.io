import { garment, isUpload, outfitForDisplay, wearSlot } from './catalog.js?v=54-layers'
import { planOutfits } from './planner.js?v=photo38'

// 상품명과 표시 순서가 달라도 동일한 조합을 구별한다.
export const lookKey = (look) =>
  Object.values(look || {})
    .map((i) => i.id)
    .sort()
    .join('|')
const byCategory = (items) => Object.fromEntries(items.map((i) => [wearSlot(i), i]))

// 동시에 입지 못하는 종류만 교체한다.
const conflicts = {
  top: ['dress', 'set'],
  inner: [],
  bottom: ['skirt', 'dress', 'set'],
  skirt: ['bottom', 'dress', 'set'],
  dress: ['top', 'bottom', 'skirt', 'set'],
  set: ['top', 'bottom', 'skirt', 'dress'],
}
function dropConflicts(target, cat) {
  for (const key of conflicts[cat] || []) delete target[key]
}
export function wearItem(state, item) {
  const slot=wearSlot(item);dropConflicts(state.worn, slot)
  // An explicitly selected outer layer remains when changing the inner garment.
  // An automatic recommendation is still replaced by resolveOutfit when no outer was chosen.
  if (state.hiddenSlots) delete state.hiddenSlots[slot]
  state.worn[slot] = item.id
}

// 저장 코디 미리보기에는 자동 추천을 섞지 않는다.
export function resolveOutfit(state, preview, plan) {
  if (preview) return outfitForDisplay(preview)
  const outfit = { ...plan.look },
    hidden = state.hiddenSlots || {},
    chosen = state.worn
  for (const key of Object.keys(hidden)) delete outfit[key]
  if ((chosen.top || chosen.dress || chosen.set) && !chosen.outer) delete outfit.outer
  if(chosen.inner&&!chosen.top&&!chosen.dress&&!chosen.set){
    delete outfit.top;delete outfit.dress;delete outfit.set
    if(!chosen.outer)delete outfit.outer
    if(!outfit.bottom&&!outfit.skirt&&!hidden.bottom&&!hidden.skirt){
      const match=[...plan.owned,...plan.samplePool].find(i=>i.cat==='bottom')
      if(match)outfit.bottom=match
    }
  }
  // 원피스에서 분리형으로 바꿀 때는 실제 옷장 안에서만 짝을 찾는다.
  if (outfit.dress || outfit.set) {
    const pool = [...plan.owned, ...plan.samplePool]
    const fill = (key) => {
      const match = pool.find((i) => i.cat === key)
      if (match && !hidden[key]) outfit[key] = match
    }
    if ((chosen.bottom || chosen.skirt) && !chosen.top) fill('top')
    if (chosen.top && !chosen.bottom && !chosen.skirt) fill('bottom')
  }
  for (const [cat, id] of Object.entries(chosen)) {
    const item = garment(state.items.find((entry) => entry.id === id))
    if (!item || wearSlot(item) !== cat) continue
    dropConflicts(outfit, cat)
    outfit[cat] = item
  }
  return outfit
}

// 내 사진을 우선하고 조합이 부족할 때만 등록된 샘플을 쓴다.
export function dailyLooks(items, weather) {
  const conditions = { feel: weather.feel, rain: weather.rain > 0 || weather.prob >= 60 }
  const daily = { ...conditions, activity: 'everyday' },
    outdoor = { ...conditions, activity: 'outdoor' }
  const available = items
    .filter((i) => i.ownership !== 'wishlist')
    .map(garment)
    .filter(Boolean)
  const owned = available.filter(i=>isUpload(i)&&wearSlot(i)!=='inner')
  const samplePool = available.filter((item) => {
    if (isUpload(item)) return false
    if (weather.feel >= 26) return item.climate === 'light' && item.cat !== 'outer'
    if (item.cat !== 'outer') return true
    return weather.feel < 8 ? item.climate === 'winter' : item.climate === 'light'
  })
  const [suggested] = planOutfits(owned, [daily]),
    [sampleLook] = planOutfits(samplePool, [daily])
  const hasSuggestion = suggested.items.length > 0
  const primary = hasSuggestion ? suggested : sampleLook
  return {
    conditions,
    owned,
    outdoor,
    samplePool,
    sampleLook,
    hasSuggestion,
    primary,
    look: byCategory(primary.items),
  }
}

// 채널과 추천 카드는 상품 ID만 보관한다.
const officeItems = ['photo-dress-1', 'photo-outer-3', 'photo-shoes-1']
export const channelCollections = [
  { id: 'office-layer', title: '가디건을 걸친 출근룩', items: officeItems },
  {
    id: 'weekend-denim',
    title: '데님으로 가볍게, 주말 외출룩',
    items: ['photo-top-5', 'photo-bottom-3', 'photo-shoes-2', 'photo-bag-1'],
  },
  {
    id: 'cold-afternoon',
    title: '패딩을 챙기는 추운 날 코디',
    items: ['photo-top-1', 'photo-bottom-1', 'photo-outer-5', 'photo-shoes-1'],
  },
]

// 자동 착장과 첫 추천 카드를 일치시키고 중복 조합은 뺀다.
export function weatherCards(plan, weather) {
  const { conditions, owned, outdoor, samplePool, sampleLook, hasSuggestion, primary } = plan
  const cards = [],
    seen = new Set()
  function add(title, items, fromCatalog) {
    const look = byCategory(items),
      key = lookKey(look)
    if (!key || seen.has(key)) return
    cards.push({ title, items, look, fromCatalog })
    seen.add(key)
  }
  const name = weather.feel < 8 ? '따뜻한 데일리 룩' : weather.feel >= 26 ? '가벼운 데일리 룩' : '캐주얼 룩'
  add(Math.round(weather.temp) + '°C ' + name, primary.items, !hasSuggestion)
  if (primary.items.length && weather.feel < 26) {
    for (const [pool, isSample] of [
      [owned, false],
      [samplePool, true],
    ]) {
      if (!hasSuggestion && !isSample) continue
      const [second] = planOutfits(pool, [outdoor])
      const next = second.items.find((i) => i.cat === 'outer')
      if (next && next.id !== plan.look.outer?.id) {
        add(next.name + ' 코디', second.items, isSample)
        break
      }
    }
  }
  if (!cards.some((card) => card.fromCatalog)) add('샘플 추천 코디', sampleLook.items, true)
  if (weather.feel >= 8 && weather.feel < 26 && !conditions.rain) {
    const dress = officeItems.map((id) => samplePool.find((i) => i.id === id))
    if (dress.every(Boolean)) add('원피스와 가디건 코디', dress, true)
  }
  return cards
}
