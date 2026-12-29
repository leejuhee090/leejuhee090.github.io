// Public repository design archive only. A review shortlist never modifies an avatar or wardrobe.
const $=id=>document.getElementById(id)
const archive=(id,name,dir,summary,group='archive')=>({id,name,group,summary,src:'./avatar-history/'+dir+'/view.webp',source:'./avatar-history/'+dir+'/view.webp'})
const models=[
 {id:'APP-01',name:'Type 1 · 얼굴·헤어 선택형',group:'current',summary:'앱에서 얼굴·머리·색상을 바꿀 수 있는 기존 캐릭터. 동일한 기본 옷 조합으로 비교합니다.',canvasType:1},
 {id:'APP-02',name:'Type 2 · 현재 매끈한 인형',group:'current',summary:'현재 앱에서 고정 얼굴과 머리 원본, 의상을 따로 사용합니다.',canvasType:2},
 {id:'3D-01',name:'공통 3D 예시',group:'three',summary:'실제 입체 관절과 자연스러운 걷기 검수용. 기존 개인 캐릭터 원본이 아닙니다.',src:'./assets/avatar-review/3d-sample.webp',source:'./lab/RoomWalkingReview/index.html?review=3D-01'},
 {id:'3D-02',name:'Type 2 기존 3D 근사',group:'three',summary:'현재 의상과 정면 원본을 연결한 3D 근사. 옆·뒷면은 추정입니다.',src:'./assets/avatar-review/3d-extruded.webp',source:'./lab/RoomWalkingReview/index.html?review=3D-02'},
 {id:'3D-03',name:'Type 2 입체형 v1',group:'three',summary:'둥근 머리·볼·의상과 실제 보행을 검수한 별도 입체 후보. 운영 기본값이 아닙니다.',src:'./assets/avatar-review/3d-volume-v1.webp',source:'./lab/RoomWalkingReview/index.html?review=3D-03'},
 {id:'3D-04',name:'Type 2 입체형 v2 개선',group:'three',summary:'v1 대비 개선한 별도 모델. 비교 후 선택하며 기존 디자인을 덮어쓰지 않습니다.',src:'./assets/avatar-review/3d-volume-v2.webp',source:'./lab/RoomWalkingReview/index.html?review=3D-04'},
 {id:'3D-05',name:'Type 1 기존 3D 근사',group:'three',summary:'얼굴·헤어 선택형 Type 1의 공용 착장을 기존 3D 어댑터로 연결한 검수. 측후면은 실제 원본이 아닌 근사입니다.',src:'./assets/avatar-review/3d-type1.webp',source:'./lab/RoomWalkingReview/index.html?review=3D-05'},
 archive('H-01','Type 2 원본 보관','01-type2','모듈형 얼굴·몸 레이어 원본. 현재 Type 2 계열 기준.'),
 archive('H-02','Type 3 · 새 얼굴/비율','02-type3','기존 Type 2에서 얼굴과 전신 비율을 다시 검토한 시안.'),
 archive('H-03','애니 표정·입술','03-anime','눈 표정 및 입술 조정 실험.'),
 archive('H-04','Type 3.1 · 헤어 구역','04-cut','앞머리와 두상 구조를 구분한 시안.'),
 archive('H-05','Type 3.2 · 턱선/명암','05-32','정면 얼굴형과 명암 검토.'),
 archive('H-06','Type 3.3 · 유아 비율','06-33','유아 비율 실험. 이전 기록에서 제외된 후보.'),
 archive('H-07','Type 3.4 · 눈매/얼굴','07-34','눈매·얼굴형 및 사선 비교.'),
 archive('H-08','Type 3.5 · 입술','08-35','도톰한 입술을 검토한 얼굴 시안.'),
 archive('H-09','Type 3.6 · 입체 실험','09-36','Blender 입체 구조 실험. 이후 기록에서 제외됨.'),
 archive('H-10','Type 3.7 · 눈코입 간격','10-37','비율 조정 실험. 이후 기록에서 제외됨.'),
 archive('H-11','Type 3.5 Satin','12-satin','기존 아트 변경 기록에서 얼굴 기준으로 보관한 시안. 바로 교체 가능한 3D 모델은 검증되지 않았습니다.'),
 archive('HAIR-01','기장별 30종','13-hair30','같은 캐릭터에 적용할 머리 변형입니다. 캐릭터 디자인 30개가 아닙니다.','hair'),
 archive('HAIR-02','Hair Curves 5종','14-strands','Blender 머리 생성 실험.','hair'),
 archive('HAIR-03','웹툰 헤어 6종','15-webtoon','SVG 앞뒤 레이어를 사용한 헤어 변형.','hair'),
 archive('HAIR-04','잔머리 정리 헤어 6종','16-clean','기존 웹툰 헤어의 정리된 변형.','hair')
]
const groups={current:'현재 앱',three:'3D 검수',archive:'원본 기록',hair:'헤어 변형'}
const KEY='pixelday.avatar.review.shortlist.v1'
let shortlist=new Set(),filter='all'
try{const saved=JSON.parse(localStorage.getItem(KEY)||'[]');shortlist=new Set(Array.isArray(saved)?saved.filter(id=>models.some(m=>m.id===id)):[])}catch{}
const el=(tag,text='',cls='')=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n}
let studio
async function drawCurrent(canvas,type){
 try{
  if(!studio)studio=(async()=>{
    const [{loadStudio,drawScene},{loadCatalog,sample}]=await Promise.all([import('./studio120.js?v=type2-room31'),import('./catalog.js?v=photo38')])
    await Promise.all([loadStudio(),loadCatalog()])
    const look=Object.fromEntries(['photo-dress-3','photo-outer-3','photo-shoes-1'].map(id=>{const item=sample(id);return[item.cat,item]}))
    return{drawScene,look}
  })().catch(e=>{studio=null;throw e})
  const {drawScene,look}=await studio
  if(canvas.isConnected)drawScene(canvas,look,null,{avatarType:type,face:{model:13,color:'#e7b697',iris:'#624d42'},hair:{model:49,shape:'waist',color:'#583932',end:'#c27a65',ombre:true}})
 }catch{if(canvas.isConnected){const p=canvas.parentElement;p?.replaceChildren(el('p','현재 캐릭터 원본을 열지 못했습니다.'))}}
}
function toggle(id,button){
 const before=shortlist.has(id)
 if(before)shortlist.delete(id);else shortlist.add(id)
 try{localStorage.setItem(KEY,JSON.stringify([...shortlist]))}catch{/* selection still visible for this session */}
 button.setAttribute('aria-pressed',String(!before));button.textContent=!before?'후보에서 빼기':'후보에 담기'
 $('shortlistStatus').textContent='후보 '+shortlist.size+'개'
 if(filter==='shortlist'&&before)render()
}
function card(model){
 const article=el('article','','card');article.dataset.modelId=model.id
 const visual=el('div','','visual')
 if(model.canvasType){const canvas=el('canvas');canvas.width=550;canvas.height=875;canvas.setAttribute('aria-label',model.name+' 동일 착장 미리보기');visual.append(canvas);queueMicrotask(()=>void drawCurrent(canvas,model.canvasType))}
 else{const image=el('img');image.src=model.src;image.alt=model.name;image.loading='lazy';image.onerror=()=>visual.replaceChildren(el('p','원본 미리보기를 열지 못했습니다.'));visual.append(image)}
 const label=el('div','','label');label.append(el('span',groups[model.group],'tag'),el('span',model.id,'code'))
 const actions=el('div','','actions'),button=el('button',shortlist.has(model.id)?'후보에서 빼기':'후보에 담기')
 button.type='button';button.setAttribute('aria-pressed',String(shortlist.has(model.id)));button.onclick=()=>toggle(model.id,button)
 actions.append(button)
 if(model.source){const link=el('a',model.group==='three'?'3D 검수 열기':'원본 보기');link.href=model.source;actions.append(link)}
 article.append(visual,label,el('h2',model.name),el('p',model.summary),actions)
 return article
}
function render(){
 const visible=models.filter(m=>filter==='all'||filter==='shortlist'&&shortlist.has(m.id)||m.group===filter)
 $('cards').replaceChildren(...visible.map(card))
 if(!visible.length)$('cards').append(el('p','아직 선택한 후보가 없어요. 전체 목록에서 마음에 드는 후보를 담아 보세요.','empty'))
 $('count').textContent=visible.length+'개 디자인 / 변형'
 $('shortlistStatus').textContent='후보 '+shortlist.size+'개'
 for(const button of document.querySelectorAll('[data-filter]'))button.setAttribute('aria-pressed',String(button.dataset.filter===filter))
}
for(const button of document.querySelectorAll('[data-filter]'))button.onclick=()=>{filter=button.dataset.filter;render()}
render()
