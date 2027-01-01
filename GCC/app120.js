import {innerRecommendation,builtInInner} from './inner-recommendation.mjs'
import {normalizeV2Appearance,adaptSavedV2Hair} from './v2-hair.js'
import { adjustable, describe, lengthControl } from './hem.js?v=54-layers'
import { design } from './fitted-garments.js?v=photo38'
import { loadCatalog, CURRENT_VERSION, purchase, outfitForDisplay, wearSlot } from './catalog.js?v=54-layers'
import { cleanProfile } from './profile-wardrobe.js?v=56-color'
import {
  channelCollections,
  dailyLooks,
  resolveOutfit,
  weatherCards,
  lookKey,
  wearItem,
} from './outfits.js?v=54-layers'
import { dateRange, planOutfits, travelForecast } from './planner.js?v=photo38'
import { openState } from './storage.js?v=backup1'
import { setupBackup } from './backup.js?v=gcc276-stable'
import { setupRoomEditor } from './room-editor.js?v=room33-avatar'
import { roomAvatarSnapshot } from './room-avatar-handoff.js?v=54-layers'
import { copyRoom,isRoom } from './room-model.js?v=room1'
import { hasType2, setupOnboarding, drawScene, loadStudio, bindCharacter, drawFaceStudy } from './studio120.js?v=56-color'
try {
  await loadStudio()
} catch (error) {
  const retry = document.createElement('button')
  retry.className = 'button'
  retry.textContent = '캐릭터를 불러오지 못했어요. 다시 시도'
  retry.onclick = () => location.reload()
  document.body.prepend(retry)
  throw error
}
import { setupPhotoParts } from './photo-parts.js?v=photo38'

