// Dedicated same-origin loopback heartbeat. It carries movement only, never artwork or a user profile.
let active=false,auth=null,session=null,pose=null,seq=0,timer=0,controller=null
function stop(){active=false;clearTimeout(timer);controller?.abort();controller=null;auth=null;session=null;pose=null}
function validPose(p){return p && Number.isFinite(p.x)&&Number.isFinite(p.z)&&Number.isFinite(p.heading)}
async function poll(){
 if(!active)return
 const body={session,seq:++seq,pose:{x:pose.x,z:pose.z,heading:Math.atan2(Math.sin(pose.heading),Math.cos(pose.heading))}}
 try{
  controller=new AbortController()
  const timeout=setTimeout(()=>controller?.abort(),4000)
  let response
  try{response=await fetch('/room/live/sync',{method:'POST',cache:'no-store',credentials:'omit',mode:'same-origin',
   headers:{'Content-Type':'application/json','Authorization':'Bearer '+auth.secret,'X-Login':auth.id,'X-Pass':auth.pass},
   body:JSON.stringify(body),signal:controller.signal})}
  finally{clearTimeout(timeout);controller=null}
  if(!active)return
  const result=await response.json()
  if(response.status===429){timer=setTimeout(poll,110);return}
  if(!response.ok||result.error)throw Error(result.error||'이동 연결을 확인하지 못했어요.')
  postMessage({type:'snapshot',data:result})
 }catch(error){if(active){postMessage({type:'disconnect',message:'연결이 끊겼어요. 다시 초대 방에 접속해 주세요.'});stop()}return}
 if(active)timer=setTimeout(poll,110)
}
self.onmessage=e=>{
 const m=e.data
 if(m?.type==='stop'){stop();return}
 if(m?.type==='pose'&&active&&validPose(m.pose)){pose={x:m.pose.x,z:m.pose.z,heading:m.pose.heading};return}
 if(m?.type==='start'&&!active&&validPose(m.pose)&&typeof m.session==='string'&&m.auth){
  if(location.protocol!=='http:'||!['localhost','127.0.0.1','[::1]'].includes(location.hostname))return
  auth={id:m.auth.id,secret:m.auth.secret,pass:m.auth.pass};session=m.session
  pose={x:m.pose.x,z:m.pose.z,heading:m.pose.heading};seq=0;active=true;timer=setTimeout(poll,110)
 }
}
