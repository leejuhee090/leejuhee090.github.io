import {approvedGarmentArt} from './approved-garment-art.js?v=56-sleeves'
import {D2_PUBLIC} from './release-mode.js'
// Selected body 2D path. Static stock layers are actual D2 renderings, while
// customised or newly registered photos generate local 3D-to-2D snapshots on demand.
const IDs=Object.entries({top:5,outer:5,bottom:5,skirt:5,dress:5,shoes:5,bag:5,jewelry:2}).flatMap(([cat,n])=>Array.from({length:n},(_,i)=>'photo-'+cat+'-'+(i+1)))
export const d2Mode=()=>D2_PUBLIC
let assets=null,loading
function loadImg(name){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('D2 layer missing '+name));im.src=new URL('./type2/d2-rendered/'+name+'.webp',import.meta.url)})}
export async function loadD2Layers(){
 if(!d2Mode())return
 const badge=document.getElementById('typeSwitch')?.querySelector('.v2-label');if(badge)badge.textContent='V2 · D-2'
 if(assets)return assets
 return loading??=Promise.all([fetch(new URL('./assets/d2-stock-palette.json',import.meta.url)).then(r=>{if(!r.ok)throw Error('D2 palette missing');return r.json()}),Promise.all(['body','base','neutral-top','neutral-bottom','neutral-socks',...IDs].map(async id=>[id,await loadImg(id)]))]).then(([palette,rows])=>assets={palette,layers:new Map(rows)}).catch(e=>{loading=null;throw e})
}
const results=new Map(),pending=new Map(),failed=new Set()
let active=0
const slots=['shoes','bottom','skirt','inner','top','dress','set','outer','bag','jewelry','scarf','accessory','hat']
const previewTokens=new WeakMap();let previewSeq=0;const previewKey=p=>{if(!p||typeof p!=='object')return null;if(!previewTokens.has(p))previewTokens.set(p,++previewSeq);return previewTokens.get(p)};
// Exact content identity, bounded interning; equal-length photos must not
// reuse a different garment's cached preview.
const sourceTokens=new Map();let sourceSeq=0;
const sourceKey=s=>{if(typeof s!=='string')return null;if(!sourceTokens.has(s)){if(sourceTokens.size>=96)sourceTokens.delete(sourceTokens.keys().next().value);sourceTokens.set(s,++sourceSeq)}return sourceTokens.get(s)};
const info=item=>[item.id,item.cat,item.color,item.hemPct,item.sleeve,item.garmentRecipe,item.necklineFit,item.materialOpacity,item.accentColor,item.scarfColor,item.scarfAttachment,item.layerRole,item.layerMode,item.scarfOpacity,item.blouseOpacity,item.backHemExtra,item.originalItemId,item.estimatedPattern,item.colorSamples,item.colorAccuracy,sourceKey(item.sprite),sourceKey(item.backSprite),previewKey(item.preview)];
export const d2OutfitRenderKey=look=>JSON.stringify(slots.filter(k=>look[k]).map(k=>[k,info(look[k])]));
const keyFor=d2OutfitRenderKey
function staticMatch(i){return assets?.layers.has(i.id)&&assets.palette[i.id]?.color?.toLowerCase()===i.color?.toLowerCase()&&i.layerRole!=='inner'&&!i.sprite&&i.materialOpacity!==55&&i.materialOpacity!==80}
function drawStatic(p,look){
 p.drawImage(assets.layers.get('body'),0,0)
 if(![look.top,look.inner,look.outer,look.dress,look.set].some(i=>i&&staticMatch(i)))p.drawImage(assets.layers.get('neutral-top'),0,0)
 if(![look.bottom,look.skirt,look.dress,look.set].some(i=>i&&staticMatch(i)))p.drawImage(assets.layers.get('neutral-bottom'),0,0)
 if(!look.shoes||!staticMatch(look.shoes))p.drawImage(assets.layers.get('neutral-socks'),0,0)
 for(const k of slots){const i=look[k];if(i&&staticMatch(i))p.drawImage(assets.layers.get(i.id),0,0)}
}
function request(look,key){if(pending.has(key)||failed.has(key)||active>=6)return;const saved=Object.fromEntries(Object.entries(look).map(([slot,item])=>[slot,item.id?item:{...item,id:'d2-temp-'+slot}]));active++;const work=import('./lab/RoomWalkingReview/d2-sprite-service.js?v=gcc283-head').then(m=>m.renderD2Outfit(saved)).then(c=>{if(results.size>=24)results.delete(results.keys().next().value);results.set(key,c)}).catch(e=>{failed.add(key);console.warn('D2 local preview:',e.message)}).finally(()=>{active--;pending.delete(key);window.dispatchEvent(new CustomEvent('pixelday:d2preview',{detail:{key,failed:failed.has(key)}}))});pending.set(key,work)}
export function paintD2Clothes(p,look){if(!d2Mode()||!assets)return false;const key=keyFor(look),ready=results.get(key);if(ready){p.drawImage(ready,0,0);return true}
 drawStatic(p,look)
 const requiresNative=Object.values(look).some(i=>!staticMatch(i)||i.cat==='dress'||i.cat==='skirt')||!!(look.inner||look.top&&look.outer||look.dress&&look.outer)
 if(requiresNative){request(look,key);p.save();p.font='20px system-ui';p.fillStyle='#555';p.textAlign='center';if(!failed.has(key))p.fillText('입혀보는 중…',275,840);else p.fillText('착용 미리보기를 확인해 주세요.',275,840);p.restore()}
 return true
}
export const d2PreviewStatus=look=>{const key=keyFor(look);return results.has(key)?'ready':failed.has(key)?'failed':pending.has(key)?'working':'static'}
export function d2PreviewMetrics(){return {ready:results.size,pending:pending.size,failed:failed.size,active}}
if(d2Mode())window.__d2PreviewMetrics=d2PreviewMetrics

export function d2RegisteredSourceLayer(item){return assets?.palette[item?.id]?.color===item?.color?approvedGarmentArt(item):null}
