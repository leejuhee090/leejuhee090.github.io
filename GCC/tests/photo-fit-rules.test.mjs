import test from 'node:test';import assert from 'node:assert/strict'
import {stockRecipe,patternStyle,patternId,stylesFor} from '../photo-fit-rules.js'
import {normalizeGarmentRecipe,recipeTemplateKey} from '../garment-recipe.js'
test('all 37 stock recipes use generic selectable styles, no source identity needed for a new garment',()=>{
 let count=0;for(const [cat,n] of Object.entries({top:5,outer:5,bottom:5,skirt:5,dress:5,shoes:5,bag:5,jewelry:2}))for(let i=1;i<=n;i++){
  const id='photo-'+cat+'-'+i,r=stockRecipe(id),nrm=normalizeGarmentRecipe(r,cat);assert(nrm);assert.equal(patternId(cat,patternStyle(nrm,cat)),id);assert(Object.hasOwn(stylesFor(cat),nrm.style));count++
 }assert.equal(count,37)
})
test('unknown style is not persisted; puffer tag route remains complete',()=>{
 const r=normalizeGarmentRecipe({schema:1,category:'outer',kind:'puffer',fit:'regular',style:'bad',puffer:{shape:'long',quilt:'diamond'}},'outer');assert.equal(r.style,undefined);assert.equal(patternStyle(r,'outer'),'puffer');assert.equal(recipeTemplateKey(r),'outer:puffer:diamond:long:regular')
})
