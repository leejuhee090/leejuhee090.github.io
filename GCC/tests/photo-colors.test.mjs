import test from 'node:test';import assert from 'node:assert/strict'
import {pixelPalette,maskedPositions,rgbaHex} from '../photo-colors.mjs'
import {opacityPercent,samplesValid,validOpacity} from '../material-opacity.mjs'
import {splitLayerItems} from '../layer-decision.js'
test('dominant masked palette contains only observed original pixels and excludes transparent edge',()=>{
 const pixels=[[103,88,55,255],[103,88,55,255],[104,87,54,255],[105,90,57,255],[230,10,10,0],[225,215,200,255]]
 const colors=pixelPalette(pixels);assert.equal(colors[0].rgba[3],255);assert(pixels.some(p=>p.every((v,k)=>v===colors[0].rgba[k])));assert.equal(rgbaHex(colors[0].rgba),'#675837')
 const mask=new Uint8Array(25).fill(1);assert.equal(maskedPositions(mask,5,5).length,9)
})
test('source RGBA independent of cloth opacity; split preserves roles',()=>{
 assert(validOpacity(80));assert(!validOpacity(67));assert.equal(opacityPercent(undefined),100)
 const samples={main:[10,12,11,255],accent:[200,190,180,255],scarf:[80,60,70,255]};assert(samplesValid(samples));assert(!samplesValid({main:[1,2,3,256]}))
 let n=0;const rows=splitLayerItems({id:'g',cat:'top',name:'test',color:'#0a0c0b',accentColor:'#c8beb4',scarfColor:'#503c46',colorSamples:samples,blouseOpacity:80,scarfOpacity:55,garmentRecipe:{schema:1,category:'top',kind:'knit',style:'tie-knit',fit:'regular'}},{mode:'split',scarf:'separate'},()=>''+(++n))
 assert.deepEqual(rows.map(r=>r.materialOpacity),[100,80,55]);assert.deepEqual(rows.map(r=>r.colorSamples.main),[samples.main,samples.accent,samples.scarf])
})
import {createGarmentSegmenter} from '../garment-segmentation.mjs'
test('provider rejects invalid masks and returns only the source mask',async()=>{
 const photo={width:10,height:10},circle=new Uint8Array(100);for(let y=2;y<7;y++)for(let x=2;x<7;x++)circle[y*10+x]=1
 const local=createGarmentSegmenter({segment:async()=>circle})
 assert.equal((await local(photo,4,4)).count,25);assert.equal(await local(photo,0,0),null)
 assert.equal(await createGarmentSegmenter({segment:async()=>new Uint8Array(100).fill(1)})(photo,4,4),null)
})
import {refinePersonClothing} from '../garment-segmentation.mjs'
import {sleeveCoverage,completeSleeveCoverage} from '../sleeve-coverage.mjs'
test('worn photo excludes every skin/hair/background pixel, and does not guess jewelry from skin',()=>{
 const w=20,h=20,obj=new Uint8Array(w*h).fill(1),labels=new Uint8Array(w*h)
 for(let y=2;y<8;y++)for(let x=7;x<14;x++)labels[y*w+x]=3
 for(let y=8;y<15;y++)for(let x=7;x<14;x++)labels[y*w+x]=4
 for(let y=8;y<15;y++)for(let x=2;x<7;x++)labels[y*w+x]=2
 const r=refinePersonClothing(obj,labels,w,h,10,10,'wearing')
 assert(r.person);assert(r.removed>0);assert(r.mask.every((v,i)=>!v||labels[i]===4))
 assert.equal(refinePersonClothing(obj,labels,w,h,10,10,'wearing','accessory-only').mask,null)
})
test('arm coverage changes garment only, not body pixels; after opacity material can be sheer',()=>{
 const w=550,h=875,n=w*h*4,body=new Uint8ClampedArray(n),ref=new Uint8ClampedArray(n),cloth=new Uint8ClampedArray(n)
 for(let y=470;y<603;y++)for(let x=155;x<190;x++){const i=(y*w+x)*4;body.set([224,201,191,255],i);ref.set([180,180,180,255],i);if(y<530)cloth.set([103,88,55,255],i)}
 const original=body.slice(),result=completeSleeveCoverage(cloth,body,ref,w,h,[103,88,55])
 assert(result.before.uncovered>0);assert.equal(result.after.uncovered,0);assert.deepEqual(body,original);assert.deepEqual(Array.from(cloth.slice((590*w+170)*4,(590*w+170)*4+4)),[103,88,55,255]);assert.equal(cloth[(620*w+170)*4+3],0)
})
