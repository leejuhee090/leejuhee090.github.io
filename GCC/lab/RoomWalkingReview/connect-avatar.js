import {readRoomContext} from '../../room-context.js?v=gcc279-room'
// All current room entry points use the single V2 family. Old design history is not a selectable runtime.
import * as T from 'three'
import {loadWalkingAvatar,loadPublicReviewAvatar} from './avatar-state.js?v=gcc279-room'
import {buildV2RoomRig,V2_ROOM,V2_NATIVE} from './v2-room-rig.js?v=gcc283-head'
import {validateSharedAppearance} from './shared-appearance.js'
const $=id=>document.getElementById(id)
const set=(h,d)=>{$('avatarSource').textContent=h;$('avatarSourceDetail').textContent=d}
const result={status:'loading',appearance:null,outfitIds:[],missing:[],adapter:null,previewOnly:false}
let context
function getShareableCurrent(){
 if(context?.snapshot?.outfit?.some(i=>i.slot==='inner'))return null
 if(result.status!=='connected'||result.previewOnly||result.missing.length||result.unsupportedGarmentIds?.length)return null
 const garments=context.snapshot.outfit.map(i=>({id:i.id,...(Number.isFinite(i.hemPct)?{hemPct:Math.round(i.hemPct)}:{})}))
 if(garments.some(i=>!result.renderedGarmentIds?.includes(i.id)))return null
 // Sharing transport still restricts the wire vocabulary; no implicit permission or private model uploads.
 return validateSharedAppearance({schema:2,model:result.adapter==='studio120-d2-articulated.v1'?result.adapter:V2_ROOM,garments})
}
window.__roomAvatarReview={getState:()=>structuredClone(result),selectAdapter:async id=>id===result.adapter,getShareableCurrent}
async function connect(){
 try{
  set('V2 캐릭터 연결 중','선택한 V2 헤어와 옷을 불러오고 있어요.')
  const requested=new URLSearchParams(location.search).get('review')
  const selected=await loadWalkingAvatar()
  context=selected||await loadPublicReviewAvatar(2);result.previewOnly=!!requested||!selected
  result.appearance=structuredClone(context.snapshot.appearance)
  result.outfitIds=context.snapshot.outfit.map(i=>i.id);result.missing=context.missing||[]
  const rig=await buildV2RoomRig(T,context)
  if(selected&&readRoomContext()?.entry!==selected.entry){rig.dispose?.();return}
  if(!window.__room3d?.installArtRig(rig)){rig.dispose?.();throw Error('Rig unsupported')}
  const actual=window.__room3d.getState().rig
  result.adapter=actual?.actualNativeD2?actual.artAdapter:actual?.sourceGeometry?V2_NATIVE:V2_ROOM;result.renderedGarmentIds=actual?.garmentIds||[];result.unsupportedGarmentIds=actual?.unsupportedGarmentIds||[]
  result.status='connected'
  set(actual?.actualNativeD2?'V2 · D-2 캐릭터':'V2 · D3-A 캐릭터',actual?.sourceGeometry?'원본 입체 바디와 선택 머리 · 실제 모델':'원본 얼굴 기반 V2 입체 근사 · 개인 원본 모델은 별도 검수판')
  const review=$('modelReview');review.hidden=false
  const canvas=$('originalAvatar'),p=canvas.getContext('2d');p.drawImage(context.artwork.front,0,0,canvas.width,canvas.height)
  $('modelReviewStatus').textContent=actual?.sourceGeometry?'원본 모델 · '+(actual.hairVariant||'original'):'V2 입체 근사 · 앞/옆/뒤를 검수하세요.'
  for(const b of document.querySelectorAll('[data-model-angle]'))b.onclick=()=>window.__room3d.inspectAvatar(b.dataset.modelAngle==='reset'?null:Number(b.dataset.modelAngle)*Math.PI/180)
 }catch(error){
  result.status='failed';set('V2 캐릭터를 불러오지 못했어요','기존 캐릭터로 자동 변경하지 않습니다. 다시 열어 주세요.');console.warn('V2 room connection:',error.message)
 }
}
connect()
