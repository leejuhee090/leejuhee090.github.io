import { ROOM_AVATAR_HANDOFF } from './room-avatar-handoff.js?v=54-layers'
import { ROOM_ASSETS,ROOM_CHOICES,ROOM_LIMIT,defaultRoom,copyRoom,isRoom,addRoomObject,changeRoomObject,deleteRoomObject,roomDrawOrder } from './room-model.js?v=room1'
const el=(tag,cls='',label='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=label;return n}
const $=(id)=>document.getElementById(id)
function button(label,cls,fn){const b=el('button',cls,label);b.type='button';b.onclick=fn;return b}
function sprite(node,asset) {
  const a=ROOM_ASSETS[asset]
  node.style.setProperty('--tile-x',a.col*50+'%')
  node.style.setProperty('--tile-y',a.row*50+'%')
  node.style.setProperty('--foot',-a.foot+'%')
  node.dataset.asset=asset
  node.classList.add('room-sprite')
}
function objectNode(o,editing,selected) {
  const a=ROOM_ASSETS[o.asset],n=el(editing?'button':'div','room-object room-object-'+a.layer)
  if(editing) {
    n.type='button'
    n.setAttribute('aria-label',a.label+' 선택')
    n.setAttribute('aria-pressed',String(selected===o.id))
  } else n.setAttribute('aria-hidden','true')
  n.dataset.roomObject=o.id
  n.style.left=o.x/10+'%'
  n.style.top=o.y/10+'%'
  n.style.width=a.width*o.scale/100+'%'
  sprite(n,o.asset)
  n.append(el('span','room-fallback',a.label))
  return n
}
function paint(stage,layout,editing=false,selected=null) {
  stage.dataset.wall=layout.wall;stage.dataset.floor=layout.floor;stage.dataset.window=layout.window
  const layers=Object.fromEntries(['wall','rug','floor'].map(k=>[k,stage.querySelector('[data-room-layer="'+k+'"]')]))
  for(const n of Object.values(layers))n.replaceChildren()
  for(const o of roomDrawOrder(layout))layers[ROOM_ASSETS[o.asset].layer].append(objectNode(o,editing,selected))
}
function copyCanvas(from,to) {
  if(!from?.width||!from.height)return
  to.width=from.width;to.height=from.height
  to.getContext('2d').drawImage(from,0,0)
}
function previewMarkup(stage) {
  const wall=el('div','room-wall'), floor=el('div','room-floor'), base=el('div','room-baseboard')
  const window=el('div','room-window room-editor-window'), view=document.createElement('canvas')
  view.id='roomEditorWeather';view.setAttribute('aria-hidden','true');window.append(view)
  const portrait=document.createElement('canvas');portrait.className='room-editor-portrait';portrait.id='roomEditorAvatar';portrait.setAttribute('aria-hidden','true')
  stage.append(wall,floor,base)
  for(const k of ['wall','rug','floor']){const layer=el('div','room-object-layer room-layer-'+k);layer.dataset.roomLayer=k;stage.append(layer)}
  stage.append(window,portrait)
}
export function setupRoomEditor({read,readAvatar,save}) {
  const stage=$('roomScene'), editor=$('roomEditorPreview'), dialog=$('roomEditorDialog'),
    palette=$('roomPalette'),list=$('roomObjectSelect'), status=$('roomEditorStatus'), size=$('roomScale'),
    saveBtn=$('roomSave'),cancelBtn=$('roomCancel'),controls=$('roomObjectControls')
  let draft=null, baseline=null, selected=null, tab='furniture', busy=false, drag=null
  let focusReturn=null
  previewMarkup(editor)
  const image=new Image()
  image.onload=()=>document.documentElement.classList.add('room-sprites-ready')
  image.onerror=()=>document.documentElement.classList.remove('room-sprites-ready')
  image.src=new URL('./assets/room-furniture.png',import.meta.url).href
  function home(layout){paint(stage,copyRoom(layout))}
  function selectedObject(){return draft?.objects.find(o=>o.id===selected)}
  function setSelected(id){selected=draft?.objects.some(o=>o.id===id)?id:null;renderDraft()}
  function announce(msg){status.textContent=msg}
  function redrawPreview(){if(draft)paint(editor,draft,true,selected)}
  function renderDraft() {
    if(!draft)return
    redrawPreview()
    list.replaceChildren(new Option('선택 없음',''),...draft.objects.map((o,i)=>new Option((i+1)+'. '+ROOM_ASSETS[o.asset].label,o.id)))
    list.value=selected||''
    const object=selectedObject()
    controls.hidden=!object
    if(object){size.value=String(object.scale);$('roomScaleValue').textContent=object.scale+'%'}
    $('roomCount').textContent=draft.objects.length+' / '+ROOM_LIMIT+'개'
    saveBtn.disabled=busy||!isRoom(draft)
    list.disabled=size.disabled=$('roomReset').disabled=$('roomEditorClose').disabled=busy
    for(const b of controls.querySelectorAll('[data-room-move]'))b.disabled=busy
    for(const b of $('roomEditorTabs').querySelectorAll('button'))b.disabled=busy
    for(const b of palette.querySelectorAll('.room-finish-btn'))b.disabled=busy
    $('roomDelete').disabled=busy||!object
    for(const b of palette.querySelectorAll('[data-add-asset]'))b.disabled=busy||draft.objects.length>=ROOM_LIMIT
  }
  function setting(group,k) {
    if(busy)return
    draft={...draft,[group]:k}
    renderPalette();renderDraft()
  }
  function renderPalette() {
    palette.replaceChildren()
    for(const b of $('roomEditorTabs').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.roomTab===tab))
    if(tab==='finish'){
      for(const [group,options] of Object.entries(ROOM_CHOICES)) {
        const row=el('div','room-finish-row'), title=el('strong','',({wall:'벽',floor:'바닥',window:'창문'})[group]), groupWrap=el('div','room-finish-options')
        row.append(title,groupWrap)
        for(const [k,label] of Object.entries(options)){
          const b=button(label,'room-finish-btn',()=>setting(group,k))
          b.setAttribute('aria-pressed',String(draft[group]===k))
          groupWrap.append(b)
        }
        palette.append(row)
      }
      return
    }
    for(const [asset,a] of Object.entries(ROOM_ASSETS).filter(([,a])=>a.category===tab)) {
      const b=button('','room-palette-item',()=>{
        if(busy)return
        const id=crypto.randomUUID()
        const next=addRoomObject(draft,asset,id)
        if(!next){announce('가구와 소품은 최대 '+ROOM_LIMIT+'개까지 추가할 수 있어요.');return}
        draft=next;selected=id;renderDraft();announce(a.label+'을 추가했어요.')
      })
      b.dataset.addAsset=asset
      const thumb=el('span','room-palette-thumb');sprite(thumb,asset);thumb.append(el('span','room-fallback',a.label))
      b.append(thumb,el('span','',a.label));palette.append(b)
    }
  }
  function start(which='furniture') {
    if(busy||dialog.open)return
    focusReturn=document.activeElement
    draft=copyRoom(read());baseline=JSON.stringify(draft);selected=null;tab=which
    copyCanvas($('landscape'),$('roomEditorAvatar'));copyCanvas($('weatherWindow'),$('roomEditorWeather'))
    renderPalette();renderDraft();announce('가구를 눌러 선택한 뒤 끌거나 이동 버튼으로 위치를 바꾸세요.')
    dialog.showModal()
  }
  $('roomEdit').onclick=()=>start()
  // 같은 탭에서 방 배치와 최소 외형/착장 식별자만 전달한다. 사진·토큰·전체 프로필은 제외한다.
  $('roomWalk3D').onclick=()=>{
    try {
      sessionStorage.setItem('pixelday.room3d.handoff.v1',JSON.stringify(copyRoom(read())))
      sessionStorage.removeItem(ROOM_AVATAR_HANDOFF)
      const appearance=readAvatar?.()
      if(appearance)sessionStorage.setItem(ROOM_AVATAR_HANDOFF,JSON.stringify(appearance))
      location.href='./lab/RoomWalkingReview/index.html'
    } catch {
      try{sessionStorage.removeItem('pixelday.room3d.handoff.v1');sessionStorage.removeItem(ROOM_AVATAR_HANDOFF)}catch{}
      alert('이 브라우저에서 방을 전달할 수 없어요. 방 데이터는 그대로예요.')
    }
  }

  for(const b of document.querySelectorAll('[data-open-room-tab]'))b.onclick=()=>start(b.dataset.openRoomTab)
  $('roomEditorTabs').onclick=(e)=>{const b=e.target.closest('[data-room-tab]');if(!b||busy)return;tab=b.dataset.roomTab;renderPalette();renderDraft()}
  list.onchange=()=>setSelected(list.value)
  size.oninput=()=>{if(busy)return;draft=changeRoomObject(draft,selected,{scale:Number(size.value)});renderDraft()}
  for(const b of controls.querySelectorAll('[data-room-move]'))b.onclick=()=>{
    const o=selectedObject();if(!o||busy)return
    const [dx,dy]=b.dataset.roomMove.split(',').map(Number)
    draft=changeRoomObject(draft,selected,{x:o.x+dx,y:o.y+dy});renderDraft()
  }
  $('roomDelete').onclick=()=>{
    if(!selected||busy)return
    draft=deleteRoomObject(draft,selected);selected=null;renderDraft();announce('선택한 소품을 삭제했어요. 저장 전에는 되돌릴 수 있어요.')
  }
  $('roomReset').onclick=()=>{
    if(busy)return
    draft=defaultRoom();selected=null;renderPalette();renderDraft();announce('기본 방으로 바꿨어요. 저장해야 적용돼요.')
  }
  cancelBtn.onclick=()=>{if(!busy)dialog.close()}
  $('roomEditorClose').onclick=()=>{if(!busy)dialog.close()}
  dialog.addEventListener('cancel',(e)=>{if(busy)e.preventDefault()})
  dialog.addEventListener('close',()=>{draft=null;drag=null;selected=null;baseline=null;status.textContent='';focusReturn?.focus()})
  saveBtn.onclick=async()=>{
    if(busy||!isRoom(draft))return
    busy=true;renderDraft();cancelBtn.disabled=true;announce('방을 저장하고 있어요.')
    try {
      const result=await save(draft,baseline)
      if(result===true){busy=false;dialog.close();return}
      announce(result==='conflict'?'다른 탭에서 방이 바뀌었어요. 취소 후 다시 열어주세요.':'저장 공간을 확인한 뒤 다시 시도해 주세요. 현재 방은 변경되지 않았어요.')
    } catch {announce('저장하지 못했어요. 현재 방은 변경되지 않았어요.')}
    finally {busy=false;cancelBtn.disabled=false;renderDraft()}
  }
  editor.addEventListener('click',(e)=>{
    const o=e.target.closest('[data-room-object]')
    if(o&&!busy&&o.dataset.roomObject!==selected)setSelected(o.dataset.roomObject)
  })
  editor.addEventListener('pointerdown',(e)=>{
    const node=e.target.closest('[data-room-object]')
    if(!node||busy||e.button!==0)return
    e.preventDefault()
    const o=draft.objects.find(o=>o.id===node.dataset.roomObject)
    selected=o.id
    drag={pointer:e.pointerId,ox:o.x,oy:o.y,sx:e.clientX,sy:e.clientY}
    editor.setPointerCapture(e.pointerId);renderDraft()
  })
  editor.addEventListener('pointermove',(e)=>{
    if(!drag||e.pointerId!==drag.pointer)return
    const box=editor.getBoundingClientRect()
    if(!box.width||!box.height)return
    draft=changeRoomObject(draft,selected,{x:drag.ox+(e.clientX-drag.sx)*1000/box.width,y:drag.oy+(e.clientY-drag.sy)*1000/box.height})
    redrawPreview()
  })
  function endDrag(e){if(!drag||e.pointerId!==drag.pointer)return;drag=null;renderDraft()}
  editor.addEventListener('pointerup',endDrag);editor.addEventListener('pointercancel',endDrag)
  return {render:()=>home(read())}
}
