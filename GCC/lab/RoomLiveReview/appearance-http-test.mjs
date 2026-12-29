import assert from 'node:assert/strict'
import {startLab} from './harness.mjs'
import {DEFAULT_SHARED} from '../RoomWalkingReview/shared-appearance.js'
const lab=await startLab(),wait=ms=>new Promise(r=>setTimeout(r,ms))
try{
 const disabled=(await lab.manage({})).rows
 for(const u of disabled.slice(0,3))await lab.manage({action:'toggle',id:u.id})
 const [host,guest,other]=(await lab.manage({})).rows
 async function post(route,user,payload,status=200){const r=await lab.post(route,user,payload);assert.equal(r.status,status,JSON.stringify(r.body));return r.body}
 const code=(await post('friend/invite',host,{})).code
 const requestId=(await post('friend/request',guest,{code})).requestId
 await post('friend/decision',host,{requestId,action:'accept'})
 await post('room/save',host,{room:{schema:1,wall:'white',floor:'oak',window:'square',objects:[]},revision:0})
 await post('room/settings',host,{open:true})
 const id=(await post('room/invite',host,{friend:guest.id})).id
 await post('room/decision',guest,{id,action:'accept'})
 const H=await post('room/live/join',host,{role:'host'}),G=await post('room/live/join',guest,{role:'guest',id})
 assert(!Object.hasOwn(G.peers[0],'appearance'));assert.equal(G.peers[0].exampleAvatar,true)
 let seq=0
 async function snap(){await wait(80);const {x,z,heading}=G.self.pose;return (await post('room/live/sync',guest,{session:G.session,seq:++seq,pose:{x,z,heading}})).peers[0]}
 const appearance={...DEFAULT_SHARED,top:1,hair:2}
 await post('room/live/appearance',other,{session:H.session,appearance},409)
 await post('room/live/appearance',host,{session:H.session,appearance:{...appearance,photo:'bad'}},400)
 await post('room/live/appearance',host,{session:H.session,appearance:{...appearance,garments:['uploads/a','sample-skirt']}},400)
 await post('room/live/appearance',host,{session:H.session,appearance:{...appearance,skin:'#ffffff'}},400)
 await post('room/live/appearance',host,{session:H.session,appearance})
 assert.equal((await snap()).appearance.top,1)
 await post('room/live/appearance',host,{session:H.session,appearance},429)
 await post('room/live/appearance',host,{session:H.session,appearance:null})
 assert(!Object.hasOwn(await snap(),'appearance'))
 await wait(320)
 const current={schema:2,model:'studio120-extruded-art.v1',garments:[{id:'photo-dress-3',hemPct:43},{id:'photo-outer-3'},{id:'photo-shoes-1'}]}
 for(const invalid of [{...current,garments:[{id:'private-upload'}]},{...current,garments:[{id:'constructor'}]},{...current,garments:[{id:'photo-dress-3',hemPct:251}]},{...current,garments:[{id:'photo-top-1',hemPct:40}]},{...current,garments:[{id:'photo-top-1'},{id:'photo-dress-3'}]},{...current,face:{color:'#123456'}}])await post('room/live/appearance',host,{session:H.session,appearance:invalid},400)
 await post('room/live/appearance',host,{session:H.session,appearance:current})
 assert.deepEqual((await snap()).appearance,current)
 await post('room/live/appearance',host,{session:H.session,appearance:null})
 assert(!Object.hasOwn(await snap(),'appearance'))
 await wait(320)
 await post('room/live/appearance',host,{session:H.session,appearance})
 await post('room/live/leave',host,{session:H.session})
 await wait(1010)
 const H2=await post('room/live/join',host,{role:'host'})
 assert(!Object.hasOwn(H2.self,'appearance'))
 assert(!Object.hasOwn(await snap(),'appearance'))
 await post('room/revoke',host,{id})
 await post('room/live/appearance',guest,{session:G.session,appearance},409)
 console.log('PASS default OFF, strict allowlist, outsider denial, opt-in, rate, actual built-in Type2 IDs/hem, private IDs denied, immediate revoke, session reset, revoked grant')
}finally{await lab.stop()}
