import {cryptoAvailable,isEncryptedBackup,encryptBackup,decryptBackup,ENCRYPTED_LIMIT} from './backup-crypto.mjs'
import {validNecklineFit} from './neckline-fit.mjs'
import {validOpacity,samplesValid} from './material-opacity.mjs'
import { isRoom } from './room-model.js?v=room1'
// 개인 데이터 이동용 로컬 파일. 브라우저 자격증명/친구 관계나 서버 데이터는 다루지 않는다.
const FORMAT = 'pixelday.profile-backup'
const FORMAT_VERSION = 1
const LIMIT = 64 * 1024 * 1024
const IMAGE_LIMIT = 8 * 1024 * 1024
const datatypes = /^(data:image\/(webp|png|jpeg);base64,)([A-Za-z0-9+/]+=*)$/
const isObject = (v) => v != null && Object.getPrototypeOf(v) === Object.prototype
function requireThat(value, error = 'invalid') {
  if (!value) throw Error(error)
}
function safeShape(value, depth = 0, counter = { n: 0 }) {
  requireThat(depth <= 24 && ++counter.n <= 500000)
  if (value === null || typeof value === 'boolean' || typeof value === 'string') return
  if (typeof value === 'number') return requireThat(Number.isFinite(value))
  if (Array.isArray(value)) {
    for (const item of value) safeShape(item, depth + 1, counter)
    return
  }
  requireThat(isObject(value))
  for (const [key, child] of Object.entries(value)) {
    requireThat(!['__proto__', 'constructor', 'prototype'].includes(key))
    safeShape(child, depth + 1, counter)
  }
}
const imageKeys = new Set(['sprite', 'baseSprite', 'previousSprite','backSprite'])
function imageBlob(data) {
  const m = typeof data === 'string' && datatypes.exec(data)
  requireThat(m && m[3].length <= Math.ceil(IMAGE_LIMIT / 3) * 4, 'image')
  const bytes = Uint8Array.from(atob(m[3]), (x) => x.charCodeAt(0))
  requireThat(bytes.length > 0 && bytes.length <= IMAGE_LIMIT, 'image')
  const match =
    (m[2] === 'png' && bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71) ||
    (m[2] === 'jpeg' && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) ||
    (m[2] === 'webp' && String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' &&
      String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP')
  requireThat(match, 'image')
  return new Blob([bytes], { type: 'image/' + m[2] })
}
async function verifyImage(blob) {
  const bitmap = await createImageBitmap(blob)
  try {
    requireThat(bitmap.width > 0 && bitmap.height > 0 && bitmap.width <= 2400 && bitmap.height <= 2400, 'image')
  } finally { bitmap.close() }
}
function collectImages(value, key, out) {
  if (imageKeys.has(key)) {
    requireThat(typeof value === 'string', 'image')
    out.add(value)
  }
  if (Array.isArray(value)) value.forEach((x) => collectImages(x, '', out))
  else if (isObject(value)) Object.entries(value).forEach(([k, x]) => collectImages(x, k, out))
}
function dataUrl(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result)
    r.onerror = () => reject(r.error)
    r.readAsDataURL(blob)
  })
}
const array = (v) => Array.isArray(v)
const text = (v, length = 500) => typeof v === 'string' && v.length <= length
const integer = (v, n, m) => Number.isInteger(v) && v >= n && v <= m
const color = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)
const date = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v)
const time = (v) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v)
function validateProfile(p, version, normalize) {
  if (p?.room !== undefined) requireThat(isRoom(p.room))
  requireThat(isObject(p) && p.photoWardrobe === version && array(p.items) && array(p.hairLibrary) &&
    array(p.favorites) && isObject(p.records) && isObject(p.appearance) && isObject(p.worn) &&
    isObject(p.schedule) && isObject(p.memos) && isObject(p.channelLikes) &&
    isObject(p.channelRequests) && array(p.knownSamples))
  requireThat(text(p.name, 100) && ['good', 'fortune', 'off'].includes(p.note) &&
    (p.point === 'auto' || color(p.point)) && text(p.city, 100) && typeof p.onboardingComplete === 'boolean')
  requireThat(typeof p.schedule.active === 'boolean' && typeof p.schedule.evening === 'boolean' &&
    time(p.schedule.wake) && time(p.schedule.preview) && (p.schedule.leave === '' || time(p.schedule.leave)))
  const ids = new Set()
  for (const i of p.items) {
    requireThat(isObject(i) && text(i.id, 200) && i.id.length && !ids.has(i.id) && text(i.name, 200) &&
      text(i.cat, 40) && color(i.color) && validOpacity(i.materialOpacity) && validOpacity(i.blouseOpacity) && validOpacity(i.scarfOpacity) && samplesValid(i.colorSamples) && (i.colorAccuracy===undefined||i.colorAccuracy===1) && (i.layerRole===undefined||['inner','outer-knit'].includes(i.layerRole)&&i.cat==='top') && (i.layerMode===undefined||i.layerMode==='combined') && (i.scarfAttachment===undefined||['attached','none'].includes(i.scarfAttachment)) && (i.scarfColor===undefined||color(i.scarfColor)) && (i.layerGroupId===undefined||text(i.layerGroupId,200)) && (i.necklineFit===undefined||validNecklineFit(i.necklineFit)) && ['owned','wishlist',undefined].includes(i.ownership) &&
      (i.photo === undefined || i.photo === true) && (i.backSprite===undefined || typeof i.backSprite==='string') && (i.rearStyle===undefined || ['denim','plain'].includes(i.rearStyle)) && (i.denimHint===undefined || typeof i.denimHint==='boolean') && (i.backHemExtra===undefined || integer(i.backHemExtra,0,100)))
    ids.add(i.id)
  }
  const face = p.appearance.face
  if (face != null) requireThat(isObject(face) &&
    (face.model == null || integer(face.model, 0, 59)) &&
    (face.color == null || color(face.color)) && (face.iris == null || color(face.iris)))
  for (const h of [...p.hairLibrary, ...(p.appearance.hair ? [p.appearance.hair] : [])]) {
    requireThat(isObject(h) && (h.model == null || integer(h.model, 0, 59)) &&
      (h.color == null || color(h.color)) && (h.end == null || color(h.end)))
  }
  requireThat(Object.entries(p.memos).every(([k, v]) => date(k) && text(v, 10000)))
  for (const [k,r] of Object.entries(p.records)) {
    requireThat(date(k) && isObject(r) && isObject(r.outfit))
    requireThat(isObject(r.weather) && text(r.weather.place, 200) &&
      (r.weather.temp === null || Number.isFinite(r.weather.temp)) && text(r.weather.desc, 200) && text(r.weather.source, 200))
  }
  for (const r of p.favorites) requireThat(isObject(r) && isObject(r.outfit))
  // 현재 카탈로그 또는 정규화 규칙 때문에 옷/기록이 탈락·변경되는 파일은 자동으로 복원하지 않는다.
  const copy = structuredClone(p)
  normalize(copy)
  requireThat(JSON.stringify(copy) === JSON.stringify(p), 'version')
}
export async function makeBundle(snapshot, version) {
  requireThat(snapshot?.profile, 'missing')
  const refs = snapshot.profile.items.filter((i) => i.photo).map((i) => i.id)
  const byId = new Map(snapshot.photos)
  const photos = []
  for (const id of refs) {
    const blob = byId.get(id)
    requireThat(blob instanceof Blob && blob.size <= IMAGE_LIMIT, 'missing')
    photos.push({ id, data: await dataUrl(blob) })
  }
  const bundle = {
    format: FORMAT,
    version: FORMAT_VERSION,
    wardrobeVersion: version,
    savedAt: new Date().toISOString(),
    profile: snapshot.profile,
    photos,
  }
  const file = new Blob([JSON.stringify(bundle)], {type:'application/json'})
  requireThat(file.size <= LIMIT, 'size')
  return file
}
export async function readBundle(file, version, normalize) {
  requireThat(file && file.size <= LIMIT && file.size > 0, 'size')
  const b = JSON.parse(await file.text())
  safeShape(b)
  requireThat(isObject(b) && b.format === FORMAT && b.version === FORMAT_VERSION &&
    b.wardrobeVersion === version && text(b.savedAt, 40) && Number.isFinite(Date.parse(b.savedAt)), 'version')
  validateProfile(b.profile, version, normalize)
  requireThat(array(b.photos))
  const needed = new Set(b.profile.items.filter((i) => i.photo === true).map((i) => i.id))
  const seen = new Set(), photos = []
  for (const p of b.photos) {
    requireThat(isObject(p) && needed.has(p.id) && !seen.has(p.id))
    const blob = imageBlob(p.data)
    await verifyImage(blob)
    photos.push([p.id, blob])
    seen.add(p.id)
  }
  requireThat(seen.size === needed.size, 'missing')
  const images = new Set()
  collectImages(b.profile, '', images)
  for (const src of images) await verifyImage(imageBlob(src))
  return { profile: b.profile, photos, date: b.savedAt }
}
const backupText=Object.freeze({"backup.intro":"옷장, 캐릭터 설정, 꾸민 방, 사진, 코디 기록과 메모를 파일로 보관할 수 있어요. 파일은 서버로 전송되지 않아요.","backup.security":"백업은 비밀번호로 암호화하거나 평문으로 저장할 수 있어요. 안전한 장소에 보관하고 다른 사람에게 공유하지 마세요. 계정·패스키와 뻐꾸기 약속은 포함되지 않아요.","backup.export":"백업 파일 저장","backup.rollback":"최근 복원 전 복구본 저장","backup.select":"백업 파일 선택","backup.restore":"현재 데이터 보관하고 가져오기","backup.protect":"백업 파일 보호","backup.encrypt":"비밀번호로 암호화하여 저장","backup.password.help":"선택 사항이에요. 비밀번호를 잊으면 누구도 복구할 수 없어요. 기기 잠금이나 계정 비밀번호와 별도로 12자 이상 새 비밀번호를 사용하세요.","backup.password.new":"백업 비밀번호","backup.password.confirm":"비밀번호 확인","backup.crypto.unavailable":"이 브라우저 연결에서는 암호화 기능을 사용할 수 없어요. 암호화 파일을 평문으로 대신 저장하지 않아요.","backup.password.open":"암호화된 백업의 비밀번호","backup.decrypt":"비밀번호로 파일 검사","backup.decrypt.help":"파일은 이 기기에서만 검사해요. 비밀번호가 틀리거나 파일이 변조되면 현재 데이터는 바뀌지 않아요.","backup.error.passwordLength":"백업 비밀번호는 12자 이상 256자 이내로 설정하세요. 가져올 파일의 비밀번호도 입력해 주세요.","backup.error.passwordMatch":"비밀번호와 확인 값이 일치하지 않아요.","backup.error.authentication":"비밀번호가 틀렸거나 백업 파일이 손상됐어요. 현재 데이터는 그대로예요.","backup.error.crypto":"보안 연결의 암호화 기능을 사용할 수 없어요. 현재 데이터는 그대로예요.","backup.error.changed":"가져오기 미리보기 이후 현재 데이터가 바뀌었어요. 파일을 다시 선택해 주세요.","backup.error.version":"이 파일의 형식이나 옷장 버전이 현재 앱과 맞지 않거나 데이터 변경이 필요해요. 기존 데이터는 그대로예요.","backup.error.size":"파일이 비었거나 64MB의 검증판 파일 제한을 넘어요.","backup.error.missing":"백업에 필요한 사진이나 데이터가 부족해요. 기존 데이터는 그대로예요.","backup.error.image":"지원하지 않거나 손상된 이미지가 포함돼 있어요. 기존 데이터는 그대로예요.","backup.error.invalid":"PIXEL DAY 백업 파일의 정보가 올바르지 않아요. 기존 데이터는 그대로예요.","backup.error.generic":"백업 파일을 처리하지 못했어요. 기존 데이터는 그대로예요.","backup.count":"보유 {owned}벌 · 찜한 옷 {wish}벌 · 코디 기록 {records}건 · 즐겨찾기 {favorites}건","backup.preparing.encrypted":"암호화된 백업을 준비하고 있어요.","backup.preparing.plain":"백업 파일을 준비하고 있어요.","backup.download.encrypted":"암호화된 파일 저장을 요청했어요. 다운로드가 끝났는지 확인해 주세요.","backup.download.plain":"평문 파일 저장을 요청했어요. 다운로드가 끝났는지 확인해 주세요.","backup.unavailable":"저장소를 사용할 수 없어 백업할 수 없어요.","backup.inspect":"복원 전 파일과 사진을 검사하고 있어요.","backup.summary.file":"파일: {file}","backup.summary.time":"백업 시각: {time} (한국)","backup.summary.current":"현재 기기: {count}","backup.summary.incoming":"가져올 데이터: {count}","backup.summary.photos":"가져올 사진 {count}장 · 캐릭터 설정 {character}","backup.summary.configured":"있음","backup.summary.unconfigured":"미설정","backup.inspect.done":"검사 완료. 아래 버튼을 누르기 전에는 아무것도 변경되지 않아요.","backup.inspect.encrypted":"암호화 파일이에요. 비밀번호를 입력하여 검사해 주세요.","backup.restore.confirm":"이 기기의 옷장, 캐릭터, 코디 기록, 설정을 백업 파일 내용으로 교체할까요? 현재 데이터는 이 기기에 최근 복원 전 복구본 1개로 보관됩니다. 이전 복구본이 있다면 대체됩니다.","backup.restoring":"데이터를 안전하게 복원하고 있어요."})
const t=(key,values={})=>(backupText[key]||key).replace(/\{(\w+)\}/g,(_,k)=>String(values[k]??''))
const backupDownloadName=(_t,{rollback=false,date,encrypted=false})=>'PIXEL-DAY-'+(rollback?'이전복구본-':'백업-')+date+(encrypted?'.pdbackup':'.json')
const backupTime=(date)=>new Date(date).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})
export function setupBackup({ storage, version, normalize, open, restored }) {
  const locale='ko'
  const $ = (id) => document.getElementById(id)
  const status = $('backupStatus')
  let pending = null, revision = 0, working = false
  const restore = $('confirmRestore'), select = $('backupFile')
  // Separate password inputs are never named or submitted; keep secrets only for one action.
  const secureBox = document.createElement('fieldset')
  secureBox.className = 'avatar-editor'
  secureBox.innerHTML = `<legend>${t('backup.protect')}</legend><label><input type="checkbox" id="backupEncrypt"> ${t('backup.encrypt')}</label><p class="hint">${t('backup.password.help')}</p><div id="backupExportPasswords" hidden><label class="field">${t('backup.password.new')}<input id="backupNewPassword" type="password" autocomplete="new-password" maxlength="256"></label><label class="field">${t('backup.password.confirm')}<input id="backupRepeatPassword" type="password" autocomplete="new-password" maxlength="256"></label></div><p id="backupCryptoUnavailable" class="hint" hidden>${t('backup.crypto.unavailable')}</p>`
  $('exportProfile').closest('.actions').before(secureBox)
  const encrypt = $('backupEncrypt'), password = $('backupNewPassword'), repeat = $('backupRepeatPassword')
  const importBox = document.createElement('div')
  importBox.hidden = true
  importBox.innerHTML = `<label class="field">${t('backup.password.open')}<input id="backupOpenPassword" type="password" autocomplete="off" maxlength="256"></label><button class="button" type="button" id="backupDecrypt">${t('backup.decrypt')}</button><p class="hint">${t('backup.decrypt.help')}</p>`
  select.closest('label').after(importBox)
  const openPassword = $('backupOpenPassword'), decryptButton = $('backupDecrypt')
  const allPasswords = [password,repeat,openPassword]
  const erasePasswords = () => allPasswords.forEach(input=>{input.value=''})
  const available = cryptoAvailable()
  $('backupCryptoUnavailable').hidden = available
  encrypt.disabled = !available
  select.accept = '.json,.pdbackup,application/json,application/octet-stream'
  let encryptedFile = null
  encrypt.onchange = () => { $('backupExportPasswords').hidden = !encrypt.checked; erasePasswords() }
  function busy(value) {
    working = value
    select.disabled = $('exportProfile').disabled = $('exportRollback').disabled = value || !storage
    restore.disabled = value || !pending
    encrypt.disabled = value || !storage || !available
    allPasswords.forEach(input=>{input.disabled=value})
    decryptButton.disabled=value||!encryptedFile||!available
  }
  const msg = (e) => ({
    'password-length': t('backup.error.passwordLength'),
    'password-match': t('backup.error.passwordMatch'),
    'authentication': t('backup.error.authentication'),
    'crypto-unavailable': t('backup.error.crypto'),
    changed: t('backup.error.changed'),
    version: t('backup.error.version'),
    size: t('backup.error.size'),
    missing: t('backup.error.missing'),
    image: t('backup.error.image'),
    invalid: t('backup.error.invalid'),
  }[e.message] || t('backup.error.generic'))
  function clear() {
    pending = null
    $('backupSummary').replaceChildren()
    restore.disabled = true
  }
  function count(p) {
    const total = p.items.length, wish = p.items.filter((i)=>i.ownership==='wishlist').length
    return t('backup.count',{owned:total-wish,wish,records:Object.keys(p.records).length,favorites:p.favorites.length})
  }
  async function download(rollback) {
    if (working || !storage) return
    const id = revision
    const useEncryption = encrypt.checked
    let secret = useEncryption ? password.value : ''
    if (useEncryption && (!available || secret!==repeat.value || Array.from(secret).length<12)) {
      status.textContent=msg(Error(!available?'crypto-unavailable':secret!==repeat.value?'password-match':'password-length'));erasePasswords();return
    }
    erasePasswords()
    busy(true)
    status.textContent = useEncryption ? t('backup.preparing.encrypted') : t('backup.preparing.plain')
    try {
      const copy = await storage.backupSnapshot(rollback)
      let file = await makeBundle(copy, version)
      if (useEncryption) file = await encryptBackup(file,secret)
      if (id !== revision) return
      const link = document.createElement('a')
      link.href = URL.createObjectURL(file)
      link.download = backupDownloadName(t,{rollback,date:new Date().toISOString().slice(0,10),encrypted:useEncryption})
      document.body.append(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(link.href), 60000)
      status.textContent = useEncryption ? t('backup.download.encrypted') : t('backup.download.plain')
    } catch (e) { if(id===revision)status.textContent = msg(e) }
    finally { secret=''; busy(false) }
  }
  $('backupButton').onclick = () => {
    $('settingsDialog').close()
    clear()
    revision++
    select.value = ''
    status.textContent = storage ? '' : t('backup.unavailable')
    encryptedFile=null;importBox.hidden=true;erasePasswords();encrypt.checked=false;$('backupExportPasswords').hidden=true
    busy(working)
    open('backupDialog')
  }
  $('backupDialog').addEventListener('close', () => {
    revision++
    clear()
    select.value = ''
    encryptedFile=null;importBox.hidden=true;erasePasswords()
  })
  $('exportProfile').onclick = () => download(false)
  $('exportRollback').onclick = () => download(true)
  async function inspect(file, secret = '') {
    if(working)return
    clear()
    const id=++revision
    busy(true)
    status.textContent=t('backup.inspect')
    try{
      const decoded=encryptedFile===file ? await decryptBackup(file,secret) : file
      const incoming = await readBundle(decoded, version, normalize)
      const current = await storage.backupSnapshot()
      if (id !== revision) return
      pending = { ...incoming, expected: JSON.stringify(current.profile) }
      for (const line of [t('backup.summary.file',{file:file.name}), t('backup.summary.time',{time:backupTime(incoming.date,locale)}),
        t('backup.summary.current',{count:count(current.profile)}), t('backup.summary.incoming',{count:count(incoming.profile)}),
        t('backup.summary.photos',{count:incoming.photos.length,character:t(incoming.profile.onboardingComplete?'backup.summary.configured':'backup.summary.unconfigured')})]) {
        const p = document.createElement('p')
        p.textContent = line
        $('backupSummary').append(p)
      }
      status.textContent = t('backup.inspect.done')
    }catch(e){if(id===revision)status.textContent=msg(e)}
    finally{secret='';busy(false)}
  }
  select.onchange = async () => {
    clear();encryptedFile=null;importBox.hidden=true;erasePasswords()
    const id=++revision,file=select.files[0]
    if(!file||!storage||working)return
    busy(true)
    try {
      if(file.size>ENCRYPTED_LIMIT||file.size===0)throw Error('size')
      const secure=await isEncryptedBackup(file)
      if(id!==revision)return
      if(secure){
        encryptedFile=file;importBox.hidden=false
        status.textContent=available?t('backup.inspect.encrypted'):msg(Error('crypto-unavailable'))
      }else{
        busy(false)
        await inspect(file)
      }
    }catch(e){if(id===revision)status.textContent=msg(e)}
    finally{busy(false)}
  }
  decryptButton.onclick=()=>{
    if(working||!encryptedFile)return
    const secret=openPassword.value;openPassword.value=''
    return inspect(encryptedFile,secret)
  }
  openPassword.onkeydown=(event)=>{if(event.key==='Enter'){event.preventDefault();decryptButton.click()}}
  restore.onclick = async () => {
    if (working || !pending) return
    if (!confirm(t('backup.restore.confirm'))) return
    const next = pending
    busy(true)
    status.textContent = t('backup.restoring')
    try {
      await storage.restoreBackup(next.profile, next.photos, next.expected)
      restored?.()
      location.reload()
    } catch (e) { clear(); select.value = ''; status.textContent = msg(e); busy(false) }
  }
}
