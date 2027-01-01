import {clearRoomContext,invalidateRoomAuthentication} from './room-context.js?v=gcc279-room'
clearRoomContext()
window.addEventListener('pageshow',e=>{if(e.persisted)clearRoomContext()})
import {icon,icons} from './icons.js?v=renewal40'
import { mountFriendWidget } from './friend-widget.js?v=mock31-responsive'
const shell = document.getElementById('pixelShell')
const root = shell.attachShadow({ mode: 'open' })
root.innerHTML = String.raw`<style>
*{box-sizing:border-box}:host{display:block;margin:auto;max-width:520px;background:#f4f4f4;color:#212121;font:15px/1.5 system-ui,sans-serif;letter-spacing:-.035em}main{margin:auto;max-width:520px;background:white;min-height:100dvh;padding:24px 20px calc(114px + env(safe-area-inset-bottom))}button,input,select{font:inherit;color:inherit;cursor:pointer;border:0;background:#f4f4f4;border-radius:14px;padding:11px 15px}button{font-weight:650}h1{font-size:26px;margin:0 0 18px}h2{font-size:18px;margin:18px 0 8px}small,p{font-size:13px;color:#656565;margin:6px 0}nav{z-index:1000;position:fixed;bottom:calc(14px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);width:min(90%,392px);background:#fffffff5;backdrop-filter:blur(15px);box-shadow:0 5px 24px #1b1b1b20,0 0 0 1px #0001;border-radius:48px;padding:6px;display:flex}nav button{background:none;flex:1;border-radius:36px;display:grid;justify-items:center;gap:2px;padding:8px;font-size:12px;color:#666666}svg{width:23px;height:23px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linejoin:round;stroke-linecap:round}button[aria-pressed=true]{background:#eaeaea;color:#404040}#home{padding:0 0 100px}iframe{display:block;width:100%;border:none;height:calc(100dvh - 98px - env(safe-area-inset-bottom))}.row{display:flex;align-items:center;justify-content:space-between;gap:10px}.pill{padding:6px 11px;background:#f3f3f3;color:#5a5a5a;border-radius:20px;font-size:12px}.hero{position:relative;border-radius:25px;overflow:hidden;background:#eeeeee}.hero img{width:100%;height:min(53dvh,510px);display:block;object-fit:contain}.hero button{position:absolute;bottom:12px;left:12px;background:#fffe;font-size:12px;box-shadow:0 2px 8px #0001}.hero button[aria-pressed=true]{color:white;background:#242424}.hero button+button{left:92px}
article,details{border:1px solid #e6e6e6;border-radius:19px;margin:13px 0;padding:16px}summary{cursor:pointer;font-weight:bold}input,select{width:100%;margin:6px 0 10px;min-width:0}label{font-size:14px;display:block;margin-top:8px}.dark{background:#252525;color:white}.room{text-align:left;width:100%;background:white;display:flex;gap:14px;align-items:center;padding:17px 0;border-bottom:1px solid #eee;border-radius:0}.room span{flex:1}.room small{display:block;font-weight:400}.room i{background:#e9e9e9;color:#5d5d5d;font:22px/56px system-ui;text-align:center;border-radius:22px;width:56px}.room:nth-child(2n) i{background:#ececec;color:#5c5c5c}.room:after{content:'›';font-size:23px;color:#999}#widget{display:flex;background:linear-gradient(120deg,#ededed,#f7f7f7);padding:12px 18px;gap:22px;align-items:center;border-radius:25px;margin:16px 0 25px}#widget img{height:136px;mix-blend-mode:multiply}#widget b{font-size:26px}#edit button{margin-top:10px}#level{accent-color:#545454}.note{padding:10px 16px;font-size:12px;color:#616161;text-align:center}#thumb{max-width:90px;max-height:110px}#feedback{color:#5a5a5a}
[hidden]{display:none!important}:host{max-width:none;background:white}main{padding-top:22px}.account{margin-bottom:17px;font-size:13px}nav button{padding:7px 0;min-height:55px}.hero img{object-fit:contain}#custom{width:100%;margin-top:12px}button:focus-visible{outline:3px solid #747474}#add{margin-bottom:5px}
dialog{box-sizing:border-box;padding:26px 24px;border:0;border-radius:26px;width:min(92vw,394px);box-shadow:0 14px 60px #0002;color:#202020}dialog::backdrop{background:#1d1d1d66;backdrop-filter:blur(5px)}dialog h2{font-size:24px;margin:18px 0 8px}dialog p{font-size:14px;line-height:1.6}dialog .dark{width:100%;margin-top:16px;min-height:48px}#gateClose{border-radius:50%;padding:0;width:34px;height:34px}#error{color:#4d4d4d}#error:empty{display:none}#remove{background:none;font-size:13px;text-decoration:underline}#who{font-weight:700;font-size:14px;letter-spacing:.05em;display:flex;gap:8px;align-items:center}#loginId{background:#f6f6f6;border:1px solid #eaeaea}
/* Responsive shell review: contained shadow content, safe-area and short landscape. */
main {min-width:0;max-width:520px;padding-inline:max(20px,env(safe-area-inset-left),env(safe-area-inset-right))}
nav {max-width:calc(100vw - 20px - env(safe-area-inset-left) - env(safe-area-inset-right))}
nav button,.row>* {min-width:0}
.account {flex:none;white-space:nowrap;min-height:44px}
.room span {min-width:0;overflow-wrap:anywhere}
.room i {flex:0 0 auto}
#widget>div {min-width:0;overflow-wrap:anywhere}
#widget img {flex:0 1 auto;max-width:43%;object-fit:contain}
dialog {max-width:calc(100vw - 24px - env(safe-area-inset-left) - env(safe-area-inset-right));max-height:calc(100dvh - 24px - env(safe-area-inset-top) - env(safe-area-inset-bottom));overflow:auto;overscroll-behavior:contain}
#gateClose {width:44px;height:44px;flex:0 0 auto}
@media(max-width:450px){
  #widget {display:grid;grid-template-columns:minmax(72px,34%) minmax(0,1fr);padding:12px;gap:12px}
  #widget img {width:100%;height:auto;max-width:none;max-height:136px;object-fit:contain}
  #widget b {font-size:clamp(18px,5.7vw,26px)}
  label,input,select,summary {min-width:0;max-width:100%}
  input:not([type=checkbox]):not([type=range]),select {min-height:44px}
  .hero button {min-height:44px}
  #edit .row {flex-wrap:wrap}
  #edit .row button {min-height:44px;flex:1}
  dialog {padding:18px}
}
@media(orientation:landscape) and (max-height:500px){
  nav {bottom:calc(6px + env(safe-area-inset-bottom));padding:4px}
  nav button {display:flex;align-items:center;justify-content:center;min-height:44px;gap:5px}
  main {padding-bottom:calc(74px + env(safe-area-inset-bottom))}
  .hero img {height:min(45dvh,260px)}
}
</style>
<main id="me" hidden>
<div class="row"><h1>내 캐릭터</h1><button class="account">로그인</button></div>
<div class="hero"><img id="tabModel" alt="AI 실사형 캐릭터 예시" src="./portrait.webp?v=restored46"><div class="hero-tabs" aria-label="내 캐릭터 보기"><button type="button" aria-pressed="true" id="real">AI 실사형</button><button type="button" aria-pressed="false" id="mini">V2 위젯형</button></div></div>
<button id="custom" hidden>내 캐릭터 설정하기</button>
<p id="characterViewNote">AI 실사형은 기존 예시예요. V2 위젯형에서 현재 내 캐릭터를 확인하고 설정할 수 있어요.</p>
<details><summary>옷 사진 용량 확인하기</summary><p>기기에서 긴 변을 최대 960px로 줄여요. 사진은 전송하거나 저장하지 않아요.</p><input type="file" id="file" accept="image/*"><img id="thumb" alt="" hidden><p id="size" role="status"></p></details>
</main>
<main id="friends" hidden>
<div class="row"><h1>뻐꾸기</h1><button class="account">로그인</button></div><div class="row"><span>내 약속</span><button class="dark" id="add">＋ 새 방</button></div>
<div id="widget"><img src="widget.webp" alt="위젯 예시"><div><small>오늘의 위젯 · 예시</small><br><b>18° 맑음</b><br>가벼운 겉옷 한 겹</div></div>
<section id="friendWidgetLab"></section>
<h2>함께하는 공간</h2><p>약속은 이 브라우저에만 저장돼요. 친구에게 초대가 전송되지 않아요.</p><div id="list"></div><p id="feedback" role="status"></p>
<form hidden id="edit"><article><h2 id="title"></h2>
<label>방 이름<input id="room" required maxlength="30" pattern=".*\S.*"></label>
<label>만나는 곳<input id="place" required maxlength="60" placeholder="예) 서울숲 2번 출구" pattern=".*\S.*"></label>
<label>약속 시간 (한국)<input type="datetime-local" id="when" required></label>
<label>날씨를 확인할 도시<select id="city"></select></label>
<button id="forecast" type="button">약속 시간 날씨 확인</button><p id="weather" role="status"></p><small>Open-Meteo에 도시 대표 좌표만 전송해요.</small>
<label>꾸밈 정도 · <b id="mood"></b><input id="level" type="range" min="0" max="4"></label>
<div class="row"><button type="button" id="cancel">취소</button><button class="dark">약속 저장</button></div></article></form>
</main>
<nav aria-label="하단 메뉴"></nav>
<dialog id="gate" aria-labelledby="headline">
<div class="row"><span id="who"><img width="26" height="26" src="./assets/sun.png" alt="">PIXEL DAY</span><button id="gateClose" aria-label="닫기"><i data-icon="close"></i></button></div>
<h2 id="headline">이 기기에서 로그인</h2>
<p id="about"></p>
<label>개인 프로필<input readonly id="loginId" value="id01"></label>
<button id="unlock" class="dark"></button>
<p role="alert" id="error"></p>
<button hidden id="remove">이 브라우저의 잠금 해제</button>
<details><summary>맥북 초대 계정으로 접속하려면</summary><p>맥북에서 받은 개인 초대 링크를 열고 이메일 PIN과 임시 비밀번호로 로그인하세요. 이 브라우저의 옷장과 맥북 테스트 계정은 서로 동기화되지 않아요.</p></details>
</dialog>`
const $ = (id) => root.getElementById(id)
icons(root)
mountFriendWidget($('friendWidgetLab'))
for(const stylesheet of ['renewal-shell.css','renewal-room.css']){const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('./'+stylesheet+'?v=46',import.meta.url).href;root.append(link)}
const tabs = [['home','홈','home'],['me','내 캐릭터','user'],['friends','뻐꾸기','friends']]
const nav = root.querySelector('nav')
tabs.forEach(([id, name, path], i) => {
  const b = document.createElement('button')
  b.innerHTML = icon(path)+'<span>'+name+'</span>'
  b.setAttribute('aria-pressed', i === 0)

  b.onclick = () => switchTab(i)
  nav.append(b)
})
const homeNodes = [
  ...document.querySelectorAll(
    'body > header,body > main,body > footer,body > a.skip',
  ),
]
let homeScroll = 0,
  current = 0
