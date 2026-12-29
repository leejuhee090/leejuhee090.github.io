import assert from 'node:assert/strict'
import {writeFile,mkdir} from 'node:fs/promises'
import {startLab,origin} from './harness.mjs'
import {walkingRoot} from './PixelDay-Phone/live-routes.mjs'
const {canStand,toWorld}=await import(new URL('layout.js',walkingRoot))
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const checks=[],lab=await startLab()
const layout={schema:1,wall:'white',floor:'oak',window:'square',objects:[{id:'sofa01',asset:'sofa',x:500,y:500,scale:100}]}
const bounds=layout.objects.map(toWorld)
try{
 const disabled=await lab.manage({});assert.deepEqual(disabled.rows.map(u=>u.enabled),[0,0,0,0,0])
 assert.equal((await lab.post('room/live/join',disabled.rows[0],{role:'host'})).status,403)
 for(const u of disabled.rows.slice(0,3))await lab.manage({action:'toggle',id:u.id})
 const [host,guest,outsider]=(await lab.manage({})).rows
 const good=async(route,user,payload={})=>{const r=await lab.post(route,user,payload);assert.equal(r.status,200,JSON.stringify(r.body));return r.body}
 const deny=async(route,user,payload={},status=409)=>{const r=await lab.post(route,user,payload);assert.equal(r.status,status,JSON.stringify(r.body));return r.body}
 const code=(await good('friend/invite',host)).code
 const requestId=(await good('friend/request',guest,{code})).requestId
 await good('friend/decision',host,{requestId,action:'accept'})
 await good('room/save',host,{room:layout,revision:0})
 await good('room/settings',host,{open:true})
 const id=(await good('room/invite',host,{friend:guest.id})).id
 await deny('room/live/join',guest,{role:'guest',id})
 await good('room/decision',guest,{id,action:'accept'})
 await deny('room/live/join',outsider,{role:'guest',id})
 const H=await good('room/live/join',host,{role:'host'})
 const G=await good('room/live/join',guest,{role:'guest',id})
 assert.equal(H.peers.length,0);assert.equal(G.peers[0].member,host.id)
 assert.notEqual(H.session,G.session);assert.equal(G.peers[0].exampleAvatar,true)
 assert.equal(Object.hasOwn(G.peers[0],'session'),false)
 assert(Math.hypot(H.self.pose.x-G.self.pose.x,H.self.pose.z-G.self.pose.z)>.9)
 checks.push('기본 계정 정지·승인 친구+별도 방 초대 수락 필요·제3자 접근 거절·세션 분리 및 독립 시작 위치')
 let seqH=0,seqG=0,h=H.self.pose,g=G.self.pose
 const sync=async(user,session,seq,x,z,heading=0)=>good('room/live/sync',user,{session,seq,pose:{x,z,heading}})
 let traveled=0
 for(let i=0;i<12;i++){
  await wait(95)
  const r=await sync(host,H.session,++seqH,0,-3,Math.PI)
  const step=Math.hypot(r.self.pose.x-h.x,r.self.pose.z-h.z)
  assert(step<=.22*1.48+.001);assert(canStand(r.self.pose.x,r.self.pose.z,bounds))
  traveled+=step;h=r.self.pose
  const peer=await sync(guest,G.session,++seqG,g.x,g.z,0)
  g=peer.self.pose;assert.equal(peer.peers[0].member,host.id)
  assert.deepEqual([peer.peers[0].pose.x,peer.peers[0].pose.z],[h.x,h.z])
 }
 assert(traveled>.1&&h.z>0.9)
 checks.push('서버 자체 시간 기반 속도 제한·가구 충돌 보폭 세분화·호스트 이동을 손님 HTTP에서 수신')
 for(let i=0;i<5;i++){
  await wait(95)
  const r=await sync(guest,G.session,++seqG,3.5,g.z,Math.PI/2);g=r.self.pose
  const peer=await sync(host,H.session,++seqH,h.x,h.z,h.heading)
  h=peer.self.pose;assert.deepEqual([peer.peers[0].pose.x,peer.peers[0].pose.z],[g.x,g.z])
 }
 assert(g.x!==G.self.pose.x)
 checks.push('손님 이동을 호스트 HTTP에서 수신 (양방향)')
 await deny('room/live/sync',outsider,{session:H.session,seq:999,pose:{x:0,z:1,heading:0}})
 await deny('room/live/sync',guest,{session:H.session,seq:999,pose:{x:0,z:1,heading:0}})
 await deny('room/live/sync',host,{session:H.session,seq:999,pose:{x:100,z:1,heading:0}},400)
 await deny('room/live/sync',host,{session:H.session,seq:999,pose:{x:0,z:1,heading:0,vx:200}},400)
 await wait(65)
 const r=await sync(host,H.session,++seqH,h.x,h.z,h.heading);h=r.self.pose
 await deny('room/live/sync',host,{session:H.session,seq:seqH+1,pose:{x:0,z:1,heading:0}},429)
 await wait(70)
 const stale=await deny('room/live/sync',host,{session:H.session,seq:seqH,pose:{x:0,z:1,heading:0}})
 assert.equal(stale.code,'stale_sequence')
 checks.push('타인 토큰·범위 밖·추가 필드·속도 초과 요청·재생 시퀀스 차단')
 await good('room/revoke',host,{id})
 await wait(70)
 await deny('room/live/sync',guest,{session:G.session,seq:++seqG,pose:{x:g.x,z:g.z,heading:g.heading}})
 const after=await sync(host,H.session,++seqH,h.x,h.z,h.heading);assert.equal(after.peers.length,0)
 checks.push('방 접근 철회 이후 세션 검사 및 상대 스냅샷 제거')
 const id2=(await good('room/invite',host,{friend:guest.id})).id
 await good('room/decision',guest,{id:id2,action:'accept'})
 const G2=await good('room/live/join',guest,{role:'guest',id:id2})
 await deny('room/live/join',guest,{role:'guest',id:id2},429)
 await good('room/live/leave',guest,{session:G2.session})
 await wait(65)
 const left=await sync(host,H.session,++seqH,h.x,h.z,h.heading);assert.equal(left.peers.length,0)
 await good('room/save',host,{room:{...layout,wall:'sage'},revision:1})
 await wait(65)
 await deny('room/live/sync',host,{session:H.session,seq:++seqH,pose:{x:h.x,z:h.z,heading:h.heading}})
 checks.push('연속 참가 제한·나가기 제거·방 변경 시 기존 위치 세션 무효')
 await wait(1000)
 const H2=await good('room/live/join',host,{role:'host'})
 const G3=await good('room/live/join',guest,{role:'guest',id:id2})
 await wait(8200)
 await deny('room/live/sync',guest,{session:G3.session,seq:1,pose:{x:G3.self.pose.x,z:G3.self.pose.z,heading:0}})
 checks.push('하트비트 타임아웃 만료')
 const report={test:'live room HTTP movement, isolated synthetic accounts',passed:checks,passedCount:checks.length,realPhones:0,externalRequests:0,paidAiCalls:0,serverMaxSpeed:1.48,serverSessionTtlMs:8000,nominalClientPollMs:110}
 console.log(JSON.stringify(report,null,2));await mkdir(new URL('evidence/',import.meta.url),{recursive:true});await writeFile(new URL('evidence/http-result.json',import.meta.url),JSON.stringify(report,null,2)+'\n')
}finally{await lab.stop()}
