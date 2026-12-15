const lengths={short:'숏',bob:'단발',medium:'중단발',chest:'가슴',waist:'허리'};
const finishes={
  short:{straight:'깔끔한 숏컷',wave:'텍스처 숏컷'},
  bob:{straight:'일자 단발',wave:'웨이브 단발'},
  medium:{straight:'레이어드 중단발',wave:'웨이브 중단발',pony:'묶은 중단발'},
  chest:{straight:'가슴 길이 생머리',wave:'가슴 길이 웨이브',pony:'낮게 묶은 머리'},
  waist:{straight:'허리 길이 생머리',wave:'허리 길이 웨이브',pony:'포니테일'}
};
const tones=['#fff0df','#f7d9c0','#edbf9d','#daa37d','#c28963','#a76d4f','#89563e','#6d4132','#503127'];

export function setupOnboarding({save,storeHair,read,preview:renderPreview}) {
  const get=id=>document.getElementById(id);
  const dialog=get('characterSetup'), palette=get('skinPalette');
  const lengthOptions=get('hairLengths'), styleOptions=get('hairStyles');
  const preview=get('characterPreview'), titles=['머리 길이를 골라 주세요','머리 스타일을 골라 주세요','피부색을 골라 주세요'];
  const hint=get('skinTouchHint'), color=get('setupHairColor');
  let step=0, length='waist',finish='wave', tone=2,timer, hairOnly=false, canClose=false;
  let current={},hairChanged=false,skinChanged=false;
  const selectedHair=()=>({shape:length,finish,color:color.value,name:finishes[length][finish]});
  const appearance=()=>({
    hair:hairChanged||!current.hair?selectedHair():current.hair,
    face:skinChanged||!current.face?{shape:current.face?.shape||'soft',color:tones[tone]}:current.face,
    hairChanged
  });
  const drawPreview=()=>renderPreview(preview,appearance());

  function options(host,entries,current,pick,thumbnails=false){
    const focus=host.contains(document.activeElement)?document.activeElement.dataset.value:null;
    host.replaceChildren(...Object.entries(entries).map(([value,name])=>{
      const option=document.createElement('button');
      option.type='button';option.className='chip';option.dataset.value=value;
      option.setAttribute('aria-pressed',String(value===current));
      if(thumbnails){
        const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');
        renderPreview(canvas,{...appearance(),hair:{...selectedHair(),finish:value},hairChanged:true});option.append(canvas);
      }
      option.append(name);option.onclick=()=>pick(value);
      return option;
    }));
    if(focus)host.querySelector(`[data-value="${focus}"]`)?.focus();
  }

  function show(index){
    step=index;
    get('characterSetupTitle').textContent=titles[index];
    get('setupStep').textContent=`${index+1} / ${hairOnly?2:3}`;
    get('hairLengthStep').hidden=index!==0;
    get('hairStyleStep').hidden=index!==1;
    get('skinStep').hidden=index!==2;
    get('setupBack').hidden=index===0;
    get('setupNext').textContent=hairOnly&&index===1?'옷장에 추가':index===2?(read().hair?'외형 저장':'시작하기'):'다음';
    get('setupClose').hidden=!canClose;
    clearTimeout(timer);hint.hidden=true;
    if(index===0)options(lengthOptions,lengths,length,value=>{
      if(length!==value){length=value;finish='straight';hairChanged=true}
      show(0);
    });
    if(index===1)options(styleOptions,finishes[length],finish,value=>{finish=value;hairChanged=true;show(1)},true);
    if(index===2){
      palette.value=String(tone);updateTone();
      hint.hidden=false;timer=setTimeout(()=>{hint.hidden=true},500);
    }
    drawPreview();
  }

  function updateTone(){
    tone=Number(palette.value);
    palette.setAttribute('aria-valuetext',`피부색 ${tone+1} / ${tones.length}`);
    get('skinSwatch').style.backgroundColor=appearance().face.color;
    drawPreview();
  }

  palette.max=String(tones.length-1);
  palette.style.setProperty('--skin-colors',tones.join(','));
  palette.oninput=()=>{skinChanged=true;updateTone()};
  color.onchange=()=>{hairChanged=true;show(1)};
  function pickTone(event){
    const {left,width}=palette.getBoundingClientRect();
    palette.value=String(Math.round(Math.max(0,Math.min(1,(event.clientX-left)/width))*(tones.length-1)));
    skinChanged=true;updateTone();
  }
  palette.onpointerdown=event=>{
    if(event.button!==0)return;
    event.preventDefault();palette.focus();palette.setPointerCapture(event.pointerId);pickTone(event);
  };
  palette.onpointermove=event=>{if(palette.hasPointerCapture(event.pointerId))pickTone(event)};
  palette.onpointerup=event=>{if(palette.hasPointerCapture(event.pointerId))pickTone(event)};

  get('setupNext').onclick=async()=>{
    if(hairOnly&&step===1){if(await storeHair(selectedHair()))dialog.close();return}
    if(step<2){show(step+1);get('characterSetupTitle').focus();return}
    if(await save(appearance()))dialog.close();
  };
  get('setupBack').onclick=()=>{show(step-1);get('characterSetupTitle').focus()};
  get('setupClose').onclick=()=>dialog.close();
  dialog.oncancel=event=>{if(!canClose)event.preventDefault()};
  dialog.onclose=()=>{clearTimeout(timer);hint.hidden=true};

  function open(hairWardrobe=false){
    hairOnly=hairWardrobe;
    current=read();
    hairChanged=hairOnly;skinChanged=false;
    canClose=hairOnly||Boolean(current.hair||current.face||current.baseSprite);
    length=Object.hasOwn(lengths,current.hair?.shape)?current.hair.shape:'waist';
    finish=Object.hasOwn(finishes[length],current.hair?.finish)?current.hair.finish:length==='waist'?'wave':'straight';
    color.value=current.hair?.color||'#755438';
    if(!color.value)color.value='#755438';
    tone=tones.indexOf(current.face?.color);if(tone<0)tone=2;
    show(0);dialog.showModal();get('characterSetupTitle').focus();
  }
  return open;
}
