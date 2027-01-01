// Remote Type2 uses only bundled public catalog IDs. Never reads IndexedDB, local profile or user-uploaded artwork.
import * as T from 'three'
import {BUILTIN_SHARED,validateSharedAppearance} from './shared-appearance.js'
import {installCatalog,garment,prepareCatalogRows} from '../../catalog.js?v=54-layers'
import {loadType2WalkingAssets,renderWalkingArtwork} from '../../studio120.js?v=56-color'
import {buildV2RoomRig} from './v2-room-rig.js?v=gcc283-head'
import {loadPublicReviewAvatar} from './avatar-state.js'
import {d2Mode} from '../../d2-preview-layers.js'
let ready
async function assets(){
 if(!ready)ready=(async()=>{const r=await fetch(new URL('../../assets/test-garments.json?v=56-colors',import.meta.url))
 if(!r.ok)throw Error('공용 옷 목록 오류');installCatalog(await prepareCatalogRows(await r.json()));await loadType2WalkingAssets()})().catch(e=>{ready=null;throw e})
 return ready
}
export async function buildSharedType2Rig(value){
 const safe=value?validateSharedAppearance(value):null
 await assets()
 let context
 if(safe?.schema===2){
  const appearance={avatarType:2},look={}
  for(const item of safe.garments){const cat=BUILTIN_SHARED[item.id],row=garment({...item,cat});if(!row)throw Error('공용 옷 누락');look[cat]=row}
  const snapshot={appearance,outfit:Object.values(look)},artwork=d2Mode()?{look,hairVariant:'original'}:renderWalkingArtwork(appearance,look);context={snapshot,artwork}
 }else context=await loadPublicReviewAvatar(2,{skipRaster:d2Mode()})
 const rig=await buildV2RoomRig(T,context,{remote:true})
 rig.metadata={...rig.metadata,sharedAppearance:safe}
 if(typeof rig.dispose!=='function')rig.dispose=()=>{
  const geometries=new Set(),materials=new Set(),textures=new Set()
  rig.avatar.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){materials.add(m);if(m.map)textures.add(m.map)}})
  for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose()
 }
 return rig
}
