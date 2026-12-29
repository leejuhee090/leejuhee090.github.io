import test from 'node:test';import assert from 'node:assert/strict'
import {recommendLayers,splitLayerItems,colorDistance} from '../layer-decision.js'
import {wearSlot} from '../catalog.js?v=54-layers'
import {wearItem} from '../outfits.js?v=54-layers'
const item={id:'group',cat:'top',name:'사진 옷',color:'#303536',accentColor:'#eee7db',scarfColor:'#eee7db',sprite:'data:image/webp;base64,eA==',photo:'data:image/webp;base64,eA==',garmentRecipe:{schema:1,category:'top',kind:'knit',style:'deep-v-layered',fit:'regular'}}
test('different knit/blouse colors default split, same scarf/blouse attached, different scarf separate',()=>{
 assert.equal(recommendLayers('#303536','#eee7db','#eee7db').mode,'split')
 assert.equal(recommendLayers('#303536','#eee7db','#eee7db').scarf,'attached')
 assert.equal(recommendLayers('#eee7db','#e9e3d7','#5588aa').mode,'combined')
 assert.equal(recommendLayers('#eee7db','#e9e3d7','#5588aa').scarf,'separate')
 assert(colorDistance('#eee7db','#eee7db')<1e-8)
})
test('2 or 3 independently wearable records; combined override preserves one garment',()=>{
 let n=0;const ids=()=>String(++n)
 const two=splitLayerItems(item,{mode:'split',scarf:'attached'},ids)
 assert.equal(two.length,2);assert.equal(wearSlot(two[0]),'top');assert.equal(wearSlot(two[1]),'inner');assert.equal(two[1].scarfAttachment,'attached');assert.equal(two[0].layerGroupId,two[1].layerGroupId)
 const state={worn:{},hiddenSlots:{}};wearItem(state,two[0]);wearItem(state,two[1]);assert.deepEqual(state.worn,{top:two[0].id,inner:two[1].id})
 const three=splitLayerItems({...item,scarfColor:'#aa3344'},{mode:'split',scarf:'separate'},ids)
 assert.deepEqual(three.map(wearSlot),['top','inner','scarf']);assert.equal(three[2].color,'#aa3344');assert.equal(three[1].scarfAttachment,'none')
 const one=splitLayerItems(item,{mode:'combined',scarf:'attached'},ids);assert.equal(one.length,1);assert.equal(one[0].layerMode,'combined')
})