import { categories, drawWindow, drawThumb, loadItemImages, wordmark } from './art.js?v=56-color'
import { setupImport } from './wardrobe.js?v=gcc277-save'
import { setupWardrobeTools } from './measurements.js?v=54-layers'
import { cities, samples, example, readWeather, recommend } from './weather.js?v=photo38'
import { icons } from './icons.js?v=renewal40'
const $ = (id) => document.getElementById(id)
const testing = new URLSearchParams(location.search).get('profile') === 'test'
const KEY = testing ? 'pixelday.test.wardrobe.v1' : 'pixelday.web.v1'
const initial = () => ({
  name: '나의 픽셀 친구',
  note: 'good',
  point: 'auto',
  items: [],
  worn: {},
  records: {},
  city: '서울',
  schedule: { active: false, wake: '06:00', leave: '', evening: false, preview: '21:00' },
  appearance: {},
  hairLibrary: [],
  onboardingComplete: false,
  favorites: [],
  memos: {},
  channelLikes: {},
  channelRequests: {},
})
// 저장소가 차단된 경우 읽기 전용으로 시작한다.
function read() {
  try {
    return { ...initial(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }
  } catch {
    return initial()
  }
}
const recommendationSamples = await loadCatalog()
const storage = await openState(KEY, initial, cleanProfile).catch(() => null)
let data = storage?.initial || cleanProfile(read()),
  weather = example('mild'),
  filter = 'all',
  outfit,
  state,
  timer,
  request = 0,
  controller
const character = bindCharacter(activeAppearance)
const updates = typeof BroadcastChannel === 'function' ? new BroadcastChannel('gcc.profile.' + KEY) : null
const format = (d, options) =>
  new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', ...options }).format(d)
const today = () =>
  new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
let selected = today(),
  month = selected.slice(0, 7)
function toast(msg) {
  $('toast').textContent = msg
  clearTimeout(timer)
  timer = setTimeout(() => ($('toast').textContent = ''), 3400)
}
// 저장에 성공한 변경만 반영하고 다른 탭에 외형 변경을 알린다.
async function change(fn) {
  try {
    if (!storage) throw Error('storage')
    const before = data.appearance
    data = await storage.update(fn)
    if (JSON.stringify(before) !== JSON.stringify(data.appearance)) {
      character.refresh()
      updates?.postMessage('profile')
    }
    return true
  } catch {
    toast('브라우저에 저장할 공간이 없거나 저장이 차단됐어요.')
    return false
  }
}
// 방 편집은 기존 프로필의 방 필드만 갱신한다. 미리보기 후 다른 탭에서 변경되면 덮지 않는다.
const roomEditor = setupRoomEditor({read:()=>data.room,readAvatar:()=>roomAvatarSnapshot(activeAppearance(),outfit,KEY),save:async(layout,expected)=>{
  if(!isRoom(layout))return false
  let conflict=false
  const ok=await change(s=>{
    if(JSON.stringify(copyRoom(s.room))!==expected){conflict=true;throw Error('room conflict')}
    s.room=copyRoom(layout)
  })
  if(!ok)return conflict?'conflict':false
  render()
  updates?.postMessage('room')
  toast('나의 방을 저장했어요.')
  return true
}})
const dismissedInnerSuggestions=new Set()
let ownership = 'owned',
  visibleItems = 48,
  fittedLook = null
const ownedItems = () => data.items.filter((item) => item.ownership !== 'wishlist')
// 저장 코디에는 원본 사진을 복제하지 않는다.
function outfitSnapshot(look) {
  look = outfitForDisplay(look)
  return Object.fromEntries(Object.entries(look).map(([key, { photo, ...item }]) => [key, item]))
}
function elem(tag, txt = '', cls = '') {
  const e = document.createElement(tag)
  e.textContent = txt
  if (cls) e.className = cls
  return e
}
function button(text, cls, fn) {
  const e = elem('button', text, cls)
  e.type = 'button'
  e.onclick = fn
  return e
}
function show(id) {
  $(id).showModal()
}
function note() {
  const good = [
    '천천히 걸어도 오늘의 속도는 내 것이에요.',
    '작은 걸음 하나도 오늘의 기록이 돼요.',
    '마음에 드는 색 하나를 입고 나가 봐요.',
    '익숙한 길에서도 새로운 풍경을 만나요.',
    '잠깐 쉬어 가도 괜찮은 하루예요.',
    '오늘은 나에게 다정한 말을 건네요.',
    '지금 할 수 있는 만큼이면 충분해요.',
  ]
  const fortune = [
    '익숙한 조합에 새 색을 더하면 기분 좋은 발견이 있겠어요.',
    '가벼운 인사가 반가운 대화로 이어질 수 있어요.',
    '차분하게 고른 한 가지가 하루를 편하게 해줘요.',
    '작은 변화를 시도하기 좋은 날이에요.',
    '좋아하는 소품이 기분 전환을 도와줄 거예요.',
  ]
  const day = Math.floor(Date.parse(today() + 'T00:00:00Z') / 86400000),
    colors = [
      ['세이지 그린', '#668775'],
      ['살구빛 적갈색', '#b97055'],
      ['안개 블루', '#708cab'],
      ['머스터드', '#c9a354'],
    ]
  return {
    text: data.note === 'fortune' ? fortune[day % fortune.length] : good[day % good.length],
    color: colors[day % colors.length],
  }
}
function hasAvatar(appearance) {
  return Boolean(appearance?.avatarType===1 || appearance?.avatarType===2 || appearance?.face || appearance?.hair)
}
// 미리보기는 항상 현재 사용자 설정을 참조한다.
function activeAppearance() {
  const { baseSprite, previousSprite, ...profile } = data.appearance || {}
  return normalizeV2Appearance(profile)
}
const affiliateStores = new Set(['에이블리', '무신사', '29CM', 'W컨셉', '지그재그'])
// 허용한 쇼핑몰의 HTTPS 링크만 광고로 표시한다.
function affiliateLink(item) {
  if (!affiliateStores.has(item.affiliateStore)) return null
  try {
    const url = new URL(item.affiliateUrl)
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href
  } catch {}
  return null
}
function pageRoute() {
  const [id] = location.hash.slice(1).split('/')
  return ['today', 'wardrobe', 'diary', 'plans', 'channel'].includes(id) ? id : 'today'
}
function channelLookUrl(id) {
  const url = new URL(location.pathname, location.origin)
  url.hash = 'channel/' + id
  return url.href
}
function openChannelShare(collection) {
  $('shareLookTitle').textContent = collection.title + ' 공유'
  $('shareLookUrl').value = channelLookUrl(collection.id)
  $('shareLookStatus').textContent = ''
  $('shareLookDialog').showModal()
  $('shareLookUrl').select()
}
$('copyLookUrl').onclick = async () => {
  const field = $('shareLookUrl')
  try {
    await navigator.clipboard.writeText(field.value)
    $('shareLookStatus').textContent = '링크를 복사했어요.'
  } catch {
    field.focus()
    field.select()
    $('shareLookStatus').textContent = '선택한 링크를 복사해 주세요.'
  }
}
// 빠진 상품이 있으면 다른 옷으로 채우지 않는다.
function renderChannel() {
  const host = $('channelLooks'),
    inventory = new Map(
      ownedItems()
        .filter(design)
        .map((item) => [item.id, item]),
    )
  host.replaceChildren()
  const [, slug] = location.hash.slice(1).split('/')
  const chosen = channelCollections.find((collection) => collection.id === slug)
  $('allChannelLooks').hidden = !slug
  if (slug && !chosen) {
    host.append(elem('p', '해당 코디를 찾을 수 없어요.', 'hint'))
    return
  }
  for (const collection of chosen ? [chosen] : channelCollections) {
    const items = collection.items.map((id) => inventory.get(id))
    if (items.some((item) => !item)) continue
    const look = Object.fromEntries(items.map((item) => [item.cat, item]))
    const card = elem('article', '', 'card channel-look'),
      title = elem('h2', collection.title),
      canvas = elem('canvas')
    canvas.setAttribute('aria-hidden', 'true')
    const appearance = activeAppearance()
    canvas.hidden = !hasAvatar(appearance)
    if (!canvas.hidden) character.draw(canvas, look)
    const liked = Boolean(data.channelLikes[collection.id])
    const like = button('따봉 · ' + Number(liked), 'chip', async () => {
      if (
        !(await change((d) => {
          d.channelLikes[collection.id] = !d.channelLikes[collection.id]
        }))
      )
        return
      like.setAttribute('aria-pressed', String(Boolean(data.channelLikes[collection.id])))
      like.textContent = '따봉 · ' + Number(Boolean(data.channelLikes[collection.id]))
    })
    like.setAttribute('aria-pressed', String(liked))
    const actions = elem('div', '', 'channel-actions')
    if (!chosen) {
      const detailLink = elem('a', '코디 자세히 보기', 'text-btn')
      detailLink.href = '#channel/' + collection.id
      actions.append(detailLink)
    }
    actions.append(
      like,
      button('내 캐릭터에 입히기', 'button', () => fitPreview(look)),
      button('공유 링크', 'chip', () => openChannelShare(collection)),
    )
    const list = elem('ul', '', 'channel-items')
    for (const item of items) {
      const name = item.name.replace(/^[^·]+ · /, '')
      const row = elem('li'),
        pic = elem('canvas'),
        info = elem('div')
      pic.setAttribute('aria-hidden', 'true')
      drawThumb(pic, item)
      info.append(elem('strong', name))
      if (item.store) info.append(elem('small', purchase(item), 'purchase'))
      const url = affiliateLink(item)
      if (url) {
        const link = elem(
          'a',
          item.affiliateMatch === 'similar' ? '비슷한 상품 보기' : '착용 상품 구매하기',
          'text-btn',
        )
        link.href = url
        link.target = '_blank'
        link.rel = 'sponsored noopener noreferrer'
        info.append(link, elem('small', '광고·제휴 링크로 구매하면 수수료를 받을 수 있어요.'))
      } else {
        const requestKey = collection.id + '/' + item.id
        const requested = () => Boolean(data.channelRequests[requestKey])
        const request = button(
          requested() ? '정보 관심 표시됨' : '어디서 샀어요?',
          'text-btn',
          async () => {
            if (
              !(await change((d) => {
                d.channelRequests[requestKey] = !d.channelRequests[requestKey]
              }))
            )
              return
            request.textContent = requested() ? '정보 관심 표시됨' : '어디서 샀어요?'
            request.setAttribute('aria-pressed', String(requested()))
          },
        )
        request.setAttribute('aria-pressed', String(requested()))
        info.append(request)
      }
      row.append(pic, info)
      list.append(row)
    }
    card.append(title, canvas, actions, list)
    host.append(card)
  }
  if (!host.childElementCount)
    host.append(elem('p', '코디를 불러오지 못했어요. 잠시 후 다시 열어 주세요.', 'hint'))
}
// 홈과 옷장, 위젯에 같은 착장을 그린다.
// 전환할 때는 외형 구분만 저장한다. 착장과 기존 얼굴은 변경하지 않는다.
function renderHome() {
  const appearance = activeAppearance()
  const rec = recommend(weather)
  state = rec.state
  const plan = dailyLooks(data.items, weather)
  const { hasSuggestion, sampleLook } = plan
  const preview = Object.keys(data.worn).length + Object.keys(data.hiddenSlots || {}).length
  outfit = resolveOutfit(data, fittedLook, plan)
  drawWindow($('weatherWindow'), state)
  $('weatherWindow').setAttribute('aria-label', '창밖 · ' + weather.desc)
  const looks = $('weatherLooks')
  looks.replaceChildren()
  const variants = weatherCards(plan, weather)
  if (!variants.length) looks.append(elem('p', '지금 날씨에 맞는 추천 코디가 없어요.', 'hint'))
  const canTryOn = hasAvatar(appearance)
  const selected = lookKey(outfit)
  const displayName = (item) => item.name
  variants.forEach(({ title, items, look, fromCatalog }, index) => {
    const source = !fromCatalog ? '내 옷 조합' : items.some(affiliateLink) ? '광고·제휴 상품' : '샘플 코디'
    const card = elem('article', '', 'weather-look'),
      visual = elem('canvas')
    visual.setAttribute('aria-hidden', 'true')
    character.draw(visual, look)
    visual.className = 'weather-avatar'
    const details = elem('div')
    details.append(elem('h3', title), elem('small', source))
    const chosen = selected === lookKey(look)
    const tryOn = button(chosen ? '착용 중' : '입어보기', 'button', () => {
      fitPreview(look)
      $('weatherLooks').querySelectorAll('button')[index]?.focus()
    })
    tryOn.setAttribute('aria-pressed', String(chosen))
    const garments = elem('ul', '', 'weather-garments')
    garments.setAttribute('aria-label', '코디에 사용한 옷')
    for (const item of Object.values(look)) {
      const tile = elem('li'),
        thumb = elem('canvas')
      thumb.setAttribute('aria-hidden', 'true')
      drawThumb(thumb, item)
      tile.append(thumb, elem('span', source === '내 옷 조합' ? item.name : displayName(item)))
      garments.append(tile)
    }
    if (!canTryOn) {
      tryOn.disabled = true
      details.append(elem('small', '내 캐릭터를 설정하면 추천 옷을 입어볼 수 있어요.'))
    }
    if(innerRecommendation(look,ownedItems()))details.append(elem('small','이너를 함께 입으면 잘 어울려요.'))
    details.append(garments, tryOn)
    const links = Object.values(look).flatMap((item) => {
      const url = affiliateLink(item)
      if (!url) return []
      const link = elem('a', item.affiliateStore + ' · ' + displayName(item) + ' 보기', 'text-btn')
      link.href = url
      link.target = '_blank'
      link.rel = 'sponsored noopener noreferrer'
      return [link]
    })
    if (links.length) {
      const shopping = elem('div', '', 'weather-shop-links')
      shopping.append(elem('small', '광고·제휴 링크로 구매하면 수수료를 받을 수 있어요.'), ...links)
      details.append(shopping)
    }
    card.append(visual, details)
    looks.append(card)
  })
  const entry = note(),
    accent = data.point !== 'auto' ? data.point : data.note === 'fortune' ? entry.color[1] : null
  $('friendName').textContent = data.name
  $('weatherLocation').textContent = weather.place
  $('temperature').textContent = Math.round(weather.temp) + '°C'
  $('roomWeatherText').textContent=weather.source==='예시 날씨'?' · 예시 날씨':' · '+weather.desc
  $('roomWeatherText').title=weather.source
  $('roomCity').textContent=weather.place
  $('roomDate').textContent=format(new Date(),{weekday:'short',month:'2-digit',day:'2-digit'})
  roomEditor.render()
  $('weatherDescription').textContent = weather.desc
  $('feels').textContent = '체감 ' + Math.round(weather.feel) + '°C'
  $('weatherSource').textContent = weather.source
  $('advice').textContent =
    rec.advice +
    (hasSuggestion || !sampleLook.items.length
      ? ''
      : ' 보유 옷으로 조합이 어려워 제공한 옷 샘플에서 추천해요.')
  $('metrics').replaceChildren(
    ...[
      '강수확률 ' + (weather.prob === null ? '정보 없음' : weather.prob + '%'),
      '강수량 ' + weather.rain + ' mm',
      '풍속 ' + weather.wind + ' m/s',
    ].map((v) => elem('span', v)),
  )
  $('landscape').setAttribute(
    'aria-label',
    data.name +
      ' · ' +
      weather.desc +
      ' · ' +
      Object.values(outfit)
        .map((v) => v.name)
        .join(', '),
  )
  for (const id of ['landscape', 'fittingCanvas', 'widgetCanvas']) {
    character.draw($(id), outfit)
  }
  $('wearInfo').textContent = Object.values(outfit)
    .map((v) => v.name)
    .join(' · ')
  $('widgetTemp').textContent = weather.place + ' · ' + Math.round(weather.temp) + '° · ' + weather.desc
  $('widgetInfo').textContent =
    ((outfit.outer || outfit.dress || outfit.set || outfit.top || outfit.inner)?.name || '오늘의 코디') +
    ' · ' +
    weather.source
  const rows = $('outfitRows')
  rows.replaceChildren()
  for (const cat of ['inner',...Object.keys(categories)]) {
    const item = outfit[cat]
    if (!item) continue
    const row = elem('div', '', 'outfit-row'),
      pic = elem('canvas')
    pic.setAttribute('aria-hidden', 'true')
    drawThumb(pic, item)
    const thumbnail = elem('span', '', 'outfit-thumbnail')
    thumbnail.append(pic)
    row.append(
      thumbnail,
      elem('span', cat==='inner'?'이너':categories[cat], 'label'),
      elem('strong', item ? item.name : '가볍게 생략'),
    )
    rows.append(row)
  }
  const innerHost=$('innerRecommendation')
  const suggestion=innerRecommendation(outfit,ownedItems())
  innerHost.replaceChildren()
  innerHost.hidden=!suggestion||dismissedInnerSuggestions.has(suggestion.key)
  if(!innerHost.hidden){
    innerHost.append(elem('strong','목선이 깊어요! 안에 뭐 입을까요?'),elem('p','내 옷을 먼저 추천하고, 없으면 기본 이너를 입혀볼 수 있어요.','hint'))
    const buttons=elem('div','','inner-recommendation-options')
    for(const item of suggestion.choices){
      const b=button(item.name,'chip',()=>{fitPreview({...outfit,inner:item});toast(item.name+'를 입혀봤어요.')})
      if(builtInInner(item.id))b.setAttribute('aria-label',item.name+' 기본 미리보기')
      buttons.append(b)
    }
    buttons.append(button('지금은 괜찮아요','text-btn',()=>{dismissedInnerSuggestions.add(suggestion.key);innerHost.hidden=true}))
    innerHost.append(buttons)
  }else if(outfit.inner&&builtInInner(outfit.inner.id)){
    innerHost.hidden=false
    innerHost.append(elem('p','기본 이너 미리보기','hint'),button('이너 벗기','chip',()=>{const next={...outfit};delete next.inner;fitPreview(next)}))
  }
  $('autoDress').hidden = !preview && !fittedLook
  const colors = [...new Set([...Object.values(outfit).map((x) => x.color), accent].filter(Boolean))]
  $('swatches').replaceChildren(
    ...colors.map((col) => {
      const s = elem('span', '', 'swatch')
      s.style.background = col
      s.title = col
      s.setAttribute('aria-label', col)
      return s
    }),
  )
  $('messageCard').hidden = data.note === 'off'
  $('noteTitle').textContent = data.note === 'fortune' ? '오늘의 운세' : '오늘의 좋은 말'
  $('noteText').textContent = entry.text
  $('noteColor').textContent =
    data.note === 'fortune' ? '오늘의 컬러 · ' + entry.color[0] + ' | 재미로 보는 운세예요.' : ''
  if (!$('roomMemo').matches(':focus')) $('roomMemo').value = data.memos[today()] || ''
  $('todayDate').textContent = format(new Date(), { month: 'long', day: 'numeric', weekday: 'long' })
}
const hemEditor = lengthControl($('editLength'), activeAppearance)
let editId
// 사진을 읽는 중 편집 대상이 바뀌면 이전 응답을 버린다.
async function adjustLength(item) {
  editId = item.id
  let img = null
  if (item.photo) {
    try {
      const blob = await storage.photo(item.id)
      if (blob) img = await createImageBitmap(blob)
    } catch {}
  }
  if (item.id !== editId) return
  $('hemTitle').textContent = item.name + ' 기장'
  hemEditor.show(item, img)
  show('hemDialog')
}
$('applyLength').onclick = async () => {
  const value = hemEditor.value()
  if (
    await change((s) => {
      const row = s.items.find((o) => o.id === editId)
      if (row) row.hemPct = value
    })
  ) {
    if (fittedLook) for (const row of Object.values(fittedLook)) if (row.id === editId) row.hemPct = value
    $('hemDialog').close()
    render()
    toast('기장을 저장했어요.')
  }
}
$('hemDialog').onclose = () => {
  editId = null
  hemEditor.show(null)
}
const wardrobeTools = setupWardrobeTools({
  readItems: () => data.items,
  change,
  render,
  toast,
  onCategoryChanged(id) {
    if (Object.values(fittedLook || {}).some((row) => row.id === id)) fittedLook = null
    filter = 'all'
  },
})
// 보유 구분과 분류를 먼저 적용해 보이는 수만큼만 그린다.
function closet() {
  const collection = data.items.filter((item) => (item.ownership || 'owned') === ownership)
  $('ownedTab').setAttribute('aria-pressed', String(ownership === 'owned'))
  $('wishlistTab').setAttribute('aria-pressed', String(ownership === 'wishlist'))
  $('itemCount').textContent = collection.length
  $('closetTools').hidden = ownership !== 'owned'
  const count = collection.filter((i) => design(i)).length
  $('sampleCount').textContent = '지그재그 샘플 ' + count + ' / ' + recommendationSamples.length
  $('restoreSamples').hidden = count === recommendationSamples.length
  $('closetFilters').replaceChildren(
    ...Object.entries({ all: '전체', ...categories }).map(([key, label]) => {
      const b = button(label, 'chip', () => {
        filter = key
        visibleItems = 48
        closet()
      })
      b.setAttribute('aria-pressed', String(filter === key))
      return b
    }),
  )
  const items = collection.filter((i) => filter === 'all' || filter === i.cat),
    host = $('items')
  $('moreItems').hidden = items.length <= visibleItems
  host.replaceChildren()
  host.className = items.length ? 'itemgrid' : 'empty'
  if (!items.length) {
    const icon = elem('i')
    icon.dataset.icon = 'hanger'
    host.append(
      icon,
      elem('strong', collection.length ? '이 종류의 옷은 아직 없어요.' : '아직 등록한 옷이 없어요.'),
    )
    icons(host)
    return
  }
  for (const item of items.slice(0, visibleItems)) {
    const card = elem('article', '', 'piece'),
      pic = elem('canvas')
    drawThumb(pic, item)
    const slot=wearSlot(item), worn = outfit[slot]?.id === item.id,
      actions = elem('div', '', 'actions')
    const wear = button(worn ? '벗기' : '입히기', 'chip', async () => {
      fittedLook = null
      if (
        await change((s) => {
          if (worn) {
            delete s.worn[wearSlot(item)]
            s.hiddenSlots = { ...s.hiddenSlots, [wearSlot(item)]: true }
          } else wearItem(s, item)
        })
      ) {
        render()
        toast(item.name + (worn ? ' 벗었어요.' : ' 착용했어요.'))
      }
    })
    wear.setAttribute('aria-pressed', String(worn))
    if (item.sourceUrl) {
      const source = elem('a', '지그재그 상품', 'text-btn')
      source.href = item.sourceUrl
      source.target = '_blank'
      source.rel = 'noopener noreferrer'
      actions.append(source)
    }
    const del = button('삭제', 'chip', async () => {
      if (!confirm('옷장에서 이 아이템을 삭제할까요? 저장했던 날짜의 코디에는 남습니다.')) return
      if (
        await change((s) => {
          s.items = s.items.filter((i) => i.id !== item.id)
          if (s.worn[wearSlot(item)] === item.id) delete s.worn[wearSlot(item)]
        })
      ) {
        if (fittedLook?.[wearSlot(item)]?.id === item.id) fittedLook = null
        render()
      }
    })
    if (item.photo) {
      const details = elem('details'),
        summary = elem('summary', '등록 사진'),
        image = elem('img')
      image.alt = item.name + ' 등록 사진'
      image.loading = 'lazy'
      details.ontoggle = async () => {
        if (!details.open || image.hasAttribute('src')) return
        try {
          const blob = await storage?.photo(item.id)
          if (!blob || !details.isConnected) return
          const url = URL.createObjectURL(blob)
          image.onload = image.onerror = () => URL.revokeObjectURL(url)
          image.src = url
        } catch {
          toast('등록 사진을 불러오지 못했어요.')
        }
      }
      details.append(summary, image)
      card.append(details)
    }
    actions.append(wear)
    if (ownership === 'wishlist')
      actions.append(
        button('내 옷으로 전환', 'chip', async () => {
          if (
            await change((s) => {
              const record = s.items.find((entry) => entry.id === item.id)
              if (record) record.ownership = 'owned'
            })
          ) {
            render()
            toast('내 옷으로 옮겼어요.')
          }
        }),
      )
    if (adjustable(item.cat)) actions.append(button('기장 수정', 'chip', () => adjustLength(item)))
    actions.append(...wardrobeTools(item), del)
    card.append(
      pic,
      elem('small', categories[item.cat] + (item.estimatedPattern?' · 앞뒤 추정 패턴':'') + (item.layerRole==='inner'?' · 이너':'') + (item.hemPct != null ? ' · ' + describe(item.hemPct) : '')),
      elem('h3', item.name),
    )
    if (item.store) card.append(elem('small', purchase(item), 'purchase'))
    card.append(actions)
    host.append(card)
  }
}
// 오늘 입은 옷은 날짜별로 한 건만 저장한다.
async function saveLook() {
  if (!Object.keys(outfit).length) {
    toast('옷을 입힌 후 저장해 주세요.')
    return
  }
  if (showingTomorrow) {
    toast('오늘 코디로 돌아가서 기록해 주세요.')
    return
  }
  const key = today()
  if (data.records[key] && !confirm('오늘 기록을 현재 코디로 바꿀까요?')) return
  if (
    await change(
      (s) =>
        (s.records[key] = {
          savedVersion: CURRENT_VERSION,
          weather:
            weather.source === 'Google Maps'
              ? { place: weather.place, source: '', desc: '', temp: null }
              : { ...weather },
          outfit: structuredClone(outfitSnapshot(outfit)),
          name: data.name,
          state,
        }),
    )
  ) {
    month = key.slice(0, 7)
    selected = key
    diary()
    toast('오늘의 날씨와 코디를 기록했어요.')
  }
}
// 날짜별 옷을 유지하면서 현재 외형으로 다시 그린다.
function diary() {
  const [y, m] = month.split('-').map(Number),
    start = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(),
    count = new Date(Date.UTC(y, m, 0)).getUTCDate()
  $('calendarMonth').textContent = y + '년 ' + m + '월'
  const grid = $('calendar')
  grid.replaceChildren(...[...'일월화수목금토'].map((x) => elem('small', x)))
  for (let n = 0; n < start; n++) grid.append(elem('span'))
  for (let d = 1; d <= count; d++) {
    const key = month + '-' + String(d).padStart(2, '0'),
      b = button(d, data.records[key] ? 'has-record' : '', () => {
        selected = key
        diary()
      })
    b.setAttribute('aria-pressed', String(key === selected))
    b.setAttribute('aria-label', key + (data.records[key] ? ' 기록 있음' : ''))
    grid.append(b)
  }
  const host = $('recordDetail')
  host.replaceChildren(
    elem('p', 'DAILY RECORD', 'kicker'),
    elem('h2', Number(selected.slice(5, 7)) + '월 ' + Number(selected.slice(8)) + '일'),
  )
  const r = data.records[selected]
  if (!r) {
    host.append(elem('p', '저장된 코디가 없어요.', 'empty'))
    return
  }
  const pic = elem('canvas')
  character.draw(pic, r.outfit)
  pic.setAttribute('aria-label', r.name + '의 저장된 코디')
  host.append(
    pic,
    elem(
      'strong',
      r.weather.temp === null
        ? r.weather.place
        : r.weather.place + ' · ' + r.weather.desc + ' ' + Math.round(r.weather.temp) + '°',
    ),
    elem('small', ' · ' + r.weather.source),
    elem(
      'p',
      Object.values(r.outfit)
        .map((i) => i.name)
        .join(' · '),
    ),
    button('기록 삭제', 'text-btn', async () => {
      if (confirm('이 날짜의 코디 기록을 삭제할까요?') && (await change((s) => delete s.records[selected])))
        diary()
    }),
  )
}
function nextMonth(step) {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + step, 1))
  month = d.toISOString().slice(0, 7)
  selected = month + '-01'
  diary()
}
let paletteCategory = 'top'
// 실제 보유 아이템만 빠른 착용 목록에 표시한다.
function renderPalette() {
  const tabs = $('paletteTabs')
  tabs.replaceChildren(
    ...Object.entries(categories).map(([cat, label]) => {
      const tab = button(label, 'chip', () => {
        paletteCategory = cat
        renderPalette()
        tabs.querySelector('[aria-pressed="true"]').focus()
      })
      tab.setAttribute('aria-pressed', String(cat === paletteCategory))
      return tab
    }),
  )
  const owned = ownedItems()
    .filter((i) => i.cat === paletteCategory)
    .slice(0, 24)
  const recommended = ownedItems().find((i) => i.id === outfit[paletteCategory]?.id)
  const items = recommended && !owned.some((i) => i.id === recommended.id) ? [recommended, ...owned] : owned
  const host = $('clothingPalette')
  host.replaceChildren()
  if (!items.length) {
    host.append(elem('p', categories[paletteCategory] + ' 아이템을 등록하면 여기에 표시돼요.', 'hint'))
    return
  }
  for (const item of items) {
    const tile = item.id
      ? button('', 'palette-tile', async () => {
          fittedLook = null
          if (await change((s) => wearItem(s, item))) {
            render()
            toast(item.name + ' 착용했어요.')
          }
        })
      : elem('div', '', 'palette-tile')
    if (item.id) tile.setAttribute('aria-pressed', String(outfit[wearSlot(item)]?.id === item.id))
    const pic = elem('canvas')
    pic.setAttribute('aria-hidden', 'true')
    drawThumb(pic, item)
    tile.append(pic, elem('span', item.name))
    host.append(tile)
  }
}
// 여러 화면의 표시 상태를 함께 갱신한다.
// Local high-resolution V2 tab preview; no AI call, photo upload or persisted copy.
window.pixeldayV2Preview=()=>{if(!hasType2())return null;const c=document.createElement('canvas');drawFaceStudy(c,outfit,activeAppearance());return c.toDataURL('image/png')}
function render() {
  renderHome()
  renderPalette()
  closet()
  renderHairWardrobe()
  diary()
  if (location.hash === '#plans') renderPlanChoices()
  if (planMode === 'saved') renderFavorites()
  if (pageRoute() === 'channel') renderChannel()
}
// 주소에 메뉴를 남겨 새로고침 후에도 같은 화면을 연다.
function route() {
  const id = pageRoute()
  for (const a of document.querySelectorAll('[data-nav]')) {
    const on = a.dataset.nav === id
    $(a.dataset.nav).hidden = !on
    if (on) a.setAttribute('aria-current', 'page')
    else a.removeAttribute('aria-current')
  }
  if (id === 'plans') renderPlanChoices()
  if (id === 'channel') renderChannel()
  window.scrollTo(0, 0)
}
const referenceParts = [...document.querySelectorAll('#referenceParts input')]
$('applyReference').onclick = async () => {
  const reference = Object.fromEntries(referenceParts.map((input) => [input.value, input.checked]))
  if (
    await change(
      (s) =>
        (s.appearance = {
          ...s.appearance,
          reference,
          ...(reference.hair
            ? { hair: { ...s.appearance.hair, shape: 'waist', model: 49, finish: 'straight' } }
            : {}),
        }),
    )
  ) {
    render()
    $('settingsDialog').close()
    toast('참고 사진 코디를 적용했어요.')
  }
}
// 사용자가 지정한 부위만 바꾼다.
function partAppearance(parts) {
  const current = data.appearance || {}
  const reference = { ...current.reference }
  const { person, ...pieces } = parts
  for (const key of Object.keys(parts)) reference[key] = false
  return normalizeV2Appearance({
    ...current,
    reference,
    photoParts: { ...current.photoParts, ...pieces },
    ...(person ? { baseSprite: person.sprite } : {}),
    ...(parts.hair ? { hair: { ...current.hair, ...parts.hair, variant: current.hair?.variant || 'original' } } : {}),
  })
}
let partPreviewRevision = 0
const photoPartsEditor = setupPhotoParts({
  preview: async (canvas, parts) => {
    const revision = ++partPreviewRevision
    await loadItemImages(Object.values(parts))
    if (revision === partPreviewRevision)
      drawScene(canvas, outfit, parts.person ? null : state, partAppearance(parts))
  },
  saveHair: async (hair) => {
    if (!(await change((s) => rememberHair(s, hair)))) return false
    loadItemImages([hair]).then(render)
    toast('머리 스타일 옷장에 저장했어요.')
    return true
  },
  save: async (parts) => {
    if (
      !(await change((s) => {
        s.appearance = partAppearance(parts)
        if (parts.hair) rememberHair(s, parts.hair)
      }))
    )
      return false
    loadItemImages(Object.values(parts)).then(() => render())
    return true
  },
})
function openPhotoParts(mode) {
  $('partsTitle').textContent = mode === 'person' ? '내 캐릭터 바꾸기' : '사진에서 가져오기'
  $('partTypeField').hidden = mode === 'person'
  $('partType').querySelector('option[value=person]').disabled = data.onboardingComplete
  $('partsApply').textContent = mode === 'person' ? '내 캐릭터로 저장' : '선택한 부분 적용'
  $('partType').value = mode
  $('partType').dispatchEvent(new Event('change'))
  $('settingsDialog').close()
  show('partsDialog')
}
$('openParts').onclick = () => openPhotoParts('bag')

