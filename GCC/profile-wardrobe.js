import {normalizeV2Appearance} from './v2-hair.js'
import {
  garment,
  wearSlot,
  catalogRows,
  EXPECTED_COUNT,
  PHOTO_VERSION,
  CURRENT_VERSION,
  outfitForDisplay,
} from './catalog.js?v=54-layers'

// 한 벌이라도 구형이면 원래 조합을 복원할 수 없으므로 제외한다.
function currentRecord(record) {
  if (!record?.outfit || !(record.savedVersion >= PHOTO_VERSION)) return null
  const outfit = outfitForDisplay(record.outfit),
    keys = Object.keys(outfit)
  if (!keys.length || keys.length !== Object.keys(record.outfit).length) return null
  const { appearance, avatar, baseSprite, ...saved } = record
  return { ...saved, outfit }
}

// 첫 실행과 저장 직전에 같은 기준을 적용한다. 반복 실행해도 결과는 같다.
export function cleanProfile(state, restore = false) {
  const stock = catalogRows()
  if (stock.length !== EXPECTED_COUNT) throw Error('Missing catalog')
  const items = new Map()
  for (const value of state.items || []) {
    const item = garment(value)
    if (item) items.set(item.id, item)
  }
  // 한 번 제공한 샘플은 사용자가 복원을 누르기 전까지 되살리지 않는다.
  const seen = new Set(state.knownSamples || (state.zigzag37 ? stock.map((i) => i.id) : []))
  for (const row of stock) {
    if ((restore || !seen.has(row.id)) && !items.has(row.id)) items.set(row.id, { ...row })
  }
  state.knownSamples = stock.map((i) => i.id)
  state.items = [...items.values()]
  delete state.zigzag37
  // 삭제한 옷의 착용 상태가 남으면 추천 옷이 가려진다.
  const worn = Object.entries(state.worn || {}).filter(([cat, id]) => wearSlot(items.get(id)) === cat)
  if (!state.photoWardrobe || worn.length !== Object.keys(state.worn || {}).length) state.hiddenSlots = {}
  state.worn = Object.fromEntries(worn)
  state.favorites = (state.favorites || []).map(currentRecord).filter(Boolean)
  state.records = Object.fromEntries(
    Object.entries(state.records || {})
      .map(([k, r]) => [k, currentRecord(r)])
      .filter(([, r]) => r),
  )
  // 얼굴, 헤어, 피부색, 메모, 시간 설정은 유지한다.
  if (state.appearance?.reference) delete state.appearance.reference.bag
  if (state.appearance) {
    delete state.appearance.baseSprite
    delete state.appearance.previousSprite
    if(Object.keys(state.appearance).length)state.appearance=normalizeV2Appearance(state.appearance)
  }
  delete state.photoGarmentsLoaded
  delete state.photoAccessoriesLoaded
  state.photoWardrobe = CURRENT_VERSION
  return state
}
