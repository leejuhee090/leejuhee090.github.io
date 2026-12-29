import {spawn} from 'node:child_process'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import assert from 'node:assert/strict'
const port=Number(process.env.PD_LIVE_PORT||8933)
export const origin='http://127.0.0.1:'+port
export async function startLab(existingDir){
 const dir=existingDir||await mkdtemp(join(tmpdir(),'pd-live-room-lab-'))
 const child=spawn(process.execPath,[fileURLToPath(new URL('PixelDay-Phone/server.mjs',import.meta.url)),'--live-room-lab','--selftest'],{
  env:{...process.env,PD_HOME:dir,PD_LIVE_PORT:String(port)},stdio:['ignore','pipe','pipe']
 })
 let stderr='';child.stderr.on('data',b=>stderr+=b)
 const lines=createInterface({input:child.stdout})
 try{
  const [line]=await Promise.race([once(lines,'line'),once(child,'exit').then(()=>{throw Error('test server exited '+stderr)})])
  const admin=line.split('관리자 코드 ')[1].split(' ')[0]
  const post=async(route,user,body={})=>{
   const response=await fetch('http://127.0.0.1:'+(route==='admin'?port+1:port)+'/'+route,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+(user?.secret||''),'x-login':user?.id||'','x-pass':user?.temporary||''},body:JSON.stringify(body)})
   return {status:response.status,body:await response.json()}
  }
  const manage=async body=>{const r=await post('admin',{secret:admin},body);assert.equal(r.status,200);return r.body}
  async function stop(remove=true){
   lines.close()
   if(child.exitCode===null){const done=once(child,'exit');child.kill();await done}
   if(remove)await rm(dir,{recursive:true,force:true})
  }
  return {dir,post,manage,stop}
 }catch(e){
  lines.close();child.kill();await rm(dir,{recursive:true,force:true});throw e
 }
}
