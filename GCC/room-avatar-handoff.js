import {v2HairId} from './v2-hair.js'
// A one-time same-tab handoff: only rendering parameters and selected garment identifiers.
// Do not serialize the full wardrobe, photos, sprites, saved looks, names of people, tokens or credentials.
export const ROOM_AVATAR_HANDOFF = 'pixelday.room-walking.avatar.v1'
const CATS = new Set(['top','bottom','skirt','outer','dress','shoes','bag','set','accessory','hat','jewelry','scarf'])
const PROFILES = new Set(['pixelday.web.v1','pixelday.test.wardrobe.v1'])
const color = v => typeof v==='string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : undefined
const model = v => Number.isInteger(v)&&v>=0&&v<60 ? v : undefined
const pick = (v,choices) => choices.includes(v)?v:undefined
const compact = o => Object.fromEntries(Object.entries(o).filter(([,v])=>v!==undefined))
const plain = v => v && typeof v==='object'&&!Array.isArray(v)
export function roomAvatarSnapshot(appearance,outfit,profileKey) {
  if(!PROFILES.has(profileKey)||!plain(appearance)||
      !([1,2].includes(appearance.avatarType)||plain(appearance.face)||plain(appearance.hair))) return null
  const face=appearance.face||{},hair=appearance.hair||{}
  const selected=[]
  for(const [slot,garment] of Object.entries(outfit||{})) {
    if(!(CATS.has(slot)||slot==='inner')||(slot==='inner'?garment?.cat!=='top'||garment?.layerRole!=='inner':garment?.cat!==slot)||typeof garment.id!=='string'||!garment.id||garment.id.length>100)continue
    const name=typeof garment.name==='string'?garment.name.slice(0,80):''
    selected.push(compact({id:garment.id,cat:garment.cat,slot:slot==='inner'?'inner':undefined,name,color:color(garment.color),
      sleeve:pick(garment.sleeve,['none','short','long','three-quarter']),
      hemPct:Number.isFinite(garment.hemPct)?Math.max(0,Math.min(250,garment.hemPct)):undefined}))
  }
  return {schema:1,appearance:{avatarType:2,
    face:compact({model:model(face.model),color:color(face.color),iris:color(face.iris)}),
    hair:compact({variant:v2HairId(hair),model:model(hair.model),shape:pick(hair.shape,['short','bob','medium','chest','waist','long']),
      finish:pick(hair.finish,['straight','wave','bun','pony','curl','braid']),color:color(hair.color),
      end:color(hair.end),ombre:typeof hair.ombre==='boolean'?hair.ombre:undefined})},
    outfit:selected,profileKey}
}
