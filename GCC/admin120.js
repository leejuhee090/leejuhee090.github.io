import {categories, drawThumb, loadItemImages} from './art.js?v=zig37';
import {lengths, finishes, tones, hairColors} from './onboarding.js?v=sample-admin';

import {styles,types,moods,drawScene,loadStudio} from './studio120.js?v=zig37';
await loadStudio();
const byId=id=>document.getElementById(id);
import {readAppearance} from './storage.js?v=zig37';
const key=new URLSearchParams(location.search).get('profile')==='test'?'pixelday.test.wardrobe.v1':'pixelday.web.v1'

let defaultFace,defaultHair
function defaults(profile){
 defaultFace=profile?.appearance?.face||{model:10,color:'#fbc59f'}
 defaultHair=profile?.appearance?.hair||{model:12,color:'#583932'}
}
defaults(await readAppearance(key))
const defaultLook={
  top:{cat:'top',color:'#738aa8',style:'street-shirt'},
  bottom:{cat:'bottom',color:'#303234',style:'street-pants'},
  shoes:{cat:'shoes',color:'#28272c',style:'street-heels'}
};
function options(id,entries){
  byId(id).replaceChildren(...entries.map(([value,label])=>new Option(label,value)));
}
function sample(title,detail,draw,thumbnail=false){
  const card=document.createElement('figure');
  card.className=thumbnail?'sample sample--thumbnail':'sample';
  const pic=document.createElement('canvas');
  pic.setAttribute('aria-hidden','true');
  draw(pic);
  const caption=document.createElement('figcaption');
  const heading=document.createElement('strong');
  const secondary=document.createElement('small');
  heading.textContent=title;
  secondary.textContent=detail;
  caption.append(heading,secondary);
  card.append(pic,caption);
  return card;
}
function renderHair(){
  const length=byId('lengthFilter').value;
  const color=byId('hairColorFilter').value;
  const cards=[]
  Object.keys(lengths).forEach((shape,i)=>{
   if(length&&shape!==length)return
   styles.forEach((name,j)=>{
    const model=i*12+j
    cards.push(sample('H'+String(model+1).padStart(2,'0')+' '+name,lengths[shape]+' · '+(hairColors[color]||color),c=>drawScene(c,defaultLook,null,{face:defaultFace,hair:{...defaultHair,model,color,ombre:color===defaultHair.color&&defaultHair.ombre}})))
   })
  })
  byId('hairCards').replaceChildren(...cards)
}
options('lengthFilter',[['','모든 길이'],...Object.entries(lengths)]);
function renderProfile(){
options('hairColorFilter',[[defaultHair.color||'#583932','내 머리색'],...Object.entries(hairColors).filter(([v])=>v!==defaultHair.color)]);
byId('hairColorFilter').value=defaultHair.color||'#583932';
byId('faceCards').replaceChildren();


renderHair();
for(let model=0;model<60;model++){
 byId('faceCards').append(sample('F'+String(model+1).padStart(2,'0')+' '+types[Math.floor(model/10)],moods[model%10],c=>drawScene(c,defaultLook,null,{face:{...defaultFace,model},hair:defaultHair})))
}
byId('skinCards').replaceChildren(...tones.map((color,index)=>sample('피부색 '+(index+1),color.toUpperCase(),
  canvas=>drawScene(canvas,defaultLook,null,{face:{...defaultFace,color},hair:defaultHair}))));

}
for(const id of ['lengthFilter','hairColorFilter'])byId(id).addEventListener('change',renderHair);
renderProfile()
const updates=typeof BroadcastChannel==='function'?new BroadcastChannel('gcc.profile.'+key):null
if(updates)updates.onmessage=async()=>{defaults(await readAppearance(key));renderProfile();refreshGarments()}
let refreshGarments=()=>{};
try{
  const response=await fetch('./assets/test-garments.json?v=zig37');
  if(!response.ok)throw Error('samples');
  const garments=await response.json();
  await Promise.allSettled(garments.map(item=>loadItemImages([item])));
  const available=new Set(garments.map(item=>item.cat));
  options('garmentFilter',[['','모든 종류'],...Object.entries(categories).filter(([key])=>available.has(key))]);
  function renderGarments(){
    const category=byId('garmentFilter').value;
    const scope=byId('garmentScope').value;
    const visible=garments.filter(item=>!category||item.cat===category)
    byId('garmentStatus').textContent=visible.length+'개 · 전체 '+garments.length+'개'
    const get=(cat,n)=>garments.find(row=>row.id==='photo-'+cat+'-'+n)
    const cards=visible.map(item=>{
     const look={top:get('top',1),skirt:get('skirt',5)}
     if(['dress','bottom'].includes(item.cat))delete look.skirt
     if(item.cat==='dress')delete look.top
     if(item.cat==='jewelry')look.top=get('top',2)
     look[item.cat]=item
     return sample(item.name,'산곳 : '+item.store+'('+item.shop+')',c=>{
      if(scope==='flat')drawThumb(c,item)
      else drawScene(c,look,null,{face:defaultFace,hair:defaultHair})
     },scope==='flat')
    })
    byId('garmentCards').replaceChildren(...cards)
  }
  refreshGarments=renderGarments
  for(const id of ['garmentFilter','garmentScope'])byId(id).addEventListener('change',renderGarments);
  renderGarments();
  if(location.hash==='#wardrobe')byId('wardrobe').scrollIntoView()
}catch{
  byId('garmentStatus').textContent='의상·소품 샘플을 불러오지 못했어요.';
}
