import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { installCatalog, garment, outfitForDisplay, EXPECTED_COUNT } from '../catalog.js?v=54-layers'
import { cleanProfile } from '../profile-wardrobe.js?v=54-layers'
import {
  dailyLooks,
  weatherCards,
  resolveOutfit,
  wearItem,
  lookKey,
  channelCollections,
} from '../outfits.js?v=photo38'
import { samples, example, recommend } from '../weather.js?v=photo38'
import { planOutfits } from '../planner.js?v=photo38'

const root = new URL('../', import.meta.url)
const source = (name) => readFileSync(new URL(name, root), 'utf8')
const rows = JSON.parse(source('assets/test-garments.json'))
const stock = installCatalog(rows)
const ids = new Set(stock.map((item) => item.id))
const shirt = { cat: 'top', name: 'removed', style: 'obsolete', color: '#000000' }
const upload = {
  id: 'user-1',
  cat: 'top',
  color: '#191919',
  name: 'upload',
  sprite: 'data:image/png;base64,YWJj',
  createdVersion: 37,
  photo: true,
}
const legacy = { id: 'mock', outfit: { top: shirt } }
const valid = { id: 'keep', savedVersion: 37, outfit: { top: stock[0] } }
const verify = (items) => assert(items.length && items.every((item) => ids.has(item.id)))

test('목록이 비었거나 ID, 카테고리, 패턴이 틀리면 교체 중단', () => {
  assert.equal(ids.size, EXPECTED_COUNT)
  for (const bad of [
    [],
    rows.slice(1),
    [rows[1], ...rows.slice(1)],
    [{ ...rows[0], cat: 'bag' }, ...rows.slice(1)],
  ]) {
    assert.throws(() => installCatalog(bad))
  }
  for (const item of stock) assert.deepEqual(garment(item), item)
  for (const collection of channelCollections) assert(collection.items.every((id) => ids.has(id)))
})
test('이전 옷과 혼합 코디 삭제, 새 사진과 외형과 기장 보존, 재실행 결과 동일', () => {
  const skirt = { ...stock.find((i) => i.cat === 'skirt'), hemPct: 145, sprite: 'obsolete', name: 'stale' }
  const old = { ...shirt, id: 'old' },
    mixed = { ...valid, outfit: { top: stock[0], bottom: { cat: 'bottom' } } }
  const profile = cleanProfile({
    items: [
      skirt,
      old,
      upload,
      { ...old, id: 'zigzag-1' },
      { ...upload, id: 'wish', ownership: 'wishlist' },
    ],
    favorites: [legacy, mixed, valid],
    records: { old: legacy, mixed, valid },
    appearance: { hair: { model: 51 }, face: { model: 8 }, reference: { bag: true } },
    memos: { today: 'ok' },
    worn: { top: 'old', skirt: skirt.id },
    hiddenSlots: { top: true },
  })
  assert.equal(profile.items.length, EXPECTED_COUNT + 2)
  assert.equal(profile.items.find((i) => i.id === skirt.id).hemPct, 145)
  assert.equal(profile.items.find((i) => i.id === skirt.id).sprite, undefined)
  assert.deepEqual(profile.records, { valid })
  assert.deepEqual(profile.favorites, [valid])
  assert.deepEqual(profile.worn, { skirt: skirt.id })
  assert.deepEqual(profile.hiddenSlots, {})
  assert.deepEqual(profile.appearance, { hair: { model: 49, legacyModel:51, variant:'original', shape:'chest',color:'#583932' }, face: { model: 8 }, reference: {},avatarType:2,avatarRevision:'v2-d3a' })
  assert.equal(profile.memos.today, 'ok')
  assert.deepEqual(cleanProfile(structuredClone(profile)), profile)
  assert.equal(garment({ ...upload, sprite: undefined }), null)
  assert.deepEqual(outfitForDisplay(legacy.outfit), {})
})
test('삭제한 샘플은 명시적으로 복원하기 전까지 재생성하지 않음', () => {
  const state = cleanProfile({ items: stock.slice(1), zigzag37: true })
  assert(!state.items.some((i) => i.id === stock[0].id))
  assert(!cleanProfile(state).items.some((i) => i.id === stock[0].id))
  assert.equal(cleanProfile(state, true).items.length, EXPECTED_COUNT)
})
test('모든 날씨, 온도 경계, 빈 옷장, 여행과 일주일 추천', () => {
  const bad = [shirt, { id: 'ghost', cat: 'top' }, { ...upload, ownership: 'wishlist' }]
  for (const key of Object.keys(samples)) {
    const weather = example(key)
    assert(!('outfit' in recommend(weather)))
    for (const feel of [weather.feel, -10, 0, 7, 8, 17, 18, 25, 26, 32]) {
      const w = { ...weather, feel }
      const empty = dailyLooks(bad, w)
      assert.deepEqual(empty.look, {})
      assert.deepEqual(weatherCards(empty, w), [])
      const plan = dailyLooks([...bad, ...stock], w)
      const cards = weatherCards(plan, w)
      assert.equal(lookKey(cards[0].look), lookKey(plan.look))
      for (const card of cards) verify(card.items)
    }
  }
  for (const activity of ['everyday', 'active', 'outdoor']) {
    const days = Array.from({ length: 7 }, (_, i) => ({ activity, feel: i * 6 - 3, rain: i % 2 === 0 }))
    for (const day of planOutfits(stock, days)) verify(day.items)
  }
})
test('모든 단품을 두 번씩 조합해도 마지막 선택을 유지', () => {
  const plan = dailyLooks(stock, example('mild'))
  for (const first of stock)
    for (const second of stock) {
      const state = { items: stock, worn: {} }
      wearItem(state, first)
      wearItem(state, second)
      const look = resolveOutfit(state, null, plan)
      assert.equal(look[second.cat].id, second.id)
      assert(!(look.skirt && look.bottom))
      assert(!(look.dress && (look.top || look.skirt || look.bottom)))
      verify(Object.values(look))
    }
})
test('실행 코드와 배포 경로에 이전 기본 옷과 이미지가 없음', () => {
  const blocked = [
    'street-' + 'shirt',
    'street-' + 'pants',
    'street-' + 'heels',
    '파란 줄무늬' + ' 셔츠',
    '검은 와이드' + ' 팬츠',
    '검은 포인티드' + ' 힐',
  ]
  const retired = ['approved-default', 'street-coffee', 'street-pixel']
    .map((n) => 'assets/' + n + '.png')
    .concat('fashion-avatar.js')
  for (const f of retired) assert(!existsSync(new URL(f, root)), f)
  for (const f of readdirSync(root).filter((name) => /\.(js|html)$/.test(name))) {
    const content = source(f)
    for (const term of [...blocked, ...retired]) assert(!content.includes(term), f + ' ' + term)
  }
})

test('explicit outer and inner choices can coexist and inner removal leaves outer',()=>{
 const cardigan=stock.find(i=>i.id==='photo-outer-3'),top=stock.find(i=>i.id==='photo-top-5')
 const plan=dailyLooks(stock,example('mild')),state={items:stock,worn:{},hiddenSlots:{}}
 wearItem(state,cardigan);wearItem(state,top)
 let look=resolveOutfit(state,null,plan);assert.equal(look.outer.id,cardigan.id);assert.equal(look.top.id,top.id)
 delete state.worn.top;state.hiddenSlots.top=true;state.hiddenSlots.dress=true;state.hiddenSlots.set=true
 look=resolveOutfit(state,null,plan);assert.equal(look.outer.id,cardigan.id);assert(!look.top&&!look.dress&&!look.set)
})
