import {D2_PUBLIC} from '../../release-mode.js'
import {createVolumetricRigV2Async} from './avatar-volumetric-v2.js'
export const V2_ROOM='studio120-type2-volumetric.v2'
export const V2_NATIVE='studio120-d3-native-stock37.v1'
let manifest
async function nativeAvailable(){
 if(!manifest)manifest=fetch(new URL('../../assets/admin-review/manifest.json',import.meta.url)).then(r=>r.ok?r.json():null).catch(()=>null)
 const m=await manifest;return m?.privateReview===true||m?.runtimeV2===true
}
// The original geometry is used when its private assets are installed and the outfit is supported.
// Unsupported arbitrary photo/layer combinations use V2 volume with the same current source-derived artwork;
// never fall back to a retired character or replace stored clothing selections.
export async function buildV2RoomRig(T,context,{remote=false}={}){
 if(D2_PUBLIC){const {createD2WardrobeRig}=await import('./avatar-d2-wardrobe.js?v=gcc283-head');return createD2WardrobeRig(T,context.snapshot,context.artwork)}
 if(await nativeAvailable()){
  try{
   const {createD3NativeWardrobeRigAsync}=await import('./avatar-d3-native-stock37.js')
   const rig=await createD3NativeWardrobeRigAsync(T,context.snapshot,context.artwork,{inspectBare:true})
   rig.metadata={...rig.metadata,avatarRevision:'v2-d3a',hairVariant:context.artwork.hairVariant,sourceGeometry:true}
   return rig
  }catch(error){console.info('Native V2 outfit limited:',error.message)}
 }
 const rig=await createVolumetricRigV2Async(T,context.snapshot,context.artwork,{remote})
 rig.metadata={...rig.metadata,avatarRevision:'v2-d3a',hairVariant:context.artwork.hairVariant,sourceGeometry:false,source:'V2 source-derived front and rounded geometric body approximation'}
 return rig
}
