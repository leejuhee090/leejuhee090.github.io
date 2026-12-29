import test from 'node:test';import assert from 'node:assert/strict';
import {suggestNeckShape} from '../neck-shape-suggestion.mjs';
const shape=fn=>{const width=100,height=100,data=new Uint8ClampedArray(width*height*4),map=new Uint8Array(width*height);for(let y=0;y<100;y++)for(let x=0;x<100;x++){if(y>=fn(x)&&x>=18&&x<=82){map[y*100+x]=4;data.set([50,17,39,255],(y*100+x)*4)}}return{data,width,height,classes:map}};
const anchors={center:{x:50,y:30},u:{x:1,y:0},v:{x:0,y:1},width:60,torso:1};
test('shoulder-aligned wide low opening suggests offshoulder, never a collar',()=>{const d=shape(()=>42);assert.equal(suggestNeckShape(d,d.classes,'#321127',anchors)?.style,'offshoulder-top')});
test('confirmed V-like insert gives V suggestion and missing shoulders fail closed',()=>{const d=shape(x=>40+20*(1-Math.min(1,Math.abs(x-50)/24)));assert.equal(suggestNeckShape(d,d.classes,'#321127',anchors,{x:50,y:45})?.style,'v-knit');assert.equal(suggestNeckShape(d,d.classes,'#321127',null,{x:50,y:45}),null)});
