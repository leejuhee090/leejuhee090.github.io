import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {startLab,origin} from './harness.mjs'
const require=createRequire(import.meta.url)
let chromium
try{({chromium}=require('playwright'))}catch{({chromium}=require(process.env.PLAYWRIGHT_MODULE||'/opt/codex/cua_node/lib/node_modules/playwright'))}
const lab=await startLab();let browser
const checks=[],responsive=[],outer=[],pageErrors=[],wireBodies=[]
const layout={schema:1,wall:'sage',floor:'oak',window:'arch',objects:[
 {id:'sofa',asset:'sofa',x:240,y:190,scale:100},{id:'rug',asset:'rug',x:560,y:500,scale:100},{id:'plant',asset:'plant',x:900,y:130,scale:90},{id:'lamp',asset:'lamp',x:750,y:100,scale:100}
]}
try{
 const fresh=await lab.manage({})
 for(const u of fresh.rows.slice(0,3))await lab.manage({action:'toggle',id:u.id})
 const [a,b,outsider]=(await lab.manage({})).rows
 const good=async(route,user,payload={})=>{const r=await lab.post(route,user,payload);assert.equal(r.status,200,JSON.stringify(r.body));return r.body}
 const code=(await good('friend/invite',a)).code
 const requestId=(await good('friend/request',b,{code})).requestId
 await good('friend/decision',a,{requestId,action:'accept'})
 await good('room/save',a,{room:layout,revision:0});await good('room/settings',a,{open:true})
 const grant=(await good('room/invite',a,{friend:b.id})).id
 await good('room/decision',b,{id:grant,action:'accept'})
 browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--disable-gpu-sandbox','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
 await mkdir(new URL("evidence/",import.meta.url),{recursive:true})
 const path='/GCC/lab/RoomWalkingReview/index.html'
 async function client(user,fromHome=false){
  const context=await browser.newContext({viewport:{width:393,height:852},hasTouch:true,isMobile:true})
  await context.route('**/*',r=>{
   const url=r.request().url()
   if(url.startsWith(origin+'/')){
    if(url.endsWith('/room/live/sync')&&r.request().method()==='POST'){
     const body=r.request().postDataJSON()
     wireBodies.push({keys:Object.keys(body).sort(),poseKeys:Object.keys(body.pose||{}).sort()})
    }
    return r.continue()
   }
   outer.push(new URL(url).hostname);return r.abort()
  })
  const p=await context.newPage();p.setDefaultTimeout(18000);p.on('pageerror',e=>pageErrors.push(e.message));p.on('console',m=>{if(m.type()==='warning'||m.type()==='error')console.log('browser',m.text().slice(0,300))})
  if(fromHome){
   await p.addInitScript(room=>{
    if(localStorage.getItem('gcc33-live-fixture'))return
    localStorage.setItem('gcc33-live-fixture','1')
    localStorage.setItem('pixelday.test.wardrobe.v1',JSON.stringify({appearance:{avatarType:2,face:{model:13,color:'#e7b697',iris:'#624d42'},hair:{model:49,shape:'waist',color:'#583932'}},onboardingComplete:true,photoWardrobe:38,items:[],worn:{},room}))
   },{...layout,wall:'gray'})
   await p.goto(origin+'/GCC/?profile=test')
   await p.locator('#landscape[data-avatar-type="2"][data-garments]').waitFor({state:'attached'})
   await p.locator('#roomWalk3D').click()
   await p.waitForFunction(()=>window.__roomAvatarReview?.getState().status==='connected')
   assert((await p.evaluate(()=>__room3d.getState().rig.garmentIds)).length>0)
   assert.equal(await p.evaluate(()=>sessionStorage.getItem('pixelday.room-walking.avatar.v1')),null)
   await p.locator('#modelVolume').click();await p.waitForFunction(()=>__roomAvatarReview.getState().adapter==='studio120-type2-volumetric.v1')
  }else await p.goto(origin+path)
  await p.waitForFunction(()=>window.__room3d?.getState()?.webgl===true)
  await p.locator('#live-room-panel').waitFor({state:'visible'})
  await p.evaluate(()=>__room3d.setQuality('battery'))
  async function auth(){await p.locator('#live-id').fill(user.id);await p.locator('#live-secret').fill(user.secret);await p.locator('#live-pass').fill(user.temporary)}
  await auth()
  return {p,context,auth}
 }
 const H=await client(a,true);console.log('host ready');const G=await client(b),A=H.p,B=G.p;console.log('guest ready')
 const wait=(p,fn,arg)=>p.waitForFunction(fn,arg,{timeout:20000})
 const state=p=>p.evaluate(()=>window.__liveRoomLab.getState())
 const remote=(p,id)=>p.evaluate(id=>window.__room3d.live.remotePose(id),id)
 await A.locator('#live-save-layout').click();await wait(A,()=>document.querySelector('#live-note').textContent.includes('저장했어요.'))
 assert.equal((await good('room/overview',a)).own.room.wall,'gray')
 const joinResponse=A.waitForResponse(r=>r.url().endsWith('/room/live/join')&&r.status()===200)
 await A.locator('#live-host').click()
 const hostToken=(await (await joinResponse).json()).session
 await wait(A,()=>window.__liveRoomLab.getState().connected)
 await B.locator('#live-check').click()
 await B.locator('#live-guest').waitFor({state:'visible'})
 await wait(B,()=>!document.getElementById('live-guest').disabled)
 await B.locator('#live-guest').click()
 await wait(B,()=>window.__liveRoomLab.getState().connected)
 await wait(A,()=>window.__room3d.live.remotePose('id02')?.visible===true)
 await wait(B,()=>window.__room3d.live.remotePose('id01')?.visible===true)
 assert.equal((await state(A)).role,'host');assert.equal((await state(B)).role,'guest')
 assert.equal(await A.locator('#sample').isDisabled(),true);assert.equal(await B.locator('#import').isDisabled(),true)
 assert.equal(await B.evaluate(()=>window.__room3d.getState().layout.wall),'gray')
 assert.equal((await remote(B,a.id)).sharedAppearance,null)
 assert.equal(await A.locator('#share-status').textContent(),'공개 꺼짐')
 await A.locator('#share-hair').selectOption('2');await A.locator('#share-top').selectOption('1')
 await A.locator('#live-share').click()
 await wait(B,()=>window.__room3d.live.remotePose('id01')?.sharedAppearance?.top===1)
 assert.equal((await remote(B,a.id)).sharedAppearance.hair,2)
 await B.locator('#stage').screenshot({path:fileURLToPath(new URL('evidence/consent-on.png',import.meta.url))})
 const safe=(await remote(B,a.id)).sharedAppearance
 assert.equal((await lab.post('room/live/appearance',outsider,{session:hostToken,appearance:safe})).status,409)
 assert.equal((await lab.post('room/live/appearance',a,{session:hostToken,appearance:{...safe,photo:'no'}})).status,400)
 await A.locator('#live-share').click()
 await wait(B,()=>window.__room3d.live.remotePose('id01')?.sharedAppearance===null)
 assert.equal(await A.locator('#share-status').textContent(),'공개 꺼짐')
 await B.locator('#stage').screenshot({path:fileURLToPath(new URL('evidence/consent-off.png',import.meta.url))})
 console.log('palette consent passed');checks.push('기본 OFF · 의상/색상 공개 동의 후 원격 메시 재생성 · 제3자/사진 필드 차단 · 철회 후 예시 복원')
 await A.waitForTimeout(350)
 assert.equal(await A.locator('#modelVolume').isDisabled(),true)
 const homeSelection=await A.evaluate(()=>__roomAvatarReview.getShareableCurrent())
 assert.equal(homeSelection.schema,2);assert.equal(homeSelection.model,'studio120-type2-volumetric.v1');assert(homeSelection.garments.length>0)
 assert(homeSelection.garments.every(i=>i.id.startsWith('photo-')))
 await A.locator('#live-share-current').click();console.log('current consent requested')
 try{await B.waitForFunction(()=>window.__room3d.live.remotePose('id01')?.sharedAppearance?.schema===2,null,{timeout:45000})}catch(error){console.log('host and guest state',await state(A),await state(B));throw error}
 console.log('current rig visible');const actual=await remote(B,a.id)
 assert.deepEqual(actual.sharedAppearance,homeSelection)
 await B.locator('#stage').screenshot({path:fileURLToPath(new URL('evidence/current-type2-shared.png',import.meta.url))})
 await A.locator('#live-share').click()
 await wait(B,()=>window.__room3d.live.remotePose('id01')?.sharedAppearance===null)
 checks.push('실제 GCC 홈 Type 2의 입체형 후보·현재 공용 의상 ID/기장만 동의 공유 → 상대 WebGL 모델 생성 → 철회 즉시 예시로 복원')
 await A.waitForTimeout(350)
 await A.locator('#live-share-current').click()
 await wait(A,()=>document.getElementById('share-status').textContent.includes('공개 중'))
 await A.locator('#live-share').click()
 await wait(A,()=>document.getElementById('share-status').textContent==='공개 꺼짐')
 await B.waitForTimeout(1200)
 assert.equal((await remote(B,a.id)).sharedAppearance,null,'revoked consent must not install a stale async rig')
 checks.push('대기 중이던 모델 로딩 이후에도 철회한 외형은 재표시하지 않음')
 const guestTokenResponse=await lab.post('room/live/appearance',outsider,{session:hostToken,appearance:null})
 assert.equal(guestTokenResponse.status,409)
 assert.deepEqual(pageErrors,[]);assert.deepEqual(outer,[])
 assert(wireBodies.length>3&&wireBodies.every(b=>JSON.stringify(b.keys)===JSON.stringify(['pose','seq','session'])&&JSON.stringify(b.poseKeys)===JSON.stringify(['heading','x','z'])))
 const report={passed:checks,syncMovementOnly:true,externalRequests:outer.length,jsErrors:pageErrors,syntheticClients:2,actualWebGL:true,personalPhotoSharing:false}
 console.log(JSON.stringify(report,null,2));await writeFile(new URL('evidence/appearance-browser-result.json',import.meta.url),JSON.stringify(report,null,2))
}finally{await browser?.close();await lab.stop()}
