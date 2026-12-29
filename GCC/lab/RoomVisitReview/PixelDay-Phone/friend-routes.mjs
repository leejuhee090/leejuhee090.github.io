import {createHash,randomBytes,randomUUID} from 'node:crypto'
export const NOTICE='지금은 새로운 초대를 받을 수 없어요.'
export const TEST_LIMIT=2
const digest=s=>createHash('sha256').update(s).digest('hex')
const pair=(a,b)=>a<b?[a,b]:[b,a]
const outgoingNotice='수락 대기 중이에요.'
const validCode=code=>typeof code==='string'&&/^[A-Za-z0-9_-]{32}$/.test(code)
const validId=id=>typeof id==='string'&&/^id0[1-5]$/.test(id)

export function makeFriendRoutes(db){
 const run=(sql,...a)=>db.prepare(sql).run(...a), all=(sql,...a)=>db.prepare(sql).all(...a)
 const one=(sql,...a)=>all(sql,...a)[0]
 db.exec(`CREATE TABLE IF NOT EXISTS friend_settings(id TEXT PRIMARY KEY, accepting INTEGER NOT NULL DEFAULT 1);
 CREATE TABLE IF NOT EXISTS friend_invites(id TEXT PRIMARY KEY, issuer TEXT NOT NULL, code_hash TEXT UNIQUE NOT NULL, requester TEXT, status TEXT NOT NULL, expires INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS friend_invites_issuer ON friend_invites(issuer,status);
 CREATE INDEX IF NOT EXISTS friend_invites_requester ON friend_invites(requester,status);
 CREATE TABLE IF NOT EXISTS friend_links(a TEXT NOT NULL,b TEXT NOT NULL,PRIMARY KEY(a,b),CHECK(a<b));
 CREATE TABLE IF NOT EXISTS friend_notes(seq INTEGER PRIMARY KEY AUTOINCREMENT, sender TEXT NOT NULL, recipient TEXT NOT NULL, text TEXT NOT NULL, created INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS friend_notes_pair ON friend_notes(sender,recipient,seq);
 CREATE TABLE IF NOT EXISTS friend_read(recipient TEXT NOT NULL,sender TEXT NOT NULL,seq INTEGER NOT NULL,PRIMARY KEY(recipient,sender));`)
 const enabled=id=>Boolean(one('SELECT 1 FROM users WHERE id=? AND enabled=1',id))
 const accepting=id=>one('SELECT accepting FROM friend_settings WHERE id=?',id)?.accepting!==0
 const count=id=>one('SELECT count(*) AS n FROM friend_links WHERE a=? OR b=?',id,id).n
 const linked=(x,y)=>validId(x)&&validId(y)&&Boolean(one('SELECT 1 FROM friend_links WHERE a=? AND b=?',...pair(x,y)))
 const eligible=id=>enabled(id)&&accepting(id)&&count(id)<TEST_LIMIT
 const peerOk=(id,peer)=>validId(peer)&&id!==peer&&enabled(peer)&&linked(id,peer)
 const generic=()=>({status:409,body:{error:NOTICE,code:'unavailable'}})
 const denied=()=>({status:403,body:{error:'연결된 친구에게만 사용할 수 있어요.',code:'forbidden'}})
 const bad=()=>({status:400,body:{error:'입력값을 확인해 주세요.',code:'invalid'}})
 const good=(body={ok:true})=>({status:200,body})
 const txn=fn=>{
  db.exec('BEGIN IMMEDIATE')
  try{const out=fn();db.exec('COMMIT');return out}catch(e){db.exec('ROLLBACK');throw e}
 }
 function expire(){
  run("UPDATE friend_invites SET status='closed' WHERE status IN ('open','pending') AND expires<=?",Date.now())
 }
 function closeInvites(id){
  run("UPDATE friend_invites SET status='closed' WHERE (issuer=? OR requester=?) AND status IN ('open','pending')",id,id)
 }
 function overview(id){
  // Only accepted peers and a request explicitly claimed through an invitation.
  const peers=all('SELECT CASE WHEN a=? THEN b ELSE a END AS id FROM friend_links WHERE a=? OR b=? ORDER BY id',id,id,id)
    .filter(p=>enabled(p.id))
  const friends=peers.map(p=>{
   const note=one('SELECT seq,text,created FROM friend_notes WHERE sender=? AND recipient=?',p.id,id)
   const read=one('SELECT seq FROM friend_read WHERE recipient=? AND sender=?',id,p.id)?.seq||0
   return {id:p.id,note:note||null,unread:Boolean(note&&note.seq>read)}
  })
  const incoming=all("SELECT id,requester FROM friend_invites WHERE issuer=? AND status='pending' ORDER BY id",id)
   .filter(r=>enabled(r.requester))
  const outgoing=all("SELECT id,issuer,status FROM friend_invites WHERE requester=? ORDER BY rowid DESC LIMIT 10",id)
   .map(r=>r.status==='accepted'&&linked(id,r.issuer)?{id:r.id,status:'accepted',friend:r.issuer}:
      r.status==='pending'&&enabled(r.issuer)?{id:r.id,status:'pending',notice:outgoingNotice}:{id:r.id,status:'unavailable',notice:NOTICE})
  return good({accepting:accepting(id),friends,incoming,outgoing})
 }
 return function handler(route,id,b){
  if(!enabled(id))return denied()
  if(!b||typeof b!=='object'||Array.isArray(b))return bad()
  if(Object.hasOwn(b,'sender')||Object.hasOwn(b,'owner')||Object.hasOwn(b,'recipient')||Object.hasOwn(b,'actor'))return bad()
  return txn(()=>{
   expire()
   if(route==='/friend/overview')return overview(id)
   if(route==='/friend/settings'){
    if(typeof b.accepting!=='boolean')return bad()
    run('INSERT INTO friend_settings(id,accepting) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET accepting=excluded.accepting',id,b.accepting?1:0)
    if(!b.accepting)closeInvites(id)
    return good()
   }
   if(route==='/friend/invite'){
    if(!eligible(id))return generic()
    if(one("SELECT count(*) AS n FROM friend_invites WHERE issuer=? AND status IN ('open','pending')",id).n>=8)return generic()
    const code=randomBytes(24).toString('base64url')
    run("INSERT INTO friend_invites(id,issuer,code_hash,status,expires) VALUES(?,?,?,'open',?)",randomUUID(),id,digest(code),Date.now()+24*3600000)
    return good({code,expiresHours:24})
   }
   if(route==='/friend/request'){
    if(!validCode(b.code))return generic()
    const invite=one('SELECT * FROM friend_invites WHERE code_hash=?',digest(b.code))
    if(!invite||invite.issuer===id)return generic()
    if(invite.status==='pending'&&invite.requester===id&&eligible(id)&&eligible(invite.issuer))return good({requestId:invite.id,status:'pending'})
    if(invite.status!=='open'||!eligible(id)||!eligible(invite.issuer)||linked(id,invite.issuer))return generic()
    if(one("SELECT 1 FROM friend_invites WHERE ((issuer=? AND requester=?) OR (issuer=? AND requester=?)) AND status='pending'",invite.issuer,id,id,invite.issuer))return generic()
    run("UPDATE friend_invites SET requester=?,status='pending' WHERE id=? AND status='open'",id,invite.id)
    return good({requestId:invite.id,status:'pending'})
   }
   if(route==='/friend/decision'){
    if(typeof b.requestId!=='string'||b.requestId.length>100||!['accept','decline'].includes(b.action))return bad()
    const invite=one("SELECT * FROM friend_invites WHERE id=? AND issuer=? AND status='pending'",b.requestId,id)
    if(!invite)return generic()
    if(b.action==='decline'){
     run("UPDATE friend_invites SET status='closed' WHERE id=?",invite.id)
     return good()
    }
    if(!eligible(id)||!eligible(invite.requester)||linked(id,invite.requester)){
     run("UPDATE friend_invites SET status='closed' WHERE id=?",invite.id)
     return generic()
    }
    run('INSERT INTO friend_links(a,b) VALUES(?,?)',...pair(id,invite.requester))
    run("UPDATE friend_invites SET status='accepted' WHERE id=?",invite.id)
    // The last place is checked and assigned in the same SQLite transaction.
    for(const peer of [id,invite.requester])if(count(peer)>=TEST_LIMIT)closeInvites(peer)
    return good()
   }
   if(route==='/friend/note'){
    if(!peerOk(id,b.friend))return denied()
    if(typeof b.text!=='string')return bad()
    const clean=b.text.replace(/[\r\n\u2028\u2029]+/g,' ').trim()
    if(!clean||Array.from(clean).length>50)return bad()
    const result=run('INSERT INTO friend_notes(sender,recipient,text,created) VALUES(?,?,?,?)',id,b.friend,clean,Date.now())
    run('DELETE FROM friend_notes WHERE sender=? AND recipient=? AND seq<>?',id,b.friend,result.lastInsertRowid)
    return good({seq:Number(result.lastInsertRowid)})
   }
   if(route==='/friend/read'){
    if(!peerOk(id,b.friend))return denied()
    if(!Number.isSafeInteger(b.seq)||b.seq<1)return bad()
    const current=one('SELECT seq FROM friend_notes WHERE sender=? AND recipient=?',b.friend,id)
    if(!current||current.seq!==b.seq)return {status:409,body:{error:'새 한마디가 도착했어요. 새로고침으로 확인하세요.',code:'stale'}}
    run('INSERT INTO friend_read(recipient,sender,seq) VALUES(?,?,?) ON CONFLICT(recipient,sender) DO UPDATE SET seq=max(seq,excluded.seq)',id,b.friend,b.seq)
    return good()
   }
   return {status:404,body:{error:'지원하지 않는 요청이에요.'}}
  })
 }
}
