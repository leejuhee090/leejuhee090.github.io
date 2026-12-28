const assert=require('node:assert/strict')
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const fs=require('node:fs'),path=require('node:path')
const origin=process.env.GCC_ORIGIN||'http://localhost:8920'
const output=process.env.ROOM_TEST_OUTPUT||'room-evidence'
const key='pixelday.test.wardrobe.v1'
const handoff='pixelday.room-walking.avatar.v1'
fs.mkdirSync(output,{recursive:true})
async function profile(page){
 return page.evaluate(async key=>{
   const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('pixelday',2);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
   const record=await new Promise((resolve,reject)=>{const r=db.transaction('profiles').objectStore('profiles').get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
   db.close();return record
 },key)
}
;(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-gpu-sandbox']})
 try{
  const context=await browser.newContext({viewport:{width:393,height:852},hasTouch:true,isMobile:true})
  await context.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort())
  const p=await context.newPage(),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(({key})=>{
   if(localStorage.getItem('room-avatar-fixture'))return
   localStorage.setItem('room-avatar-fixture','1')
   localStorage.setItem(key,JSON.stringify({
    appearance:{avatarType:2,face:{model:13,color:'#e7b697',iris:'#624d42'},hair:{model:49,shape:'waist',color:'#583932',end:'#c27a65',ombre:true}},
    onboardingComplete:true,photoWardrobe:38,items:[],worn:{},hiddenSlots:{}
   }))
  },{key})
  await p.goto(origin+'/GCC/?profile=test')
  await p.locator('#landscape[data-avatar-type="2"][data-garments]').waitFor({state:'attached'})
  // Use actual current sample selections from the existing app, not a fabricated room outfit.
  const shown=(await p.locator('#landscape').getAttribute('data-garments'))
  const before=await profile(p)
  assert.equal(before.appearance.avatarType,2)
  const homeAppearance=before.appearance
  await p.screenshot({path:path.join(output,'33-home-character.png'),fullPage:true})
  await p.locator('#roomWalk3D').click()
  await p.waitForURL('**/RoomWalkingReview/index.html')
  await p.waitForFunction(()=>window.__room3d?.getState().frames>8,{timeout:45000})
  await p.waitForFunction(()=>['connected','failed','unsupported'].includes(window.__roomAvatarReview?.getState().status),{timeout:45000})
  assert.equal(await p.evaluate(k=>sessionStorage.getItem(k),handoff),null)
  const linked=await p.evaluate(()=>__roomAvatarReview.getState())
  assert.equal(linked.status,'connected')
  assert.equal(linked.appearance.avatarType,2)
  assert.equal(linked.appearance.hair.model,49)
  assert.equal(linked.appearance.face.model,13)
  assert(linked.outfitIds.includes('photo-outer-3'))
  assert.deepEqual(linked.missing,[])
  const state=await p.evaluate(()=>__room3d.getState())
  assert.equal(state.webgl,true)
  assert.equal(state.artRig,true)
  assert.deepEqual(state.rig.garmentIds,linked.outfitIds)
  const j=await p.locator('#analogPad').boundingBox();assert(j.width>=100)
  await p.mouse.move(j.x+j.width/2,j.y+j.height/2);await p.mouse.down();await p.mouse.move(j.x+j.width/2+28,j.y+j.height/2-20,{steps:5})
  await p.waitForFunction(s=>Math.hypot(__room3d.getState().x-s.x,__room3d.getState().z-s.z)>.09,state,{timeout:20000})
  const walked=await p.evaluate(()=>__room3d.getState());assert(walked.motion.speed>.05);assert(walked.motion.walkWeight>.02)
  await p.mouse.up();await p.waitForFunction(()=>__room3d.getState().motion.speed<.02&&__room3d.getState().motion.walkWeight<.05,{timeout:20000});
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  await p.screenshot({path:path.join(output,'33-room-character.png'),fullPage:true})
  await p.locator('#camera').click();await p.locator('#camera').click();await p.waitForFunction(()=>__room3d.getState().view===2);await p.waitForTimeout(800);await p.screenshot({path:path.join(output,'33-room-character-close.png'),fullPage:true})
  await p.goBack()
  await p.locator('#landscape[data-avatar-type="2"]').waitFor({state:'attached'})
  const after=await profile(p)
  for(const field of ['appearance','items','worn','room','favorites','records'])assert.deepEqual(after[field],before[field],field)
  assert.equal(await p.locator('#landscape').getAttribute('data-garments'),shown)
  assert.deepEqual(errors,[])
  console.log(JSON.stringify({homeAppearance,shown,linked,room:state,walked:walked.motion,sourceUnchanged:true,errors},null,2))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
