const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const bin=process.env.CHROMIUM_MODULE?require(process.env.CHROMIUM_MODULE):null
const fs = require('fs'), path = require('path')
const root=path.resolve(__dirname,'../..'), mode=process.env.MODE||'responsive', out=path.resolve(process.env.RESPONSIVE_OUTPUT||'responsive-evidence');fs.mkdirSync(out,{recursive:true})
const origin='http://localhost'
const sizes=[[320,568],[375,812],[393,852],[768,1024],[1024,768],[1440,900],[568,320],[844,390]]
const result={mode,sizes,states:[],errors:[],blocked:[]}
;(async()=>{
 const browser=await chromium.launch({headless:true,...(bin?{executablePath:await bin.executablePath(),args:bin.args}:{}),...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{})})
 try{
  const ctx=await browser.newContext({viewport:{width:375,height:812},hasTouch:true})
  await ctx.route('**/*',async r=>{
    const u=new URL(r.request().url())
    if(u.origin!==origin){result.blocked.push(u.origin);return r.abort()}
    let f=path.join(root,u.pathname)
    if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html')
    if(fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f})
    if(u.pathname.endsWith('/avatar/status'))return r.fulfill({json:{enabled:false}})
    return r.fulfill({status:404,body:'Not found'})
  })
  const p=await ctx.newPage();p.setDefaultTimeout(12000);p.on('pageerror',e=>result.errors.push(e.message));
  const admin=await ctx.newPage();admin.on('pageerror',e=>result.errors.push(e.message));
  await p.goto(origin+'/GCC/?profile=test#today')
  await p.locator('#landscape[data-garments]').waitFor({state:'attached'})
  await admin.goto(origin+'/GCC/admin.html#wardrobe');await admin.locator('#garmentCards .sample').first().waitFor()
  async function scan(page,state,w,h,dialog){
   const data=await page.evaluate(({w,h,dialog})=>{
    const all=[], seen=new Set()
    function walk(base){for(const e of base.querySelectorAll('*')){if(!seen.has(e)){seen.add(e);all.push(e);if(e.shadowRoot)walk(e.shadowRoot)}}}
    walk(document)
    let scope=dialog?all.find(e=>e.id===dialog):null
    const visible=e=>{let r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.display!=='none'&&s.visibility!=='hidden'}
    function within(e,p){for(let n=e;n;){if(n===p)return true;n=n.parentElement||n.getRootNode()?.host}return false}
    function scrollAncestor(e){for(let n=e.parentElement;n;n=n.parentElement){const s=getComputedStyle(n);if(/auto|scroll|hidden|clip/.test(s.overflowX)&&n!==document.documentElement&&n!==document.body&&n.clientWidth>0)return n}return null}
    const out=[],cuts=[],tiny=[],focus=[]
    const label=e=>e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(typeof e.className==='string'&&e.className?'.'+e.className.trim().split(/\s+/).slice(0,2).join('.'):'')
    for(const e of all){if(!visible(e)||scope&&!within(e,scope)||e.closest?.('.skip,.sr-only'))continue
      let r=e.getBoundingClientRect(),s=getComputedStyle(e)
      const clipping=scrollAncestor(e)
      if((r.right>w+1||r.left< -1)&&!clipping)out.push([label(e),Math.round(r.left),Math.round(r.right),e.textContent?.trim().slice(0,45)])
      if(e.matches('button,a,label,summary,h1,h2,h3,p,span,strong,td,th,small')&&!/auto|scroll/.test(s.overflowX)&&e.clientWidth>0&&e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).display!=='inline')cuts.push([label(e),e.clientWidth,e.scrollWidth,e.textContent.trim().slice(0,55)])
      if(e.matches('button:not([disabled]),a[href]')&&r.height<36&&r.width>4)tiny.push([label(e),Math.round(r.width),Math.round(r.height),e.textContent.trim().slice(0,32)])
    }
    const sc=scope?{width:scope.clientWidth,scrollWidth:scope.scrollWidth,height:scope.clientHeight,scrollHeight:scope.scrollHeight}:null
    return {scrollWidth:document.documentElement.scrollWidth,viewport:innerWidth,dialog:sc,out:out.slice(0,12),cuts:cuts.slice(0,16),tinyCount:tiny.length,tiny:tiny.slice(0,10)}
   },{w,h,dialog})
   result.states.push({state,width:w,height:h,...data})
   if((w===320||w===1440||w===844)&&['today','wardrobe','diary','plans-trip','channel','me','friends','settings','login','character','admin'].includes(state))
    await page.screenshot({path:path.resolve(out,state+'-'+w+'x'+h+'.png')})
  }
  const btn=name=>p.getByRole('button',{name,exact:true})
  async function pathPage(id){await p.locator('a[data-nav="'+id+'"]').click();await p.locator('#'+id).waitFor({state:'visible'});await p.evaluate(()=>window.scrollTo(0,0))}
  async function open(id,trigger,w,h,state){await p.locator(trigger).click();await p.locator('#'+id).waitFor({state:'visible'});await scan(p,state,w,h,id);await p.locator('#'+id).evaluate(e=>e.close());}
  for(const [w,h] of sizes){
   await p.setViewportSize({width:w,height:h});await admin.setViewportSize({width:w,height:h});
   await btn('홈').click();await pathPage('today');await scan(p,'today',w,h)
   await open('weatherDialog','#weatherButton',w,h,'weather')
   await open('widgetDialog','#widgetButton',w,h,'widget')
   await open('settingsDialog','#settingsButton',w,h,'settings')
   await p.locator('#settingsButton').click();await p.locator('#backupButton').click();await p.locator('#backupDialog').waitFor({state:'visible'});await scan(p,'backup',w,h,'backupDialog');await p.locator('#backupDialog').evaluate(e=>e.close());if(await p.locator('#settingsDialog').isVisible())await p.locator('#settingsDialog').evaluate(e=>e.close())
   await open('characterSetup','#changeHomeAvatar',w,h,'character')
   await open('gate','#deviceAccount',w,h,'login')
   await pathPage('wardrobe');await scan(p,'wardrobe',w,h)
   await open('importDialog','#addItem',w,h,'import')
   await pathPage('diary');await scan(p,'diary',w,h)
   await pathPage('plans');await p.locator('#weekPlan').click();await scan(p,'plans-week',w,h)
   await p.locator('#tripPlan').click();await scan(p,'plans-trip',w,h)
   await p.locator('#savedPlan').click();await scan(p,'plans-saved',w,h)
   await pathPage('channel');await scan(p,'channel',w,h)
   await btn('내 캐릭터').click();await scan(p,'me',w,h)
   await p.locator('#mini').click();await scan(p,'me-widget',w,h)
   await btn('뻐꾸기').click();await scan(p,'friends',w,h)
   if(!(await p.locator('#fw-friends .fw-widget').count())){
    await p.locator('.fw-controls summary').click();await p.locator('[data-fixture=a]').click();await p.locator('#fw-refresh').click()
    await p.locator('#fw-invites [data-friend=a]').getByRole('button',{name:'수락',exact:true}).click();await p.locator('.fw-controls summary').click()
   }
   await scan(p,'friends-accepted',w,h)
   await p.locator('#add').click();await scan(p,'friends-appointment',w,h);await p.locator('#cancel').click()
   await admin.evaluate(()=>window.scrollTo(0,0));await scan(admin,'admin',w,h)
   console.log('done',w,h)
  }
  result.blocked=[...new Set(result.blocked)]
  fs.writeFileSync(path.join(out,mode+'-results.json'),JSON.stringify(result,null,2))
  console.log('states:',result.states.length,'overflow:',result.states.filter(s=>s.scrollWidth>s.width+1||s.dialog&&s.dialog.scrollWidth>s.dialog.width+1).map(s=>[s.state,s.width,s.height,s.scrollWidth,s.dialog]),'errors:',result.errors)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);fs.writeFileSync(path.join(out,mode+'-partial.json'),JSON.stringify(result,null,2));process.exit(1)})