// 같은 머리 모양과 색의 중복 저장을 막는다.
function rememberHair(state, hair) {
  if (hair.sprite) {
    if (state.hairLibrary.some((item) => item.sprite === hair.sprite && item.shape === hair.shape)) return
    state.hairLibrary.push({
      ...hair,
      id: crypto.randomUUID(),
      name: hair.name || '머리 스타일 ' + (state.hairLibrary.length + 1),
    })
  } else if (
    !state.hairLibrary.some(
      (item) =>
        !item.sprite &&
        item.model === hair.model &&
        item.ombre === hair.ombre &&
        item.end === hair.end &&
        item.shape === hair.shape &&
        item.color === hair.color &&
        (item.finish || '') === (hair.finish || ''),
    )
  ) {
    state.hairLibrary.push({ ...hair })
  }
}
function renderHairWardrobe() {
  const host = $('hairWardrobe')
  host.replaceChildren()
  if (!data.hairLibrary.length) {
    host.append(elem('p', '추가한 머리 스타일을 여기에서 바꿔 쓸 수 있어요.', 'hint'))
    return
  }
  for (const [index, oldHair] of data.hairLibrary.entries()) {
    const hair=adaptSavedV2Hair(oldHair)
    const card = elem('div', '', 'piece'),
      title = elem('strong', hair.name || hairName[hair.shape] || '머리 스타일')
    const use = button('적용', 'chip', async () => {
      if (
        await change(
          (s) =>
            (s.appearance = {
              ...s.appearance,
              reference: { ...s.appearance.reference, hair: false },
              avatarType:2, hair: { ...hair },
            }),
        )
      ) {
        render()
        toast('머리 스타일을 적용했어요.')
      }
    })
    const swatch = elem('canvas')
    swatch.setAttribute('aria-hidden', 'true')
    drawScene(swatch, outfit, null, { ...activeAppearance(), avatarType:2, hair })
    card.append(swatch, title, use)
    host.append(card)
  }
}
$('importHair').onclick = () => {
  $('partType').querySelector('option[value=person]').disabled = data.onboardingComplete
  $('partsTitle').textContent = '머리 사진 등록'
  $('partTypeField').hidden = false
  $('partsApply').textContent = '선택한 부분 적용'
  $('partType').value = 'hair'
  $('partType').dispatchEvent(new Event('change'))
  show('partsDialog')
}
const hairName = {
  medium: '중단발',
  chest: '가슴 길이',
  waist: '허리 길이',
  straight: '긴 생머리',
  long: '긴 웨이브',
  bob: '단발',
  short: '짧은 머리',
}
function hairChoices() {
  const choice = $('savedHair'),
    finish = $('hairFinish')
  const selected = choice.value
  choice.replaceChildren(
    new Option('현재 머리', ''),
    ...data.hairLibrary.map(
      (hair, i) => new Option(adaptSavedV2Hair(hair).name,String(i)),
    ),
  )
  choice.value = selected
  if (choice.selectedIndex < 0) choice.value = ''
  const hair = choice.value === '' ? activeAppearance().hair : data.hairLibrary[Number(choice.value)]
  finish.closest('label').hidden = hair?.model != null
  const finishes = [
    ['', '기본'],
    ...(!hair?.sprite
      ? [
          ['straight', '생머리'],
          ['wave', '웨이브'],
        ]
      : []),
  ]
  if (hair && !hair.sprite && hair.shape !== 'short')
    finishes.push(['pony', '묶은 머리'], ['bun', '올림머리'])
  finish.replaceChildren(...finishes.map(([value, label]) => new Option(label, value)))
  finish.value = hair?.finish || ''
  finish.disabled = hair?.model != null
  $('applyHair').disabled = !hair
  $('hairStatus').textContent = '저장한 머리 스타일을 적용할 수 있어요.'
}
$('savedHair').onchange = hairChoices
$('applyHair').onclick = async () => {
  if ($('applyHair').disabled) return
  const index = $('savedHair').value
  const hair = index === '' ? activeAppearance().hair : adaptSavedV2Hair(data.hairLibrary[Number(index)])

  if (
    await change((s) => {
      s.appearance = {
        ...s.appearance,
        reference: { ...s.appearance.reference, hair: false },
        avatarType:2, hair: { ...hair, finish: $('hairFinish').value },
      }
    })
  ) {
    render()
    hairChoices()
    toast('머리 설정을 적용했어요.')
  }
}
document.querySelectorAll('.edit-avatar').forEach(
  (button) =>
    (button.onclick = () => {
      $('settingsDialog').close()
      openCharacterSetup()
    }),
)
function settings() {
  character.draw($('profilePreview'), outfit)
  $('savedHair').value = ''
  hairChoices()
  $('wakeTime').value = data.schedule.wake
  $('leaveTime').value = data.schedule.leave
  $('eveningPreview').checked = data.schedule.evening
  $('eveningTime').value = data.schedule.preview
  for (const input of referenceParts) input.checked = Boolean(data.appearance?.reference?.[input.value])
  $('friendInput').value = data.name
  $('noteMode').value = data.note
  $('pointColor').value = data.point
  show('settingsDialog')
}
$('settingsButton').onclick = settings
$('noteButton').onclick = settings
$('saveSettings').onclick = async () => {
  if (!$('wakeTime').reportValidity() || !$('eveningTime').reportValidity()) return
  if (
    await change((s) => {
      s.name = $('friendInput').value.trim() || '나의 픽셀 친구'
      s.note = $('noteMode').value
      s.point = $('pointColor').value
      s.schedule = {
        active: true,
        wake: $('wakeTime').value,
        leave: $('leaveTime').value,
        evening: $('eveningPreview').checked,
        preview: $('eveningTime').value,
      }
    })
  ) {
    render()
    $('settingsDialog').close()
    toast('설정을 저장했어요.')
    checkSchedule()
  }
}
$('weatherButton').onclick = () => {
  $('weatherStatus').textContent = ''
  $('city').value = data.city
  show('weatherDialog')
}
$('city').replaceChildren(...Object.keys(cities).map((c) => new Option(c, c)))
function domesticCity(city) {
  return ['도쿄', '뉴욕', '런던', '파리', '시드니'].includes(city) ? undefined : 'KR'
}
function cancelWeather() {
  request++
  controller?.abort()
}
// 도시가 바뀌면 이전 요청 결과를 버린다.
async function getLive(useGPS) {
  cancelWeather()
  const id = request
  controller = new AbortController()
  const signal = controller.signal
  $('weatherStatus').textContent = useGPS ? '현재 위치를 확인하고 있어요.' : '지역 날씨를 불러오고 있어요.'
  let timeout
  try {
    let place = $('city').value,
      [lat, lon] = cities[place]
    if (useGPS) {
      if (!navigator.geolocation) throw Error('location')
      const p = await new Promise((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false,
          timeout: 9000,
          maximumAge: 300000,
        }),
      )
      place = '현재 위치'
      lat = p.coords.latitude
      lon = p.coords.longitude
    }
    if (id !== request) return
    timeout = setTimeout(() => controller.abort(), 23000)
    const w = await readWeather(lat, lon, place, signal, useGPS ? undefined : domesticCity(place))
    if (id !== request) return
    weather = w
    fittedLook = null
    await change((s) => {
      if (!useGPS) s.city = place
      s.worn = {}
      s.hiddenSlots = {}
    })
    render()
    $('weatherDialog').close()
    toast('날씨에 맞춰 코디를 바꿨어요.')
  } catch (e) {
    if (id === request)
      $('weatherStatus').textContent =
        e?.code === 1
          ? '위치 권한을 거부했어요. 지역을 직접 선택해 주세요.'
          : e?.code === 2 || e?.code === 3 || e.message === 'location'
            ? '현재 위치를 확인할 수 없어요. 지역을 직접 선택해 주세요.'
            : '날씨를 받지 못했어요. 다시 시도하거나 예시 날씨를 선택해 주세요.'
  } finally {
    clearTimeout(timeout)
  }
}
$('weatherDialog').addEventListener('close', cancelWeather)
$('loadCity').onclick = () => getLive(false)
$('useLocation').onclick = () => getLive(true)
$('examples').replaceChildren(
  ...Object.entries(samples).map(([k, v]) =>
    button(v.label, 'chip', async () => {
      cancelWeather()
      weather = example(k)
      fittedLook = null
      await change((s) => {
        s.worn = {}
        s.hiddenSlots = {}
      })
      render()
      $('weatherDialog').close()
    }),
  ),
)
$('widgetButton').onclick = () => show('widgetDialog')
$('widgetDetail').onclick = () => {
  $('widgetDialog').close()
  $('saveLook').focus()
}
$('autoDress').onclick = async () => {
  fittedLook = null
  if (
    await change((s) => {
      s.worn = {}
      s.hiddenSlots = {}
    })
  )
    render()
}
for (const [id, mode] of [
  ['ownedTab', 'owned'],
  ['wishlistTab', 'wishlist'],
]) {
  $(id).onclick = () => {
    ownership = mode
    filter = 'all'
    visibleItems = 48
    closet()
  }
}
$('moreItems').onclick = () => {
  visibleItems += 24
  closet()
}
$('saveLook').onclick = saveLook
$('saveToday').onclick = saveLook
$('prevMonth').onclick = () => nextMonth(-1)
$('nextMonth').onclick = () => nextMonth(1)
$('addItem').onclick = () => {
  $('importTitle').textContent = ownership === 'wishlist' ? '찜한 옷 담기' : '새 옷 담기'
  $('itemCategory').selectedIndex = 0
  $('season').value = 'all'
  show('importDialog')
}
$('openAlbum').onclick = () => $('album').click()
$('openCamera').onclick = () => $('camera').click()
setupImport(async (input) => {
  const items=Array.isArray(input)?input:[input]
  for(const item of items){item.createdVersion=CURRENT_VERSION;item.season=$('season').value;item.ownership=ownership}
  if (!(await change((s) => s.items.unshift(...items)))) return false
  $('importDialog').close()
  // The transaction is already committed. A preview failure must not offer a duplicate save.
  try {
    await loadItemImages(items)
    filter = 'all'
    render()
    toast(items.length+'벌을 '+(ownership==='wishlist'?'찜한 옷에':'내 옷장에')+' 저장했어요.')
  } catch {
    toast('옷은 저장했어요. 미리보기가 보이지 않으면 새로고침해 주세요.')
  }
  return true
}, activeAppearance)
document.querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => b.closest('dialog').close()))
setupBackup({ storage, version: CURRENT_VERSION, normalize: cleanProfile, open: show, restored: () => updates?.postMessage('backup-restored') })
$('clearData').onclick = async () => {
  if (!confirm('이 브라우저에 보관한 PIXEL DAY 옷장, 기록과 설정을 모두 삭제할까요?')) return
  try {
    await storage?.clear()
    localStorage.removeItem(KEY)
    location.reload()
  } catch {
    toast('브라우저 저장소를 지울 수 없어요.')
  }
}
$('restoreSamples').onclick = async () => {
  if (await change((s) => cleanProfile(s, true))) {
    filter = 'all'
    visibleItems = 48
    render()
    toast('지그재그 샘플 ' + recommendationSamples.length + '개를 확인했어요.')
  }
}
if (testing) {
  $('testWardrobe').hidden = false
  $('testRankingStatus').textContent =
    '지그재그 사진 ' + recommendationSamples.length + '개 · 현재 캐릭터 착용 가능'
}
let planMode = 'week',
  planRequest,
  capsuleIds = new Set()
