import assert from 'node:assert/strict';import {test} from 'node:test';
import {proposeLowerExclusion,previewExclusion} from '../upper-boundary.mjs'
const sample=(bottom,split=60)=>{const w=100,h=100, data=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=20;x<80;x++){const c=y<split?[50,17,39]:bottom;data.set([...c,255],(y*w+x)*4)}return{width:w,height:h,data}};
test('different lower region is only suggested, never silently cropped',()=>{const m=sample([18,18,18]);const r=proposeLowerExclusion(m,[50,17,39],'top');assert(r?.requiresUserConfirmation);assert.equal(previewExclusion(m,r),null);const copy=previewExclusion(m,r,true);assert.equal(copy.data[(95*100+50)*4+3],0);assert.equal(m.data[(95*100+50)*4+3],255)});
test('similar-color continuation is preserved',()=>assert.equal(proposeLowerExclusion(sample([52,18,39]),[50,17,39],'top'),null));
test('dress and pants do not use the top boundary rule',()=>assert.equal(proposeLowerExclusion(sample([18,18,18]),[50,17,39],'dress'),null));
test('uncertain neutral colors fail closed',()=>assert.equal(proposeLowerExclusion(sample([240,240,240]),[40,40,40],'top'),null));
