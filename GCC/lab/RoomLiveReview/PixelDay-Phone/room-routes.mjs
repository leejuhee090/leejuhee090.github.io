import {randomUUID} from 'node:crypto'
export const ROOM_NOTICE='지금은 이 방을 방문할 수 없어요.'
export const TEST_ROOM_LIMIT=1 // Only to verify a last-slot race. Actual capacity is not decided.
const allowedWalls=new Set(['white','sage','gray'])
const allowedFloors=new Set(['oak','stone','white'])
const allowedWindows=new Set(['square','arch','none'])
const allowedAssets=new Set(['sofa','cabinet','plant','lamp','rug','picture','shelf','chair','table'])
const exact=(obj,keys)=>Boolean(obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k)))
const int=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max
const safeId=id=>typeof id==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(id)
const accountId=id=>typeof id==='string'&&/^id0[1-5]$/.test(id)
const grantId=id=>typeof id==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(id)
const pair=(a,b)=>a<b?[a,b]:[b,a]
export function validateLayout(room){
 if(!exact(room,['schema','wall','floor','window','objects'])||room.schema!==1||
 !allowedWalls.has(room.wall)||!allowedFloors.has(room.floor)||!allowedWindows.has(room.window)||
 !Array.isArray(room.objects)||room.objects.length>30)return false
 const ids=new Set()
 for(const o of room.objects){
  if(!exact(o,['id','asset','x','y','scale'])||!safeId(o.id)||ids.has(o.id)||!allowedAssets.has(o.asset)||
    !int(o.x,0,1000)||!int(o.y,0,1000)||!int(o.scale,50,150))return false
  ids.add(o.id)
 }
 return true
}
const safeCopy=room=>({schema:1,wall:room.wall,floor:room.floor,window:room.window,objects:room.objects.map(o=>({id:o.id,asset:o.asset,x:o.x,y:o.y,scale:o.scale}))})
export function makeRoomRoutes(db){
 const run=(sql,...a)=>db.prepare(sql).run(...a),all=(sql,...a)=>db.prepare(sql).all(...a)
 const one=(sql,...a)=>all(sql,...a)[0]
 db.exec(`CREATE TABLE IF NOT EXISTS room_layouts(owner TEXT PRIMARY KEY,revision INTEGER NOT NULL,layout TEXT NOT NULL,open INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS room_grants(id TEXT PRIMARY KEY,owner TEXT NOT NULL,guest TEXT NOT NULL,status TEXT NOT NULL,expires INTEGER NOT NULL,CHECK(owner<>guest));
 CREATE INDEX IF NOT EXISTS room_grants_owner ON room_grants(owner,status);
 CREATE INDEX IF NOT EXISTS room_grants_guest ON room_grants(guest,status);`)
 const enabled=id=>accountId(id)&&Boolean(one('SELECT 1 FROM users WHERE id=? AND enabled=1',id))
 const linked=(a,b)=>a!==b&&enabled(a)&&enabled(b)&&Boolean(one('SELECT 1 FROM friend_links WHERE a=? AND b=?',...pair(a,b)))
 const room=id=>one('SELECT owner,revision,layout,open FROM room_layouts WHERE owner=?',id)
 const open=id=>room(id)?.open===1
 const count=id=>one("SELECT count(*) AS n FROM room_grants WHERE owner=? AND status='accepted'",id).n
 const canGrant=(owner,guest)=>linked(owner,guest)&&open(owner)&&count(owner)<TEST_ROOM_LIMIT
 const generic=()=>({status:409,body:{error:ROOM_NOTICE,code:'unavailable'}})
 const bad=()=>({status:400,body:{error:'방 배치 또는 요청 내용을 확인해 주세요.',code:'invalid'}})
 const good=(body={ok:true})=>({status:200,body})
 const txn=fn=>{db.exec('BEGIN IMMEDIATE');try{const out=fn();db.exec('COMMIT');return out}catch(e){db.exec('ROLLBACK');throw e}}
 function expire(){
  run("UPDATE room_grants SET status='closed' WHERE status='pending' AND expires<=?",Date.now())
 }
 function active(g){return g&&g.status==='accepted'&&linked(g.owner,g.guest)&&open(g.owner)}
 function overview(id){
  const own=room(id)
  const friends=all('SELECT CASE WHEN a=? THEN b ELSE a END AS id FROM friend_links WHERE a=? OR b=? ORDER BY id',id,id,id).filter(r=>linked(id,r.id))
  const outgoing=all('SELECT id,guest,status FROM room_grants WHERE owner=? ORDER BY rowid DESC LIMIT 20',id).map(g=>({id:g.id,guest:g.guest,status:g.status==='accepted'&&linked(id,g.guest)?'accepted':g.status==='pending'&&linked(id,g.guest)?'pending':'unavailable',notice:g.status==='closed'?ROOM_NOTICE:null}))
  const incoming=all('SELECT id,owner,guest,status FROM room_grants WHERE guest=? ORDER BY rowid DESC LIMIT 20',id).map(g=>{
   if(active(g))return {id:g.id,host:g.owner,status:'accepted'}
   if(g.status==='pending'&&linked(g.owner,id)&&open(g.owner)&&count(g.owner)<TEST_ROOM_LIMIT)return {id:g.id,host:g.owner,status:'pending'}
   return {id:g.id,status:'unavailable',notice:ROOM_NOTICE}
  })
  return good({own:own?{room:JSON.parse(own.layout),revision:own.revision,open:own.open===1}:{room:null,revision:0,open:false},friends,incoming,outgoing,testLimit:TEST_ROOM_LIMIT})
 }
 return (route,id,b)=>{
  if(!enabled(id))return {status:403,body:{error:ROOM_NOTICE,code:'unavailable'}}
  return txn(()=>{
   expire()
   if(route==='/room/overview'){if(!exact(b,[]))return bad();return overview(id)}
   if(route==='/room/save'){
    if(!exact(b,['room','revision'])||!int(b.revision,0,Number.MAX_SAFE_INTEGER-1)||!validateLayout(b.room))return bad()
    const own=room(id),previous=own?.revision||0
    if(b.revision!==previous)return {status:409,body:{error:'다른 저장본이 있어요. 최신 방을 확인한 뒤 다시 편집해 주세요.',code:'revision_conflict',revision:previous}}
    const data=safeCopy(b.room),revision=previous+1
    run('INSERT INTO room_layouts(owner,revision,layout,open) VALUES(?,?,?,0) ON CONFLICT(owner) DO UPDATE SET revision=excluded.revision,layout=excluded.layout',id,revision,JSON.stringify(data))
    return good({room:data,revision,open:own?.open===1})
   }
   if(route==='/room/settings'){
    if(!exact(b,['open'])||typeof b.open!=='boolean'||!room(id))return bad()
    run('UPDATE room_layouts SET open=? WHERE owner=?',b.open?1:0,id)
    // Closing is explicit withdrawal. Reopening never silently restores old grants.
    if(!b.open)run("UPDATE room_grants SET status='closed' WHERE owner=? AND status IN ('pending','accepted')",id)
    return good()
   }
   if(route==='/room/invite'){
    if(!exact(b,['friend']))return bad()
    if(!accountId(b.friend)||!canGrant(id,b.friend))return generic()
    if(one("SELECT 1 FROM room_grants WHERE owner=? AND guest=? AND status IN ('pending','accepted')",id,b.friend))return generic()
    if(one("SELECT count(*) AS n FROM room_grants WHERE owner=? AND status='pending'",id).n>=8)return generic()
    const key=randomUUID()
    run("INSERT INTO room_grants(id,owner,guest,status,expires) VALUES(?,?,?,'pending',?)",key,id,b.friend,Date.now()+24*3600000)
    return good({id:key,status:'pending'})
   }
   if(route==='/room/decision'){
    if(!exact(b,['id','action'])||!grantId(b.id)||!['accept','decline'].includes(b.action))return bad()
    const g=one("SELECT * FROM room_grants WHERE id=? AND guest=? AND status='pending'",b.id,id)
    if(!g)return generic()
    if(b.action==='decline'){
     run("UPDATE room_grants SET status='closed' WHERE id=?",g.id);return good()
    }
    // Single write transaction checks current friendship and final available grant slot.
    if(!canGrant(g.owner,id)){
     run("UPDATE room_grants SET status='closed' WHERE id=?",g.id);return generic()
    }
    run("UPDATE room_grants SET status='accepted' WHERE id=?",g.id)
    if(count(g.owner)>=TEST_ROOM_LIMIT)run("UPDATE room_grants SET status='closed' WHERE owner=? AND status='pending'",g.owner)
    return good()
   }
   if(route==='/room/revoke'){
    if(!exact(b,['id'])||!grantId(b.id))return bad()
    const g=one("SELECT * FROM room_grants WHERE id=? AND owner=? AND status IN ('pending','accepted')",b.id,id)
    if(!g)return generic()
    run("UPDATE room_grants SET status='closed' WHERE id=?",g.id)
    return good()
   }
   if(route==='/room/visit'){
    if(!exact(b,['id'])||!grantId(b.id))return generic()
    const g=one("SELECT * FROM room_grants WHERE id=? AND guest=? AND status='accepted'",b.id,id)
    if(!active(g))return generic()
    const own=room(g.owner)
    return good({grant:g.id,host:g.owner,guest:id,room:JSON.parse(own.layout),revision:own.revision,readOnly:true,avatars:{host:{id:g.owner,sample:true},guest:{id,sample:true}}})
   }
   return {status:404,body:{error:'지원하지 않는 요청이에요.'}}
  })
 }
}
