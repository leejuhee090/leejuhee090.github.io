import assert from 'node:assert/strict'
import {writeFile,readFile,mkdtemp,rm} from 'node:fs/promises'
import {spawnSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {startLab,origin} from './harness.mjs'
const notice='지금은 이 방을 방문할 수 없어요.'
const checks=[],ok=name=>checks.push(name)
const layout={schema:1,wall:'white',floor:'oak',window:'arch',objects:[
 {id:'sofa_01',asset:'sofa',x:350,y:480,scale:100},
 {id:'plant_01',asset:'plant',x:850,y:250,scale:80},
 {id:'rug_01',asset:'rug',x:500,y:750,scale:125}
]}
let lab=await startLab()
try{
 const initial=await lab.manage({})
 assert.deepEqual(initial.rows.map(u=>u.enabled),[0,0,0,0,0])
 assert.equal((await lab.post('room/overview',initial.rows[0])).status,403)
 for(const u of initial.rows)await lab.manage({action:'toggle',id:u.id})
 let [a,b,c,d,e]=(await lab.manage({})).rows
 const good=async(route,user,data={})=>{const r=await lab.post(route,user,data);assert.equal(r.status,200,JSON.stringify(r.body));return r.body}
 const bad=async(route,user,data={},status=409)=>{const r=await lab.post(route,user,data);assert.equal(r.status,status,JSON.stringify(r.body));return r.body}
 const own=user=>good('room/overview',user)
 const addFriend=async(x,y)=>{const code=(await good('friend/invite',x)).code;const requestId=(await good('friend/request',y,{code})).requestId;await good('friend/decision',x,{requestId,action:'accept'})}
 const invite=async(owner,guest)=>(await good('room/invite',owner,{friend:guest.id})).id
 const deny=(user,id)=>bad('room/visit',user,{id})
 assert.equal((await lab.post('room/overview',{...a,temporary:'wrong'})).status,403)
 assert.deepEqual((await own(a)).own,{room:null,revision:0,open:false})
 assert.deepEqual((await own(d)).friends,[])
 assert.equal((await lab.post('room/list',d)).status,404)
 ok('기본 5계정 정지·인증 거절·공개 방 검색 API 없음')
 const invalid=[
  {...layout,schema:2},
  {...layout,wall:'https://example.invalid'},
  {...layout,other:'bad'},
  {...layout,objects:[{...layout.objects[0],asset:'https://example.invalid'}]},
  {...layout,objects:[{...layout.objects[0],url:'https://example.invalid'}]},
  {...layout,objects:[{...layout.objects[0],id:'<script>'}]},
  {...layout,objects:[{...layout.objects[0],x:-1}]},
  {...layout,objects:[{...layout.objects[0],y:1001}]},
  {...layout,objects:[{...layout.objects[0],scale:49}]},
  {...layout,objects:[{...layout.objects[0],x:1.2}]},
  {...layout,objects:[layout.objects[0],layout.objects[0]]},
  {...layout,objects:Array.from({length:31},(_,i)=>({...layout.objects[0],id:'item'+i}))},
 ]
 for(const room of invalid)await bad('room/save',a,{room,revision:0},400)
 assert.equal((await own(a)).own.revision,0)
 const max={...layout,objects:Array.from({length:30},(_,i)=>({...layout.objects[i%3],id:'item'+i,x:i*30}))}
 const first=await good('room/save',a,{room:max,revision:0});assert.equal(first.revision,1)
 assert.deepEqual((await own(a)).own.room,max)
 const second=await good('room/save',a,{room:layout,revision:1});assert.equal(second.revision,2)
 assert.deepEqual((await own(a)).own.room,layout)
 assert.equal((await bad('room/save',a,{room:max,revision:1})).code,'revision_conflict')
 assert.equal((await own(a)).own.revision,2)
 ok('엄격한 배치 스키마 12개 잘못된 입력 거절·30개 허용·중복ID/URL 차단·리비전 충돌')
 await addFriend(a,b);await addFriend(a,c)
 assert.equal((await bad('room/invite',a,{friend:b.id})).error,notice)
 await good('room/settings',a,{open:true})
 assert.equal((await bad('room/invite',a,{friend:d.id})).error,notice)
 const grant=await invite(a,b)
 assert.equal((await own(b)).incoming[0].status,'pending')
 assert.equal((await deny(b,grant)).error,notice)
 assert.equal((await deny(c,grant)).error,notice)
 assert.equal((await deny(d,grant)).error,notice)
 assert.equal((await bad('room/decision',a,{id:grant,action:'accept'})).error,notice)
 assert.equal((await bad('room/decision',c,{id:grant,action:'accept'})).error,notice)
 await good('room/decision',b,{id:grant,action:'accept'})
 const actual=await good('room/visit',b,{id:grant})
 assert.deepEqual(actual.room,layout);assert.equal(actual.revision,2);assert.equal(actual.readOnly,true)
 assert.deepEqual(actual.avatars,{host:{id:a.id,sample:true},guest:{id:b.id,sample:true}})
 ok('친구 연결만으로 방문 불가·개별 초대 및 수락 필수·지정 손님 전용·호스트/손님 샘플 식별')
 await bad('room/save',b,{room:max,revision:2,owner:a.id},400)
 await bad('room/save',b,{room:max,revision:2,grant},400)
 const ownB=await good('room/save',b,{room:{...layout,wall:'gray'},revision:0})
 assert.equal(ownB.revision,1)
 assert.deepEqual((await own(a)).own.room,layout)
 const edited={...layout,wall:'sage',objects:layout.objects.map((v,i)=>i===0?{...v,x:350,y:600}:v)}
 const newA=await good('room/save',a,{room:edited,revision:2})
 assert.equal(newA.revision,3)
 assert.deepEqual((await good('room/visit',b,{id:grant})).room,edited)
 await bad('room/visit',b,{id:grant,owner:a.id})
 assert.deepEqual((await own(b)).own.room,{...layout,wall:'gray'})
 ok('손님이 호스트 방 수정·위조 불가, 자기 방만 별도 저장·게스트 리프레시 최신 저장본')
 await bad('room/revoke',b,{id:grant})
 await good('room/revoke',a,{id:grant})
 const revoked=(await deny(b,grant)).error
 const declinedGrant=await invite(a,b)
 await good('room/decision',b,{id:declinedGrant,action:'decline'})
 assert.equal((await deny(b,declinedGrant)).error,revoked)
 assert.equal((await own(b)).incoming[0].notice,notice)
 const raceB=await invite(a,b),raceC=await invite(a,c)
 const results=await Promise.all([lab.post('room/decision',b,{id:raceB,action:'accept'}),lab.post('room/decision',c,{id:raceC,action:'accept'})])
 assert.equal(results.filter(v=>v.status===200).length,1)
 assert.equal(results.filter(v=>v.status===409&&v.body.error===notice).length,1)
 const winner=results[0].status===200?b:c,winnerGrant=winner.id===b.id?raceB:raceC
 const loser=winner.id===b.id?c:b,loserGrant=winner.id===b.id?raceC:raceB
 assert.equal((await deny(loser,loserGrant)).error,notice)
 assert.equal((await bad('room/invite',a,{friend:loser.id})).error,notice)
 await good('room/visit',winner,{id:winnerGrant})
 ok('철회 및 거절 동일 중립 안내·마지막 정원 동시 승인 1건만 성공')
 await good('room/settings',a,{open:false})
 assert.equal((await deny(winner,winnerGrant)).error,notice)
 assert.equal((await bad('room/invite',a,{friend:loser.id})).error,notice)
 await good('room/settings',a,{open:true})
 assert.equal((await deny(winner,winnerGrant)).error,notice)
 const regrant=await invite(a,winner)
 await good('room/decision',winner,{id:regrant,action:'accept'})
 await lab.manage({action:'toggle',id:a.id})
 assert.equal((await deny(winner,regrant)).error,notice)
 await lab.manage({action:'toggle',id:a.id})
 a=(await lab.manage({})).rows[0]
 await good('room/visit',winner,{id:regrant})
 ok('방 닫힘/재개 시 이전 승인 자동 복구 금지·비활성 친구에게 접근 불가')
 const demoDb=new DatabaseSync(join(lab.dir,'accounts.db'),{readOnly:true})
 assert.equal(demoDb.prepare('SELECT count(*) AS n FROM jobs').get().n,0)
 assert.equal(demoDb.prepare('SELECT count(*) AS n FROM room_layouts').get().n,2)
 assert.equal(demoDb.prepare('SELECT count(*) AS n FROM friend_links').get().n,2)
 demoDb.close()
 const dir=lab.dir
 await lab.stop(false);lab=await startLab(dir)
 const newAccounts=(await lab.manage({})).rows
 const hostAfter=newAccounts[0],guestAfter=newAccounts.find(u=>u.id===winner.id)
 assert.equal((await lab.post('room/overview',a)).status,403)
 assert.deepEqual((await good('room/overview',hostAfter)).own.room,edited)
 assert.deepEqual((await good('room/visit',guestAfter,{id:regrant})).room,edited)
 ok('서버 재시작 후 방/리비전/승인 관계 유지, 이전 비밀번호 거절, 아바타 호출 0')
 await lab.stop();lab=null
 const old=await mkdtemp(join(tmpdir(),'pd-room-guard-'))
 try{
  await writeFile(join(old,'accounts.db'),'untouched existing db')
  await writeFile(join(old,'.pixelday-friend-lab'),'friend marker')
  const guard=spawnSync(process.execPath,['PixelDay-Phone/server.mjs','--room-lab','--selftest'],{env:{...process.env,PD_HOME:old},encoding:'utf8',timeout:4000})
  assert.notEqual(guard.status,0)
  assert.equal(await readFile(join(old,'accounts.db'),'utf8'),'untouched existing db')
  const remote=spawnSync(process.execPath,['PixelDay-Phone/server.mjs','--room-lab','--remote'],{env:{...process.env,PD_HOME:old},encoding:'utf8',timeout:4000})
  assert.notEqual(remote.status,0)
 }finally{await rm(old,{recursive:true,force:true})}
 ok('친구 시험 DB나 기존 계정 DB 및 외부 터널 실행 재사용 거절')
 const report={test:'room local real HTTP',origin,passed:checks,passedCount:checks.length,realHttpAccounts:5,realPhones:0,nativeWidget:false,walking:false,externalRequests:0,paidAiCalls:0,secretsInReport:false,testRoomLimit:1}
 console.log(JSON.stringify(report,null,2))
 await writeFile('evidence/http-result.json',JSON.stringify(report,null,2)+'\n')
}finally{if(lab)await lab.stop()}
