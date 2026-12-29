import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {V2_HAIRS,normalizeV2Appearance,adaptSavedV2Hair,deformV2Hair} from '../v2-hair.js'
test('V2 migration is idempotent; legacy hair ID is retained without rendering old family',()=>{
 const legacy={avatarType:1,face:{model:10},hair:{model:12,color:'#583932'},custom:'keep'}
 const a=normalizeV2Appearance(legacy)
 assert.equal(a.avatarType,2);assert.equal(a.avatarRevision,'v2-d3a');assert.equal(a.hair.variant,'original');assert.equal(a.hair.legacyModel,12)
 assert.equal(a.custom,'keep');assert.deepEqual(normalizeV2Appearance(a),a)
 assert.equal(adaptSavedV2Hair({shape:'bob',model:18}).variant,'bob')
})
test('eight distinct source-derived shapes; original geometry and crown unchanged',()=>{
 assert.equal(new Set(V2_HAIRS.map(h=>h.id)).size,8)
 const p=[.25,.0,.1],c=[.12,.65,.1]
 assert.deepEqual(deformV2Hair(...p,'original'),p)
 for(const h of V2_HAIRS){assert(deformV2Hair(...p,h.id).every(Number.isFinite));assert.deepEqual(deformV2Hair(...c,h.id),c)}
 assert.notDeepEqual(deformV2Hair(...p,'bob'),p);assert.notDeepEqual(deformV2Hair(...p,'long'),p)
})
test('active renderer exclusively loads V2 local assets and uses V2 head/body contract',()=>{
 const src=readFileSync(new URL('../studio120.js',import.meta.url),'utf8')
 assert(!src.includes('looks120-'));assert(!src.includes('avatarType=second'))
 for(const f of ['v2-head-atlas.webp','v2-back-atlas.webp','v2-mask-atlas.webp','v2-original-outfit.webp'])assert(existsSync(new URL('../type2/'+f,import.meta.url)))
 assert.match(src,/avatarRevision='v2-d3a'/)
})
