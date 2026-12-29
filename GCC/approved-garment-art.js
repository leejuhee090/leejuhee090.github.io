import {alignNeckline} from './neckline-warp.js'
import {clampVTip} from './body-fit-anchors.mjs'
// Derived garment layers produced by actual app photo registration on 37 authorized source photos.
async function decodeAsset(img){try{await img.decode();return img}catch(first){const retry=new Image();retry.src=img.src;try{await retry.decode();return retry}catch(e){throw Error('Asset decode failed: '+img.src+' '+e.message)}}}
 // Raw source photos and private 3D meshes are NOT included.
import {sampleLength} from './fitted-garments.js?v=photo38'
const files=Object.freeze(Object.fromEntries(Object.entries({top:5,outer:5,bottom:5,skirt:5,dress:5,shoes:5,bag:5,jewelry:2}).flatMap(([cat,n])=>Array.from({length:n},(_,i)=>['photo-'+cat+'-'+(i+1),'v2-input-photo-'+cat+'-'+(i+1)+'.webp']))))
const layers=new Map(),adjusted=new Map(),neckAdjusted=new Map(),scarfLayers=new Map();let pending
export function loadApprovedGarmentArt(){
 const load=async(id,name,map)=>{let img=new Image();img.src=new URL('./type2/'+name+'?v=56-sleeves',import.meta.url);img=await decodeAsset(img);const c=document.createElement('canvas');c.width=img.width;c.height=img.height;c.getContext('2d').drawImage(img,0,0);c.left=0;c.top=0;map.set(id,c)}
 return pending??=Promise.all([...Object.entries(files).map(([id,name])=>load(id,name,layers)),...['photo-top-2','photo-top-3','photo-top-4'].map(id=>load(id,'v2-input-'+id+'-scarf.webp',scarfLayers))]).catch(e=>{pending=null;layers.clear();scarfLayers.clear();throw e})

}
export function approvedGarmentArt(item){
 let c=layers.get(item?.id);if(!c)return null
 // Stock pure V-neck opening follows the agreed chest anchor, not the older template's lower tip.
 if(['photo-top-1','photo-top-5'].includes(item.id)&&item.necklineFit?.opening==='v'){
   const tip=clampVTip(item.necklineFit.tipY),key=item.id+':'+tip
   if(!neckAdjusted.has(key))neckAdjusted.set(key,alignNeckline(c,tip))
   c=neckAdjusted.get(key)
 }
 if(!['dress','skirt'].includes(item.cat)||!Number.isFinite(item.hemPct)||item.hemPct===sampleLength({id:item.id,cat:item.cat}))return c
 const key=item.id+':'+item.hemPct;if(adjusted.has(key))return adjusted.get(key)
 const p=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let end=0;for(let i=3;i<p.length;i+=4)if(p[i]>32)end=Math.max(end,Math.floor((i/4)/c.width))
 const pivot=item.cat==='dress'?550:Math.round(808.5195530726257+(552-811)*.9333208890548128)
 const newEnd=Math.round(808.5195530726257+(613+71*item.hemPct/100-811)*.9333208890548128)
 const out=document.createElement('canvas');out.width=550;out.height=875;out.left=0;out.top=0
 const g=out.getContext('2d');g.drawImage(c,0,0,550,pivot,0,0,550,pivot)
 if(end>pivot)g.drawImage(c,0,pivot,550,end-pivot+1,0,pivot,550,Math.max(4,newEnd-pivot))
 if(adjusted.size>=24)adjusted.delete(adjusted.keys().next().value);adjusted.set(key,out);return out
}

export const approvedScarfArt=item=>scarfLayers.get(item?.id)||null
