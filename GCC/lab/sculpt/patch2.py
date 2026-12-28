from pathlib import Path
p=Path('deploy/studio120.js')
s=p.read_text().replace('let heads,','let kit, draftType = 1\nlet heads,')
s=s.replace('  origSkin =','''  // 타입 2 자산 로드 실패 시 기존 옷장은 계속 사용할 수 있다.
  try {
    const [head,base,torso] = await Promise.all(['head','base','torso'].map(k=>img('./type2/'+k+'.png')))
    kit={head,base,torso}
  } catch { kit=null }
  origSkin =''')
s=s.replace('function paintClothes(p, o) {\n  bodyTone()', '''export function hasType2(){return !!kit}
function paintClothes(p, o, second=false) {
  if (!second) bodyTone()
  const bare=second?kit.base:portrait
  const covered=second?kit.torso:pieces.torso''').replace('? pieces.torso : portrait','? covered : bare').replace('p.drawImage(portrait, x','p.drawImage(bare, x')
s=s.replace('  p.drawImage(tinted(head, true), 0, 0)','''  const second=a?.avatarType===2 && !!kit
  p.canvas.dataset.avatarType=second?'2':'1'
  if (!second) p.drawImage(tinted(head, true), 0, 0)''',1).replace('else paintClothes(p, o)\n  p.drawImage(tinted(head, false), 0, 0)\n  drawFeatures(p, chosen)','''else paintClothes(p, o, second)
  if(second) p.drawImage(kit.head,0,0)
  else {
    p.drawImage(tinted(head, false), 0, 0)
    drawFeatures(p, chosen)
  }''')
s=s.replace('paintClothes(d, currentLook)','paintClothes(d, currentLook,draftType===2)').replace('paintCharacter(p, currentLook, draftBase, outfitLayer)','paintCharacter(p, currentLook, {...draftBase,avatarType:draftType}, outfitLayer)').replace("el('now').textContent =","el('now').textContent = draftType===2?'웨이브 단발 · 고정 얼굴과 체형 · 타입 1의 설정은 유지됩니다':")
s=s.replace('<p id=now','<nav id=versions><button>타입 1 · 기존</button><button>타입 2 · 웨이브</button></nav><p id=now')
s=s.replace("  let only = false","""  let only = false
  function switchDraft(n){
    draftType=n
    for(const [i,b] of [...el('versions').children].entries()) b.setAttribute('aria-pressed',i+1===n)
    for(const id of ['menu','looks','picker']) el(id).style.display=n===2?'none':''
    draw()
  }
  el('versions').children[0].onclick=()=>switchDraft(1)
  el('versions').children[1].onclick=()=>switchDraft(2)
  el('versions').children[1].disabled=!kit""")
s=s.replace('save(settings())','save(draftType===2?{avatarType:2}:{...settings(),avatarType:1})').replace('    draw()\n    openPanel(only','    el(\'versions\').hidden=only\n    switchDraft(!only && kit && read()?.avatarType===2?2:1)\n    openPanel(only')
p.write_text(s)
p=Path('deploy/app120.js')
s=p.read_text().replace('import { setupOnboarding,','import { hasType2, setupOnboarding,').replace('Boolean(appearance?.face','Boolean(appearance?.avatarType===2 || appearance?.face').replace('rememberHair(s, settings.hair)','if(settings.hair) rememberHair(s, settings.hair)').replace('  const { baseSprite, ...appearance } = current','  if(settings.avatarType===2) return {...current,avatarType:2}\n  const { baseSprite, ...appearance } = current').replace('...activeAppearance(), hair }','...activeAppearance(), avatarType:1, hair }').replace('hair: { ...hair','avatarType:1, hair: { ...hair')
s=s.replace('function renderHome() {','''// 전환할 때는 외형 구분만 저장한다. 착장과 기존 얼굴은 변경하지 않는다.
const versionButtons=[...document.querySelectorAll('#typeSwitch button')]
for(const [i,b] of versionButtons.entries()) b.onclick=async()=>{
  if(b.getAttribute('aria-pressed')==='true')return
  versionButtons.forEach(el=>el.disabled=true)
  if(await change(s=>{
    s.appearance={...s.appearance,avatarType:i+1}
    s.onboardingComplete=true
  })) render()
  versionButtons.forEach((el,j)=>el.disabled=j===1&&!hasType2())
}
function renderHome() {
  const second=hasType2() && activeAppearance().avatarType===2
  versionButtons.forEach((el,i)=>{
    el.disabled=i===1&&!hasType2()
    el.setAttribute('aria-pressed',String(i===Number(second)))
  })''').replace('Boolean(appearance?.avatarType===2 ||','Boolean(appearance?.avatarType===1 || appearance?.avatarType===2 ||')
s=s.replace("const versionButtons=[...document.querySelectorAll('#typeSwitch button')]","const versionButtons=[...document.querySelectorAll('#typeSwitch button')]")
p.write_text(s)
p=Path('deploy/index.html')
s=p.read_text().replace('<div class="room-caption">','''<div id="typeSwitch" role="group" aria-label="캐릭터 타입"><button disabled>타입 1 · 기존</button><button disabled>타입 2 · 웨이브</button></div>
            <div class="room-caption">''')
p.write_text(s)
with open('deploy/zig.css','a') as f:f.write("""
#typeSwitch{display:flex;gap:4px;margin:10px auto;padding:4px;border-radius:24px;background:#f4f2f0;width:min(94%,330px)}
#typeSwitch button{flex:1;padding:10px 0;border:0;border-radius:22px;font-size:14px;font-weight:700;color:#554950;background:transparent;cursor:pointer}
#typeSwitch button[aria-pressed=true]{background:#57253a;color:white}
#typeSwitch button:disabled{opacity:.55}
""")
