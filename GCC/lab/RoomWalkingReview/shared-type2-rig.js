// Remote Type2 uses only bundled public catalog IDs. Never reads IndexedDB, local profile or user-uploaded artwork.
import * as T from 'three'
import {BUILTIN_SHARED,validateSharedAppearance} from './shared-appearance.js'
import {installCatalog,garment} from '../../catalog.js?v=photo38'
import {loadType2WalkingAssets,renderWalkingArtwork} from '../../studio120.js?v=photo38'
import {createAvatarRig} from './avatar-rig.js'
let ready
async function assets(){
 if(!ready)ready=(async()=>{const r=await fetch(new URL('../../assets/test-garments.json?v=photo38',import.meta.url))
 if(!r.ok)throw Error('공용 옷 목록 오류');installCatalog(await r.json());await loadType2WalkingAssets()})().catch(e=>{ready=null;throw e})
 return ready
}
export async function buildSharedType2Rig(value){
 const safe=validateSharedAppearance(value)
 if(safe?.schema!==2)throw Error('지원하지 않는 공유 디자인')
 await assets()
 const appearance={avatarType:2},look={}
 for(const item of safe.garments){const cat=BUILTIN_SHARED[item.id],row=garment({...item,cat});if(!row)throw Error('공용 옷 누락');look[cat]=row}
 const snapshot={appearance,outfit:Object.values(look)},artwork=renderWalkingArtwork(appearance,look)
 const rig=safe.model==='studio120-type2-volumetric.v1'?
  await (await import('./avatar-volumetric.js')).createVolumetricRigAsync(T,snapshot,artwork,{remote:true}):createAvatarRig(T,snapshot,artwork)
 rig.metadata={...rig.metadata,sharedAppearance:safe}
 if(typeof rig.dispose!=='function')rig.dispose=()=>{
  const geometries=new Set(),materials=new Set(),textures=new Set()
  rig.avatar.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){materials.add(m);if(m.map)textures.add(m.map)}})
  for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose()
 }
 return rig
}
