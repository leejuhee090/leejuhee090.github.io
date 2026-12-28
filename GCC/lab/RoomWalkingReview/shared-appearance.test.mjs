import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {BUILTIN_SHARED,TYPE2_MODELS,DEFAULT_SHARED,validateSharedAppearance,colorsForShared} from './shared-appearance.js'
test('fixed common palette consent remains strict and separate from actual built-in Type2 assets',()=>{
 assert.deepEqual(validateSharedAppearance(DEFAULT_SHARED),DEFAULT_SHARED)
 assert.equal(validateSharedAppearance({...DEFAULT_SHARED,photo:'private'}),null)
 assert.equal(validateSharedAppearance({...DEFAULT_SHARED,skin:'#abcdef'}),null)
 assert.equal(colorsForShared(DEFAULT_SHARED).skin,0xe9b996)
})
test('built-in garment sharing allowlist matches actual catalog, never personal ids or profile fields',async()=>{
 const rows=JSON.parse(await readFile(new URL('../../assets/test-garments.json',import.meta.url),'utf8'))
 const actual=Object.fromEntries(rows.filter(i=>['top','outer','bottom','skirt','dress','shoes'].includes(i.cat)).map(i=>[i.id,i.cat]))
 assert.deepEqual(BUILTIN_SHARED,actual)
 for(const model of TYPE2_MODELS){
  const safe={schema:2,model,garments:[{id:'photo-dress-3',hemPct:43},{id:'photo-outer-3'},{id:'photo-shoes-1'}]}
  assert.deepEqual(validateSharedAppearance(safe),safe)
  assert.equal(colorsForShared(safe),null)
  for(const bad of [
   {...safe,profileKey:'private'},{...safe,garments:[{id:'private-file'}]},
   {...safe,garments:[{id:'__proto__'}]},{...safe,garments:[{id:'constructor'}]},
   {...safe,garments:[{id:'photo-dress-3',hemPct:251}]},
   {...safe,garments:[{id:'photo-top-1',hemPct:100}]},
   {...safe,garments:[{id:'photo-top-1'},{id:'photo-top-2'}]},
   {...safe,garments:[{id:'photo-top-1'},{id:'photo-dress-3'}]},
   {...safe,garments:[{id:'photo-bag-1'}]},{...safe,model:'arbitrary-url'}
  ])assert.equal(validateSharedAppearance(bad),null)
 }
})