function switchTab(i) {
  if (current === 0) homeScroll = scrollY
  current = i
  homeNodes.forEach((el) => (el.hidden = i !== 0))
  tabs.forEach(([key], n) => {
    if (n) $(key).hidden = n !== i
    nav.children[n].setAttribute('aria-pressed', n === i)
  })
  window.scrollTo({ top: i ? 0 : homeScroll, behavior: 'instant' })
  if (i === 2) {
    const avatar = document.getElementById('widgetCanvas')
    const weather = document.getElementById('widgetTemp').textContent
    if (avatar?.dataset.garments && weather) {
      $('widget').querySelector('img').src = avatar.toDataURL()
      $('widget').querySelector('img').alt = '오늘의 캐릭터'
      $('widget').querySelector('small').textContent = '오늘의 위젯'
      $('widget').querySelector('b').textContent = weather
      $('widget').querySelector('div').lastChild.textContent =
        document.getElementById('widgetInfo').textContent
    }
  }
  if (i === 1) $( $('mini').getAttribute('aria-pressed') === 'true' ? 'mini' : 'real').click()
}
window.addEventListener('hashchange', () => switchTab(0))
$('custom').onclick = () => {
  switchTab(0)
  document.getElementById('changeHomeAvatar').click()
}
for (const id of ['real', 'mini'])
  $(id).onclick = () => {
    const mini = id === 'mini'
    const canvas = document.getElementById('widgetCanvas')
    const personalized = canvas?.dataset.garments && canvas.width
    $('tabModel').src = mini
      ? (window.pixeldayV2Preview?.() || (personalized ? canvas.toDataURL() : './widget.webp'))
      : './portrait.webp?v=restored46'
    $('tabModel').alt = mini ? '현재 V2 위젯 캐릭터' : 'AI 실사형 캐릭터 예시'
    $('custom').hidden = !mini
    $('characterViewNote').textContent = mini
      ? '현재 내 V2 캐릭터와 착장을 확인하고 설정할 수 있어요.'
      : 'AI 실사형은 기존 예시예요. 현재 운영 웹에서는 개인 AI 자동 생성이 연결되어 있지 않아요.'
    for (const key of ['real', 'mini'])
      $(key).setAttribute('aria-pressed', key === id)
  }
