import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {NATIVE_STOCK_IDS} from '../lab/RoomWalkingReview/avatar-d3-native-stock37.js'
import {PANTS_CONFIG} from '../lab/RoomWalkingReview/avatar-pants3d.js'
import {TOP_CONFIG} from '../lab/RoomWalkingReview/avatar-tops3d.js'
const catalog=JSON.parse(readFileSync(new URL('../assets/test-garments.json',import.meta.url)))
test('all 37 stock garment records have a native model review ID, no substitutions',()=>{
 assert.equal(NATIVE_STOCK_IDS.length,37)
 assert.deepEqual([...NATIVE_STOCK_IDS].sort(),catalog.map(i=>i.id).sort())
 const config={...PANTS_CONFIG,...TOP_CONFIG}
 for(const row of catalog)if(config[row.id])assert.equal(config[row.id].color,row.color)
 assert.deepEqual(Object.entries(PANTS_CONFIG).filter(([,v])=>v.denim).map(([id])=>id).sort(),['photo-bottom-3','photo-bottom-5'])
})