const planModes = { week: 'weekPlan', trip: 'tripPlan', saved: 'savedPlan' }
// 일주일 코디에 쓸 옷을 고른다.
function renderPlanChoices() {
  if (planMode !== 'week') return
  const host = $('capsuleItems')
  host.replaceChildren(
    ...ownedItems().map((item) => {
      const label = elem('label'),
        checkbox = elem('input')
      checkbox.type = 'checkbox'
      checkbox.checked = capsuleIds.has(item.id)
      checkbox.onchange = () => {
        if (checkbox.checked) capsuleIds.add(item.id)
        else capsuleIds.delete(item.id)
      }
      label.append(checkbox, document.createTextNode(' ' + item.name))
      return label
    }),
  )
  if (!host.childElementCount) host.append(elem('p', '내 옷장에 옷을 등록해 주세요.'))
}
// 탭을 바꿀 때 진행 중인 여행 예보 조회를 취소한다.
function setPlanMode(mode) {
  planRequest?.abort()
  planMode = mode
  const trip = mode === 'trip'
  for (const [key, id] of Object.entries(planModes))
    $(id).setAttribute('aria-pressed', String(mode === key))
  $('tripFields').hidden = !trip
  $('planEndField').hidden = !trip
  $('planEnd').required = trip
  $('capsuleField').hidden = trip
  $('planForm').hidden = !trip && mode !== 'week'
  $('favoriteList').hidden = mode !== 'saved'
  $('planResults').replaceChildren()
  $('planStatus').textContent = ''
  $('generatePlan').disabled = false
  renderPlanChoices()
  if (mode === 'saved') renderFavorites()
}
let pendingTryOn
// 캐릭터 설정 전이라면 설정 완료 후 착용을 이어간다.
function fitPreview(look) {
  if (!hasAvatar(activeAppearance())) {
    pendingTryOn = look
    openCharacterSetup()
    return
  }
  fittedLook = structuredClone(outfitSnapshot(look))
  render()
  location.hash = 'today'
  toast('코디를 입혀봤어요.')
}
// 저장 당시 옷과 현재 캐릭터를 함께 그린다.
function renderFavorites() {
  const host = $('favoriteCards')
  host.className = 'plan-rows'
  host.replaceChildren()
  if (!data.favorites.length) {
    host.append(elem('p', '오늘의 코디에서 즐겨찾기에 저장해 보세요.'))
    return
  }
  for (const look of data.favorites) {
    const card = elem('article', '', 'card plan-look'),
      pic = elem('canvas')
    character.draw(pic, look.outfit)
    card.append(pic)
    const pending = Object.values(look.outfit).some(
      (item) =>
        item.ownership === 'wishlist' &&
        !data.items.some((entry) => entry.id === item.id && entry.ownership === 'owned'),
    )
    const name = elem('input')
    name.value = look.name
    name.maxLength = 40
    name.setAttribute('aria-label', '저장한 코디 이름')
    card.append(
      name,
      elem(
        'p',
        Object.values(look.outfit)
          .map((i) => i.name)
          .join(' · '),
      ),
    )
    if (pending) card.append(elem('p', '미구매 아이템 포함', 'hint'))
    card.append(
      button('이름 저장', 'chip', async () => {
        const value = name.value.trim()
        if (!value) return
        if (
          await change((s) => {
            const entry = s.favorites.find((item) => item.id === look.id)
            if (entry) entry.name = value
          })
        ) {
          renderFavorites()
          toast('코디 이름을 저장했어요.')
        }
      }),
      button('다시 입기', 'chip', () => fitPreview(look.outfit)),
      button('삭제', 'chip', async () => {
        if (
          confirm('즐겨찾기에서 이 코디를 삭제할까요?') &&
          (await change((s) => {
            s.favorites = s.favorites.filter((entry) => entry.id !== look.id)
          }))
        )
          renderFavorites()
      }),
    )
    host.append(card)
  }
}
$('roomMemoForm').onsubmit = async (event) => {
  event.preventDefault()
  const value = $('roomMemo').value.trim(),
    date = today()
  if (
    await change((s) => {
      if (value) s.memos[date] = value
      else delete s.memos[date]
    })
  )
    toast('오늘 메모를 저장했어요.')
}
$('favoriteLook').onclick = async () => {
  if (!Object.keys(outfit).length) {
    toast('옷을 입힌 후 저장해 주세요.')
    return
  }
  if (!Object.keys(outfit).length) return
  const look = {
    savedVersion: CURRENT_VERSION,
    id: crypto.randomUUID(),
    name: today() + ' 코디',
    outfit: structuredClone(outfitSnapshot(outfit)),
  }
  if (await change((s) => s.favorites.unshift(look))) toast('즐겨찾기에 저장했어요.')
}
for (const [mode, id] of Object.entries(planModes)) $(id).onclick = () => setPlanMode(mode)
$('tripCity').replaceChildren(...Object.keys(cities).map((city) => new Option(city, city)))
$('planStart').value = $('planEnd').value = today()
$('planForm').onsubmit = async (event) => {
  event.preventDefault()
  const trip = planMode === 'trip',
    start = $('planStart').value
  if (!start) return
  const end = trip
    ? $('planEnd').value
    : new Date(Date.parse(start) + 6 * 86400000).toISOString().slice(0, 10)
  const dates = dateRange(start, end, trip ? 31 : 7)
  const host = $('planResults'),
    message = $('planStatus')
  host.replaceChildren()
  if (!dates.length) {
    message.textContent = '여행 기간을 순서대로 1~31일 사이로 골라 주세요.'
    return
  }
  const items = ownedItems().filter((item) => trip || capsuleIds.has(item.id))
  if (!items.length) {
    message.textContent = trip ? '내 옷을 먼저 등록해 주세요.' : '코디에 사용할 옷을 선택해 주세요.'
    return
  }
  const expected = samples[$('planClimate').value]
  const manual = { feel: expected.feel, rain: expected.rain > 0, source: '선택한 예상 날씨' }
  const city = $('tripCity').value,
    activity = trip ? $('tripActivity').value : 'everyday',
    repeats = $('planRepeats').checked
  if (trip && !items.some((item) => ['top', 'dress', 'set'].includes(item.cat))) {
    message.textContent = '상의와 하의 또는 원피스·투피스를 등록해 주세요.'
    return
  }
  planRequest?.abort()
  const request = new AbortController()
  planRequest = request
  $('generatePlan').disabled = true
  let forecast = new Map()
  if (trip) {
    message.textContent = '여행지 예보를 확인하고 있어요.'
    try {
      forecast = await travelForecast(
        cities[city],
        AbortSignal.any([request.signal, AbortSignal.timeout(6500)]),
      )
    } catch {}
  }
  if (request.signal.aborted) return
  $('generatePlan').disabled = false
  const plans = planOutfits(
    items,
    dates.map((date) => ({ date, activity, ...(forecast.get(date) || manual) })),
    repeats,
  )
  const planned = plans.filter((day) => day.items.length),
    rows = elem('div', '', 'plan-rows')
  message.textContent =
    planned.length === dates.length
      ? plans.length + '일 코디를 만들었어요.'
      : planned.length + '일 코디를 만들었어요. 나머지는 옷을 더 고르거나 반복 착용을 허용해 주세요.'
  if (trip) {
    const packing = [
      ...new Map(planned.flatMap((day) => day.items).map((item) => [item.id, item.name])).values(),
    ]
    if (packing.length) {
      const card = elem('section', '', 'card plan-card')
      card.append(elem('h2', city + ' 짐 목록'), elem('p', packing.join(' · ')))
      host.append(card)
    }
  }
  for (const day of plans) {
    const card = elem('article', '', 'card plan-look')
    card.append(
      elem('h3', day.date),
      elem(
        'p',
        day.source +
          ' · 체감 ' +
          day.feel +
          '°C' +
          (day.rain ? ' · 비' : '') +
          (day.repeated ? ' · 반복 착용' : ''),
        'hint',
      ),
    )
    if (day.items.length) {
      const look = Object.fromEntries(day.items.map((i) => [i.cat, i]))
      const avatar = elem('canvas')
      character.draw(avatar, look)
      card.append(avatar)
      card.append(
        elem('p', day.items.map((i) => i.name).join(' · ')),
        button('입어보기', 'chip', () => fitPreview(look)),
      )
    } else card.append(elem('p', '가능한 조합이 부족해요.'))
    rows.append(card)
  }
  host.append(rows)
}
setPlanMode('week')
window.addEventListener('hashchange', route)
icons()
wordmark($('brand'))
route()