$('file').onchange = async () => {
  const file = $('file').files[0]
  $('thumb').hidden = true
  $('size').textContent = ''
  if (!file) return
  try {
    const im = await createImageBitmap(file),
      c = document.createElement('canvas'),
      scale = Math.min(1, 960 / Math.max(im.width, im.height))
    c.width = Math.max(1, Math.round(im.width * scale))
    c.height = Math.max(1, Math.round(im.height * scale))
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height)
    im.close()
    const blob = await new Promise((done) => c.toBlob(done, 'image/webp', 0.8))
    if (file !== $('file').files[0]) return
    URL.revokeObjectURL($('thumb').src)
    $('thumb').src = URL.createObjectURL(blob)
    $('thumb').hidden = false
    $('size').textContent =
      Math.ceil(file.size / 1024) +
      ' KB → ' +
      Math.ceil(blob.size / 1024) +
      ' KB · AI 호출 0회'
  } catch {
    $('size').textContent = '사진을 읽지 못했어요. JPG나 PNG로 시도해 주세요.'
  }
}
const cities = {
  서울: [37.57, 126.98],
  인천: [37.46, 126.71],
  부산: [35.18, 129.08],
  대구: [35.87, 128.6],
  제주: [33.5, 126.53],
  대전: [36.35, 127.38],
  광주: [35.16, 126.85],
}
for (const name in cities) $('city').add(new Option(name, name))
const day = (n) =>
  new Date(Date.now() + (n * 24 + 9) * 3600000).toISOString().slice(0, 10)
