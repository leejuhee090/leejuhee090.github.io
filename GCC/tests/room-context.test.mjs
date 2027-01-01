import test from 'node:test'
import assert from 'node:assert/strict'
import {defaultRoom} from '../room-model.js'
import {roomAvatarSnapshot} from '../room-avatar-handoff.js'
import {ROOM_CONTEXT_KEY,ROOM_ENTRY_STATE,ROOM_AUTH_REVISION,ROOM_LOCK_KEY,ROOM_LOGOUT_KEY,beginRoomContext,readRoomContext,clearRoomContext,invalidateRoomAuthentication,minimalRoomAvatar,roomHomeURL} from '../room-context.js'
function storage(){
 const map=new Map
 return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)}
}
const initial=()=>({
 sessionStorage:storage(),localStorage:storage(),
 location:{href:'http://localhost/GCC/lab/RoomWalkingReview/index.html?d2review=1',search:'?d2review=1'},
 document:{referrer:'http://localhost/GCC/?profile=test&d2review=1'},
 history:{state:null,replaceState(s){this.state=s}},
 crypto:{randomUUID:()=> '7f3b2457-3f7b-4480-8863-1ee52a518697'}
})
const selected=(key='pixelday.test.wardrobe.v1')=>roomAvatarSnapshot({avatarType:2,face:{model:13,color:'#e7b697',photo:'RAW_PRIVATE_FACE'},hair:{variant:'navel-wave',color:'#342312',model:53,shape:'waist',sprite:'RAW_PRIVATE_HAIR'}},{top:{id:'photo-top-1',cat:'top',name:'private label',color:'#321127',sprite:'RAW_PRIVATE_SPRITE'},inner:{id:'my-inner',cat:'top',layerRole:'inner',name:'private label',color:'#ffffff',photo:'RAW_PRIVATE_PHOTO'},skirt:{id:'photo-skirt-3',cat:'skirt',hemPct:137,color:'#123456'}},key)

test('new home -> same entry reload preserves exact room and selected slots, no profile/photos/labels',()=>{
 const w=initial(),room={...defaultRoom(),wall:'sage',window:'arch'}
 beginRoomContext(room,selected(),w,100)
 const entry=readRoomContext(w,200)
 assert.deepEqual(entry.layout,room);assert.equal(entry.layout.objects.length,5)
 assert.equal(entry.avatar.outfit[1].slot,'inner')
 assert.equal(entry.avatar.appearance.hair.variant,'navel-wave')
 assert.equal(entry.avatar.appearance.hair.color,'#342312')
 const raw=w.sessionStorage.getItem(ROOM_CONTEXT_KEY)
 assert(!raw.includes('RAW_PRIVATE'));assert(!raw.includes('private label'));assert.equal(w.history.state[ROOM_ENTRY_STATE],entry.entry)
 assert.equal(JSON.parse(raw).phase,'active')
 assert.deepEqual(readRoomContext(w,300),entry)
 assert.equal(roomHomeURL(entry,w),'http://localhost/GCC/index.html?profile=test&d2review=1')
})
test('active context is not used on direct or copied URL with no matching history entry',()=>{
 const w=initial()
 beginRoomContext(defaultRoom(),selected(),w,100);assert(readRoomContext(w,200))
 w.history.state=null;w.document.referrer=''
 assert.equal(readRoomContext(w,300),null)
 assert.equal(w.sessionStorage.getItem(ROOM_CONTEXT_KEY),null)
})
test('fresh entry overrides prior room/outfit and home boundary discards old records',()=>{
 const w=initial()
 beginRoomContext(defaultRoom(),selected(),w,100);assert(readRoomContext(w,200))
 clearRoomContext(w)
 assert.equal(readRoomContext(w,300),null)
 w.document.referrer='http://localhost/GCC/index.html'
 const newer={...defaultRoom(),wall:'gray',objects:[]}
 const old=selected('pixelday.web.v1');old.outfit=[old.outfit[2]]
 beginRoomContext(newer,old,w,400)
 const next=readRoomContext(w,500)
 assert.deepEqual(next.layout,newer);assert.equal(next.profileKey,'pixelday.web.v1');assert.equal(next.avatar.outfit.length,1)
})
test('pending entry rejects stale, mismatching referrer/profile and public review',()=>{
 for(const mutate of [w=>{w.document.referrer='http://localhost/GCC/'},w=>{w.document.referrer='http://other.example/GCC/?profile=test'},w=>{w.document.referrer='http://localhost/GCC/lab/RoomWalkingReview/index.html'},w=>{w.location.search='?review=3D-04'},w=>{w.document.referrer=''}]){
  const w=initial()
  beginRoomContext(defaultRoom(),selected(),w,100);mutate(w)
  assert.equal(readRoomContext(w,200),null)
 }
 const w=initial()
 beginRoomContext(defaultRoom(),selected(),w,100);assert.equal(readRoomContext(w,61001),null)
})
test('logout/lock/auth revision invalidates the same-tab active room, no credentials copied',()=>{
 for(const [key,value] of [[ROOM_LOGOUT_KEY,'logout-event'],[ROOM_LOCK_KEY,'raw-passkey-credential'],[ROOM_AUTH_REVISION,'revision-change']]){
  const w=initial()
  beginRoomContext(defaultRoom(),selected(),w,100);assert(readRoomContext(w,200))
  w.localStorage.setItem(key,value)
  assert.equal(readRoomContext(w,300),null)
  assert.equal(w.sessionStorage.getItem(ROOM_CONTEXT_KEY),null)
 }
 const w=initial()
 w.localStorage.setItem(ROOM_LOCK_KEY,'raw-passkey-credential')
 beginRoomContext(defaultRoom(),selected(),w,100)
 assert(!w.sessionStorage.getItem(ROOM_CONTEXT_KEY).includes('raw-passkey-credential'))
 invalidateRoomAuthentication(w)
 assert.equal(readRoomContext(w,200),null)
})
test('malformed storage/layout/avatar, duplicate slots, invalid IDs and stale active entry are rejected',()=>{
 for(const mutate of [r=>r.layout.objects[0].x=-1,r=>r.avatar.outfit.push(r.avatar.outfit[0]),r=>r.avatar.outfit[0].id='x/y',r=>r.avatar.profileKey='unknown',r=>r.entry='bad',r=>r.avatar.outfit[0].photo='RAW_PRIVATE',r=>r.avatar.appearance.extra='RAW_PRIVATE',r=>r.fullProfile={}]){
  const w=initial();beginRoomContext(defaultRoom(),selected(),w,100)
  const raw=JSON.parse(w.sessionStorage.getItem(ROOM_CONTEXT_KEY));mutate(raw)
  w.sessionStorage.setItem(ROOM_CONTEXT_KEY,JSON.stringify(raw))
  assert.equal(readRoomContext(w,200),null)
 }
 const w=initial();beginRoomContext(defaultRoom(),selected(),w,100);assert(readRoomContext(w,200))
 assert.equal(readRoomContext(w,86400101),null)
 w.sessionStorage.setItem(ROOM_CONTEXT_KEY,'{broken')
 assert.equal(readRoomContext(w,300),null)
})
