// Standalone synthetic transport. Never read or write actual GCC login/wardrobe keys.
export const MOCK_SCHEMA = 1
export const MOCK_LIMIT = 2
export const SERVER_KEY = 'pixelday.mock.friend.server.v1'
export const CACHE_KEY = 'pixelday.mock.friend.cache.v1'
export const CLOSED_NOTICE = '지금은 새로운 초대를 받을 수 없어요.'
export const FIXTURES = Object.freeze({
  a: Object.freeze({ id: 'a', name: '친구 A', weather: '맑음 · 18°', initial: '오늘도 기분 좋은 하루 보내!' }),
  b: Object.freeze({ id: 'b', name: '친구 B', weather: '흐림 · 15°', initial: '따뜻하게 입고 나가!' }),
  c: Object.freeze({ id: 'c', name: '친구 C', weather: '비 · 12°', initial: '우산 챙기기!' }),
})
export function newServer() {
  return { schema: MOCK_SCHEMA, accepting: true, seq: 0, invitations: {}, friends: [], notes: {} }
}
export function newCache() {
  return { schema: MOCK_SCHEMA, accepting: true, invitations: [], friends: [], readThrough: {}, refreshed: false }
}
const clone = obj => JSON.parse(JSON.stringify(obj))
const allowed = id => Object.hasOwn(FIXTURES, id)
const answer = (server, ok, notice = '') => ({ server, ok, notice })
export function setAccepting(server, accepting) {
  return { ...server, accepting: Boolean(accepting) }
}
function writeNote(server, id, text) {
  if (!allowed(id) || !server.friends.includes(id)) return answer(server, false, '초대 승인 후에만 한마디를 보낼 수 있어요.')
  const clean = String(text).replace(/[\r\n]+/g, ' ').trim()
  if (!clean || Array.from(clean).length > 50) return answer(server, false, '1~50자의 한 줄만 남길 수 있어요.')
  const next = clone(server)
  next.seq += 1
  next.notes[id] = { seq: next.seq, text: clean }
  return answer(next, true)
}
// In a real backend, capacity and acceptance must be checked in one transaction.
// This synchronous fixture models sequential requests competing for the final place.
export function requestInvite(server, id) {
  if (!allowed(id)) return answer(server, false, CLOSED_NOTICE)
  if (server.friends.includes(id)) return answer(server, false, '이미 연결되어 있어요.')
  if (!server.accepting || server.friends.length >= MOCK_LIMIT) return answer(server, false, CLOSED_NOTICE)
  if (server.invitations[id] === 'pending') return answer(server, false, '이미 보낸 초대예요.')
  const next = clone(server)
  next.invitations[id] = 'pending'
  return answer(next, true, '초대를 보냈어요.')
}
export function acceptInvite(server, id) {
  if (!allowed(id) || server.invitations[id] !== 'pending') return answer(server, false, CLOSED_NOTICE)
  if (!server.accepting || server.friends.length >= MOCK_LIMIT) return answer(server, false, CLOSED_NOTICE)
  const next = clone(server)
  next.invitations[id] = 'accepted'
  next.friends.push(id)
  // A prerecorded sample note is available only after the synthetic recipient approves.
  return writeNote(next, id, FIXTURES[id].initial)
}
export function declineInvite(server, id) {
  if (!allowed(id) || server.invitations[id] !== 'pending') return answer(server, false, CLOSED_NOTICE)
  const next = clone(server)
  next.invitations[id] = 'declined'
  return answer(next, true)
}
export function postFixtureNote(server, id, text) {
  return writeNote(server, id, text)
}
export function readForViewer(server, id) {
  if (!allowed(id) || !server.friends.includes(id)) return null
  const fixture = FIXTURES[id]
  return { id, name: fixture.name, weather: fixture.weather, note: server.notes[id] ? { ...server.notes[id] } : null }
}
export function refreshCache(server, cache, available = true) {
  if (!available) return { cache, ok: false }
  const friends = server.friends.map(id => readForViewer(server, id)).filter(Boolean)
  const readThrough = Object.fromEntries(friends.map(friend => [friend.id, cache.readThrough[friend.id] ?? 0]))
  return {
    ok: true,
    cache: {
      schema: MOCK_SCHEMA,
      accepting: server.accepting,
      invitations: Object.entries(server.invitations).filter(([id, value]) => allowed(id) && value === 'pending').map(([id]) => ({ id, name: FIXTURES[id].name })),
      friends,
      readThrough,
      refreshed: true,
    },
  }
}
export function unread(cache, id) {
  const note = cache.friends.find(friend => friend.id === id)?.note
  return Boolean(note && note.seq > (cache.readThrough[id] ?? 0))
}
// Only mark the particular note presented by an explicit open action, not a new
// note which arrived just before/after opening, and never mark on refresh.
export function openNote(cache, id, visibleSeq) {
  const friend = cache.friends.find(item => item.id === id)
  if (!friend?.note || friend.note.seq !== visibleSeq) return { cache, note: null }
  const readThrough = { ...cache.readThrough, [id]: Math.max(cache.readThrough[id] ?? 0, visibleSeq) }
  return { cache: { ...cache, readThrough }, note: friend.note.text }
}
