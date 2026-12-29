import {normalizeV2Appearance,v2HairId} from '../../v2-hair.js'
import { categories, garment, installCatalog, isUpload, prepareCatalogRows } from '../../catalog.js?v=54-layers'
import { loadItemImages } from '../../art.js?v=56-color'
import { loadStudio, loadType2WalkingAssets, renderWalkingArtwork } from '../../studio120.js?v=56-color'

export const AVATAR_KEY = 'pixelday.room-walking.avatar.v1'
const allowedProfiles = new Set(['pixelday.web.v1', 'pixelday.test.wardrobe.v1'])
const hex = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : undefined
const model = v => Number.isInteger(v) && v >= 0 && v < 60 ? v : undefined
const pick = (v, values) => values.includes(v) ? v : undefined
export function validateWalkingSnapshot(raw) {
  if (raw?.schema !== 1 || !allowedProfiles.has(raw.profileKey) || ![1,2].includes(raw.appearance?.avatarType) || !Array.isArray(raw.outfit)) return null
  const a = raw.appearance, f = a.face || {}, h = a.hair || {}
  const outfit = [], seen = new Set()
  for (const item of raw.outfit.slice(0, 20)) {
    const slot=item?.slot==='inner'&&item?.cat==='top'?'inner':item?.cat
    if (!item || typeof item.id !== 'string' || !item.id || item.id.length > 100 || !Object.hasOwn(categories, item.cat) || seen.has(slot)) continue
    seen.add(slot)
    outfit.push({id:item.id, cat:item.cat,...(slot==='inner'?{slot:'inner'}:{}), name:typeof item.name === 'string' ? item.name.slice(0,80) : '', color:hex(item.color),
      sleeve:pick(item.sleeve,['none','short','long','three-quarter','regular']), hemPct:Number.isFinite(item.hemPct) ? Math.min(250,Math.max(0,item.hemPct)) : undefined})
  }
  return {schema:1, profileKey:raw.profileKey, appearance:{avatarType:2, face:{model:model(f.model),color:hex(f.color),iris:hex(f.iris)},hair:{variant:v2HairId(h),model:model(h.model),shape:pick(h.shape,['short','bob','medium','chest','waist','long']),finish:typeof h.finish==='string' ? h.finish.slice(0,40) : undefined,color:hex(h.color),end:hex(h.end),ombre:h.ombre===true}}, outfit}
}

// Only an existing profile and the selected fitted sprites may be read. No photos store, upgrade or write.
function selectedUploads(key, ids) {
  if (!ids.size || !globalThis.indexedDB) return Promise.resolve([])
  return new Promise(resolve => {
    const request = indexedDB.open('pixelday')
    request.onupgradeneeded = () => { request.transaction.abort() }
    request.onerror = request.onblocked = () => resolve([])
    request.onsuccess = () => {
      const db = request.result
      if (!db.objectStoreNames.contains('profiles')) { db.close(); return resolve([]) }
      try {
        const tx = db.transaction('profiles','readonly'), read = tx.objectStore('profiles').get(key)
        tx.oncomplete = () => { db.close(); resolve((read.result?.items || []).filter(i => ids.has(i.id) && isUpload(i))) }
        tx.onabort = () => { db.close(); resolve([]) }
      } catch { db.close(); resolve([]) }
    }
  })
}

export async function loadWalkingAvatar() {
  let raw
  try { raw = sessionStorage.getItem(AVATAR_KEY); sessionStorage.removeItem(AVATAR_KEY) } catch { return null }
  if (!raw) return null
  let snapshot
  try { snapshot = validateWalkingSnapshot(JSON.parse(raw)) } catch { return null }
  if (!snapshot) return null
  const response = await fetch(new URL('../../assets/test-garments.json?v=56-colors',import.meta.url))
  if (!response.ok) throw Error('옷 원본을 읽을 수 없어요.')
  installCatalog(await prepareCatalogRows(await response.json()))
  const ids = new Set(snapshot.outfit.filter(i=>!garment(i)).map(i=>i.id)), uploads = await selectedUploads(snapshot.profileKey,ids)
  const look = {}, missing = []
  for (const item of snapshot.outfit) {
    const stored = uploads.find(i=>i.id===item.id && i.cat===item.cat), approved = garment(item) || garment(stored)
    if (!approved) {missing.push(item.id);continue}
    if (Number.isFinite(item.hemPct) && ['skirt','dress'].includes(item.cat)) look[item.slot||item.cat]={...approved,hemPct:item.hemPct}
    else look[item.slot||item.cat]=approved
  }
  // Decode one by one so a broken selected photo never invents a substitute or hides other clothes.
  for (const [cat,item] of Object.entries(look)) {
    try { await loadItemImages([item]) } catch { missing.push(item.id); delete look[cat] }
  }
  await loadType2WalkingAssets()
  return {snapshot, artwork:renderWalkingArtwork(snapshot.appearance,look), missing, source:'current-studio120-front-artwork'}
}

// Public fixed fixture for the review catalogue. Never reads local profile storage or uploaded assets.
export async function loadPublicReviewAvatar(type=2,{skipRaster=false}={}){
 if(![1,2].includes(type))throw Error('지원하지 않는 검수 타입')
 const response=await fetch(new URL('../../assets/test-garments.json?v=56-colors',import.meta.url))
 if(!response.ok)throw Error('공용 검수 옷을 불러오지 못했어요.')
 installCatalog(await prepareCatalogRows(await response.json()))
 const appearance={avatarType:2,face:{model:13,color:'#e7b697',iris:'#624d42'},hair:{model:49,shape:'waist',color:'#583932',variant:'original',end:'#583932',ombre:false}}
 const outfit=[{id:'photo-dress-3',cat:'dress',hemPct:43},{id:'photo-outer-3',cat:'outer'},{id:'photo-shoes-1',cat:'shoes'}]
 const look={}
 for(const item of outfit){const approved=garment(item);if(!approved)throw Error('검수용 옷이 없어요.');look[item.cat]=approved}
 await loadType2WalkingAssets()
 const snapshot={appearance,outfit}
 return {snapshot,artwork:skipRaster?{look,hairVariant:v2HairId(appearance.hair)}:renderWalkingArtwork(appearance,look),missing:[],source:'public-catalogue-fixture'}
}
