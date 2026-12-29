import test from 'node:test'
import assert from 'node:assert/strict'
import {validateLayout,SAMPLE,toWorld,canStand,locateStart,ROOM_W,ROOM_D} from './layout.js'
test('편집기 schema:1과 9가지 가구 좌표·크기 호환',()=>{
 const l=validateLayout(SAMPLE)
 assert.equal(l.objects.length,9)
 for(const o of l.objects){const w=toWorld(o);assert(Math.abs(w.x)+w.hw<=ROOM_W/2);assert(Math.abs(w.z)+w.hd<=ROOM_D/2)}
 assert.notEqual(l,SAMPLE)
})
test('가구 ID 중복·허용 범위·불명확한 키를 거부',()=>{
 for(const bad of [
 {...SAMPLE,wall:'red'}, {...SAMPLE,schema:2},
 {...SAMPLE,objects:[{...SAMPLE.objects[0],scale:151}]},
 {...SAMPLE,objects:[{...SAMPLE.objects[0],x:0.5}]},
 {...SAMPLE,objects:[{...SAMPLE.objects[0],id:'../../tmp'}]},
 {...SAMPLE,objects:[SAMPLE.objects[0],SAMPLE.objects[0]]},
 {...SAMPLE,userId:'test'}
 ])assert.throws(()=>validateLayout(bad))
})
test('벽/가구 몸통 차단, 러그 통과, 안전 시작 위치',()=>{
 const sofa=toWorld({id:'s',asset:'sofa',x:500,y:500,scale:100})
 assert.equal(canStand(0,0,[sofa]),false)
 assert.equal(canStand(5,0,[]),false)
 assert.equal(canStand(0,4,[]),false)
 assert.equal(canStand(0,0,[toWorld({id:'r',asset:'rug',x:500,y:500,scale:100})]),true)
 assert.notEqual(locateStart([sofa]),null)
})
