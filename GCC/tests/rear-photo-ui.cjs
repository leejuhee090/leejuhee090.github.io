const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict')
const base=path.resolve(__dirname,'../..'),origin='http://localhost',key='pixelday.test.wardrobe.v1'
;(async()=>{const b=await chromium.launch({executablePath:'/tmp/chromium',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 const ctx=await b.newContext({viewport:{width:393,height:852},hasTouch:true})
 const external=[],errors=[],requests=[]
 await ctx.route('**/*',r=>{const u=new URL(r.request().url());requests.push(u.pathname);if(u.origin!==origin){external.push(u.origin);return r.abort()};let f=path.join(base,u.pathname);if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});if(u.pathname.endsWith('/avatar/status'))return r.fulfill({json:{enabled:false}});return r.fulfill({status:404})})
 await ctx.addInitScript(key=>{if(!localStorage.getItem('rear-test-seeded')){localStorage.setItem('rear-test-seeded','1');localStorage.setItem(key,JSON.stringify({items:[],worn:{},favorites:[],records:{},appearance:{avatarType:2,face:{model:8},hair:{model:14}},onboardingComplete:true}))}},key)
 const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(20000)
 await p.goto(origin+'/GCC/?profile=test#today');await p.locator('#landscape[data-garments]').waitFor({state:'attached'});await p.locator('a[data-nav=wardrobe]').click()
 const profile=()=>p.evaluate(key=>new Promise((res,rej)=>{const r=indexedDB.open('pixelday',2);r.onsuccess=()=>{const d=r.result,t=d.transaction('profiles'),q=t.objectStore('profiles').get(key);q.onsuccess=()=>{d.close();res(q.result)};q.onerror=rej};r.onerror=rej}),key)
 const data=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=180;c.height=240;let g=c.getContext('2d');g.fillStyle='#faf4e9';g.fillRect(0,0,180,240);g.fillStyle='#596858';g.fillRect(35,35,110,175);const front=c.toDataURL().split(',')[1];g.clearRect(0,0,180,240);g.fillStyle='#b54b5a';g.fillRect(50,18,80,212);return {front,back:c.toDataURL().split(',')[1]}})
 async function start(cat,name,back){
  await p.click('#addItem')
  assert((await p.locator('.rear-photo-field').innerText()).includes('선택 사항'))
  await p.setInputFiles('#album',{name:'front.png',mimeType:'image/png',buffer:Buffer.from(data.front,'base64')})
  await p.locator('#photoWork').waitFor({state:'visible'});const c=p.locator('#photoCanvas'),box=await c.boundingBox();await c.click({position:{x:box.width*.5,y:box.height*.5}})
  await p.locator('label.garment-tag').filter({has:p.locator('input[data-garment-tag="category:'+cat+'"]')}).click();await p.locator('label.garment-tag').filter({has:p.locator('input[data-garment-tag="kind:'+(cat==='bottom'?'denim':'flare')+'"]')}).click();await p.fill('#itemName',name)
  if(back){await p.setInputFiles('#backPhotoFile',{name:'rear.png',mimeType:'image/png',buffer:Buffer.from(data.back,'base64')});await p.waitForFunction(()=>document.querySelector('#backPhotoStatus').textContent.includes('반영합니다'));await p.screenshot({path:'/tmp/rear-photo-dialog.png',fullPage:true})}
  await p.click('#saveItem');await p.locator('#importDialog').waitFor({state:'hidden'})
 }
 await start('bottom','테스트 청바지',false)
 let state=await profile(),pants=state.items.find(i=>i.name==='테스트 청바지');assert(pants&&!pants.backSprite)
 await start('dress','테스트 원피스',true)
 state=await profile();const dress=state.items.find(i=>i.name==='테스트 원피스');assert(dress?.backSprite?.startsWith('data:image/webp'));assert(dress.backHemExtra>0)
 await p.reload();await p.locator('#landscape[data-garments]').waitFor({state:'attached'});state=await profile();assert.equal(state.items.find(i=>i.id===dress.id).backSprite,dress.backSprite)
 assert(!requests.some(x=>x.includes('segmenter')));assert.deepEqual(errors,[])
 console.log(JSON.stringify({frontOnly:true,optionalBackPersisted:true,backHemExtra:dress.backHemExtra,external,errors},null,2));await b.close()
})().catch(e=>{console.error(e);process.exit(1)})
