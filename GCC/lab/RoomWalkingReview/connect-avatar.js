// Adapter from the current GCC character/art pipeline to the independent walking engine.
// No avatar design assumptions inside movement or room synchronization.
import * as T from 'three'
import {loadWalkingAvatar} from './avatar-state.js'
import {createAvatarRig} from './avatar-rig.js'
import {createAvatarAdapters} from './avatar-adapters.js'
import {ACTIVE_AVATAR_ADAPTER} from './avatar-design.js'
const adapters=createAvatarAdapters()
adapters.register('studio120-extruded-art.v1',({snapshot,artwork})=>createAvatarRig(T,snapshot,artwork))
const title=document.getElementById('avatarSource')
const details=document.getElementById('avatarSourceDetail')
const set=(heading,description)=>{if(title)title.textContent=heading;if(details)details.textContent=description}
const result={status:'example',appearance:null,outfitIds:[],missing:[]}
window.__roomAvatarReview={getState:()=>structuredClone(result)}
async function connect(){
 const bridge=window.__room3d
 if(!bridge?.installArtRig){
  try{sessionStorage.removeItem('pixelday.room-walking.avatar.v1')}catch{}
  set('3D 모델을 열 수 없어요','기존 홈 캐릭터와 옷장은 변경하지 않았어요.')
  result.status='unsupported'
  return
 }
 try{
  set('캐릭터 연결 중','현재 외형 및 착장에 맞춘 로컬 3D 모델을 준비하고 있어요.')
  const loaded=await loadWalkingAvatar()
  if(!loaded){set('공통 3D 예시 캐릭터','홈에서 캐릭터와 착장을 설정한 후 들어오면 현재 설정을 연결해요.');return}
  const {snapshot,artwork,missing=[]}=loaded
  const rig=await adapters.build(ACTIVE_AVATAR_ADAPTER,{snapshot,artwork})
  const accepted=await bridge.installArtRig(rig)
  if(accepted===false)throw Error('Rig unsupported')
  result.status='connected'
  result.appearance=structuredClone(snapshot.appearance)
  result.outfitIds=snapshot.outfit.map(i=>i.id)
  result.missing=Array.isArray(missing)?missing.slice(0,12).map(String):[]
  set('현재 캐릭터 · 3D 근사 모델',
      (result.outfitIds.length?'선택 착장 '+result.outfitIds.length+'개 연결. ':'')+
      '기존 정면 그림을 사용했으며, 옆·뒷면 입체 형태는 검수용 근사입니다.'+
      (snapshot.appearance.avatarType===2?' Type 2는 기존 앱과 같은 고정 얼굴·헤어입니다.':'')+
      (result.missing.length?' 일부 자산을 연결하지 못했어요.':''))
 }catch(error){
  result.status='failed'
  set('공통 예시로 표시 중','현재 외형·착장을 연결하지 못했어요. 이전 설정이나 옷장은 수정하지 않았어요.')
  console.warn('3D avatar adapter:',error?.message)
 }
}
connect()