const savedLooks = [...Object.values(data.records), ...data.favorites].filter((look) => look?.outfit)
const startupSprites = [
  ...data.items,
  ...recommendationSamples,
  ...Object.values(activeAppearance().photoParts || {}),
  ...savedLooks.flatMap((look) => Object.values(look.outfit)),
]
await Promise.allSettled(startupSprites.map((item) => loadItemImages([item])))
render()
window.addEventListener('pixelday:d2preview',()=>render())

let scheduleBusy = false,
  lastScheduleAttempt = 0,
  showingTomorrow = false
function localClock(offset = 0) {
  const now = new Date()
  now.setDate(now.getDate() + offset)
  const pad = (n) => String(n).padStart(2, '0')
  return {
    day: now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()),
    time: pad(now.getHours()) + ':' + pad(now.getMinutes()),
  }
}
function scheduleMessage(message) {
  $('scheduleStatus').textContent = message
  $('scheduleStatus').hidden = !message
}
// 같은 옷장으로 예보 변경 전후 조합을 비교한다.
function compareLooks(previous, next) {
  const old = dailyLooks(data.items, previous).look,
    current = dailyLooks(data.items, next).look
  const added = Object.entries(current)
    .filter(([cat, item]) => old[cat]?.name !== item.name)
    .map(([, item]) => item.name)
  if (added.length) return '아침 예보가 바뀌었어요. ' + added.join(', ') + '을 확인해 주세요.'
  const removed = Object.entries(old)
    .filter(([cat]) => !current[cat])
    .map(([, item]) => item.name)
  return removed.length ? '아침 예보에서는 ' + removed.join(', ') + ' 없이 입어도 돼요.' : ''
}
// 기상 시각과 전날 알림을 구분해 중복 조회를 막는다.
async function checkSchedule() {
  $('tomorrowLook').hidden = !data.schedule.evening
  if (
    !data.schedule.active ||
    showingTomorrow ||
    scheduleBusy ||
    document.hidden ||
    Date.now() - lastScheduleAttempt < 15 * 60000
  )
    return
  const now = localClock(),
    city = data.city,
    settings = { ...data.schedule }
  const morning = data.morningLook,
    evening = data.eveningLook
  const departures = settings.leave || settings.wake
  const key = [now.day, city, settings.wake, departures].join('|')
  let kind
  if (
    settings.evening &&
    now.time >= settings.preview &&
    (evening?.day !== localClock(1).day || evening.city !== city)
  )
    kind = 'tomorrow'
  else if (
    now.time >= settings.wake &&
    (!settings.evening || now.time < settings.preview) &&
    morning?.key !== key
  )
    kind = 'today'
  if (!kind) return
  scheduleBusy = true
  lastScheduleAttempt = Date.now()
  try {
    const [lat, lon] = cities[city]
    const next = await readWeather(lat, lon, city, AbortSignal.timeout(23000), domesticCity(city), {
      kind,
      time: departures,
    })
    if (city !== data.city || JSON.stringify(settings) !== JSON.stringify(data.schedule)) return
    if (kind === 'tomorrow') {
      if (next.source !== 'Google Maps')
        await change((s) => (s.eveningLook = { day: localClock(1).day, city, weather: next }))
      scheduleMessage('내일 예상 코디가 준비됐어요.')
    } else {
      const prior = evening?.day === now.day && evening.city === city ? evening.weather : null
      await change(
        (s) => (s.morningLook = next.source === 'Google Maps' ? { key } : { key, weather: next }),
      )
      weather = next
      render()
      scheduleMessage(prior ? compareLooks(prior, next) : '오늘의 코디를 확인했어요.')
    }
  } catch {
    if (kind === 'today' && evening?.day === now.day && evening.city === city) {
      weather = evening.weather
      render()
      scheduleMessage('어젯밤 예보 기준 · 아침 갱신에 실패했어요.')
    } else if (kind === 'today')
      scheduleMessage('아침 날씨를 받지 못했어요. 날씨 설정에서 다시 조회할 수 있어요.')
  } finally {
    scheduleBusy = false
  }
}
$('tomorrowLook').onclick = async () => {
  if (showingTomorrow) {
    showingTomorrow = false
    weather = beforeTomorrow
    $('tomorrowLook').textContent = '내일 코디 미리보기'
    scheduleMessage('')
    render()
    return
  }
  if (scheduleBusy) return
  scheduleBusy = true
  const city = data.city,
    day = localClock(1).day
  try {
    const saved = data.eveningLook
    const forecast =
      saved?.city === city && saved.day === day
        ? saved.weather
        : await readWeather(...cities[city], city, AbortSignal.timeout(23000), domesticCity(city), {
            kind: 'tomorrow',
            time: data.schedule.leave || data.schedule.wake,
          })
    if (forecast.source !== 'Google Maps')
      await change((s) => (s.eveningLook = { day, city, weather: forecast }))
    beforeTomorrow = weather
    weather = forecast
    showingTomorrow = true
    $('tomorrowLook').textContent = '오늘 코디로 돌아가기'
    scheduleMessage('내일 예상 코디 · 출발 전 예보가 달라질 수 있어요.')
    render()
  } catch {
    scheduleMessage('내일 예보를 받지 못했어요. 잠시 후 다시 시도해 주세요.')
  } finally {
    scheduleBusy = false
  }
}
let beforeTomorrow
const restored = data.morningLook
if (
  restored?.weather &&
  restored.key ===
    [localClock().day, data.city, data.schedule.wake, data.schedule.leave || data.schedule.wake].join('|')
) {
  weather = restored.weather
  render()
}
document.addEventListener('visibilitychange', checkSchedule)
setInterval(checkSchedule, 30000)
checkSchedule()

