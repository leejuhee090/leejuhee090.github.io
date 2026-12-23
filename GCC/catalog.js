// 상품 원본과 사용자 사진만 허용한다. 임의로 만든 대체 의상은 없다.
import { design, sampleLength, patternCount } from './fitted-garments.js?v=photo38'
export const EXPECTED_COUNT = Object.values(patternCount).reduce((a, b) => a + b, 0)
export const PHOTO_VERSION = 37 // 사진 기반 등록이 시작된 버전
export const CURRENT_VERSION = 38
export const categories = {
  top: '상의',
  bottom: '팬츠',
  skirt: '스커트',
  outer: '아우터',
  dress: '원피스',
  shoes: '슈즈',
  bag: '가방',
  set: '투피스',
  accessory: '날씨용품',
  hat: '모자',
  jewelry: '주얼리',
  scarf: '목도리',
}
const stock = new Map()
export const sample = (id) => stock.get(id)
export const catalogRows = () => [...stock.values()]
export const purchase = (i) => '산곳 : ' + i.store + '(' + i.shop + ')'

// 중복, 누락, 패턴 불일치를 모두 검사한 후 한 번에 교체한다.
export function installCatalog(rows) {
  if (
    !Array.isArray(rows) ||
    rows.length !== EXPECTED_COUNT ||
    new Set(rows.map((i) => i.id)).size !== EXPECTED_COUNT ||
    new Set(rows.map((i) => i.fileName)).size !== EXPECTED_COUNT ||
    rows.some(
      (i) =>
        !design(i) ||
        !i.name ||
        !i.fileName ||
        i.store !== 'zigzag' ||
        !i.shop ||
        !['regular', 'light', 'winter'].includes(i.climate) ||
        !/^#[a-f0-9]{6}$/i.test(i.color),
    )
  )
    throw Error('Invalid garment catalog')
  stock.clear()
  for (const {
    id,
    cat,
    name,
    color,
    season,
    fileName,
    store,
    shop,
    climate,
    affiliateStore,
    affiliateUrl,
  } of rows) {
    const row = { id, cat, name, color, season, fileName, store, shop, climate, ownership: 'owned' }
    if (affiliateStore && affiliateUrl) Object.assign(row, { affiliateStore, affiliateUrl })
    if (cat === 'skirt' || cat === 'dress') row.hemPct = sampleLength(row)
    stock.set(id, Object.freeze(row))
  }
  return catalogRows()
}

// 불완전한 목록으로 정상 데이터를 지우지 않도록 저장소를 열기 전에 멈춘다.
export async function loadCatalog() {
  try {
    const response = await fetch('./assets/test-garments.json?v=photo38')
    if (!response.ok) throw Error('catalog')
    return installCatalog(await response.json())
  } catch (error) {
    const message = document.createElement('p'),
      retry = document.createElement('button')
    message.setAttribute('role', 'alert')
    message.textContent = '옷 목록을 열 수 없어요. 저장한 자료는 그대로예요. '
    retry.textContent = '다시 시도'
    retry.onclick = () => location.reload()
    message.append(retry)
    document.body.replaceChildren(message)
    throw error
  }
}

// 개인 사진은 분리한 이미지와 등록 버전이 있어야 입힐 수 있다.
export function isUpload(i) {
  return (
    typeof i?.id === 'string' &&
    i.id.length > 0 &&
    !i.id.startsWith('photo-') &&
    i.createdVersion >= PHOTO_VERSION &&
    Object.hasOwn(categories, i.cat) &&
    /^data:image\/(?:webp|png|jpeg);base64,.+/.test(i.sprite)
  )
}

// 샘플의 이름과 색은 최신 원본을 쓰고 조절한 기장만 이어받는다.
export function garment(i) {
  const row = stock.get(i?.id)
  if (!row) return isUpload(i) ? i : null
  if (row.cat !== i.cat) return null
  const result = { ...row }
  if (row.hemPct != null && Number.isFinite(i.hemPct)) result.hemPct = Math.max(0, Math.min(250, i.hemPct))
  return result
}

// 등록 중에만 ID 없는 임시 캔버스를 허용한다.
export function outfitForDisplay(source) {
  const look = {}
  for (const [key, value] of Object.entries(source || {})) {
    const item = garment(value)
    if (item && key === item.cat) look[key] = item
    else if (value?.preview?.getContext && value.cat === key && !value.id) look[key] = value
  }
  return look
}
