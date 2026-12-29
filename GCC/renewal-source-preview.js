// Private, opt-in visual QA. Never change the saved character or selected clothes.
if(new URLSearchParams(location.search).get('reviewArt')==='d3'){
 try{
  const resp=await fetch('./assets/admin-review/manifest.json',{cache:'no-store'}),m=resp.ok?await resp.json():null
  if(m?.privateReview===true&&m.source==='D3-A'&&m.roomSourcePreview===true){
   const base='./assets/admin-review/',sortKey=ids=>ids.slice().sort().join('|')
   const keyFor=canvas=>sortKey((canvas.dataset.garments||'').split(/\s+/).filter(Boolean))
   const outfits=new Map([
    [sortKey(['photo-dress-3','photo-outer-3','photo-shoes-1']),{hero:'d3-room-source.webp',thumb:'d3-forecast-original.webp'}],
    [sortKey(['photo-dress-1','photo-outer-3','photo-shoes-1']),{hero:'d3-forecast-dress1-cardigan.webp',thumb:'d3-forecast-dress1-cardigan.webp'}],
    [sortKey(['photo-dress-2','photo-outer-3','photo-shoes-1']),{hero:'d3-forecast-dress2-cardigan.webp',thumb:'d3-forecast-dress2-cardigan.webp'}],
   ])
   const room=document.getElementById('roomScene'),canvas=document.getElementById('landscape'),weather=document.getElementById('weatherLooks')
   const hero=new Image();hero.id='renewalD3Preview';hero.alt='D3-A 원본 착장 검수 이미지';hero.hidden=true;room.append(hero)
   const badge=document.createElement('span');badge.className='review-art-badge';badge.textContent='D3-A 원본 시안';badge.hidden=true;room.append(badge)
   let heroRevision=0,currentHero=''
   function applyHero(){
    const source=outfits.get(keyFor(canvas))?.hero
    if(!source){heroRevision++;currentHero='';hero.hidden=true;badge.hidden=true;delete room.dataset.reviewArt;return}
    if(currentHero===source&&!hero.hidden)return
    const revision=++heroRevision;currentHero=source;hero.src=base+source
    hero.decode().then(()=>{if(revision!==heroRevision)return;hero.hidden=false;badge.hidden=false;room.dataset.reviewArt='d3'}).catch(()=>{})
   }
   function applyWeather(){
    for(const c of weather.querySelectorAll('canvas.weather-avatar')){
     const source=outfits.get(keyFor(c))?.thumb,existing=c.parentElement.querySelector('img.review-d3-weather')
     if(!source){if(existing)existing.remove();c.hidden=false;continue}
     if(existing?.dataset.source===source){c.hidden=true;continue}
     if(existing)existing.remove()
     const img=new Image();img.className='weather-avatar review-d3-weather';img.dataset.source=source;img.alt='D3-A 동일 착장 검수 이미지';img.src=base+source
     c.before(img);c.hidden=true
    }
   }
   new MutationObserver(applyHero).observe(canvas,{attributes:true,attributeFilter:['data-garments']})
   new MutationObserver(applyWeather).observe(weather,{childList:true,subtree:true,attributes:true,attributeFilter:['data-garments']})
   applyHero();applyWeather()
  }
 }catch{}
}
