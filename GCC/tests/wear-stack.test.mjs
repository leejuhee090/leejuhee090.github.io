import test from 'node:test'
import assert from 'node:assert/strict'
import {rearBands} from '../lab/RoomWalkingReview/wear-stack.mjs'
import {rearPlan} from '../rear-garment.js'
const skin='#c8a08c'
test('Tank leaves arms uncovered, its generated back is never a photo',()=>{
 const inner={sleeve:'none',color:'#fbf2f0',estimatedPattern:true,garmentRecipe:{style:'camisole'},backSprite:'data:image/png;base64,AAAA'}
 const bands=rearBands({inner},skin)
 assert.equal(bands.upper.color,skin);assert.equal(bands.cuff.color,skin)
 assert.equal(bands.body.color,inner.color);assert.equal(rearPlan(inner).source,'estimated')
})
test('Short knit keeps sheer blouse on the lower arm, long outer covers both',()=>{
 const look={inner:{sleeve:'long',color:'#ffffff',materialOpacity:80},top:{sleeve:'short',color:'#321127'}}
 const bands=rearBands(look,skin)
 assert.equal(bands.upper.slot,'top');assert.equal(bands.cuff.slot,'inner')
 assert.equal(bands.cuff.color,'#f4ece8')
 look.outer={sleeve:'long',color:'#303030'}
 assert.equal(rearBands(look,skin).cuff.slot,'outer')
})
