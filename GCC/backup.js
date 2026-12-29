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
export function setupBackup({ storage, version, normalize, open, restored }) {
  const $ = (id) => document.getElementById(id)
  const status = $('backupStatus')
  let pending = null, revision = 0, working = false
  const restore = $('confirmRestore'), select = $('backupFile')
  function busy(value) {
    working = value
    select.disabled = $('exportProfile').disabled = $('exportRollback').disabled = value || !storage
    restore.disabled = value || !pending
  }
  const msg = (e) => ({
    changed: '가져오기 미리보기 이후 현재 데이터가 바뀌었어요. 파일을 다시 선택해 주세요.',
    version: '이 파일의 형식이나 옷장 버전이 현재 앱과 맞지 않거나 데이터 변경이 필요해요. 기존 데이터는 그대로예요.',
    size: '파일이 비었거나 64MB의 검증판 파일 제한을 넘어요.',
    missing: '백업에 필요한 사진이나 데이터가 부족해요. 기존 데이터는 그대로예요.',
    image: '지원하지 않거나 손상된 이미지가 포함돼 있어요. 기존 데이터는 그대로예요.',
    invalid: 'PIXEL DAY 백업 파일의 정보가 올바르지 않아요. 기존 데이터는 그대로예요.',
  }[e.message] || '백업 파일을 처리하지 못했어요. 기존 데이터는 그대로예요.')
  function clear() {
    pending = null
    $('backupSummary').replaceChildren()
    restore.disabled = true
  }
  function count(p) {
    const total = p.items.length, wish = p.items.filter((i)=>i.ownership==='wishlist').length
    return '보유 ' + (total - wish) + '벌 · 찜한 옷 ' + wish + '벌 · 코디 기록 ' +
      Object.keys(p.records).length + '건 · 즐겨찾기 ' + p.favorites.length + '건'
  }
  async function download(rollback) {
    if (working || !storage) return
    busy(true)
    status.textContent = '백업 파일을 준비하고 있어요.'
    try {
      const copy = await storage.backupSnapshot(rollback)
      const file = await makeBundle(copy, version)
      const link = document.createElement('a')
      link.href = URL.createObjectURL(file)
      link.download = 'PIXEL-DAY-' + (rollback ? '이전복구본-' : '백업-') + new Date().toISOString().slice(0, 10) + '.json'
      document.body.append(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(link.href), 60000)
      status.textContent = '파일 저장을 요청했어요. 다운로드가 끝났는지 확인해 주세요.'
    } catch (e) { status.textContent = msg(e) }
    finally { busy(false) }
  }
  $('backupButton').onclick = () => {
    $('settingsDialog').close()
    clear()
    revision++
    select.value = ''
    status.textContent = storage ? '' : '저장소를 사용할 수 없어 백업할 수 없어요.'
    busy(false)
    open('backupDialog')
  }
  $('backupDialog').addEventListener('close', () => {
    revision++
    clear()
    select.value = ''
  })
  $('exportProfile').onclick = () => download(false)
  $('exportRollback').onclick = () => download(true)
  select.onchange = async () => {
    clear()
    const id = ++revision, file = select.files[0]
    if (!file || !storage) return
    busy(true)
    status.textContent = '복원 전 파일과 사진을 검사하고 있어요.'
    try {
      const incoming = await readBundle(file, version, normalize)
      const current = await storage.backupSnapshot()
      if (id !== revision) return
      pending = { ...incoming, expected: JSON.stringify(current.profile) }
      for (const line of ['파일: ' + file.name, '백업 시각: ' + new Date(incoming.date).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'}) + ' (한국)',
        '현재 기기: ' + count(current.profile), '가져올 데이터: ' + count(incoming.profile),
        '가져올 사진 ' + incoming.photos.length + '장 · 캐릭터 설정 ' +
        (incoming.profile.onboardingComplete ? '있음' : '미설정')]) {
        const p = document.createElement('p')
        p.textContent = line
        $('backupSummary').append(p)
      }
      status.textContent = '검사 완료. 아래 버튼을 누르기 전에는 아무것도 변경되지 않아요.'
    } catch (e) { if (id === revision) status.textContent = msg(e) }
    finally { if (id === revision) busy(false) }
  }
  restore.onclick = async () => {
    if (working || !pending) return
    if (!confirm('이 기기의 옷장, 캐릭터, 코디 기록, 설정을 백업 파일 내용으로 교체할까요? 현재 데이터는 이 기기에 최근 복원 전 복구본 1개로 보관됩니다. 이전 복구본이 있다면 대체됩니다.')) return
    const next = pending
    busy(true)
    status.textContent = '데이터를 안전하게 복원하고 있어요.'
    try {
      await storage.restoreBackup(next.profile, next.photos, next.expected)
      restored?.()
      location.reload()
    } catch (e) { clear(); select.value = ''; status.textContent = msg(e); busy(false) }
  }
}
