import test from 'node:test'
import assert from 'node:assert/strict'
import {deepV,innerRecommendation,builtInInner,DEFAULT_INNERS} from '../inner-recommendation.mjs'
import {necklineFitFor} from '../neckline-fit.mjs'
import {garment,outfitForDisplay} from '../catalog.js?v=54-layers'
const top=(style,choice)=>({id:'test-top',cat:'top',garmentRecipe:{style,category:'top',kind:'knit'},necklineFit:necklineFitFor({style},null,choice)})
test('deep V only: measured chest-line threshold, shallow/ordinary excluded',()=>{
 assert(deepV(top('v-knit','deep')))
 assert(!deepV(top('v-knit','standard')))
 assert(!deepV(top('v-knit','shallow')))
 assert(!deepV(top('crew-neck')))
 assert(!deepV(top('offshoulder-top')))
 assert(!deepV({...top('deep-v'),layerMode:'combined'}))
 assert(deepV(top('deep-v')))
})
test('existing inner or outer covering an ordinary top is not duplicated',()=>{
 const deep=top('deep-v','deep')
 assert.equal(innerRecommendation({top:deep,inner:DEFAULT_INNERS[0]}),null)
 assert.equal(innerRecommendation({top:top('crew-neck'),outer:{...deep,cat:'outer'}}),null)
})
test('only owned suitable inners recommended before defaults; no inventory mutation',()=>{
 const i={...DEFAULT_INNERS[1],id:'real-tank',ownership:'owned',name:'내 나시'}
 const wish={...DEFAULT_INNERS[0],id:'wish-tee',ownership:'wishlist'}
 const inventory=[i,wish]
 const s=innerRecommendation({top:top('deep-v')},inventory)
 assert.equal(s.choices[0].id,i.id)
 assert(!s.choices.some(x=>x.id===wish.id))
 assert(s.choices.some(x=>x.id===DEFAULT_INNERS[0].id))
 assert.equal(inventory.length,2)
})
test('built-in preview resolves by fixed id, never invented user photo',()=>{
 for(const row of DEFAULT_INNERS){assert(builtInInner(row.id));assert.deepEqual(garment(row),row);assert.deepEqual(outfitForDisplay({inner:row}),{inner:row});assert.equal(garment({...row,cat:'shoe'}),null)}
 assert.equal(builtInInner('random'),null)
})
