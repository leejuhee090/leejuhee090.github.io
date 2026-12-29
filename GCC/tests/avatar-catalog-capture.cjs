// Capture catalogue thumbnail from actual 3D renderer, never generated replacements.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const origin=process.env.GCC_ORIGIN||'http://127.0.0.1:8958'
const output=process.env.AVATAR_CAPTURE_DIR||'avatar-catalog-evidence'
const ids=(process.env.AVATAR_CAPTURE_IDS||'3D-04,3D-05').split(',')
fs.mkdirSync(output,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-gpu-sandbox']})
 try{
  const context=await browser.newContext({viewport:{width:1000,height:900},deviceScaleFactor:1})
  await context.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort())
  const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message))
  for(const id of ids){
   await p.goto(origin+'/GCC/lab/RoomWalkingReview/index.html?review='+id)
   await p.waitForFunction(()=>window.__roomAvatarReview?.getState().status==='connected',null,{timeout:60000})
   const state=await p.evaluate(()=>({review:__roomAvatarReview.getState(),room:__room3d.getState()}))
   assert.equal(state.review.previewOnly,true);assert.equal(state.room.webgl,true)
   await p.evaluate(()=>__room3d.loadLayout({schema:1,wall:'white',floor:'oak',window:'none',objects:[]}))
   await p.locator('#reset').click()
   await p.evaluate(()=>__room3d.inspectAvatar(0))
   const frames=await p.evaluate(()=>__room3d.getState().frames)
   await p.waitForFunction(f=>__room3d.getState().frames>=f,frames+40,{timeout:60000})
   await p.locator('#stage canvas').screenshot({path:path.join(output,id+'-front.png')})
   console.log(JSON.stringify({id,adapter:state.review.adapter,outfit:state.review.outfitIds,rendered:state.review.renderedGarmentIds}))
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