function applyCharacterSettings(current, { hairChanged, ...settings }) {
  if(settings.avatarType===2) return normalizeV2Appearance({...current,...settings,hair:{...current.hair,...settings.hair}})
  const { baseSprite, ...appearance } = current
  return {
    ...appearance,
    ...settings,
    reference: { ...appearance.reference, hair: !hairChanged && Boolean(appearance.reference?.hair) },
    ...(baseSprite ? { previousSprite: baseSprite } : {}),
  }
}
const openCharacterSetup = setupOnboarding({
  read: activeAppearance,
  look: () => outfit,
  preview: (canvas, settings) =>
    drawScene(canvas, outfit, null, applyCharacterSettings(activeAppearance(), settings)),
  save: async (settings) => {
    if (
      !(await change((s) => {
        s.appearance = applyCharacterSettings(s.appearance, settings)
        s.onboardingComplete = true
        if(settings.hair) rememberHair(s, settings.hair)
      }))
    )
      return false
    $('changeHomeAvatar').textContent = '내 캐릭터 바꾸기'
    const waitingLook = pendingTryOn
    pendingTryOn = null
    if (waitingLook) fitPreview(waitingLook)
    else render()
    toast('모든 코디에 내 캐릭터를 적용했어요.')
    return true
  },
  storeHair: async (hair) => {
    if (!(await change((s) => rememberHair(s, hair)))) return false
    render()
    toast('머리 스타일을 옷장에 추가했어요.')
    return true
  },
})
$('addHair').onclick = () => openCharacterSetup(true)
$('characterSetup').addEventListener('close', () => {
  pendingTryOn = null
})
if (location.hash === '#wardrobe/cleanup') history.replaceState(null, '', '#wardrobe')
else if (pageRoute() !== 'channel' && !hasAvatar(activeAppearance()) && !data.onboardingComplete)
  $('changeHomeAvatar').textContent = '내 캐릭터 만들기'

if (updates)
  updates.onmessage = async (event) => {
    if (event.data === 'backup-restored') return location.reload()
    if (!storage) return
    const profile = await storage.readProfile()
    if (!profile) return
    data.appearance = profile.appearance || {}
    data.hairLibrary = profile.hairLibrary || []
    data.onboardingComplete = profile.onboardingComplete
    data.room = profile.room
    character.refresh()
    render()
    if ($('settingsDialog').open) hairChoices()
  }
