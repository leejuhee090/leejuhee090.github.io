// Actual home-to-room switch test with an isolated synthetic profile. No user data.
const assert=require('node:assert/strict')
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const fs=require('node:fs'),path=require('node:path')
const origin=process.env.GCC_ORIGIN||'http://localhost:8958'
const output=process.env.ROOM_TEST_OUTPUT||'room-model-evidence'
const key='pixelday.test.wardrobe.v1'
const CURRENT='studio120-extruded-art.v1',VOLUME='studio120-type2-volumetric.v1'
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
  const errors=[],outside=[]
  await context.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():(outside.push(r.request().url()),r.abort()))
  const p=await context.newPage()
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(({key})=>{
   if(localStorage.getItem('gcc35-review-fixture'))return
   localStorage.setItem('gcc35-review-fixture','1')
   localStorage.setItem(key,JSON.stringify({
    appearance:{avatarType:2,face:{model:13,color:'#e7b697',iris:'#624d42'},hair:{model:49,shape:'waist',color:'#583932',end:'#c27a65',ombre:true}},
    onboardingComplete:true,photoWardrobe:38,items:[],worn:{},hiddenSlots:{}
   }))
  },{key})
  await p.goto(origin+'/GCC/?profile=test')
  await p.locator('#landscape[data-avatar-type="2"][data-garments]').waitFor({state:'attached'})
  const before=await profile(p),shown=await p.locator('#landscape').getAttribute('data-garments')
  await p.locator('#roomWalk3D').click()
  await p.waitForFunction(()=>window.__roomAvatarReview?.getState().status==='connected',null,{timeout:45000})
  await p.locator('#modelReview').waitFor({state:'visible'})
  assert.equal((await p.evaluate(()=>__roomAvatarReview.getState())).adapter,CURRENT)
  assert.equal(await p.locator('#modelVolume').isEnabled(),true)
  const first=await p.evaluate(()=>__room3d.getState())
  await p.locator('#modelVolume').click()
  await p.waitForFunction(id=>__roomAvatarReview.getState().adapter===id,VOLUME,{timeout:45000})
  const chosen=await p.evaluate(()=>({room:__room3d.getState(),review:__roomAvatarReview.getState()}))
  assert.equal(chosen.room.artRig,true)
  assert.equal(chosen.room.rig.artAdapter,VOLUME)
  assert.deepEqual(chosen.room.layout,first.layout)
  assert.equal(chosen.room.x,first.x);assert.equal(chosen.room.z,first.z)
  assert.equal(chosen.room.rotation,first.rotation)
  assert.deepEqual(chosen.review.outfitIds.sort(),shown.split(' ').sort())
  const screenshots=[]
  for(const [angle,name] of [['0','front'],['90','side'],['180','back']]){
   await p.locator('[data-model-angle="'+angle+'"]').click()
   await p.waitForTimeout(1150)
   const state=await p.evaluate(()=>__room3d.getState())
   assert.equal(state.x,first.x);assert.equal(state.z,first.z);assert.equal(state.rotation,first.rotation)
   const filename=path.join(output,'candidate-'+name+'.png');await p.locator('#stage').screenshot({path:filename});screenshots.push(filename)
  }
  await p.locator('[data-model-angle="reset"]').click()
  await p.evaluate(()=>__room3d.setAnalogInput(.65,.15))
  await p.waitForFunction(s=>Math.hypot(__room3d.getState().x-s.x,__room3d.getState().z-s.z)>.12,first,{timeout:15000})
  await p.evaluate(()=>__room3d.setAnalogInput(0,0))
  await p.waitForFunction(()=>__room3d.getState().motion.speed<.02,null,{timeout:20000})
  const stopped=await p.evaluate(()=>__room3d.getState())
  await p.locator('#modelCurrent').click()
  await p.waitForFunction(id=>__roomAvatarReview.getState().adapter===id,CURRENT,{timeout:45000})
  const restored=await p.evaluate(()=>__room3d.getState())
  assert.equal(restored.x,stopped.x);assert.equal(restored.z,stopped.z);assert.deepEqual(restored.layout,first.layout)
  await p.locator('#modelVolume').click();await p.waitForFunction(id=>__roomAvatarReview.getState().adapter===id,VOLUME,{timeout:45000})
  const responsive=[]
  for(const [width,height] of [[320,568],[375,812],[393,852],[768,1024],[1024,768],[1440,900],[568,320],[844,390]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(50)
   const metric=await p.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,targets:[...document.querySelectorAll('.model-choice button')].map(n=>n.getBoundingClientRect().height)}))
   assert(metric.scroll<=width);assert(metric.targets.every(h=>h>=44));responsive.push({width,height})
  }
  await p.setViewportSize({width:393,height:852})
  await p.locator('#performanceReview summary').click()
  await p.locator('#renderQuality').selectOption('battery')
  assert.equal((await p.evaluate(()=>__room3d.getPerformanceState())).quality,'battery')
  await p.locator('#readPerformance').click()
  assert((await p.locator('#devicePerformance').textContent()).includes('WebGL2 지원'))
  await p.locator('#renderQuality').selectOption('standard')
  await p.goBack();await p.locator('#landscape[data-avatar-type="2"]').waitFor({state:'attached'})
  const after=await profile(p)
  for(const field of ['appearance','items','worn','room','favorites','records'])assert.deepEqual(after[field],before[field],field)
  assert.equal(await p.locator('#landscape').getAttribute('data-garments'),shown)
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
  console.log(JSON.stringify({candidate:chosen.room.rig,adapterSwap:true,posePreserved:true,angles:3,walked:true,responsive,localPerformancePanel:true,originalProfilePreserved:true,webgl:chosen.room.webgl,errors,outside,screenshots},null,2))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
