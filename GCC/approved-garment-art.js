// Approved 2D renders of stock garments, isolated from the avatar.
// The original 3D files and source photographs are not part of this public asset.
const files=Object.freeze({'photo-outer-5':'v2-puffer-studio.webp','photo-outer-3':'v2-cardigan-studio.webp','photo-top-5':'v2-knit-studio.webp'})
const layers=new Map();let pending
export function loadApprovedGarmentArt(){
 return pending??=Promise.all(Object.entries(files).map(async([id,name])=>{const img=new Image();img.src=new URL('./type2/'+name+'?v=46',import.meta.url);await img.decode();const c=document.createElement('canvas');c.width=img.width;c.height=img.height;c.getContext('2d').drawImage(img,0,0);c.left=0;c.top=0;layers.set(id,c)})).catch(e=>{pending=null;layers.clear();throw e})
}
export function approvedGarmentArt(item){return layers.get(item?.id)||null}
