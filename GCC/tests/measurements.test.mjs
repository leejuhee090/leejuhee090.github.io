import { test } from 'node:test'
import assert from 'node:assert/strict'
import { comparison, measurementFor, supportsMeasurement, changeCategory, measureFields } from '../measurements.js'
const m = (cat, values, extra = {}) => ({ schema:1, category:cat, basis:'flat', unit:'cm', source:'tape', values, ...extra })
const upload = (id, cat, measurements, ownership = 'owned') => ({
  id, cat, ownership, sprite:'data:image/png;base64,YWJj', photo:true, createdVersion:38, name:'검수용 옷',
  measurements,
})
test('동일 종류 의류 실측 차이(양수/음수/동일/누락), 소수 오차 반올림', () => {
  const owned = upload('own','outer',m('outer',{ chest:50, length:60, sleeve:60.3 }))
  const wanted = upload('wish','outer',m('outer',{ chest:53.1, length:57, sleeve:60.3, shoulder:42.4 },{source:'chart'}),'wishlist')
  const result = comparison(wanted,owned)
  assert.equal(result.status,'ready')
  assert.deepEqual(Object.fromEntries(result.rows.map(i=>[i.key,i.difference])),{shoulder:null,chest:3.1,length:-3,sleeve:0})
})
test('종류, 기준, 단위, 출처, 동일 아이템 및 잘못된 값은 비교하지 않는다', () => {
  const owned = upload('own','top',m('top',{chest:50}))
  const wanted = upload('wish','top',m('top',{chest:53}),'wishlist')
  assert.equal(comparison(wanted, upload('dress','dress',m('dress',{chest:50}))).status,'category')
  assert.equal(comparison(wanted, {...owned,ownership:'wishlist'}).status,'category')
  assert.equal(comparison(wanted, {...owned,id:'wish'}).status,'category')
  assert.equal(comparison({...wanted,measurements:m('top',{chest:53},{basis:'unverified'})},owned).status,'basis')
  assert.equal(comparison({...wanted,measurements:m('top',{chest:53},{unit:'inch'})},owned).status,'missing')
  assert.equal(comparison({...wanted,measurements:m('top',{chest:53},{source:'body'})},owned).status,'missing')
  assert.equal(comparison({...wanted,measurements:m('top',{chest:0,length:301,shoulder:'45'})},owned).status,'missing')
  assert.equal(supportsMeasurement({...owned,id:'photo-top-1'}),false)
  assert.deepEqual(measureFields('shoe'),[])
})
test('분류 수정은 photo/sprite/id/이전 실측을 보존하며 이전 착용만 해제한다', () => {
  const old = upload('own','skirt',m('skirt',{waist:35,length:70}))
  old.hemPct=150
  const historic = structuredClone(old), state = { items:[old], worn:{skirt:'own'}, records:{date:{outfit:{skirt:historic}}} }
  changeCategory(state,'own','dress')
  assert.equal(old.id,'own'); assert.equal(old.cat,'dress'); assert.equal(old.photo,true); assert.equal(old.sprite,historic.sprite)
  assert.deepEqual(old.measurements,historic.measurements); assert.equal(measurementFor(old),null)
  assert.equal(old.hemPct,undefined);assert.deepEqual(state.worn,{})
  assert.deepEqual(state.records.date.outfit.skirt,historic)
  assert.throws(()=>changeCategory(state,'missing','top'))
})
