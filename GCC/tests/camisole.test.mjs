import test from 'node:test'
import assert from 'node:assert/strict'
import {neckline,splitTank} from '../camisole.mjs'
function fixture({skin=true,white=false,rect=false,kind=4}={}){
 const width=200,height=200,data=new Uint8ClampedArray(4*width*height),map=new Uint8Array(width*height)
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const n=y*width+x,inside=Math.abs(x-100)<(rect?18:18-(y-70)*1.5)&&y>=70
  map[n]=y<70?(skin?2:0):inside?kind:4
  data.set(inside?(white?[255,255,255,255]:[20,190,210,255]):[50,17,39,255],4*n)
 }
 return neckline({data,width,height},map,'#321127')
}
test('Both colored and white inserts require a V and neck context',()=>{
 assert(fixture());assert(fixture({white:true}))
 for(const opts of [{skin:false},{rect:true},{kind:2},{kind:0},{kind:1}])assert.equal(fixture({...opts,white:true}),null)
})
test('Unconfirmed or missing fabric cannot allocate an inner ID',()=>{
 const knit={garmentRecipe:{style:'v-knit'}}
 for(const choice of [null,'no',true,undefined])assert.deepEqual(splitTank(knit,choice,[255,255,255,255],assert.fail),[knit])
 assert.deepEqual(splitTank(knit,'yes',null,assert.fail),[knit])
})
