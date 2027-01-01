import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window={};
const {d2OutfitRenderKey}=await import('../d2-preview-layers.js');
test('same-length different garment and rear source do not collide',()=>{const i={id:'local',cat:'top',color:'#ffffff',sprite:'data:image/webp;base64,AAAA',backSprite:'data:image/webp;base64,BBBB'};const key=d2OutfitRenderKey({top:i});assert.equal(key,d2OutfitRenderKey({top:{...i}}));assert.notEqual(key,d2OutfitRenderKey({top:{...i,sprite:'data:image/webp;base64,CCCC'}}));assert.notEqual(key,d2OutfitRenderKey({top:{...i,backSprite:'data:image/webp;base64,DDDD'}}));assert.notEqual(key,d2OutfitRenderKey({top:{...i,scarfOpacity:55}}))})
