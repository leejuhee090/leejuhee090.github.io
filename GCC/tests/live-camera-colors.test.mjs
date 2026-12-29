import test from 'node:test'
import assert from 'node:assert/strict'
import {frameColors} from '../live-camera-colors.mjs'
test('local framed colour histogram rejects transparent pixels and returns observed pixels',()=>{
 const data=new Uint8ClampedArray([25,30,35,255,26,31,36,255,24,28,35,255,200,180,150,255,200,180,150,255,255,0,0,0])
 const c=frameColors({data});assert.equal(c.length,2);assert.equal(c[0].hex,'#191E23');assert.equal(c[1].hex,'#C8B496')
})
