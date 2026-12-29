const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const bin=process.env.CHROMIUM_MODULE?require(process.env.CHROMIUM_MODULE):null
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict')
const base=path.resolve(__dirname,'../..'), out=path.resolve(process.env.RESPONSIVE_OUTPUT||'responsive-evidence'), origin='http://localhost';fs.mkdirSync(out,{recursive:true})
const fixture='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jV9sAAAAASUVORK5CYII='
const sizes=[[320,568],[375,812],[393,852],[768,1024],[1024,768],[1440,900],[568,320],[844,390]]
const result={sizes,states:[],errors:[],external:[]}
;(async()=>{
 const b=await chromium.launch({headless:true,...(bin?{executablePath:await bin.executablePath(),args:bin.args}:{}),...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})})
 try{
 const ctx=await b.newContext({viewport:{width:375,height:812},hasTouch:true})
 await ctx.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin){result.external.push(u.origin);return r.abort()};let f=path.join(base,u.pathname);if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});if(u.pathname.endsWith('/avatar/status'))return r.fulfill({json:{enabled:false}});return r.fulfill({status:404})})
 await ctx.addInitScript(({fixture})=>{
  if(localStorage.getItem('responsive-seeded'))return;localStorage.setItem('responsive-seeded','1')
  const measure=(chest,length)=>({schema:1,category:'outer',basis:'flat',unit:'cm',source:'tape',values:{chest,length}})
  const row=(id,cat,name,ownership,measurements,hemPct)=>({id,cat,name,ownership,measurements,hemPct,sprite:fixture,photo:fixture,createdVersion:38,color:'#74694d',season:'all'})
  localStorage.setItem('pixelday.test.wardrobe.v1',JSON.stringify({items:[
    row('responsive-own','outer','검수용 아우터 긴 이름','owned',measure(50,60)),
    row('responsive-wish','outer','검수용 구매 후보 긴 이름','wishlist',measure(53,57)),
    row('responsive-skirt','skirt','검수용 스커트','owned',null,150),
  ],worn:{},favorites:[],records:{},appearance:{face:{model:8},hair:{model:14}},onboardingComplete:true}))
 },{fixture})
 const p=await ctx.newPage();p.on('pageerror',e=>result.errors.push(e.message));p.setDefaultTimeout(16000)
 await p.goto(origin+'/GCC/?profile=test#today');await p.locator('#landscape[data-garments]').waitFor({state:'attached'})
 // Store a synthetic day record through actual UI, not the user's data.
 await p.click('#saveLook');await p.waitForFunction(()=>document.querySelector('#toast').textContent.includes('기록'))
 await p.locator('a[data-nav=wardrobe]').click()
 // Registering form: generated image with mathematical solid rectangle, not private photo.
 const buffer=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=180;c.height=240;const g=c.getContext('2d');g.fillStyle='#faf4e9';g.fillRect(0,0,180,240);g.fillStyle='#596858';g.fillRect(35,35,110,175);return c.toDataURL().split(',')[1]})
 const card=name=>p.locator('#items article').filter({has:p.getByRole('heading',{name,exact:true})})
 function dialog(name){return p.locator('#'+name)}
 async function scan(state,w,h,dlg){
  const s=await p.evaluate(({dlg})=>{
   const root=document.documentElement,d=dlg?document.getElementById(dlg):null
   return {viewport:innerWidth,root:root.scrollWidth,modal:d?{width:d.clientWidth,scroll:d.scrollWidth,height:d.clientHeight,vertical:d.scrollHeight}:null}
  },{dlg})
  result.states.push({state,width:w,height:h,...s})
  assert(s.root<=w+1,JSON.stringify(result.states.at(-1)))
  assert(!s.modal||s.modal.scroll<=s.modal.width+1,JSON.stringify(result.states.at(-1)))
  if(w===320||w===844)await p.screenshot({path:path.join(out,state+'-'+w+'x'+h+'.png')})
 }
 async function nav(id){await p.locator('a[data-nav='+id+']').click();await p.locator('#'+id).waitFor({state:'visible'})}
 async function close(id){await dialog(id).evaluate(e=>e.close())}
 // Measure dialogs and import selection at all widths.
 for(const [w,h] of sizes){
  await p.setViewportSize({width:w,height:h})
  await p.click('#ownedTab')
  await card('검수용 아우터 긴 이름').getByRole('button',{name:'실측 입력'}).click()
  await dialog('measureDialog').waitFor({state:'visible'});await scan('measurement-entry',w,h,'measureDialog');await close('measureDialog')
  await card('검수용 스커트').getByRole('button',{name:'기장 수정'}).click()
  await dialog('hemDialog').waitFor({state:'visible'});await scan('hem-edit',w,h,'hemDialog');await close('hemDialog')
  await p.click('#wishlistTab')
  await card('검수용 구매 후보 긴 이름').getByRole('button',{name:'실측 비교'}).click()
  await p.selectOption('#measureReference','responsive-own');assert((await dialog('measureCompareDialog').innerText()).includes('+3 cm'))
  await scan('measurement-compare',w,h,'measureCompareDialog');await close('measureCompareDialog')
  await p.click('#ownedTab');await p.click('#addItem')
  await p.setInputFiles('#album',{name:'responsive-geometry.png',mimeType:'image/png',buffer:Buffer.from(buffer,'base64')})
  await p.locator('#photoWork').waitFor({state:'visible'})
  const cv=p.locator('#photoCanvas'),box=await cv.boundingBox()
  await cv.click({position:{x:box.width*.5,y:box.height*.5}})
  await p.locator('label.garment-tag').filter({has:p.locator('input[data-garment-tag="category:skirt"]')}).click();await p.locator('label.garment-tag').filter({has:p.locator('input[data-garment-tag="kind:flare"]')}).click()
  await scan('photo-preview',w,h,'importDialog');await close('importDialog')
  await nav('diary');await scan('diary-saved',w,h)
  await nav('today');await p.click('#changeHomeAvatar')
  await dialog('characterSetup').locator('#swatches').scrollIntoViewIfNeeded();await scan('character-colors',w,h,'characterSetup');await close('characterSetup')
  await nav('wardrobe')
  console.log('done',w,h)
 }
 assert.deepEqual(result.errors,[])
 result.external=[...new Set(result.external)]
 fs.writeFileSync(path.join(out,'dynamic-results.json'),JSON.stringify(result,null,2));console.log('dynamic states',result.states.length,'errors',result.errors)
 }finally{await b.close()}
})().catch(e=>{console.error(e);fs.writeFileSync(path.join(out,'dynamic-partial.json'),JSON.stringify(result,null,2));process.exit(1)})
