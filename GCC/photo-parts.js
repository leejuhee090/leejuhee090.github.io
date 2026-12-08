import {surface} from './art.js';
import {itemFromMask,selectMask} from './wardrobe.js';

export function setupPhotoParts({preview,save,saveHair}) {
  const byId=id=>document.getElementById(id);
  const dialog=byId('partsDialog'), photo=byId('partsPhoto'), file=byId('partsFile');
  const part=byId('partType'), status=byId('partsStatus'), apply=byId('partsApply');
  let raw, pending={}, revision=0, ready=false;
  const labels={bag:'가방',coffee:'커피',hair:'머리'};
  function refresh(){
    byId('partsSummary').textContent=Object.keys(pending).map(k=>labels[k]).join(', ');
    apply.disabled=!Object.keys(pending).length;
    byId('storeHair').disabled=!pending.hair;
    return preview(byId('partsPreview'),pending);
  }
  function guide(){
    status.textContent=part.value==='hair'?'머리 자동 분리를 눌러 주세요.':'사진에서 '+labels[part.value]+' 안쪽을 눌러 주세요.';
  }
  async function extract(key,x,y){
    if(!ready)return;
    const token=++revision;
    status.textContent=labels[key]+' 영역을 분리하는 중입니다.';
    try{
      const mask=await selectMask(raw,x,y,key==='hair');
      if(token!==revision)return;
      const image=raw.getContext('2d').getImageData(0,0,raw.width,raw.height);
      const item=mask&&itemFromMask(image,mask);
      if(!item){status.textContent='대상을 찾지 못했습니다. 선명한 사진이나 다른 지점을 사용해 주세요.';return;}
      const selected=key==='hair'?{color:item.color,shape:byId('partsHairShape').value,sprite:item.sprite}:{color:item.color,sprite:item.sprite};
      pending={...pending,[key]:selected};
      await refresh();
      if(token===revision)status.textContent=labels[key]+'을 미리보기에 추가했습니다. 다른 부분을 선택할 수 있습니다.';
    }catch{
      if(token===revision)status.textContent='사진을 분리하지 못했습니다. 다시 시도해 주세요.';
    }
  }
  file.onchange=async ()=>{
    const selected=file.files[0];if(!selected)return;
    const token=++revision;
    ready=false;pending={};byId('partsWork').hidden=true;file.value='';refresh();
    const url=URL.createObjectURL(selected);
    try{
      const img=new Image();img.src=url;await img.decode();if(token!==revision)return;
      const scale=Math.min(1,720/Math.max(img.width,img.height));
      raw=surface(Math.max(1,Math.round(img.width*scale)),Math.max(1,Math.round(img.height*scale)));
      raw.getContext('2d').drawImage(img,0,0,raw.width,raw.height);
      photo.width=raw.width;photo.height=raw.height;photo.getContext('2d').drawImage(raw,0,0);
      ready=true;byId('partsWork').hidden=false;guide();
    }catch{if(token===revision)status.textContent='사진을 열지 못했습니다.'}
    finally{URL.revokeObjectURL(url)}
  };
  part.onchange=()=>{revision++;byId('partsHairControls').hidden=part.value!=='hair';guide()};
  photo.onclick=e=>{
    if(!ready||part.value==='hair')return;
    const rect=photo.getBoundingClientRect();
    const x=Math.max(0,Math.min(raw.width-1,Math.floor((e.clientX-rect.left)*raw.width/rect.width)));
    const y=Math.max(0,Math.min(raw.height-1,Math.floor((e.clientY-rect.top)*raw.height/rect.height)));
    extract(part.value,x,y);
  };
  let cursor=[.5,.5];
  photo.onkeydown=e=>{
    if(!ready||part.value==='hair')return;
    const moves={ArrowLeft:[-.04,0],ArrowRight:[.04,0],ArrowUp:[0,-.04],ArrowDown:[0,.04]};
    if(moves[e.key]){e.preventDefault();cursor=cursor.map((v,i)=>Math.max(0,Math.min(.99,v+moves[e.key][i])));
      const ctx=photo.getContext('2d');ctx.drawImage(raw,0,0);ctx.strokeStyle='#ffcb31';ctx.lineWidth=3;ctx.strokeRect(cursor[0]*raw.width-5,cursor[1]*raw.height-5,10,10);
    }
    if(e.key==='Enter'||e.key===' '){e.preventDefault();extract(part.value,Math.floor(raw.width*cursor[0]),Math.floor(raw.height*cursor[1]));}
  };
  byId('extractHair').onclick=()=>extract('hair',0,0);
  byId('partsHairShape').onchange=e=>{if(pending.hair){pending.hair.shape=e.target.value;refresh()}};
  byId('clearParts').onclick=()=>{revision++;pending={};refresh();guide()};
  byId('storeHair').onclick=()=>{
    if(pending.hair&&saveHair({...pending.hair,name:byId('partsHairName').value.trim()}))dialog.close();
  };
  apply.onclick=()=>{if(save(pending.hair?{...pending,hair:{...pending.hair,name:byId('partsHairName').value.trim()}}:pending))dialog.close()};
  dialog.addEventListener('close',()=>{revision++;ready=false;raw=null;pending={};photo.width=1;photo.height=1;file.value='';byId('partsHairName').value='';byId('storeHair').disabled=true;apply.disabled=true;status.textContent='';byId('partsWork').hidden=true});
}
