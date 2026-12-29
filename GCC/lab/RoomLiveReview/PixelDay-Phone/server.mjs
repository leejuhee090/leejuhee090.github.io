import {folders} from './folders.mjs'
import http from 'node:http'
import {createHash,randomBytes} from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {tunnelArgs} from './tunnel.mjs'
import {spawn,spawnSync} from 'node:child_process'
import {DatabaseSync} from 'node:sqlite'
import {makeFriendRoutes} from './friend-routes.mjs'
import {makeRoomRoutes} from './room-routes.mjs'
import {makeLiveRoutes,walkingRoot} from './live-routes.mjs'
// Isolated friend lab only. Refuse remote tunnel, real processing and existing account stores.
if(!process.argv.includes('--live-room-lab')||!process.env.PD_HOME||process.argv.includes('--remote')||process.argv.includes('--manual')||process.argv.includes('--open-chatgpt'))throw Error('함께 걷기 로컬 시험 전용: --live-room-lab 및 별도 PD_HOME 필요')
const userPort=Number(process.env.PD_LIVE_PORT||8933),adminPort=userPort+1
if(!Number.isInteger(userPort)||userPort<1024||userPort>65534)throw Error('시험 포트 확인')
const remote=false
let args
if(remote){
 const version=spawnSync('cloudflared',['--version'],{encoding:'utf8',timeout:5000})
 args=tunnelArgs(process.env.PD_OWNER_EMAIL,version.status===0?version.stdout.trim():'')
 delete process.env.PD_OWNER_EMAIL
 if(process.argv.includes('--manual'))throw Error('외부 검사는 샘플 전용입니다.')
}
process.umask(0o077)
const dir=process.env.PD_HOME||path.join(os.homedir(),'Library','Application Support','PixelDay-Phone')
fs.mkdirSync(dir,{recursive:true,mode:0o700})
const marker=path.join(dir,'.pixelday-live-room-lab')
if(fs.existsSync(path.join(dir,'accounts.db'))&&!fs.existsSync(marker))throw Error('기존 계정 폴더 사용 금지')
if(!fs.existsSync(marker))fs.writeFileSync(marker,'local live room lab only',{mode:0o600})
const db=new DatabaseSync(path.join(dir,'accounts.db'))
const run=(sql,...a)=>db.prepare(sql).run(...a), all=(sql,...a)=>db.prepare(sql).all(...a)
const token=()=>randomBytes(18).toString('base64url'),admin=token()
db.exec(`CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,secret TEXT UNIQUE,enabled INTEGER DEFAULT 1,cap INTEGER DEFAULT 25);
CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY,who TEXT,day TEXT,mode TEXT,status TEXT,usage TEXT);
UPDATE jobs SET status='interrupted' WHERE status='running';`)
// 요청 재전송을 구분하기 위해 원본 사진 대신 요청 해시만 남긴다.
if(!all('PRAGMA table_info(jobs)').some(c=>c.name==='request_hash'))db.exec('ALTER TABLE jobs ADD COLUMN request_hash TEXT')
for(let i=1;i<=5;i++)run('INSERT OR IGNORE INTO users(id,secret,enabled) VALUES(?,?,?)','id0'+i,token(),0)
if(remote && all('SELECT id FROM users WHERE enabled=1').map(r=>r.id).join(',')!=='id01')
 throw Error('로컬 관리자로 id01만 활성화한 뒤 재실행하세요.')
