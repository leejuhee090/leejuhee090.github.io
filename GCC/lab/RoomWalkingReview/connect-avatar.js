// Model review and adapter registry; no movement, room storage or transport assumptions.
import * as T from 'three'
import {loadWalkingAvatar,loadPublicReviewAvatar} from './avatar-state.js'
import {createAvatarRig} from './avatar-rig.js'
import {createAvatarAdapters} from './avatar-adapters.js'
import {ACTIVE_AVATAR_ADAPTER} from './avatar-design.js'
import {validateSharedAppearance} from './shared-appearance.js'
const CURRENT='studio120-extruded-art.v1', VOLUME='studio120-type2-volumetric.v1', VOLUME2='studio120-type2-volumetric.v2'
const REVIEW_MODELS={'3D-02':CURRENT,'3D-03':VOLUME,'3D-04':VOLUME2,'3D-05':CURRENT}
const adapters=createAvatarAdapters()
adapters.register(CURRENT,({snapshot,artwork})=>createAvatarRig(T,snapshot,artwork))
adapters.register(VOLUME,async({snapshot,artwork})=>{
 const {createVolumetricRigAsync}=await import('./avatar-volumetric.js')
 return createVolumetricRigAsync(T,snapshot,artwork)
})
adapters.register(VOLUME2,async({snapshot,artwork})=>{
 const {createVolumetricRigV2Async}=await import('./avatar-volumetric-v2.js')
 return createVolumetricRigV2Async(T,snapshot,artwork)
})
const $=id=>document.getElementById(id)
const title=$('avatarSource'),details=$('avatarSourceDetail'),review=$('modelReview'),feedback=$('modelReviewStatus')
const currentBtn=$('modelCurrent'),volumeBtn=$('modelVolume'),volume2Btn=$('modelVolume2')
const set=(heading,description)=>{if(title)title.textContent=heading;if(details)details.textContent=description}
const result={status:'example',appearance:null,outfitIds:[],missing:[],adapter:null,previewOnly:false}
let context=null,busy=false
function controls(){
 if(!context)return
 const connected=window.__liveRoomLab?.getState?.().connected===true
 currentBtn.disabled=busy||connected;volumeBtn.disabled=busy||connected||context.snapshot.appearance.avatarType!==2
 volume2Btn.disabled=busy||connected||context.snapshot.appearance.avatarType!==2
 currentBtn.setAttribute('aria-pressed',String(result.adapter===CURRENT))
 volumeBtn.setAttribute('aria-pressed',String(result.adapter===VOLUME))
 volume2Btn.setAttribute('aria-pressed',String(result.adapter===VOLUME2))
}
async function selectAdapter(id){
 if(!context||busy||window.__liveRoomLab?.getState?.().connected===true||![CURRENT,VOLUME,VOLUME2].includes(id)||id!==CURRENT&&context.snapshot.appearance.avatarType!==2)return false
 if(id===result.adapter)return true
 busy=true;controls()
 if(feedback)feedback.textContent='모델을 준비하고 있어요.'
 let rig=null
 try{
  rig=await adapters.build(id,context)
  const accepted=await window.__room3d.installArtRig(rig)
  if(accepted===false)throw Error('Rig unsupported')
  result.adapter=id
  const actual=window.__room3d.getState().rig
  result.renderedGarmentIds=Array.isArray(actual?.garmentIds)?actual.garmentIds.slice():[]
  result.unsupportedGarmentIds=Array.isArray(actual?.unsupportedGarmentIds)?actual.unsupportedGarmentIds.slice():[]
  if(id===VOLUME||id===VOLUME2){
   set(id===VOLUME2?'입체형 v2 개선 · 검수 후보':'입체형 v1 · 검수 후보','기존 Type 2 원본 기반 별도 3D 모델이에요. 실제 사용 디자인으로 확정하지 않았어요.'+(result.previewOnly?' 공용 검수 착장만 사용합니다.':''))
   if(feedback)feedback.textContent='입체형 후보를 표시했어요. 옆과 뒷모습, 걸을 때 옷의 형태를 비교해 보세요.'+(result.unsupportedGarmentIds.length?' 아직 연결할 수 없는 의상 '+result.unsupportedGarmentIds.length+'개는 생략했어요.':'')
  }else{
   set(result.previewOnly?'공용 검수 캐릭터 · 3D 근사':'현재 캐릭터 · 3D 근사 모델',
      (result.outfitIds.length?'선택 착장 '+result.outfitIds.length+'개 연결. ':'')+
      '기존 정면 그림을 사용했으며, 옆·뒷면 입체 형태는 검수용 근사입니다.'+
      (context.snapshot.appearance.avatarType===2?' Type 2는 기존 앱과 같은 고정 얼굴·헤어입니다.':'')+
      (result.missing.length?' 일부 자산을 연결하지 못했어요.':''))
   if(feedback)feedback.textContent='기존 3D 근사 모델을 표시했어요.'
  }
  return true
 }catch(error){
  // Failed model preparation never replaces the previous working rig.
  try{rig?.dispose?.()}catch{}
  if(feedback)feedback.textContent='이 디자인을 열지 못했어요. 기존 모델을 유지합니다.'
  console.warn('3D avatar adapter:',error?.message)
  return false
 }finally{busy=false;controls()}
}
// Called only after the owner explicitly chooses the built-in sharing button. No user profile or image is serialized.
function getShareableCurrent(){
 if(result.status!=='connected'||result.previewOnly||context?.snapshot.appearance.avatarType!==2||result.missing.length||result.unsupportedGarmentIds?.length)return null
 const garments=context.snapshot.outfit.map(i=>({id:i.id,...(Number.isFinite(i.hemPct)?{hemPct:Math.round(i.hemPct)}:{})}))
 if(!result.renderedGarmentIds||garments.some(i=>!result.renderedGarmentIds.includes(i.id)))return null
 return validateSharedAppearance({schema:2,model:result.adapter,garments}) // v2 remains local-only until its remote adapter is separately validated.
}
window.__roomAvatarReview={getState:()=>structuredClone(result),selectAdapter,getShareableCurrent}
function showReview(){
 if(!review)return
 review.hidden=false
 const source=context.artwork.front,canvas=$('originalAvatar')
 if(source&&canvas){const g=canvas.getContext('2d');g.clearRect(0,0,canvas.width,canvas.height);g.drawImage(source,0,0,canvas.width,canvas.height)}
 currentBtn.onclick=()=>void selectAdapter(CURRENT);volumeBtn.onclick=()=>void selectAdapter(VOLUME);volume2Btn.onclick=()=>void selectAdapter(VOLUME2)
 if(context.snapshot.appearance.avatarType!==2)feedback.textContent='둥근 입체형 후보는 Type 2부터 검수 중이에요.'
 for(const b of document.querySelectorAll('[data-model-angle]'))b.onclick=()=>{
  const angle=b.dataset.modelAngle
  if(window.__room3d?.inspectAvatar)window.__room3d.inspectAvatar(angle==='reset'?null:Number(angle)*Math.PI/180)
 }
 controls()
 window.addEventListener('pixelday-live-state',controls)
}
async function connect(){
 const bridge=window.__room3d
 if(!bridge?.installArtRig){
  try{sessionStorage.removeItem('pixelday.room-walking.avatar.v1')}catch{}
  set('3D 모델을 열 수 없어요','기존 홈 캐릭터와 옷장은 변경하지 않았어요.')
  result.status='unsupported';return
 }
 try{
  set('캐릭터 연결 중','현재 외형 및 착장에 맞춘 로컬 3D 모델을 준비하고 있어요.')
  const requested=new URLSearchParams(location.search).get('review')
  const reviewAdapter=Object.hasOwn(REVIEW_MODELS,requested)?REVIEW_MODELS[requested]:null
  result.previewOnly=requested==='3D-01'||Boolean(reviewAdapter)
  const loaded=reviewAdapter?await loadPublicReviewAvatar(requested==='3D-05'?1:2):result.previewOnly?null:await loadWalkingAvatar()
  if(!loaded){set('공통 3D 예시 캐릭터','홈에서 캐릭터와 착장을 설정한 후 들어오면 현재 설정을 연결해요.');return}
  context=loaded
  const {snapshot,missing=[]}=loaded
  result.appearance=structuredClone(snapshot.appearance)
  result.outfitIds=snapshot.outfit.map(i=>i.id)
  result.missing=Array.isArray(missing)?missing.slice(0,12).map(String):[]
  const accepted=await selectAdapter(reviewAdapter||ACTIVE_AVATAR_ADAPTER)
  if(!accepted)throw Error('Rig unsupported')
  result.status='connected'
  showReview()
 }catch(error){
  result.status='failed'
  set('공통 예시로 표시 중','현재 외형·착장을 연결하지 못했어요. 이전 설정이나 옷장은 수정하지 않았어요.')
  console.warn('3D avatar connection:',error?.message)
 }
}
connect()