const moods = ['편안하게', '가볍게', '꾸안꾸', '차려입기', '특별한 날']
let rooms = [
  ['둘이서', '서울숲', day(1) + 'T18:30', '서울', 3],
  ['주말 모임', '연남동', day(3) + 'T13:00', '서울', 2],
]
const storage = 'pixelday.demo.rooms.17'
try {
  const saved = JSON.parse(localStorage.getItem(storage))
  if (Array.isArray(saved))
    rooms = saved.filter(
      (r) =>
        Array.isArray(r) &&
        r.length === 5 &&
        r.slice(0, 4).every((x) => typeof x === 'string') &&
        Object.hasOwn(cities, r[3]),
    )
} catch {}
let index,
  seq = 0
function draw() {
  $('list').replaceChildren()
  rooms.forEach(([name, place, date, city, l], i) => {
    const b = document.createElement('button')
    b.className = 'room'
    b.innerHTML = '<i></i><span><b></b><small></small><small></small></span>'
    b.firstChild.textContent = i === 0 ? '♡' : '모'
    b.querySelector('b').textContent = name
    const [a, c] = b.querySelectorAll('small')
    a.textContent = date.slice(5).replace('T', ' · ') + '  ' + place
    c.textContent = city + '  /  ' + moods[l]
    b.onclick = () => openRoom(i)
    $('list').append(b)
  })
}
const keys = ['room', 'place', 'when', 'city', 'level']
function resetWeather() {
  seq++
  $('weather').textContent = ''
}
function openRoom(i) {
  index = i
  resetWeather()
  $('feedback').textContent = ''
  $('edit').hidden = false
  $('title').textContent = i < 0 ? '새 방 만들기' : '약속 수정'
  const row = rooms[i] || ['', '', day(1) + 'T18:00', '서울', 2]
  keys.forEach((k, n) => ($(k).value = row[n]))
  $('level').oninput()
  $('edit').scrollIntoView()
  $('room').focus()
}
$('add').onclick = () => openRoom(-1)
$('level').oninput = () => ($('mood').textContent = moods[$('level').value])
$('cancel').onclick = () => {
  $('edit').hidden = true
  resetWeather()
}
$('edit').onsubmit = (e) => {
  e.preventDefault()
  rooms[index < 0 ? rooms.length : index] = keys.map((k) => $(k).value.trim())
  try {
    localStorage.setItem(storage, JSON.stringify(rooms))
    $('feedback').textContent = '이 기기에 저장했어요.'
  } catch {
    $('feedback').textContent = '저장 권한이 없어 이 화면에서만 유지돼요.'
  }
  draw()
  $('cancel').click()
}
$('when').oninput = $('city').onchange = resetWeather
$('forecast').onclick = async () => {
  const token = ++seq,
    date = $('when').value,
    status = $('weather')
  if (!date || date.slice(0, 10) < day(0) || date.slice(0, 10) > day(6)) {
    status.textContent = '오늘부터 7일 이내의 날짜를 선택하세요.'
    return
  }
  const [lat, lon] = cities[$('city').value]
  status.textContent = '날씨 확인 중…'
  try {
    const r = await fetch(
      'https://api.open-meteo.com/v1/forecast?latitude=' +
        lat +
        '&longitude=' +
        lon +
        '&hourly=temperature_2m,precipitation_probability&timezone=Asia%2FSeoul&forecast_days=7',
      { referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(8000) },
    )
    const h = (await r.json()).hourly,
      t = date.slice(0, 13) + ':00',
      n = h.time.indexOf(t)
    if (
      n < 0 ||
      h.temperature_2m[n] == null ||
      h.precipitation_probability[n] == null
    )
      throw Error()
    if (seq === token)
      status.textContent =
        t.slice(11) +
        ' 기준 ' +
        h.temperature_2m[n] +
        '°C · 강수 확률 ' +
        h.precipitation_probability[n] +
        '%'
  } catch {
    if (seq === token)
      status.textContent = '예보에 연결하지 못했어요. 약속은 저장할 수 있어요.'
  }
}
draw()

