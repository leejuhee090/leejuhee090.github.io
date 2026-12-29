import {
  MOCK_SCHEMA, MOCK_LIMIT, SERVER_KEY, CACHE_KEY, CLOSED_NOTICE, FIXTURES, newServer, newCache,
  requestInvite, acceptInvite, declineInvite, setAccepting, postFixtureNote, refreshCache, unread, openNote,
} from './friend-widget-model.js'

// This panel uses simulated profiles and locally stored fixture data only.
// It must not be switched into production authentication or WidgetKit as-is.
export function mountFriendWidget(host) {
  let storage
  try { storage = window.localStorage } catch {}
  const load = (key, fallback, validate) => {
    try {
      const value = JSON.parse(storage?.getItem(key) || 'null')
      return value?.schema === MOCK_SCHEMA && validate(value) ? value : fallback()
    } catch { return fallback() }
  }
  const fixtureId = id => Object.hasOwn(FIXTURES, id)
  const isObject = v => v && typeof v === 'object' && !Array.isArray(v)
  const validNote = n => isObject(n) && Number.isSafeInteger(n.seq) && n.seq > 0 && typeof n.text === 'string'
  const validServer = v => typeof v.accepting === 'boolean' && Number.isSafeInteger(v.seq) && v.seq >= 0 &&
    Array.isArray(v.friends) && v.friends.every(fixtureId) && new Set(v.friends).size === v.friends.length && v.friends.length <= MOCK_LIMIT &&
    isObject(v.invitations) && isObject(v.notes) &&
    Object.entries(v.invitations).every(([id, state]) => fixtureId(id) && ['pending', 'accepted', 'declined'].includes(state)) &&
    Object.entries(v.notes).every(([id, note]) => v.friends.includes(id) && validNote(note) && note.seq <= v.seq)
  const validCache = v => typeof v.accepting === 'boolean' && Array.isArray(v.invitations) && Array.isArray(v.friends) && isObject(v.readThrough) &&
    v.invitations.every(item => item && fixtureId(item.id) && item.name === FIXTURES[item.id].name) &&
    v.friends.every(item => item && fixtureId(item.id) && item.name === FIXTURES[item.id].name && item.weather === FIXTURES[item.id].weather &&
      (item.note === null || validNote(item.note))) &&
    Object.entries(v.readThrough).every(([id, seq]) => fixtureId(id) && Number.isSafeInteger(seq) && seq >= 0)
  let server = load(SERVER_KEY, newServer, validServer), cache = load(CACHE_KEY, newCache, validCache)
  // Repair mismatched local simulation keys without surfacing a note for an unaccepted profile.
  if (cache.friends.some(friend => !server.friends.includes(friend.id))) cache = newCache()
  let online = true, status = '', testStatus = ''
  const save = (key, value) => {
    try { storage?.setItem(key, JSON.stringify(value)) } catch {}
  }
  let selected = ''
  function changeServer(next) {
    server = next
    save(SERVER_KEY, server)
  }
  function changeCache(next) {
    cache = next
    save(CACHE_KEY, cache)
  }
  function refresh(show = true) {
    const updated = refreshCache(server, cache, online)
    if (updated.ok) {
      changeCache(updated.cache)
      if (show) status = '새로고침했어요. 열지 않은 한마디는 그대로 표시돼요.'
    } else status = '연결하지 못했어요. 마지막으로 확인한 위젯을 보여드려요.'
    render()
    return updated.ok
  }
  host.className = 'fw-root'
  host.innerHTML = `
<style>
.fw-root{margin:24px 0 28px;border:1px solid #e3e5e1;border-radius:24px;padding:17px;background:#fbfcfb;min-width:0;color:#262a25}
.fw-root h2{margin:0;font-size:18px}.fw-root h3{font-size:15px;margin:15px 0 7px}.fw-root .fw-caption{font-size:12px;margin:7px 0;line-height:1.55}
.fw-root .fw-demo-badge{background:#eeeae3;color:#60513d;border-radius:20px;padding:5px 9px;font-size:11px;white-space:nowrap}
.fw-root .fw-btn{border-radius:13px;padding:10px 12px;min-height:44px;background:#efefed;color:#222;font:600 13px system-ui,sans-serif;border:none}
.fw-root .fw-btn:focus-visible{outline:3px solid #4b8275}.fw-root .fw-btn:disabled{cursor:not-allowed;opacity:.55}
.fw-root .fw-primary{background:#282e26;color:white}.fw-root .fw-list{margin:13px 0;display:grid;gap:8px}
.fw-root .fw-invite,.fw-root .fw-empty{padding:13px;border-radius:15px;background:#f0f2ee}.fw-root .fw-invite strong{display:block;margin-bottom:7px}
.fw-root .fw-actions{display:flex;gap:7px;flex-wrap:wrap}.fw-root .fw-actions button{flex:1;white-space:nowrap}
.fw-root .fw-select{display:flex;gap:7px;flex-wrap:wrap;margin:8px 0}.fw-root .fw-select button[aria-pressed=true]{background:#e0e7db;color:#37482f}
.fw-root .fw-widget{display:grid;grid-template-columns:86px minmax(0,1fr);gap:12px;background:linear-gradient(130deg,#e7eef7,#f4f7f4);border-radius:19px;padding:14px;align-items:center}
.fw-root .fw-widget img{width:80px;height:100px;object-fit:contain;mix-blend-mode:multiply}.fw-root .fw-widget p{margin:5px 0;overflow-wrap:anywhere}.fw-root .fw-widget strong{font-size:17px}
.fw-root .fw-dot{display:inline-block;background:#c0364b;border:1px solid #fff;border-radius:50%;width:11px;height:11px;vertical-align:middle;margin-left:4px}
.fw-root .fw-widget button{background:#fff;max-width:100%;width:100%;margin:8px 0 0}.fw-root .fw-open-note{background:#fff;border:1px solid #dfe4dc;border-radius:14px;margin:10px 0;padding:12px;overflow-wrap:anywhere}
.fw-root .fw-open-note strong{font-size:13px}.fw-root .fw-open-note button{display:block;margin-top:9px}.fw-root .fw-controls{border:1px solid #e1e3df;background:#fff;border-radius:14px;padding:12px;margin:12px 0}
.fw-root .fw-controls input{width:100%;margin:6px 0 10px;background:#f2f3f1;border:1px solid #eaede7}.fw-root .fw-controls button{margin:4px 2px}
.fw-root .fw-notice{margin:7px 0;color:#4c5844;font-size:12px;overflow-wrap:anywhere}.fw-root .fw-notice:empty{display:none}
.fw-root .fw-toggle{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:11px 0}.fw-root .fw-toggle input{appearance:auto;width:20px;height:20px;margin:0;padding:0;accent-color:#52674b;cursor:pointer}
.fw-root .fw-test-label{font-weight:bold;font-size:13px}.fw-root .fw-test-info {font-size:11px;color:#71746e;line-height:1.45}
.fw-root .fw-closed{border-radius:13px;background:#f2f3f2;padding:12px;margin:8px 0}
@media(max-width:450px){
 .fw-root{padding:13px}
 .fw-root .fw-actions button{min-width:0;white-space:normal;overflow-wrap:anywhere}
 .fw-root .fw-widget{grid-template-columns:minmax(58px,33%) minmax(0,1fr);gap:8px;padding:10px}
 .fw-root .fw-widget img{width:100%;max-width:80px;height:auto;max-height:100px;object-fit:contain}
 .fw-root .fw-controls button{max-width:100%;overflow-wrap:anywhere}
}
</style>
<div class="row"><h2>친구 위젯</h2><span class="fw-demo-badge">로컬 모의 시험</span></div>
<p class="fw-caption">가상 친구와 예시 날씨만 사용해요. 실제 초대·메시지 전송, 계정 공유 또는 아이폰 홈 화면 위젯이 아닙니다.</p>
<label class="fw-toggle"><span>새 초대 받기</span><input type="checkbox" id="fw-accepting" aria-label="새 초대 받기"></label>
<p class="fw-caption">초대한 사람만 연결돼요. 서로에게 거절 이유와 정원은 공개하지 않아요.</p>
<div id="fw-owner-closed" class="fw-closed" hidden>새 초대를 잠시 받지 않아요.</div>
<h3>받은 초대</h3><div id="fw-invites" class="fw-list"></div>
<div class="row"><h3>내 친구 위젯</h3><button type="button" id="fw-refresh" class="fw-btn">새로고침</button></div>
<p class="fw-caption">새로고침은 최신 한마디만 확인해요. 빨간 점은 한마디를 직접 열 때 없어져요.</p>
<div id="fw-friends"></div>
<div id="fw-note" class="fw-open-note" hidden role="region" aria-label="열어 본 한마디" tabindex="-1"></div>
<p id="fw-status" class="fw-notice" role="status" aria-live="polite"></p>
<details class="fw-controls"><summary>테스트 조작 · 가상 친구 역할</summary>
<p class="fw-test-info">실제 사용자의 친구 정원은 미확정이에요. 이 실험의 임시 정원은 ${MOCK_LIMIT}명이며 아래 조작은 개발용입니다.</p>
<div id="fw-invite-buttons"></div>
<label for="fw-test-friend">가상 한마디 보낸 사람</label><select id="fw-test-friend"></select>
<label for="fw-test-note">한마디 (최대 50자)</label><input id="fw-test-note" maxlength="100" type="text" placeholder="오늘도 좋은 하루!">
<button type="button" class="fw-btn" id="fw-test-send">가상 한마디 보내기</button>
<label class="fw-toggle"><span>수신 연결 끊기 모의</span><input type="checkbox" id="fw-offline" aria-label="수신 연결 끊기 모의"></label>
<p id="fw-test-status" class="fw-notice" role="status" aria-live="polite"></p>
<button type="button" class="fw-btn" id="fw-reset">모의 데이터만 초기화</button>
</details>`
  const $ = id => host.querySelector('#' + id)
  function button(label, onclick, primary = false) {
    const el = document.createElement('button')
    el.type = 'button'; el.className = 'fw-btn' + (primary ? ' fw-primary' : '')
    el.textContent = label; el.onclick = onclick; return el
  }
  function paragraph(text, cls) {
    const p = document.createElement('p'); p.textContent = text
    if (cls) p.className = cls
    return p
  }
  function hideNote(restoreFocus = false) {
    $('fw-note').hidden = true; $('fw-note').replaceChildren()
    if (restoreFocus === true) $('fw-open')?.focus()
  }
  function ownerDecision(fn, id) {
    if (!online) { status = '연결하지 못했어요. 다시 연결한 뒤 시도해 주세요.'; render(); return }
    const result = fn(server, id)
    changeServer(result.server)
    refresh(false)
    status = result.ok ? (fn === acceptInvite ? '초대를 승인했어요.' : '받은 초대를 정리했어요.') : result.notice
    if (result.ok && fn === acceptInvite) selected = id
    hideNote(); render()
  }
  function render() {
    $('fw-accepting').checked = cache.accepting
    $('fw-accepting').disabled = !online
    $('fw-owner-closed').hidden = cache.accepting
    $('fw-invites').replaceChildren()
    if (!cache.invitations.length) $('fw-invites').append(paragraph('아직 도착한 초대가 없어요.', 'fw-empty'))
    for (const invite of cache.invitations) {
      const row = document.createElement('div'); row.className = 'fw-invite'; row.dataset.friend = invite.id
      const name = document.createElement('strong'); name.textContent = invite.name + '의 가상 초대'
      const actions = document.createElement('div'); actions.className = 'fw-actions'
      const yes = button('수락', () => ownerDecision(acceptInvite, invite.id), true)
      const no = button('거절', () => ownerDecision(declineInvite, invite.id))
      actions.append(yes, no); row.append(name, actions); $('fw-invites').append(row)
    }
    // Rendering or switching a friend never marks a note read.
    const friendArea = $('fw-friends'); friendArea.replaceChildren()
    if (!cache.friends.length) {
      selected = ''
      friendArea.append(paragraph('연결된 친구가 없어요. 초대를 승인하면 여기에 위젯이 나타나요.', 'fw-empty'))
    } else {
      if (!cache.friends.some(f => f.id === selected)) selected = cache.friends[0].id
      const chooser = document.createElement('div'); chooser.className = 'fw-select'
      for (const friend of cache.friends) {
        const chip = button(friend.name, () => { selected = friend.id; hideNote(); render() })
        chip.dataset.friend = friend.id; chip.setAttribute('aria-pressed', String(friend.id === selected))
        if (unread(cache, friend.id)) {
          const dot = document.createElement('span'); dot.className = 'fw-dot'; dot.setAttribute('aria-label','새 한마디')
          chip.append(dot)
        }
        chooser.append(chip)
      }
      const friend = cache.friends.find(f => f.id === selected)
      const panel = document.createElement('div'); panel.className = 'fw-widget'; panel.dataset.friend = friend.id
      const img = document.createElement('img'); img.src = './widget.webp'; img.alt = '가상 친구 캐릭터 공통 예시'
      const content = document.createElement('div')
      const title = document.createElement('strong'); title.textContent = friend.name
      content.append(title)
      if (unread(cache, friend.id)) {
        const dot = document.createElement('span'); dot.className = 'fw-dot'; dot.setAttribute('aria-label','새 한마디')
        title.append(dot)
      }
      content.append(paragraph(friend.weather + ' (예시)'))
      content.append(paragraph(friend.note ? friend.note.text : '아직 한마디가 없어요.'))
      if (friend.note) {
        const open = button('한마디 열기', () => {
          const result = openNote(cache, friend.id, friend.note.seq)
          if (result.note === null) return
          changeCache(result.cache); render()
          $('fw-note').replaceChildren()
          const head = document.createElement('strong'); head.textContent = friend.name + '의 한마디'
          $('fw-note').append(head, paragraph(result.note), button('닫기', () => hideNote(true)))
          $('fw-note').hidden = false
          $('fw-note').focus({ preventScroll: true })
          $('fw-note').scrollIntoView({ block: 'nearest' })
        })
        open.id = 'fw-open'
        content.append(open)
      }
      panel.append(img, content); friendArea.append(chooser,panel)
    }
    $('fw-status').textContent = status
    $('fw-test-status').textContent = testStatus
  }
  for (const fixture of Object.values(FIXTURES)) {
    const option = document.createElement('option'); option.value = fixture.id; option.textContent = fixture.name
    $('fw-test-friend').append(option)
    const send = button(fixture.name + ' 초대 보내기', () => {
      const result = requestInvite(server, fixture.id)
      changeServer(result.server)
      testStatus = result.notice
      // Test sender acts separately: pending invitations appear only on refresh.
      render()
    })
    send.dataset.fixture = fixture.id
    $('fw-invite-buttons').append(send)
  }
  $('fw-refresh').onclick = () => refresh()
  $('fw-accepting').onchange = ({ target }) => {
    if (!online) { render(); return }
    changeServer(setAccepting(server, target.checked))
    refresh(false)
    status = target.checked ? '새로운 초대를 받을 수 있어요.' : '새로운 초대를 받지 않아요.'
    render()
  }
  $('fw-test-send').onclick = () => {
    const result = postFixtureNote(server, $('fw-test-friend').value, $('fw-test-note').value)
    changeServer(result.server)
    testStatus = result.ok ? '가상 한마디를 준비했어요. 수신 쪽에서 새로고침하면 나타나요.' : result.notice
    if (result.ok) $('fw-test-note').value = ''
    render()
  }
  $('fw-offline').onchange = ({ target }) => {
    online = !target.checked
    status = online ? '모의 연결이 복구됐어요. 새로고침을 누르면 확인할 수 있어요.' : '모의 연결이 끊어졌어요.'
    render()
  }
  $('fw-reset').onclick = () => {
    if (!window.confirm('가상 초대와 한마디만 처음 상태로 되돌릴까요? 기존 옷장과 약속은 유지돼요.')) return
    changeServer(newServer()); changeCache(newCache()); selected = ''; status = ''; testStatus = ''; online = true
    $('fw-offline').checked = false; hideNote(); render()
  }
  // Initial mount restores local cache without silently consuming unread indicators.
  render()
  return { refresh }
}
