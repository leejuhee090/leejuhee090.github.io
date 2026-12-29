const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict')
const base=path.resolve(__dirname,'../..'),out=path.join(base,'evidence'),origin='http://localhost'
;(async()=>{const b=await chromium.launch({executablePath:'/tmp/chromium',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
 const ctx=await b.newContext({viewport:{width:393,height:852},hasTouch:true})
 const errors=[],external=[];await ctx.route('**/*',r=>{let u=new URL(r.request().url());if(u.origin!==origin){external.push(u.origin);return r.abort()};let f=path.join(base,u.pathname);if(fs.existsSync(f)&&fs.statSync(f).isDirectory())f=path.join(f,'index.html');if(fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f});if(u.pathname.endsWith('/avatar/status'))return r.fulfill({json:{enabled:false}});return r.fulfill({status:404})})
 await ctx.addInitScript(()=>{if(!localStorage.getItem('restored-tab-seed')){localStorage.setItem('restored-tab-seed','1');localStorage.setItem('pixelday.test.wardrobe.v1',JSON.stringify({items:[],worn:{},favorites:[],records:{},appearance:{avatarType:2,hair:{variant:'original'}},onboardingComplete:true}))}})
 const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(20000)
 await p.goto(origin+'/GCC/?profile=test#today');await p.locator('#landscape[data-garments]').waitFor({state:'attached'})
 await p.screenshot({path:path.join(out,'home-restored-393.png')})
 await p.locator('#pixelShell nav button').nth(1).click();await p.locator('#tabModel').waitFor();await p.waitForFunction(()=>document.querySelector('#pixelShell').shadowRoot.querySelector('#tabModel').complete)
 const real=await p.locator('#tabModel').getAttribute('src');assert(real.includes('portrait.webp'));assert(await p.locator('#custom').isHidden())
 await p.screenshot({path:path.join(out,'ai-real-393.png')})
 await p.locator('#mini').click();await p.waitForFunction(()=>document.querySelector('#pixelShell').shadowRoot.querySelector('#tabModel').complete)
 const mini=await p.locator('#tabModel').getAttribute('src');assert(mini.startsWith('data:image/png'));assert.notEqual(real,mini);assert(await p.locator('#custom').isVisible())
 await p.screenshot({path:path.join(out,'v2-mini-393.png')})
 const sizes=[[320,568],[393,852],[768,1024],[1440,900],[844,390]],responsive=[]
 for(const [width,height] of sizes){await p.setViewportSize({width,height});const info=await p.evaluate(()=>{const r=document.querySelector('#pixelShell').shadowRoot,a=r.querySelector('#real').getBoundingClientRect(),v=r.querySelector('#mini').getBoundingClientRect();return {scroll:document.documentElement.scrollWidth,width:innerWidth,tabOverlap:a.right>v.left&&a.bottom>v.top&&a.top<v.bottom}});assert(info.scroll<=width+1);assert(!info.tabOverlap);responsive.push({width,height,...info})}
 const result=await p.evaluate(async()=>{
  const {sample}=await import('/GCC/catalog.js?v=photo38'),{drawFaceStudy,loadStudio}=await import('/GCC/studio120.js?v=46-neck-layer'),{approvedGarmentArt}=await import('/GCC/approved-garment-art.js?v=46');await loadStudio()
  const look={bottom:sample('photo-bottom-5'),shoes:sample('photo-shoes-1')},a={hair:{variant:'original',color:'#583932'}}
  const run=(add)=>{const c=document.createElement('canvas');drawFaceStudy(c,{...look,...add},a);return {pixel:[...c.getContext('2d').getImageData(275,430,1,1).data],image:c.toDataURL()}}
  const body=await new Promise((res,rej)=>{const im=new Image();im.onload=()=>{let c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0);res([...c.getContext('2d').getImageData(80,92,1,1).data])};im.onerror=rej;im.src='/GCC/type2/v2-neck-chest.webp'})
  const cardigan=run({outer:sample('photo-outer-3')}),knit=run({top:sample('photo-top-5')}),withInner=run({outer:sample('photo-outer-3'),top:sample('photo-top-2')}),puffer=run({outer:sample('photo-outer-5')})
  const alpha=['photo-outer-3','photo-top-5','photo-outer-5'].map(id=>approvedGarmentArt(sample(id)).getContext('2d').getImageData(275,430,1,1).data[3])
  return {body,cardigan,knit,withInner,puffer,alpha}
 })
 assert.deepEqual(result.cardigan.pixel,result.body);assert.deepEqual(result.knit.pixel,result.body);assert.notDeepEqual(result.withInner.pixel,result.body);assert.deepEqual(result.alpha.slice(0,2),[0,0])
 for(const k of ['cardigan','knit','withInner','puffer'])fs.writeFileSync(path.join(out,'restored-'+k+'.png'),Buffer.from(result[k].image.split(',')[1],'base64'))
 assert.deepEqual(errors,[]);fs.writeFileSync(path.join(out,'restoration-results.json'),JSON.stringify({aiTabs:true,v2Tabs:true,bodyPixels:result.body,cardigan:result.cardigan.pixel,knit:result.knit.pixel,withInner:result.withInner.pixel,alpha:result.alpha,responsive,external,errors},null,2))
 console.log('PASS',JSON.stringify({body:result.body,cardigan:result.cardigan.pixel,knit:result.knit.pixel,withInner:result.withInner.pixel,alpha:result.alpha,responsive,external,errors}))
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
