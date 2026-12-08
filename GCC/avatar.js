const $ = id => document.getElementById(id);

export function setupAvatar({current,preview,save}) {
  const photo = $('avatarPhoto');
  const input = $('avatarFile');
  const mode = $('avatarMode');
  const help = $('avatarHelp');
  const options = $('avatarOptions');
  const apply = $('avatarApply');
  const faceShape = $('avatarFaceShape');
  const hairShape = $('avatarHairShape');
  let samples = {};
  let revision = 0;
  let ready = false;

  function targets() {
    return mode.value === 'both' ? ['face','hair'] : [mode.value];
  }
  function nextPart() {
    return targets().find(part=>!samples[part]);
  }
  function appearance() {
    const result = {...current()};
    if(samples.face)result.face={color:samples.face,shape:faceShape.value};
    if(samples.hair){
      result.hair={color:samples.hair,shape:hairShape.value};
      result.reference={...result.reference,hair:false};
    }
    return result;
  }
  function update() {
    const needed=nextPart();
    $('avatarFaceField').hidden=!targets().includes('face');
    $('avatarHairField').hidden=!targets().includes('hair');
    help.textContent=!ready?'얼굴과 머리가 잘 보이는 사진을 골라 주세요.':
      needed==='face'?'사진에서 그림자가 적은 볼이나 이마를 눌러 주세요.':
      needed==='hair'?'사진에서 머리카락 가운데의 색을 눌러 주세요.':
      '사진의 색과 선택한 모양으로 그린 픽셀 친구를 미리 볼 수 있어요.';
    apply.disabled=!ready||Boolean(needed);
    if(ready)preview($('avatarPreview'),appearance());
  }
  function restart() {
    samples={};
    faceShape.value=current().face?.shape||'soft';
    hairShape.value=current().hair?.shape||'long';
    update();
  }
  input.onchange=async ()=>{
    const file=input.files[0];
    if(!file)return;
    const token=++revision;
    ready=false;photo.hidden=true;options.hidden=true;restart();
    const url=URL.createObjectURL(file);
    try {
      const image=new Image();image.src=url;await image.decode();
      if(token!==revision)return;
      const scale=Math.min(1,750/Math.max(image.width,image.height));
      photo.width=Math.max(1,Math.round(image.width*scale));
      photo.height=Math.max(1,Math.round(image.height*scale));
      photo.getContext('2d',{willReadFrequently:true}).drawImage(image,0,0,photo.width,photo.height);
      ready=true;photo.hidden=false;options.hidden=false;update();
    } catch {
      if(token===revision)help.textContent='사진을 열 수 없어요. 다른 사진을 골라 주세요.';
    } finally {
      URL.revokeObjectURL(url);input.value='';
    }
  };
  photo.onclick=event=>{
    if(!ready)return;
    const part=nextPart()||targets().at(-1);
    const rect=photo.getBoundingClientRect();
    const x=Math.min(photo.width-1,Math.max(0,Math.floor((event.clientX-rect.left)*photo.width/rect.width)));
    const y=Math.min(photo.height-1,Math.max(0,Math.floor((event.clientY-rect.top)*photo.height/rect.height)));
    const left=Math.max(0,x-2),top=Math.max(0,y-2);
    const pixels=photo.getContext('2d').getImageData(left,top,Math.min(5,photo.width-left),Math.min(5,photo.height-top)).data;
    const sum=[0,0,0];let count=0;
    for(let i=0;i<pixels.length;i+=4){if(pixels[i+3]<128)continue;for(let j=0;j<3;j++)sum[j]+=pixels[i+j];count++}
    if(!count)return;
    samples[part]='#'+sum.map(value=>Math.round(value/count).toString(16).padStart(2,'0')).join('');
    update();
  };
  mode.onchange=restart;
  faceShape.onchange=update;
  hairShape.onchange=update;
  apply.onclick=()=>{if(!apply.disabled&&save(appearance()))$('settingsDialog').close()};
  $('settingsDialog').addEventListener('close',()=>{
    revision++;ready=false;input.value='';photo.width=1;photo.height=1;photo.hidden=true;options.hidden=true;restart();
  });
  restart();
}
