import test from 'node:test'
import assert from 'node:assert/strict'
import {ROOM_ASSETS,ROOM_LIMIT,defaultRoom,copyRoom,isRoom,addRoomObject,changeRoomObject,deleteRoomObject,roomDrawOrder} from '../room-model.js?v=room1'
test('기본 방과 각 소품이 별도 ID/정규 좌표를 갖고 변경되지 않음',()=>{
 const r=defaultRoom()
 assert(isRoom(r));assert.equal(Object.keys(ROOM_ASSETS).length,9)
 const b=copyRoom(r);b.objects[0].x=1;assert.notEqual(r.objects[0].x,b.objects[0].x)
 assert.deepEqual(copyRoom(undefined),defaultRoom())
})
test('방에 항목 추가, 이동/크기, 삭제: 전체 상태와 다른 항목을 유지',()=>{
 let r=defaultRoom(),next=addRoomObject(r,'chair','test-chair')
 assert.equal(next.objects.length,r.objects.length+1);assert.equal(r.objects.length,5)
 const moved=changeRoomObject(next,'test-chair',{x:1050.9,y:-12,scale:999})
 assert.deepEqual(moved.objects.at(-1),{id:'test-chair',asset:'chair',x:1000,y:0,scale:150})
 assert.deepEqual(moved.objects.slice(0,-1),r.objects)
 assert.deepEqual(deleteRoomObject(moved,'test-chair'),r)
 assert.equal(addRoomObject(r,'unknown','s'),null)
 assert.equal(addRoomObject(r,'table','sample-sofa'),null)
 while(r.objects.length<ROOM_LIMIT) r=addRoomObject(r,'rug','n-'+r.objects.length)
 assert.equal(addRoomObject(r,'plant','over'),null)
})
test('방 공유/백업에 허용된 열거값, 좌표, 크기, 중복 ID만 허용',()=>{
 const r=defaultRoom()
 for(const patch of [{schema:2},{wall:'unknown'},{window:[]},{floor:{toString:'x'}},{unexpected:true},{objects:[...r.objects,r.objects[0]]},{objects:Array(31).fill(r.objects[0])}]){
  assert.equal(isRoom({...r,...patch}),false)
 }
 for(const patch of [{id:'../../x'},{x:-1},{y:1.5},{scale:151},{asset:'url(x)'},{foreign:true}]){
  assert.equal(isRoom({...r,objects:[{...r.objects[0],...patch}]}),false)
 }
})
test('벽 소품 뒤, 러그 중간, 바닥 가구는 y값 순서; 저장 배열은 그대로',()=>{
 const r={schema:1,wall:'white',floor:'oak',window:'none',objects:[
  {id:'far',asset:'table',x:10,y:700,scale:100},
  {id:'close',asset:'chair',x:10,y:900,scale:100},
  {id:'wall',asset:'picture',x:10,y:1000,scale:100},
  {id:'rug',asset:'rug',x:10,y:1000,scale:100},
  {id:'same',asset:'plant',x:10,y:700,scale:100}
 ]}
 assert(isRoom(r))
 assert.deepEqual(roomDrawOrder(r).map(o=>o.id),['wall','rug','far','same','close'])
 assert.equal(r.objects[0].id,'far')
})
