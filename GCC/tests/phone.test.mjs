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
 assert.ok((await post('generate',a,{...req,id:crypto.randomUUID()})).error)
 assert.equal((await post('result',a,req)).image,req.photos[0])
 const next=await manage({action:'toggle',id:b.id})
 assert.ok((await post('result',next.rows[1],req)).error)
 await manage({action:'reset',id:a.id})
 assert.ok((await post('me',a)).error)
})
