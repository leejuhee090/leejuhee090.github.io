import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {rearPlan,pantsStyle,validBackSprite,inferBackHemExtra} from '../rear-garment.js'
import {installCatalog} from '../catalog.js?v=54-layers'
const stock=installCatalog(JSON.parse(readFileSync(new URL('../assets/test-garments.json',import.meta.url))))
const photo='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jV9sAAAAASUVORK5CYII='
test('37 catalogue items all have deterministic rear rules; denim only gets pockets',()=>{
 assert.equal(stock.length,37)
 for(const item of stock){const plan=rearPlan(item);assert.equal(plan.source,'automatic');assert(plan.rule)}
 assert.deepEqual(stock.filter(i=>rearPlan(i).rule==='denim-pockets').map(i=>i.id),['photo-bottom-3','photo-bottom-5'])
 for(const x of stock.filter(i=>['skirt','dress'].includes(i.cat))){const p=rearPlan(x);assert.equal(p.frontHem,p.rearHem)}
 assert.equal(rearPlan(stock.find(x=>x.id==='photo-dress-3')).frontHem,644)
})
test('pants type override, name identification, photo always prioritised',()=>{
 assert.equal(pantsStyle({cat:'bottom',name:'정장바지',denimHint:true}),'plain')
 assert.equal(pantsStyle({cat:'bottom',name:'흑청 데님'}),'denim')
 assert.equal(pantsStyle({cat:'bottom',name:'blue',rearStyle:'denim'}),'denim')
 assert.equal(pantsStyle({cat:'bottom',name:'청바지',rearStyle:'plain'}),'plain')
 assert.equal(rearPlan({cat:'bottom',name:'청바지',backSprite:photo}).rule,'photo')
 assert.equal(rearPlan({cat:'bottom',name:'청바지',backSprite:'https://untrusted.invalid'}).rule,'denim-pockets')
 assert.equal(validBackSprite(photo),true)
})
test('same front/back hem without photo; only rear photo can extend back',()=>{
 const front={cat:'dress',id:'user-dress',hemPct:43}
 assert.equal(rearPlan({...front,backHemExtra:65}).rearHem,644)
 assert.equal(rearPlan({...front,backSprite:photo,backHemExtra:36}).rearHem,680)
 assert(inferBackHemExtra({width:100,height:140},{width:100,height:180},'dress',43)>0)
 assert.equal(inferBackHemExtra({width:100,height:140},{width:200,height:280},'dress',43),0)
})
