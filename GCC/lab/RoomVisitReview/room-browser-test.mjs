import {createRequire} from 'node:module'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {startLab,origin} from './harness.mjs'
const require=createRequire(import.meta.url)
let chromium,bin
({chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'))
if(process.env.CHROMIUM_MODULE)bin=require(process.env.CHROMIUM_MODULE);else try{bin=require('@sparticuz/chromium')}catch{}
const lab=await startLab();let browser
try{
 const fresh=await lab.manage({})
 for(const user of fresh.rows.slice(0,2))await lab.manage({action:'toggle',id:user.id})
 const [a,b]=(await lab.manage({})).rows
 const good=async(route,user,payload={})=>{const r=await lab.post(route,user,payload);assert.equal(r.status,200,JSON.stringify(r.body));return r.body}
 const code=(await good('friend/invite',a)).code
 const requestId=(await good('friend/request',b,{code})).requestId
 await good('friend/decision',a,{requestId,action:'accept'})
 browser=await chromium.launch({headless:true,...(bin?{executablePath:await bin.executablePath(),args:bin.args}:{}),...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})})
 const external=[],pageErrors=[],checks=[],dimensions=[]
 async function client(user){
  const context=await browser.newContext({viewport:{width:393,height:852},hasTouch:true,isMobile:true})
  await context.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():(external.push(new URL(r.request().url()).hostname),r.abort()))
  const p=await context.newPage();p.setDefaultTimeout(10000);p.on('pageerror',e=>pageErrors.push(e.message))
  await p.goto(origin+'/#'+user.secret)
  await p.locator('#uid').fill(user.id);await p.locator('#key').fill(user.temporary);await p.locator('#enter button').click()
  await p.locator('#r-save').waitFor({state:'visible'})
  await p.waitForFunction(()=>!document.querySelector('#r-save').disabled)
  return {p,context,user}
 }
 const host=await client(a),guest=await client(b),A=host.p,B=guest.p
 const status=(p,s)=>p.waitForFunction(x=>document.querySelector('#r-message')?.textContent.includes(x),s)
 const refresh=async p=>{await p.locator('#r-refresh').click();await status(p,'서버 상태를 확인했어요.')}
 async function save(p,expected){await p.locator('#r-save').click();await status(p,'서버에 저장했어요. v'+expected)}
 async function invite(){await A.locator('#r-peer').selectOption(b.id);await A.locator('#r-invite').click();await status(A,'방 방문 초대를 보냈어요.')}
 async function accept(){await refresh(B);await B.locator('#r-incoming').getByRole('button',{name:'수락',exact:true}).click();await status(B,'방 방문 초대를 수락했어요.')}
 async function visit(){await B.locator('#r-incoming').getByRole('button',{name:'방 방문',exact:true}).click();await B.locator('#r-visit-pane').waitFor({state:'visible'});await status(B,'읽기 전용 방문')}
 await A.locator('#r-sample').click()
 await A.locator('#r-wall').selectOption('sage')
 await save(A,1)
 await A.locator('#r-open').check();await status(A,'방을 열었어요.')
 await invite()
 await refresh(B)
 assert.equal(await B.locator('#r-incoming').getByRole('button',{name:'방 방문',exact:true}).count(),0)
 await accept();await visit()
 assert.equal(await B.locator('#r-visit-scene .room-asset').count(),6)
 assert.equal(await B.locator('#r-visit-scene .room-avatar').count(),2)
 assert.equal(await B.locator('#r-visit-pane input,#r-visit-pane select').count(),0)
 await B.waitForFunction(()=>[...document.querySelectorAll('#r-visit-scene img')].every(img=>img.complete&&img.naturalWidth>0))
 assert.match(await B.locator('#r-visit-scene').innerText(),/호스트 id01/)
 assert.match(await B.locator('#r-visit-scene').innerText(),/나 id02/)
 await B.locator('#r-visit-pane').screenshot({path:'evidence/01-room-visit-mobile.png'})
 checks.push('두 개 분리 브라우저: 내 방 저장·열기·친구만 초대·수락 전 방문 불가·읽기 전용 방문·두 공통 캐릭터 예시')
 await A.locator('#r-floor').selectOption('stone');await save(A,2)
 await B.locator('#r-visit-refresh').click();await status(B,'서버 저장본 v2')
 assert.match(await B.locator('#r-visit-scene').getAttribute('style'),/rgb\(182, 184, 183\)|#b6b8b7/)
 checks.push('호스트 수정 후 손님 새로고침에 최신 리비전·바닥 반영')
 // A second owner save arrives while A has unsaved local edits, conflict must preserve the draft.
 const ownerBefore=(await good('room/overview',a)).own
 await A.locator('#r-wall').selectOption('gray')
 await good('room/save',a,{room:{...ownerBefore.room,wall:'white'},revision:ownerBefore.revision})
 await A.locator('#r-save').click();await status(A,'다른 저장본이 있어요.')
 assert.equal(await A.locator('#r-wall').inputValue(),'gray')
 A.once('dialog',d=>d.accept());await A.locator('#r-load').click();await status(A,'서버 저장본을 불러왔어요.')
 assert.equal(await A.locator('#r-wall').inputValue(),'white')
 checks.push('리비전 충돌 시 미저장 편집본 유지·명시적 서버 저장본 재불러오기')
 for(const width of [320,375,393,768,1024,1440]){
  for(const [role,p] of [['owner',A],['visitor',B]]){
   await p.setViewportSize({width,height:width<768?852:900})
   const visible=await p.evaluate(({role,width})=>{
    const q=role==='visitor'?'#r-visit-pane':'#room-panel'
    const target=document.querySelector(q)
    const b=[...target.querySelectorAll('button')].filter(e=>e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0)
    return {viewport:innerWidth,docWidth:document.documentElement.scrollWidth,horizontal:b.every(e=>{const r=e.getBoundingClientRect();return r.left>=-1&&r.right<=width+1})}
   },{role,width})
   assert.equal(visible.viewport,width);assert.equal(visible.docWidth,width);assert.equal(visible.horizontal,true)
   const keys=role==='visitor'?['#r-visit-refresh','#r-leave']:['#r-sample','#r-add-object','#r-save','#r-load','#r-accepting','#r-invite'].filter(k=>k!=='#r-accepting')
   for(const k of keys){
    const e=p.locator(k);await e.scrollIntoViewIfNeeded()
    const reachable=await e.evaluate(node=>{const r=node.getBoundingClientRect();const target=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return node===target||node.contains(target)})
    assert.equal(reachable,true,k+' blocked at '+width)
   }
   dimensions.push({role,width,documentWidth:visible.docWidth,horizontalButtons:true,primaryButtonsReachable:true})
  }
  if(width===768||width===1440){
   await B.locator('#r-visit-pane').screenshot({path:'evidence/room-visit-'+width+'.png'})
   await A.locator('#r-own-scene').screenshot({path:'evidence/room-owner-'+width+'.png'})
  }
 }
 checks.push('320/375/393/768/1024/1440px 양쪽 화면 가로 넘침 없음·주요 버튼 가림 없음')
 await B.setViewportSize({width:393,height:852})
 const fail=r=>r.abort()
 await guest.context.route(origin+'/room/visit',fail)
 await B.locator('#r-visit-refresh').click();await status(B,'방문 권한을 다시 확인할 수 없어서')
 await B.locator('#r-visit-pane').waitFor({state:'hidden'})
 assert.equal(await B.locator('#r-visit-scene .room-avatar,#r-visit-scene .room-asset').count(),0)
 await guest.context.unroute(origin+'/room/visit',fail)
 await visit()
 await A.locator('#r-outgoing').getByRole('button',{name:'접근 철회',exact:true}).click()
 await status(A,'접근권한을 철회했어요.')
 await B.locator('#r-visit-refresh').click();await status(B,'지금은 이 방을 방문할 수 없어요.')
 await B.locator('#r-visit-pane').waitFor({state:'hidden'})
 assert.equal(await B.locator('#r-visit-scene .room-avatar,#r-visit-scene .room-asset').count(),0)
 await B.locator('#r-refresh').click();await status(B,'서버 상태를 확인했어요.')
 assert.equal(await B.locator('#r-incoming').getByRole('button',{name:'방 방문',exact:true}).count(),0)
 checks.push('통신실패 시 방문 캐시 폐기·재접속 후 다시 검증·철회 후 새로고침에서 캐시 삭제 및 방문 버튼 제거')
 await invite();await refresh(B);await B.locator('#r-incoming').getByRole('button',{name:'거절',exact:true}).click();await status(B,'받은 초대를 정리했어요.')
 assert.match(await B.locator('#r-incoming').innerText(),/지금은 이 방을 방문할 수 없어요./)
 await invite();await accept();await visit()
 A.once('dialog',d=>d.accept());await A.locator('#r-open').uncheck();await status(A,'모든 방문을 철회했어요.')
 await B.locator('#r-refresh').click();await status(B,'지금은 이 방을 방문할 수 없어요.')
 assert.equal(await B.locator('#r-visit-scene .room-asset').count(),0)
 await A.locator('#r-open').check();await status(A,'방을 열었어요.')
 await B.locator('#r-refresh').click();await status(B,'서버 상태를 확인했어요.')
 assert.equal(await B.locator('#r-incoming').getByRole('button',{name:'방 방문',exact:true}).count(),0)
 checks.push('명시적 초대 거절 및 방 닫힘/재개 후 기존 승인 자동 복구 없음')
 assert.deepEqual(pageErrors,[]);assert.deepEqual(external,[])
 const report={test:'room owner/visitor actual HTTP in two isolated browsers',passed:checks,passedCount:checks.length,responsive:dimensions,realPhones:0,nativeWidget:false,walking:false,externalRequests:external.length,paidAiCalls:0,jsErrors:pageErrors}
 console.log(JSON.stringify(report,null,2))
 await writeFile('evidence/browser-result.json',JSON.stringify(report,null,2)+'\n')
}finally{await browser?.close();await lab.stop()}
