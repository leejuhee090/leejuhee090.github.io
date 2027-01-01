// Local, same-tab room entry. Not an authentication token or shared-room transport.
// Persist only the validated room and the selected V2 rendering parameters/IDs.
// History state binds the session record to the current room entry; reload keeps it,
// a different/direct entry does not. Home, profile changes and logout invalidate it.
import {isRoom,copyRoom} from './room-model.js?v=room1'
import {ROOM_AVATAR_HANDOFF,roomAvatarSnapshot} from './room-avatar-handoff.js?v=54-layers'

export const ROOM_CONTEXT_KEY='pixelday.room3d.active.v1'
export const ROOM_ENTRY_STATE='pixeldayRoomEntry'
export const ROOM_AUTH_REVISION='pixelday.room.auth-revision.v1'
export const ROOM_LOCK_KEY='pixelday.local.lock.v1'
export const ROOM_LOGOUT_KEY='pixelday.logout'
const OLD_LAYOUT='pixelday.room3d.handoff.v1'
const PROFILES=new Set(['pixelday.web.v1','pixelday.test.wardrobe.v1'])
const ENTRY=/^[a-z0-9-]{36}$/i
const ID=/^[A-Za-z0-9_-]{1,100}$/
const CATS=new Set(['top','bottom','skirt','outer','dress','shoes','bag','set','accessory','hat','jewelry','scarf'])
const PENDING_MS=60_000,ACTIVE_MS=24*60*60*1000
const plain=v=>v!=null&&Object.getPrototypeOf(v)===Object.prototype
const exact=(v,keys)=>plain(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k))
const present=v=>v!==null
// Non-secret change-detection stamp for the logout event only. Never read or
// retain the passkey credential, beyond checking whether a device lock exists.
function eventStamp(v){
 let n=2166136261
 for(const c of v||'')n=Math.imul(n^c.charCodeAt(0),16777619)
 return n>>>0
}
function authState(w){
 const s=w.localStorage
 return {revision:eventStamp(s.getItem(ROOM_AUTH_REVISION)),locked:present(s.getItem(ROOM_LOCK_KEY)),logout:eventStamp(s.getItem(ROOM_LOGOUT_KEY))}
}
function equalAuth(a,b){
 return plain(a)&&Object.keys(a).length===3&&a.revision===b.revision&&a.locked===b.locked&&a.logout===b.logout
}
// Validate the lightweight snapshot again before using any selected uploads.
// Drop labels (which can be user-entered), unknown fields, images and all profile
// data. An invalid identifier/category/duplicate slot makes the context invalid.
export function minimalRoomAvatar(raw){
 if(!plain(raw)||raw.schema!==1||!PROFILES.has(raw.profileKey)||
   !plain(raw.appearance)||raw.appearance.avatarType!==2||!plain(raw.appearance.face)||!plain(raw.appearance.hair)||
   !Array.isArray(raw.outfit)||raw.outfit.length>20)return null
 const outfit={}
 for(const g of raw.outfit){
  const slot=g?.slot==='inner'?'inner':g?.cat
  if(!plain(g)||!CATS.has(g.cat)||!ID.test(g.id||'')||
    (g.slot!==undefined&&g.slot!=='inner')||(slot==='inner'&&g.cat!=='top')||Object.hasOwn(outfit,slot))return null
  outfit[slot]={...g,layerRole:slot==='inner'?'inner':undefined}
 }
 const snapshot=roomAvatarSnapshot(raw.appearance,outfit,raw.profileKey)
 if(!snapshot||snapshot.outfit.length!==raw.outfit.length)return null
 snapshot.outfit=snapshot.outfit.map(({name,...g})=>g)
 return snapshot
}
export function clearRoomContext(w=window){
 try{
  for(const key of [ROOM_CONTEXT_KEY,OLD_LAYOUT,ROOM_AVATAR_HANDOFF])w.sessionStorage.removeItem(key)
 }catch{}
}
// Call on actual account-lock registration/removal or logout. A separate
// non-authenticating numeric generation invalidates other tabs and in-flight
// visuals without storing any credential material.
export function invalidateRoomAuthentication(w=window){
 clearRoomContext(w)
 try{
  const before=Number(w.localStorage.getItem(ROOM_AUTH_REVISION))||0
  w.localStorage.setItem(ROOM_AUTH_REVISION,String(Math.max(Date.now(),before+1)))
 }catch{}
}
export function beginRoomContext(layout,appearance,w=window,now=Date.now()){
 const avatar=minimalRoomAvatar(appearance)
 clearRoomContext(w)
 if(!isRoom(layout)||!avatar)throw Error('Invalid room entry')
 const record={schema:1,entry:w.crypto.randomUUID(),phase:'pending',createdAt:now,profileKey:avatar.profileKey,auth:authState(w),layout:copyRoom(layout),avatar}
 w.sessionStorage.setItem(ROOM_CONTEXT_KEY,JSON.stringify(record))
 return record.entry
}
function fromHome(w,profileKey){
 // Accept only known same-origin home URLs, with the matching profile. The
 // first entry must originate from the home button, not a public fixture URL.
 if(w.location.search&&new URLSearchParams(w.location.search).has('review'))return false
 if(!w.document.referrer)return false
 const source=new URL(w.document.referrer),home=new URL('../../index.html',w.location.href)
 const folder=home.pathname.replace(/index\.html$/,'')
 return source.origin===home.origin&&(source.pathname===home.pathname||source.pathname===folder)&&
  (source.searchParams.get('profile')==='test')===(profileKey==='pixelday.test.wardrobe.v1')
}
export function readRoomContext(w=window,now=Date.now()){
 try{
  // No migration from unbound one-shot records or public-review URLs.
  w.sessionStorage.removeItem(OLD_LAYOUT);w.sessionStorage.removeItem(ROOM_AVATAR_HANDOFF)
  const str=w.sessionStorage.getItem(ROOM_CONTEXT_KEY)
  if(!str)return null
  if(str.length>32_000)throw Error('Oversized room')
  const r=JSON.parse(str),avatar=minimalRoomAvatar(r?.avatar)
  if(!exact(r,['schema','entry','phase','createdAt','profileKey','auth','layout','avatar'])||r.schema!==1||!ENTRY.test(r.entry||'')||!['pending','active'].includes(r.phase)||
    !Number.isFinite(r.createdAt)||now<r.createdAt||
    now-r.createdAt>(r.phase==='pending'?PENDING_MS:ACTIVE_MS)||
    !avatar||JSON.stringify(avatar)!==JSON.stringify(r.avatar)||r.profileKey!==avatar.profileKey||
    !equalAuth(r.auth,authState(w))||!isRoom(r.layout)||
    new URLSearchParams(w.location.search).has('review'))throw Error('Invalid room context')
  if(r.phase==='pending'){
   if(!fromHome(w,r.profileKey))throw Error('Not a home entry')
   w.history.replaceState({...w.history.state,[ROOM_ENTRY_STATE]:r.entry},'')
   r.phase='active'
   r.avatar=avatar
   w.sessionStorage.setItem(ROOM_CONTEXT_KEY,JSON.stringify(r))
  }else if(w.history.state?.[ROOM_ENTRY_STATE]!==r.entry)throw Error('Not the active room entry')
  return {entry:r.entry,profileKey:r.profileKey,layout:copyRoom(r.layout),avatar}
 }catch{
  clearRoomContext(w)
  return null
 }
}
export const isRoomAuthStorageChange=e=>e.key===null||[ROOM_AUTH_REVISION,ROOM_LOCK_KEY,ROOM_LOGOUT_KEY].includes(e.key)
export function roomHomeURL(context,w=window){
 const url=new URL('../../index.html',w.location.href)
 if(context?.profileKey==='pixelday.test.wardrobe.v1')url.searchParams.set('profile','test')
 if(new URLSearchParams(w.location.search).get('d2review')==='1'){url.searchParams.set('d2review','1');if(new URLSearchParams(w.location.search).get('d2head')==='original')url.searchParams.set('d2head','original')}
 return url.href
}
export function sampleRoomURL(w=window){
 // Discard the current history entry marker on explicit invalidation. Keeping
 // d2review is a renderer choice, not personal wardrobe data.
 const url=new URL(w.location.href)
 url.searchParams.delete('profile')
 url.searchParams.delete('review')
 url.hash=''
 return url.href
}