// 브라우저 한 곳의 화면 잠금. 서버 인증이나 저장 데이터 암호화를 대신하지 않는다.
const lockKey = 'pixelday.local.lock.v1'
const accountButtons = [
  document.getElementById('deviceAccount'),
  ...root.querySelectorAll('.account'),
]
const gate = $('gate')
let registered,
  signed = false,
  started = false
try {
  registered = localStorage.getItem(lockKey)
} catch {}
const locked = () => Boolean(registered && !signed)
function showAccount() {
  $('error').textContent = ''
  $('headline').textContent = signed
    ? '내 계정'
    : registered
      ? '다시 로그인'
      : '이 기기에서 로그인'
  $('about').textContent = signed
    ? '이 브라우저의 옷장과 약속을 사용하고 있어요. 로그아웃하면 화면이 잠겨요.'
    : registered
      ? '등록한 패스키로 본인 확인을 마치면 옷장이 열려요.'
      : '기기 잠금으로 본인을 확인하고 이 브라우저에서 쓰던 옷장과 약속을 이어가세요. 이 기기에서만 동작하는 화면 잠금이에요.'
  $('unlock').textContent = signed
    ? '로그아웃'
    : registered
      ? '패스키로 로그인'
      : '패스키 등록하고 로그인'
  $('remove').hidden = !signed
  $('gateClose').hidden = locked()
  if (!gate.open) gate.showModal()
}
accountButtons.forEach((b) => (b.onclick = showAccount))
$('gateClose').onclick = () => gate.close()
gate.oncancel = (e) => {
  if (locked()) e.preventDefault()
}
function startApp() {
  if (started) return
  started = true
  import('./app120.js?v=gcc279-room').catch((e) => {
    console.error(e)
    document
      .getElementById('content')
      .prepend('앱을 열지 못했어요. 새로고침해 주세요.')
  })
}
const randomBytes = () => crypto.getRandomValues(new Uint8Array(32))
const toText = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)))
async function authenticate() {
  if (!window.PublicKeyCredential || !navigator.credentials)
    throw Error('unsupported')
  if (!registered) {
    const credential = await navigator.credentials.create({
      publicKey: {
        challenge: randomBytes(),
        rp: { name: 'PIXEL DAY' },
        user: {
          id: randomBytes(),
          name: 'id01',
          displayName: 'PIXEL DAY · id01',
        },
        authenticatorSelection: {
          userVerification: 'required',
          residentKey: 'preferred',
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 },
        ],
        timeout: 60000,
      },
    })
    if (!credential?.rawId?.byteLength) throw Error()
    const key = toText(credential.rawId)
    localStorage.setItem(lockKey, key)
    invalidateRoomAuthentication()
    registered = key
  } else {
    const credential = await navigator.credentials.get({
      publicKey: {
        challenge: randomBytes(),
        userVerification: 'required',
        timeout: 60000,
        allowCredentials: [
          {
            type: 'public-key',
            id: Uint8Array.from(atob(registered), (c) => c.charCodeAt(0)),
          },
        ],
      },
    })
    if (
      toText(credential.rawId) !== registered ||
      !(new Uint8Array(credential.response.authenticatorData)[32] & 4)
    )
      throw Error()
  }
}
$('unlock').onclick = async () => {
  if (signed) {
    localStorage.setItem('pixelday.logout', crypto.randomUUID())
    invalidateRoomAuthentication()
    location.reload()
    return
  }
  $('unlock').disabled = true
  $('error').textContent = ''
  try {
    await authenticate()
    signed = true
    for (const button of accountButtons) button.textContent = 'id01'
    gate.close()
    startApp()
  } catch (e) {
    $('error').textContent =
      e.message === 'unsupported'
        ? '이 환경은 패스키를 지원하지 않아요. Safari 또는 Chrome에서 직접 열어 주세요.'
        : '본인 확인을 완료하지 못했어요. 브라우저의 패스키와 사이트 저장 권한을 확인하고 다시 시도해 주세요.'
  } finally {
    $('unlock').disabled = false
  }
}
$('remove').onclick = () => {
  if (
    confirm(
      '화면 잠금을 해제할까요? 옷장과 약속은 남고 이 브라우저에서 바로 열립니다. 기기에 저장된 패스키는 별도로 관리하세요.',
    )
  ) {
    localStorage.removeItem(lockKey)
    invalidateRoomAuthentication()
    location.reload()
  }
}
window.addEventListener('storage', (e) => {
  if (e.key === lockKey || (e.key === 'pixelday.logout' && signed))
    location.reload()
})
window.addEventListener('pageshow', (e) => {
  if (e.persisted && registered) location.reload()
})
if (locked()) showAccount()
else startApp()
