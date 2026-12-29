import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
test('외부 터널 없이 임시 계정 인증, 재발급, 격리, 한도 확인',{timeout:20000},async t=>{
 const dir=mkdtempSync(join(tmpdir(),'gcc-phone-'))
 const server=spawn(process.execPath,['GCC/lab/PixelDay-Phone/server.mjs','--selftest'],{env:{...process.env,PD_HOME:dir}})
 t.after(async()=>{if(server.exitCode===null){const done=once(server,'exit');server.kill();await done}rmSync(dir,{recursive:true,force:true})})
 const lines=createInterface({input:server.stdout})
 const [line]=await Promise.race([once(lines,'line'),once(server,'exit').then(()=>{throw Error('시험 포트 4173/4174 사용 여부 확인')})])
 const admin=line.split('관리자 코드 ')[1].split(' ')[0]
 const post=async(route,u,body={})=>{
  const r=await fetch('http://127.0.0.1:'+(route==='admin'?4174:4173)+'/'+route,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+u.secret,'x-login':u.id||'','x-pass':u.temporary||''},body:JSON.stringify(body)})
  return r.json()
 }
 const manage=b=>post('admin',{secret:admin},b)
 const {rows}=await manage()
 const [a,b]=rows
 assert.deepEqual(rows.map(x=>x.enabled),[1,0,0,0,0])
 assert.ok((await post('me',b)).error)
 assert.ok((await post('me',{...a,temporary:'invalid'})).error)
 assert.equal((await post('me',a)).id,a.id)
 await manage({action:'cap',id:a.id,cap:1})
 const req={photos:['data:image/jpeg;base64,/9j/AA=='],mode:'demo',hair:0,consent:true,id:crypto.randomUUID()}
 assert.equal((await post('generate',a,req)).id,req.id)
 assert.deepEqual(await post('generate',a,req),{id:req.id,replayed:true})
 assert.ok((await post('generate',a,{...req,hair:1})).error)
 assert.equal((await post('me',a)).count,1)
 assert.ok((await post('generate',a,{...req,id:crypto.randomUUID()})).error)
 assert.equal((await post('result',a,req)).image,req.photos[0])
 const next=await manage({action:'toggle',id:b.id})
 assert.ok((await post('result',next.rows[1],req)).error)
 assert.ok((await post('generate',next.rows[1],req)).error)
 assert.equal((await post('me',next.rows[1])).count,0)
 await manage({action:'reset',id:a.id})
 assert.ok((await post('me',a)).error)
})

import {tunnelArgs} from '../lab/PixelDay-Phone/tunnel.mjs'
test('본인 이메일 한 주소와 지원 버전이 있어야 사용자 포트만 연결',()=>{
 const version='cloudflared version 2026.9.2 (built for test)'
 const owner='owner@example.com'
 for(const email of [undefined,'','*@example.com',owner+','+owner,'a b@example.com'])
  assert.throws(()=>tunnelArgs(email,version))
 for(const v of ['','unknown','cloudflared version 2026.9.1','cloudflared version 2025.12.5'])
  assert.throws(()=>tunnelArgs(owner,v))
 assert.deepEqual(tunnelArgs(owner,version),['tunnel','--url','http://127.0.0.1:4173','--no-autoupdate','--allowed-mail',owner])
})
