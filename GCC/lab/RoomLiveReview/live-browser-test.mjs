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
 for(const u of fresh.rows.slice(0,2))await lab.manage({action:'toggle',id:u.id})
 const [a,b]=(await lab.manage({})).rows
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
  const p=await context.newPage();p.setDefaultTimeout(18000);p.on('pageerror',e=>pageErrors.push(e.message))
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
  }else await p.goto(origin+path)
  await p.waitForFunction(()=>window.__room3d?.getState()?.webgl===true)
  await p.locator('#live-room-panel').waitFor({state:'visible'})
  async function auth(){await p.locator('#live-id').fill(user.id);await p.locator('#live-secret').fill(user.secret);await p.locator('#live-pass').fill(user.temporary)}
  await auth()
  return {p,context,auth}
 }
 const H=await client(a,true),G=await client(b),A=H.p,B=G.p
 const wait=(p,fn,arg)=>p.waitForFunction(fn,arg,{timeout:20000})
 const state=p=>p.evaluate(()=>window.__liveRoomLab.getState())
 const remote=(p,id)=>p.evaluate(id=>window.__room3d.live.remotePose(id),id)
 await A.locator('#live-save-layout').click();await wait(A,()=>document.querySelector('#live-note').textContent.includes('저장했어요.'))
 assert.equal((await good('room/overview',a)).own.room.wall,'gray')
 await A.locator('#live-host').click()
 await wait(A,()=>window.__liveRoomLab.getState().connected)
 await B.locator('#live-check').click()
 await B.locator('#live-guest').waitFor({state:'visible'})
 await wait(B,()=>!document.getElementById('live-guest').disabled)
 await B.locator('#live-guest').click()
 await wait(B,()=>window.__liveRoomLab.getState().connected)
 await wait(A,()=>window.__room3d.live.remotePose('id02')?.visible===true)
 await wait(B,()=>window.__room3d.live.remotePose('id01')?.visible===true)
 assert.equal((await state(A)).role,'host');assert.equal((await state(B)).role,'guest');assert.equal(await A.evaluate(()=>__room3d.getState().artRig),true)
 assert.equal(await A.locator('#sample').isDisabled(),true);assert.equal(await B.locator('#import').isDisabled(),true)
 assert.equal(await B.evaluate(()=>window.__room3d.getState().layout.wall),'gray')
 const beforeH=await remote(B,a.id),beforeG=await remote(A,b.id)
 checks.push('실제 GCC 홈의 저장한 방 배치/현재 3D 근사 의상 호스트 + 독립 WebGL 게스트, 인증/초대 수락 및 원격 3D 메시 표시')
 await A.evaluate(()=>window.__room3d.setAnalogInput(-.8,.3))
 await wait(B,start=>{const p=window.__room3d.live.remotePose('id01');return p?.visible&&Math.hypot(p.x-start.x,p.z-start.z)>.25&&p.walkWeight>.5},beforeH)
 const movedH=await remote(B,a.id)
 await B.locator('#stage').screenshot({path:fileURLToPath(new URL('evidence/01-guest-sees-host-walking.png',import.meta.url))})
 await A.evaluate(()=>window.__room3d.clearAnalogInput())
 await wait(B,()=>{const p=window.__room3d.live.remotePose('id01');return p&&p.speed<.02&&p.walkWeight<.05})
 const stoppedH=await remote(B,a.id)
 checks.push('호스트 실제 이동 입력 → 손님 화면의 원격 3D 메시 위치와 걸음 관절 가중치 변화 및 정지')
 await B.evaluate(()=>window.__room3d.setAnalogInput(.7,.2))
 await wait(A,start=>{const p=window.__room3d.live.remotePose('id02');return p?.visible&&Math.hypot(p.x-start.x,p.z-start.z)>.25&&p.walkWeight>.5},beforeG)
 const movedG=await remote(A,b.id)
 await A.locator('#stage').screenshot({path:fileURLToPath(new URL('evidence/02-host-sees-guest-walking.png',import.meta.url))})
 await B.evaluate(()=>window.__room3d.clearAnalogInput())
 await wait(A,()=>{const p=window.__room3d.live.remotePose('id02');return p&&p.speed<.02&&p.walkWeight<.05})
 checks.push('손님 이동 → 호스트 화면 실제 3D 메시 위치 변화 및 양방향 동기화')
 for(const width of [320,393,768,1440]){
  await B.setViewportSize({width,height:width<768?852:900})
  const v=await B.evaluate(()=>({width:innerWidth,doc:document.documentElement.scrollWidth,canvas:document.querySelector('canvas').getBoundingClientRect().width,livePanel:document.getElementById('live-room-panel').getBoundingClientRect().width}))
  assert(v.doc<=width&&v.canvas<=width&&v.livePanel<=width)
  responsive.push({width,...v})
 }
 await B.setViewportSize({width:393,height:852})
 await B.locator('#live-room-panel').screenshot({path:fileURLToPath(new URL('evidence/03-live-panel.png',import.meta.url))})
 const stopAt=Date.now()
 await B.locator('#live-stop').click()
 await wait(A,()=>window.__room3d.live.remoteIds().length===0)
 assert(Date.now()-stopAt<4500,'explicit leave did not remove peer before TTL')
 assert.equal(await B.evaluate(()=>window.__room3d.getState().layout.wall),'white')
 checks.push('명시적 연결 종료 즉시 서버 참가자 제거 및 손님 방 캐시 복원')
 await G.auth();await B.locator('#live-check').click();await wait(B,()=>!document.getElementById('live-guest').disabled)
 await B.locator('#live-guest').click();await wait(B,()=>window.__liveRoomLab.getState().connected)
 await wait(A,()=>window.__room3d.live.remoteIds().includes('id02'))
 await good('room/revoke',a,{id:grant})
 await wait(B,()=>!window.__liveRoomLab.getState().connected)
 await wait(A,()=>window.__room3d.live.remoteIds().length===0)
 assert.equal(await B.evaluate(()=>window.__room3d.getState().layout.wall),'white')
 assert.equal(await B.locator('#live-secret').isEnabled(),true)
 checks.push('호스트 철회 후 다음 통신에 손님 세션 차단·양쪽 원격 메시 제거·손님 방 캐시 복원')
 assert(wireBodies.length>10&&wireBodies.every(b=>JSON.stringify(b.keys)===JSON.stringify(['pose','seq','session'])&&JSON.stringify(b.poseKeys)===JSON.stringify(['heading','x','z'])))
 assert.deepEqual(pageErrors,[]);assert.deepEqual(outer,[])
 const report={test:'two actual WebGL browser sessions with real local authenticated HTTP sync',passed:checks,passedCount:checks.length,responsive,
  renderedRemoteHost:{from:[beforeH.x,beforeH.z],to:[movedH.x,movedH.z],walkWeight:movedH.walkWeight,stopped:stoppedH.speed},
  renderedRemoteGuest:{from:[beforeG.x,beforeG.z],to:[movedG.x,movedG.z],walkWeight:movedG.walkWeight},
  movementPayloadOnly:true,syncRequests:wireBodies.length,realPhones:0,externalRequests:outer.length,paidAiCalls:0,jsErrors:pageErrors,exampleRemoteAvatar:true}
 console.log(JSON.stringify(report,null,2));await writeFile(fileURLToPath(new URL('evidence/browser-result.json',import.meta.url)),JSON.stringify(report,null,2)+'\n')
}finally{await browser?.close();await lab.stop()}
