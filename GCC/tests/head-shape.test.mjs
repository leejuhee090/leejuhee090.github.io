import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../lab/RoomWalkingReview/vendor/three.module.min.js';
import {posteriorDelta,warpPosteriorGeometry} from '../appearance-v2/head-shape.mjs';
test('approved scalp changes posterior depth only; frontal vertex positions, UV and index exact',()=>{
 const source=new T.SphereGeometry(.30,64,48);source.translate(0,.30,.02);const d=source.clone(),p=source.attributes.position,q=d.attributes.position;assert(warpPosteriorGeometry(T,d)>0);
 for(let i=0;i<p.count;i++){assert.equal(q.getX(i),p.getX(i));assert.equal(q.getY(i),p.getY(i));assert.equal(q.getZ(i),Math.fround(p.getZ(i)+posteriorDelta(p.getY(i),p.getZ(i))));if(p.getZ(i)>=-.015)assert.equal(q.getZ(i),p.getZ(i))}
 assert.deepEqual(d.attributes.uv.array,source.attributes.uv.array);assert.deepEqual(d.index.array,source.index.array);assert(posteriorDelta(.39,-.30)<-.04);assert(posteriorDelta(.055,-.30)>0);source.dispose();d.dispose()
});
test('hair near sleeve and neck preserves exact vertex positions, posterior crown retains D',()=>{
 for(const y of [-.3,0,.035])for(const z of [-.4,-.2,-.1])assert.equal(posteriorDelta(y,z,true),0);
 for(const y of [.036,.1,.2,.39])for(const z of [-.1,-.08,0,.2])assert.equal(Math.abs(posteriorDelta(y,z,true)),0);
 assert.equal(posteriorDelta(.39,-.30,true),posteriorDelta(.39,-.30));
});
