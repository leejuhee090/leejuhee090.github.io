import {test} from 'node:test'
import assert from 'node:assert/strict'
import {normalizeGarmentRecipe,recipeTemplateKey,GARMENT_KINDS,FIT_CATEGORIES} from '../garment-recipe.js'
import {categories} from '../catalog.js?v=54-layers'
const puffer={schema:1,category:'outer',kind:'puffer',fit:'oversized',puffer:{quilt:'diamond',shape:'long'}}
test('all existing categories have type choices',()=>assert.deepEqual(Object.keys(GARMENT_KINDS).sort(),Object.keys(categories).sort()))
test('puffer requires selected shape and quilt',()=>{assert.equal(normalizeGarmentRecipe({...puffer,puffer:{quilt:'diamond'}},'outer'),null);assert.equal(normalizeGarmentRecipe({...puffer,puffer:{shape:'long'}},'outer'),null);assert.deepEqual(normalizeGarmentRecipe(puffer,'outer'),puffer)})
test('invalid and stale category/type/fit fails closed',()=>{for(const v of [{...puffer,kind:'not-real'},{...puffer,fit:'unknown'},{...puffer,schema:2},{...puffer,category:'bottom'}])assert.equal(normalizeGarmentRecipe(v,'outer'),null)})
test('recipe key is deterministic and no unused puffer payload remains for other garments',()=>{assert.equal(recipeTemplateKey(puffer),'outer:puffer:diamond:long:oversized');assert.deepEqual(normalizeGarmentRecipe({...puffer,kind:'cardigan'},'outer'),{schema:1,category:'outer',kind:'cardigan',fit:'oversized'})})
test('accessories do not require fit or padded attributes',()=>{assert.equal(recipeTemplateKey({schema:1,category:'bag',kind:'tote'}),'bag:tote');assert.equal(normalizeGarmentRecipe({schema:1,category:'bag',kind:'unknown'},'bag'),null)})