const friend=makeFriendRoutes(db)
const room=makeRoomRoutes(db)
const live=makeLiveRoutes(db)
const mode=process.argv.includes('--manual')?'manual':'demo', limit=125
const day=()=>new Date(Date.now()+9*3600000).toISOString().slice(0,10)
let paused=false,url='http://127.0.0.1:'+userPort,tunnel
const prepare=folders(dir,db)
const passcodes=new Map(all('SELECT id FROM users').map(u=>[u.id,token().slice(0,16)]))
const seen=new Map(),pending=new Map()
const active=new Set(),results=new Map()
const hairstyles=['long straight dark hair, middle part','chin-length dark bob','low ponytail with light fringe']
function stats(){
 const rows=all('SELECT * FROM users ORDER BY id')
 const jobs=all('SELECT * FROM jobs WHERE day=? AND mode=?',day(),mode)
 for(const u of rows){
  const list=jobs.filter(j=>j.who===u.id)
  u.last=seen.get(u.id)||null;u.temporary=passcodes.get(u.id);u.count=list.length;u.done=list.filter(j=>j.status==='ok').length
  u.failed=list.filter(j=>['failed','interrupted'].includes(j.status)).length
 }
 const usage=jobs.map(j=>JSON.parse(j.usage||'null')).filter(Boolean)
 return {queue:[...pending].map(([id,j])=>({id,who:j.who,hair:j.hair})),mode,day:day(),limit,paused,total:jobs.length,url,rows,measured:usage.length,
 estimate:usage.reduce((sum,u)=>sum+((u.input_tokens_details?.text_tokens||0)*5+(u.input_tokens_details?.image_tokens??u.input_tokens??0)*8+(u.output_tokens||0)*30)/1e6,0)}
}
function fail(message){throw Error(message)}
async function body(req,max){
 const parts=[];let n=0
 for await(const b of req){n+=b.length;if(n>max)fail('사진 용량 초과');parts.push(b)}
 try{return JSON.parse(Buffer.concat(parts).toString())}catch{fail('입력 오류')}
}
// 서버에는 이미지 파일을 쓰지 않고 결과만 5분간 메모리에 둔다.
async function work(id,user,photos,hair){
 try{
  if(mode==='manual'){
   const image=await new Promise((resolve,reject)=>{
    const job=prepare(user,id,photos,hair,finish)
    const timer=setTimeout(()=>finish(null),1800000)
    function finish(value){
     clearTimeout(timer);pending.delete(id);job.remove()
     value?resolve(value):reject(Error('rejected'))
    }
    pending.set(id,{photos,who:user,hair,finish,open:job.open})
    if(process.platform==='darwin'&&process.argv.includes('--open-chatgpt'))spawn('open',['-a','ChatGPT'])
    if(process.platform==='darwin')spawn('osascript',['-e','display notification "새 아바타 요청이 도착했습니다" with title "PIXEL DAY"'])
   })
   run("UPDATE jobs SET status='ok' WHERE id=?",id);results.set(id,{image});return
  }
  const out={image:photos[0]}
  run("UPDATE jobs SET status='ok',usage=? WHERE id=?",JSON.stringify(out.usage??null),id)
  results.set(id,{image:out.image})
 }catch(e){
  run("UPDATE jobs SET status='failed' WHERE id=?",id)
  results.set(id,{error:e.message.startsWith('OpenAI ')?e.message:'처리 실패 또는 시간 초과. 사용량을 확인하세요.'})
 }finally{active.delete(user);setTimeout(()=>results.delete(id),mode==='manual'?1800000:300000).unref()}
}
function serve(manage,port){
 const html=fs.readFileSync(new URL(manage?'admin.html':'index.html',import.meta.url))
 const server=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
  const send=(v,status=200)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(v))}
  try{
   if(manage&&req.headers.host!=='127.0.0.1:'+port)return send({},403)
   if(req.method==='GET'&&req.url==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(html)}
   if(!manage&&req.method==='GET'&&req.url==='/room/live/capability')return send({localLiveLab:true,version:1})
   // Exact local 3D lab allowlist. No broad filesystem access and no user files.
   if(!manage&&req.method==='GET'){
    const base='/GCC/lab/RoomWalkingReview/',pathname=new URL(req.url,'http://localhost').pathname
    const walkingFiles=new Set(['index.html','room3d.js','layout.js','motion.js','live-room.js','live-poll-worker.js','shared-appearance.js','shared-type2-rig.js','avatar-design.js','v2-room-rig.js','avatar-d3-hair.js','avatar-d3-native-stock37.js','avatar-tops3d.js','avatar-pants3d.js','avatar-skirt3d.js','avatar-dress3d.js','avatar-boots3d.js','avatar-accessories3d.js','avatar-adapters.js','avatar-rig.js','avatar-volumetric.js','avatar-volumetric-v2.js','avatar-state.js','connect-avatar.js','joystick.js','performance-panel.js','render-resources.js','vendor/three.module.min.js','vendor/three.core.min.js'])
    // Actual app home may be used on the exact local test origin. Only explicit tracked public UI assets,
    // never a broad filesystem route, the isolated DB, user images, internal logs or other projects.
    const appFiles=new Set(['index.html','avatar-catalog.html','avatar-catalog.css','avatar-catalog.js','admin.html','admin.css','admin.js','admin120.js','app.js','app120.js','art.js','avatar.js','backup.js','catalog.js','fabrics.js','face-models.js','fitted-garments.js','friend-widget-model.js','friend-widget.js','hem.js','icons.js','measurements.js','navigation.js','onboarding.js','outfits.js','photo-parts.js','planner.js','profile-wardrobe.js','room-avatar-handoff.js','room-editor.js','room-model.js','rear-garment.js','storage.js','studio120.js','wardrobe.js','weather.js','style.css','zig.css','room-editor.css','renewal-room.css','renewal-management.css','renewal-system.css','renewal-home.css','renewal-detail.css','renewal-shell.css','renewal-utility.css','renewal-source-preview.js','admin-review.js','assets/admin-review/manifest.json','measurements.css','manifest.webmanifest','privacy.html','portrait.webp','widget.webp','looks120-0.json','looks120-1.json','looks120-2.json','looks120-3.json','looks120-4.json','v2-hair.js','type2/v2-head-atlas.webp','type2/v2-back-atlas.webp','type2/v2-mask-atlas.webp','type2/v2-original-outfit.webp','type2/v2-neck-chest.webp','type2/v2-default-layered.webp','type2/v2-puffer-studio.webp','type2/v2-cardigan-studio.webp','type2/v2-knit-studio.webp','approved-garment-art.js','garment-recipe.js','garment-tags.js','garment-tags.css','type2/runtime-v2/manifest.json',...Array.from({length:21},(_,i)=>'type2/runtime-v2/part-'+String(i).padStart(2,'0')+'.bin'),'type2/head.png','type2/base.png','type2/torso.png','assets/test-garments.json','assets/room-furniture.png','assets/icon-192.png','assets/icon-512.png','assets/sun.png','assets/avatar-review/3d-sample.webp','assets/avatar-review/3d-extruded.webp','assets/avatar-review/3d-volume-v1.webp','assets/avatar-review/3d-volume-v2.webp','assets/avatar-review/3d-type1.webp',...['01-type2','02-type3','03-anime','04-cut','05-32','06-33','07-34','08-35','09-36','10-37','12-satin','13-hair30','14-strands','15-webtoon','16-clean'].map(id=>'avatar-history/'+id+'/view.webp')])
    for(const f of ["inner-recommendation.mjs", "neckline-warp.js", "release-mode.js", "d2-preview-layers.js", "neckline-fit.mjs", "camisole.mjs", "body-fit-anchors.mjs", "photo-fit-rules.js", "neck-shape-suggestion.mjs", "pose-anchors.js", "photo-colors.mjs", "material-opacity.mjs", "sleeve-coverage.mjs", "upper-boundary.mjs", "live-camera.js", "live-camera-colors.mjs", "garment-segmentation.mjs", "photo-scan.css", "photo-scan.js", "photo-scan-worker.js", "photo-fit.js", "layer-decision.js", "assets/d2-stock-palette.json", "assets/selfie-multiclass-256.tflite.part0.bin", "assets/selfie-multiclass-256.tflite.part1.bin", "assets/pose-landmarker-lite.task", "assets/opencv-4.12.0.js", "type2/v2-extra-side-half-up-mask.webp", "type2/v2-extra-side-half-up-backMask.webp", "type2/v2-pattern-bow.webp", "type2/v2-pattern-belted-high.webp", "type2/v2-input-photo-skirt-5.webp", "type2/v2-pattern-scarf-blouse-left-mask.webp", "type2/v2-pattern-puffer-vest-horizontal.webp", "type2/v2-pattern-puffer-vest-diamond.webp", "type2/v2-reference-dress3.webp", "type2/v2-pattern-button-mask.webp", "type2/v2-reference-default.webp", "type2/v2-pattern-one-shoulder.webp", "type2/v2-reference-default-body.webp", "type2/v2-pattern-scarf-blouse-left.webp", "type2/v2-input-photo-bottom-5.webp", "type2/v2-pattern-scarf-blouse-left-front-mask.webp", "type2/v2-pattern-deep-v-mask.webp", "type2/v2-pattern-square-neck.webp", "type2/v2-pattern-tie-blouse-front-mask.webp", "type2/v2-pattern-asym-offshoulder.webp", "type2/v2-pattern-lapel-coat-mask.webp", "type2/v2-original-outfit.webp", "type2/v2-pattern-attached-scarf-v-back.webp", "type2/v2-pattern-scarf-blouse-right-front.webp", "type2/v2-pattern-basic-tee.webp", "type2/v2-input-photo-top-4.webp", "type2/v2-input-photo-top-2-scarf.webp", "type2/v2-input-photo-bag-4.webp", "type2/v2-pattern-high.webp", "type2/v2-pattern-cowl-neck.webp", "type2/v2-input-photo-dress-4.webp", "type2/v2-pattern-puff-knit-mask.webp", "type2/v2-input-photo-outer-3.webp", "type2/v2-pattern-puff-knit.webp", "type2/v2-input-photo-shoes-4.webp", "type2/v2-pattern-lapel-coat.webp", "type2/v2-reference-mask-atlas.webp", "type2/v2-pattern-tie-blouse-front.webp", "type2/v2-neck-chest.webp", "type2/v2-pattern-puffer-regular-diamond.webp", "type2/v2-pattern-puffer-vest-seamless.webp", "type2/v2-pattern-puffer-long-horizontal.webp", "type2/v2-fit-cardigan.webp", "type2/v2-pattern-halter-neck.webp", "type2/v2-pattern-puff-knit-outer-mask.webp", "type2/v2-input-photo-top-2.webp", "type2/v2-extra-navel-wave-back.webp", "type2/v2-pattern-attached-scarf-v-scarf-back.webp", "type2/v2-pattern-scarf-blouse-right.webp", "type2/v2-pattern-puffer-long-seamless.webp", "type2/v2-input-photo-outer-1.webp", "type2/v2-pattern-puffer-short-vertical.webp", "type2/v2-pattern-tie-blouse.webp", "type2/v2-pattern-scarf-blouse-left-front.webp", "type2/v2-pattern-deep-v-knit-outer.webp", "type2/v2-input-photo-bottom-1.webp", "type2/v2-fit-puffer.webp", "type2/v2-pattern-shirt-collar.webp", "type2/v2-extra-navel-wave-front.webp", "type2/v2-extra-navel-wave-backMask.webp", "type2/v2-pattern-deep-v.webp", "type2/v2-input-photo-outer-5.webp", "type2/v2-input-photo-top-3-scarf.webp", "type2/v2-input-photo-shoes-3.webp", "type2/v2-reference-torso.webp", "type2/v2-input-photo-jewelry-2.webp", "type2/v2-pattern-high-mask.webp", "type2/v2-mask-atlas.webp", "type2/v2-pattern-crew-neck.webp", "type2/v2-input-photo-bag-3.webp", "type2/v2-pattern-bustier-mask.webp", "type2/v2-input-photo-top-3.webp", "type2/v2-pattern-puff-knit-outer.webp", "type2/v2-pattern-turtleneck.webp", "type2/v2-pattern-puffer-regular-seamless.webp", "type2/v2-pattern-puffer-vest-vertical.webp", "type2/v2-pattern-v-knit.webp", "type2/v2-back-atlas.webp", "type2/v2-reference-continuous-body.webp", "type2/v2-pattern-fur-high.webp", "type2/v2-pattern-puffer-long-vertical.webp", "type2/v2-input-photo-skirt-4.webp", "type2/v2-pattern-puffer-long-diamond.webp", "type2/v2-pattern-tie-blouse-mask.webp", "type2/v2-input-photo-bottom-2.webp", "type2/v2-pattern-scarf-blouse-right-front-mask.webp", "type2/v2-extra-navel-wave-mask.webp", "type2/v2-puffer-studio.webp", "type2/v2-pattern-deep-v-layered.webp", "type2/v2-pattern-button.webp", "type2/v2-input-photo-dress-1.webp", "type2/v2-reference-chest.webp", "type2/v2-pattern-tie-knit.webp", "type2/v2-reference-knit.webp", "type2/v2-input-photo-dress-2.webp", "type2/v2-input-photo-outer-4.webp", "type2/v2-pattern-v-neck-shallow.webp", "type2/v2-extra-side-half-up-head.webp", "type2/v2-pattern-attached-scarf-v.webp", "type2/v2-reference-cardigan.webp", "type2/v2-pattern-bow-mask.webp", "type2/v2-fit-knit.webp", "type2/v2-pattern-tie-knit-mask.webp", "type2/v2-input-photo-jewelry-1.webp", "type2/v2-input-photo-bag-5.webp", "type2/v2-pattern-deep-v-layered-mask.webp", "type2/v2-pattern-sweetheart-neck.webp", "type2/v2-cardigan-studio.webp", "type2/v2-input-photo-shoes-2.webp", "type2/v2-pattern-tie-knit-outer.webp", "type2/v2-pattern-puffer-short-diamond.webp", "type2/v2-input-photo-shoes-1.webp", "type2/v2-reference-shoes1.webp", "type2/v2-input-photo-bottom-3.webp", "type2/v2-input-photo-shoes-5.webp", "type2/v2-reference-default-sleeves.webp", "type2/v2-extra-navel-wave-head.webp", "type2/v2-input-photo-bottom-4.webp", "type2/v2-pattern-boat-neck.webp", "type2/v2-input-photo-skirt-3.webp", "type2/v2-default-layered.webp", "type2/v2-input-photo-top-4-scarf.webp", "type2/v2-pattern-scarf-blouse-right-mask.webp", "type2/v2-pattern-offshoulder.webp", "type2/v2-knit-studio.webp", "type2/v2-pattern-v-neck-plain.webp", "type2/v2-extra-side-half-up-front.webp", "type2/v2-input-photo-bag-1.webp", "type2/v2-pattern-deep-v-knit-outer-mask.webp", "type2/v2-pattern-puffer-short-seamless.webp", "type2/v2-pattern-v-neck-standard.webp", "type2/v2-pattern-u-neck.webp", "type2/v2-reference-back-atlas.webp", "type2/v2-input-photo-top-5.webp", "type2/v2-pattern-offshoulder-top.webp", "type2/v2-head-atlas.webp", "type2/v2-input-photo-top-1.webp", "type2/v2-reference-cardigan-complete.webp", "type2/v2-pattern-bustier.webp", "type2/v2-reference-puffer.webp", "type2/v2-input-photo-skirt-2.webp", "type2/v2-pattern-puffer-short-horizontal.webp", "type2/v2-input-photo-bag-2.webp", "type2/v2-pattern-tie-knit-outer-mask.webp", "type2/v2-pattern-belted-high-mask.webp", "type2/v2-extra-side-half-up-back.webp", "type2/v2-input-photo-dress-3.webp", "type2/v2-input-photo-outer-2.webp", "type2/v2-reference-head-atlas.webp", "type2/v2-input-photo-dress-5.webp", "type2/v2-pattern-attached-scarf-v-front.webp", "type2/v2-pattern-puffer-regular-vertical.webp", "type2/v2-reference-base.webp", "type2/v2-input-photo-skirt-1.webp"])appFiles.add(f)
    const relative=pathname===base?'index.html':pathname.startsWith(base)?pathname.slice(base.length):null
    const homeRelative=pathname==='/GCC/'||pathname==='/GCC'?'index.html':pathname.startsWith('/GCC/')?pathname.slice(5):null
    const filename=walkingFiles.has(relative)?new URL(relative,walkingRoot):appFiles.has(homeRelative)?new URL('../../'+homeRelative,walkingRoot):null
    if(filename){
     const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.mjs':'text/javascript; charset=utf-8','.task':'application/octet-stream','.tflite':'application/octet-stream','.bin':'application/octet-stream'}
     const type=types[path.extname(filename.pathname)]
     if(!type)return send({},404)
     res.writeHead(200,{'Content-Type':type});return res.end(fs.readFileSync(filename))
    }
   }

   const roomStatic={'/renewal-room.css':['../../../renewal-room.css','text/css; charset=utf-8'],'/room-client.js':['room-client.js','text/javascript; charset=utf-8'],'/room-sprites.png':['room-sprites.png','image/png'],'/room-avatar.webp':['../../../widget.webp','image/webp']}
   if(!manage&&req.method==='GET'&&Object.hasOwn(roomStatic,req.url)){
    const [filename,type]=roomStatic[req.url]
    res.writeHead(200,{'Content-Type':type});return res.end(fs.readFileSync(new URL(filename,import.meta.url)))
   }
   if(req.method!=='POST'||req.headers['content-type']!=='application/json')return send({},404)
   const key=req.headers.authorization
   if(manage){
    if(key!=='Bearer '+admin)return send({error:'관리자 코드 확인'},403)
    const {action,id,cap,image}=await body(req,5000000)
    if(['read','deliver','reject','folder'].includes(action)){
     const j=pending.get(id)
     if(!j)fail('만료된 요청입니다.')
     if(action==='folder'){j.open();return send({ok:true})}
     if(action==='read')return send({photos:j.photos,hair:j.hair})
     if(action==='deliver'&&!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/.test(image))fail('파일을 확인하세요.')
     j.finish(action==='deliver'?image:null)
    }
    if(remote&&action==='toggle'&&id!=='id01')return send({error:'본인 전용 시험입니다.'},403)
    if(action==='reset'||action==='toggle'){
     if(passcodes.has(id))passcodes.set(id,token().slice(0,16))
     for(const j of pending.values())if(j.who===id)j.finish(null)
     for(const r of all('SELECT id FROM jobs WHERE who=?',id))results.delete(r.id)
    }
    if(action==='pause')paused=!paused
    if(action==='reset')run('UPDATE users SET secret=? WHERE id=?',token(),id)
    if(action==='toggle')run('UPDATE users SET enabled=1-enabled WHERE id=?',id)
    if(action==='cap'&&Number.isInteger(cap)&&cap>=0&&cap<=limit)run('UPDATE users SET cap=? WHERE id=?',cap,id)
    return send(stats())
   }
   const u=all('SELECT * FROM users WHERE enabled=1 AND secret=?',key?.startsWith('Bearer ')?key.slice(7):'')[0]
   if(!u||req.headers['x-login']!==u.id||req.headers['x-pass']!==passcodes.get(u.id))return send({error:'접속 코드가 만료되었거나 계정이 중지됐어요.'},403)
   seen.set(u.id,Date.now());const b=await body(req,req.url==='/generate'?6000000:req.url==='/room/save'?16384:2048)
   const current=all('SELECT * FROM users WHERE enabled=1 AND secret=?',u.secret)[0]
   if(!current||req.headers['x-pass']!==passcodes.get(u.id))fail('다시 로그인하세요.')
   if(req.url.startsWith('/room/live/')){const result=live(req.url,u.id,b);return send(result.body,result.status)}
   if(req.url.startsWith('/room/')){const result=room(req.url,u.id,b);return send(result.body,result.status)}
   if(req.url.startsWith('/friend/')){const result=friend(req.url,u.id,b);return send(result.body,result.status)}
   if(req.url==='/result'){
    const j=all('SELECT status FROM jobs WHERE id=? AND who=?',b.id,u.id)[0]
    if(!j)return send({error:'결과를 찾을 수 없어요.',code:'not_found'},400)
    return send(results.get(b.id)??(j.status==='running'?{waiting:true}:{error:'결과가 만료됐어요.'}))
   }
   const s=stats(),row=s.rows.find(r=>r.id===u.id)
   if(req.url==='/me')return send({pending:[...pending].find(([,j])=>j.who===u.id)?.[0],latest:mode==='manual'?all('SELECT id FROM jobs WHERE who=? AND mode=? ORDER BY rowid DESC LIMIT 1',u.id,mode).find(j=>results.get(j.id)?.image)?.id:null,id:u.id,mode,count:row.count,cap:row.cap,paused,remaining:limit-s.total})
   if(req.url!=='/generate')return send({},404)
   if(mode==='demo'&&b.photos?.length!==1)fail('샘플 한 장만 전송하세요.')
   if(!Array.isArray(b.photos)||b.photos.length<1||b.photos.length>4||b.photos.some(p=>typeof p!=='string'||p.length>1450000||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/.test(p))||!Number.isInteger(b.hair)||!hairstyles[b.hair])fail('사진 1~4장을 다시 선택하세요.')
   if(b.mode!==mode||b.consent!==true)fail('실행 모드와 동의를 확인하세요.')
   if(typeof b.id!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(b.id))fail('요청 ID를 확인하세요.')
   const requestHash=createHash('sha256').update(JSON.stringify([b.photos,b.hair,b.mode])).digest('hex')
   const previous=all('SELECT who,mode,request_hash FROM jobs WHERE id=?',b.id)[0]
   // 동일 계정+동일 내용이면 기존 요청을 반환한다. 새 집계/폴더/처리를 생성하지 않는다.
   if(previous){
    if(previous.who!==u.id||previous.mode!==mode||previous.request_hash!==requestHash)fail('중복 요청입니다.')
    return send({id:b.id,replayed:true})
   }
   if(paused||active.has(u.id)||row.count>=row.cap||s.total>=limit)fail('진행 중이거나 일일 한도 또는 일시정지 상태입니다.')
   run("INSERT INTO jobs(id,who,day,mode,status,usage,request_hash) VALUES(?,?,?,?,'running',NULL,?)",b.id,u.id,day(),mode,requestHash)
   active.add(u.id);void work(b.id,u.id,b.photos,b.hair);send({id:b.id})
  }catch(e){send({error:e.code?'요청을 처리하지 못했어요.':e.message},400)}
 })
 server.requestTimeout=60000
 return server.listen(port,'127.0.0.1')
}
serve(false,userPort);const local=serve(true,adminPort)
local.on('listening',()=>{
 console.log('관리자 http://127.0.0.1:'+adminPort+'  관리자 코드',admin,'모드',mode)
 if(process.platform==='darwin'&&!process.argv.includes('--selftest'))spawn('open',['http://127.0.0.1:'+adminPort])
 if(!process.argv.includes('--remote'))return
 tunnel=spawn('cloudflared',args)
 tunnel.stderr.on('data',b=>{const m=b.toString().match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/);if(m){url=m[0];console.log('휴대폰 접속',url)}})
 tunnel.on('error',()=>console.log('cloudflared 설치를 확인하세요.'))
 tunnel.on('exit',()=>{url='http://127.0.0.1:'+userPort;console.log('외부 접속 종료')})
})
for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>{for(const j of pending.values())j.finish(null);tunnel?.kill();db.close();process.exit()})
