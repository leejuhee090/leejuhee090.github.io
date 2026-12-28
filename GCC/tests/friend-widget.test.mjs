import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CLOSED_NOTICE, newServer, newCache, requestInvite, acceptInvite, declineInvite, setAccepting, postFixtureNote,
  readForViewer, refreshCache, unread, openNote
} from '../friend-widget-model.js'

test('pending invite is not a friend and cannot read or post', () => {
  const s = requestInvite(newServer(), 'a').server
  assert.equal(readForViewer(s, 'a'), null)
  assert.equal(postFixtureNote(s, 'a', 'test').ok, false)
  assert.deepEqual(refreshCache(s,newCache()).cache.friends,[])
  assert.equal(refreshCache(s,newCache()).cache.invitations.length,1)
  assert.equal(readForViewer(declineInvite(s,'a').server,'a'),null)
})
test('owner acceptance, initial note and unread only clears on explicit open', () => {
  let s = acceptInvite(requestInvite(newServer(),'a').server,'a').server
  let c = refreshCache(s,newCache()).cache
  const original = c.friends[0].note
  assert.equal(unread(c,'a'),true)
  c=refreshCache(s,c).cache
  assert.equal(unread(c,'a'),true)
  assert.equal(openNote(c,'a',original.seq+100).note,null)
  c=openNote(c,'a',original.seq).cache
  assert.equal(unread(c,'a'),false)
  assert.equal(unread(refreshCache(s,c).cache,'a'),false)
  s=postFixtureNote(s,'a','new').server
  c=refreshCache(s,c).cache
  assert.equal(unread(c,'a'),true)
  assert.equal(c.friends[0].note.text,'new')
})
test('offline refresh preserves cached content and unread, no fake data', () => {
  let s=acceptInvite(requestInvite(newServer(),'a').server,'a').server
  let c=refreshCache(s,newCache()).cache
  const seq=c.friends[0].note.seq
  s=postFixtureNote(s,'a','updated').server
  const stale=refreshCache(s,c,false)
  assert.equal(stale.ok,false)
  assert.deepEqual(stale.cache,c)
  assert.equal(unread(stale.cache,'a'),true)
  c=openNote(stale.cache,'a',seq).cache
  assert.equal(unread(c,'a'),false)
  c=refreshCache(s,c).cache
  assert.equal(c.friends[0].note.text,'updated')
  assert.equal(unread(c,'a'),true)
})
test('closed or full circle share same neutral notice and no unaccepted notes', () => {
  let s=setAccepting(newServer(),false)
  const closed=requestInvite(s,'a')
  assert.equal(closed.ok,false); assert.equal(closed.notice,CLOSED_NOTICE)
  assert.equal(readForViewer(closed.server,'a'),null)
  s=setAccepting(s,true)
  for(const id of ['a','b','c']) s=requestInvite(s,id).server
  s=acceptInvite(s,'a').server
  s=acceptInvite(s,'b').server
  const full=acceptInvite(s,'c')
  assert.equal(full.ok,false)
  assert.equal(full.notice,closed.notice)
  assert.deepEqual(full.server.friends,['a','b'])
  assert.equal(readForViewer(full.server,'c'),null)
  assert.equal(postFixtureNote(full.server,'c','not allowed').ok,false)
  assert.equal(requestInvite(full.server,'c').notice,closed.notice)
})
test('single line validation and independent friends', () => {
  let s=requestInvite(requestInvite(newServer(),'a').server,'b').server
  s=acceptInvite(acceptInvite(s,'a').server,'b').server
  assert.equal(postFixtureNote(s,'a','').ok,false)
  assert.equal(postFixtureNote(s,'a','가'.repeat(51)).ok,false)
  s=postFixtureNote(s,'b','  hello\nthere ').server
  let c=refreshCache(s,newCache()).cache
  c=openNote(c,'a',c.friends[0].note.seq).cache
  assert.equal(unread(c,'a'),false)
  assert.equal(unread(c,'b'),true)
  assert.equal(c.friends[1].note.text,'hello there')
})
