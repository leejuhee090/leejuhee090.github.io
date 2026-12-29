import test from 'node:test';import assert from 'node:assert/strict';
import {needsInnerConfirmation,necklineFitFor,scoopY,vTemplate,validNecklineFit} from '../neckline-fit.mjs';
import {splitTank} from '../camisole.mjs';
import {manualPoseAnchors,normalizeAnchorPoint} from '../pose-anchors.js';
test('V and offshoulder require explicit confirmation; crew and collar do not',()=>{for(const style of ['v-knit','deep-v','round-knit','offshoulder','offshoulder-top'])assert(needsInnerConfirmation({style}));for(const style of ['crew-neck','shirt-collar','boat-neck'])assert(!needsInnerConfirmation({style}));assert.deepEqual(splitTank({garmentRecipe:{style:'offshoulder'}},'no',[255,255,255,255],assert.fail),[{garmentRecipe:{style:'offshoulder'}}])});
test('physical neckline variants and independent scoop preserve only the subtle visible tip',()=>{const f=necklineFitFor({style:'v-knit'},{schema:1,opening:'v',tipY:489,visiblePx:8,source:'photo',anchorMethod:'shoulder'});assert(validNecklineFit(f));assert.equal(f.tipY,484);assert.equal(scoopY(f),460);assert.equal(vTemplate(f),'v-neck-plain');assert.equal(vTemplate(necklineFitFor({style:'v-knit'},null,'shallow')),'v-neck-shallow')});
test('manual shoulder correction uses tilted coordinate system and rejects invalid points',()=>{const a=manualPoseAnchors([{x:40,y:50},{x:140,y:60},{x:80,y:150}],200,200);assert(a);assert(Math.abs(normalizeAnchorPoint(a,a.left).u+.5)<1e-7);assert(Math.abs(normalizeAnchorPoint(a,a.right).u-.5)<1e-7);assert.equal(manualPoseAnchors([{x:1,y:1},{x:2,y:2},{x:3,y:3}],200,200),null)});
import {BODY_FIT,V_DEPTHS,checkChestCoverage} from '../body-fit-anchors.mjs';
test('neutral V2 chest safety coordinates: shoulder, upper, center, lower, hip',()=>{
 assert(BODY_FIT.shoulderY<BODY_FIT.upperChestY&&BODY_FIT.upperChestY<BODY_FIT.chestCenterY&&BODY_FIT.chestCenterY<BODY_FIT.lowerChestY&&BODY_FIT.lowerChestY<BODY_FIT.hipY);
 assert.equal(V_DEPTHS.standard,473);assert.equal(V_DEPTHS.deep,484);
 const data=new Uint8ClampedArray(550*875*4);data.fill(255);
 assert(checkChestCoverage(data,550,875).covered);
 const p=BODY_FIT.chestPoints[0];data[(p.y*550+p.x)*4+3]=0;
 assert(!checkChestCoverage(data,550,875).covered);
 // A center V deeper than chest center is permitted when side coverage holds.
 data[(p.y*550+p.x)*4+3]=255;data[(BODY_FIT.chestCenterY*550+275)*4+3]=0;
 assert(checkChestCoverage(data,550,875).covered);
 assert(!checkChestCoverage(data,550,874).valid);
});
