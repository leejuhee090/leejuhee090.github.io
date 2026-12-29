import {setupGarmentTags} from './garment-tags.js?v=54'
// 사진의 픽셀 크기나 신체 치수는 실측으로 변환하지 않는다.
// 동일 의류 종류, 동일 측정 기준의 수동 입력(cm)만 비교한다.
import { categories, isUpload, wearSlot } from './catalog.js?v=54-layers'
const schema = {
  top: ['shoulder', 'chest', 'length', 'sleeve'],
  outer: ['shoulder', 'chest', 'length', 'sleeve'],
  bottom: ['waist', 'hip', 'rise', 'inseam', 'length'],
  skirt: ['waist', 'hip', 'length'],
  dress: ['shoulder', 'chest', 'waist', 'hip', 'length', 'sleeve'],
}
export const measureLabels = {
  shoulder: '어깨 너비', chest: '가슴 단면', waist: '허리 단면',
  hip: '엉덩이 단면', length: '총장', sleeve: '소매 길이',
  rise: '밑위 길이', inseam: '안쪽 다리 길이',
}
const sources = { tape: '직접 줄자로 잼', chart: '판매처 의류 실측표', other: '출처 확인 안 됨' }
export const measureFields = (cat) => Object.hasOwn(schema, cat) ? schema[cat] : []
export function supportsMeasurement(item) {
  return isUpload(item) && measureFields(item.cat).length > 0
}
const numberCm = (value) => typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= 300
export function measurementFor(item) {
  const record = item?.measurements
  if (!record || record.schema !== 1 || record.category !== item.cat) return null
  if (!['flat', 'unverified'].includes(record.basis) || !Object.hasOwn(sources, record.source)) return null
  if (record.unit !== 'cm') return null
  return {
    schema: 1, category: item.cat, basis: record.basis, unit: 'cm', source: record.source,
    values: Object.fromEntries(measureFields(item.cat)
      .filter((key) => numberCm(record.values?.[key])).map((key) => [key, record.values[key]])),
  }
}
export function comparison(candidate, reference) {
  if (!supportsMeasurement(candidate) || !supportsMeasurement(reference) ||
      candidate.cat !== reference.cat || candidate.id === reference.id ||
      reference.ownership === 'wishlist') return { status: 'category', rows: [] }
  const a = measurementFor(candidate), b = measurementFor(reference)
  if (!a || !b) return { status: 'missing', rows: [] }
  if (a.basis !== 'flat' || b.basis !== 'flat') return { status: 'basis', rows: [] }
  const rows = measureFields(candidate.cat).map((key) => {
    const wanted = a.values[key], owned = b.values[key]
    return { key, wanted, owned, difference: wanted == null || owned == null ? null :
      Math.round((wanted - owned) * 10) / 10 }
  })
  return { status: rows.some((row) => row.difference != null) ? 'ready' : 'missing', rows }
}
export function changeCategory(state, id, cat) {
  if (!Object.hasOwn(categories, cat)) throw Error('Invalid category')
  const row = state.items.find((item) => item.id === id)
  if (!isUpload(row)) throw Error('Only an uploaded garment can change category')
  if (row.cat === cat) return
  const previous = row.cat
  // 착용 중이던 옷은 이전 부위에서 해제. 기록된 코디의 당시 착장은 수정하지 않는다.
  const slot=wearSlot(row);if (state.worn?.[slot] === id) delete state.worn[slot];delete row.layerRole;delete row.layerMode;delete row.scarfAttachment;delete row.scarfColor;delete row.materialOpacity;delete row.blouseOpacity;delete row.scarfOpacity;if(row.colorSamples){delete row.colorSamples.scarf}
  row.cat = cat
  delete row.garmentRecipe
  delete row.hemPct
  delete row.backHemExtra
  if(cat!=='bottom'){delete row.rearStyle;delete row.denimHint}
  if (!['top', 'outer', 'dress'].includes(cat)) delete row.sleeve
  else if (!row.sleeve) row.sleeve = 'long'
  // 기존 실측값은 이전 측정 종류로 그대로 보존하며 새 종류에는 적용하지 않는다.
}

function el(tag, text = '', cls = '') {
  const node = document.createElement(tag)
  node.textContent = text
  if (cls) node.className = cls
  return node
}
function btn(text, cls, action) {
  const node = el('button', text, cls)
  node.type = 'button'
  node.onclick = action
  return node
}
function field(label, control) {
  const node = el('label', label, 'field')
  node.append(control)
  return node
}
function select(options, id) {
  const node = el('select')
  node.id = id
  for (const [value, label] of Object.entries(options)) node.add(new Option(label, value))
  return node
}
function dialog(id) {
  const node = el('dialog')
  const title = el('h2')
  title.id = id + 'Title'
  node.id = id
  node.className = 'measureDialog'
  node.setAttribute('aria-labelledby', title.id)
  node.append(el('div', '', 'dialog-head'), el('div', '', 'measureBody'))
  const close = btn('×', '', () => node.close())
  close.setAttribute('aria-label', '닫기')
  node.firstChild.append(title, close)
  document.body.append(node)
  return { node, title, body: node.lastChild }
}
const fmt = (v) => v == null ? '미입력' : String(v)
function diffText(row) {
  if (row.difference == null) return '비교할 수 없음'
  if (row.difference === 0) return '동일'
  const size = Math.abs(row.difference)
  return (row.difference > 0 ? '+' : '−') + size + ' cm'
}

export function setupWardrobeTools({ readItems, change, render, toast, onCategoryChanged }) {
  const link = el('link')
  link.rel = 'stylesheet'
  link.href = new URL('./measurements.css', import.meta.url)
  document.head.append(link)
  const editor = dialog('measureDialog')
  const compare = dialog('measureCompareDialog')
  const category = dialog('categoryEditDialog')
  const find = (id) => readItems().find((i) => i.id === id)
  async function edit(id) {
    const item = find(id)
    if (!supportsMeasurement(item)) return
    editor.title.textContent = '실측 입력 · ' + item.name
    const saved = measurementFor(item), basis = select({ flat: '의류를 펼친 실측 (단면)', unverified: '다른 기준 또는 확인 안 됨' }, 'measureBasis')
    const source = select(sources, 'measureSource')
    basis.value = saved?.basis || 'flat'
    source.value = saved?.source || (item.ownership === 'wishlist' ? 'chart' : 'tape')
    const help = el('p', '옷을 평평하게 펼쳐 같은 지점끼리 비교해요. 가슴·허리·엉덩이는 단면, 길이는 cm로 입력하세요. 둘레·신체 치수는 환산하지 않아요. 캐릭터 기장 비율과도 별개예요. 모르는 값은 비워 두세요.', 'hint')
    const warning = el('p', item.measurements && !saved ? '이전 종류의 실측 기록은 새 종류에 적용하지 않아요. 다시 입력해 주세요.' : '', 'hint')
    const form = el('form'), grid = el('div', '', 'measureGrid'), inputs = {}
    for (const key of measureFields(item.cat)) {
      const input = el('input')
      input.id = 'measure-' + key
      input.type = 'number'
      input.inputMode = 'decimal'
      input.min = '0.1'; input.max = '300'; input.step = '0.1'
      input.placeholder = '미입력'
      input.value = saved?.values[key] ?? ''
      inputs[key] = input
      grid.append(field(measureLabels[key] + ' (cm)', input))
    }
    const incompatible = el('p', '단면 실측인지 확인되지 않으면 숫자 비교를 하지 않아요. 기존 입력은 보존하되 비교에 사용하지 않습니다.', 'hint')
    const updateMode = () => {
      grid.hidden = basis.value !== 'flat'
      incompatible.hidden = basis.value === 'flat'
      for (const input of Object.values(inputs)) input.disabled = grid.hidden
    }
    basis.onchange = updateMode
    updateMode()
    const save = el('button', '실측 저장', 'primary')
    save.type = 'submit'
    const actions = el('div', '', 'actions')
    actions.append(save, btn('취소', 'button', () => editor.node.close()))
    form.append(field('측정 방식', basis), field('측정 출처', source), grid, incompatible, actions)
    form.onsubmit = async (e) => {
      e.preventDefault()
      if (save.disabled || !form.reportValidity()) return
      const values = Object.fromEntries(Object.entries(inputs)
        .filter(([, input]) => input.value !== '' && numberCm(input.valueAsNumber))
        .map(([key, input]) => [key, input.valueAsNumber]))
      save.disabled = true
      if (await change((state) => {
        const row = state.items.find((i) => i.id === id)
        if (!supportsMeasurement(row) || row.cat !== item.cat) throw Error('Garment changed')
        row.measurements = { schema: 1, category: item.cat, basis: basis.value, unit: 'cm', source: source.value, values }
      })) {
        editor.node.close(); render(); toast('실측을 옷에 저장했어요.')
      } else save.disabled = false
    }
    editor.body.replaceChildren(help, warning, form)
    editor.node.showModal()
  }
  function showCompare(id) {
    const item = find(id)
    if (!supportsMeasurement(item)) return
    compare.title.textContent = '내 옷과 실측 비교'
    const eligible = readItems().filter((row) => supportsMeasurement(row) && row.cat === item.cat &&
      row.id !== id && row.ownership !== 'wishlist')
    const compareSelect = select({ '': '기준이 될 내 옷 선택' }, 'measureReference')
    for (const ref of eligible) {
      const known = measurementFor(ref)
      compareSelect.add(new Option(ref.name + (!known ? ' (실측 미입력)' : ''), ref.id))
    }
    const panel = el('section', '', 'measureResults')
    panel.setAttribute('aria-live', 'polite')
    function showRows() {
      const fresh = find(id), ref = find(compareSelect.value)
      if (!ref) {
        panel.replaceChildren(el('p', eligible.length ? '비슷한 종류·핏의 내 옷을 선택하세요.' :
          '비교할 같은 종류의 내 옷이 없어요. 내 옷장에 사진과 실측을 먼저 등록해 주세요.', 'hint'))
        return
      }
      const r = comparison(fresh, ref), a = measurementFor(fresh), b = measurementFor(ref)
      const caption = el('p', '기준: ' + (b ? sources[b.source] : '미입력') + ' / 비교: ' + (a ? sources[a.source] : '미입력'), 'hint')
      const table = el('table', '', 'measureTable')
      const header = el('tr')
      for (const title of ['부위 (cm)', '내 옷', '비교 옷', '차이']) {
        const h = el('th', title); h.scope = 'col'; header.append(h)
      }
      const thead = el('thead'); thead.append(header)
      const tbody = el('tbody')
      table.append(thead, tbody)
      for (const row of r.rows) {
        const tr = el('tr'), th = el('th', measureLabels[row.key]); th.scope = 'row'
        tr.append(th, el('td', fmt(row.owned)), el('td', fmt(row.wanted)), el('td', diffText(row)))
        tbody.append(tr)
      }
      const note = r.status === 'basis' ? '두 옷 모두 단면 실측임을 확인해야 비교할 수 있어요.' :
        r.status === 'category' ? '같은 종류의 보유 옷만 비교할 수 있어요.' :
        r.status === 'missing' ? '두 옷에 공통으로 입력된 실측 값이 없어요.' :
        '차이 = 비교 옷 − 내 옷. +는 더 넓거나 긴 값, −는 더 좁거나 짧은 값이에요.'
      panel.replaceChildren(caption, ...(r.rows.length ? [table] : []), el('p', note, 'hint'))
    }
    compareSelect.onchange = showRows
    compare.body.replaceChildren(
      el('p', '비교 옷 · ' + item.name, 'measureSubtitle'),
      el('p', '의류 자체의 수치 차이예요. 같은 종류·핏과 측정 지점을 선택해 주세요. 원단의 신축성과 형상에 따라 착용감이 다르며 맞는 사이즈라는 보장은 아니에요.', 'hint'),
      field('기준이 될 내 옷', compareSelect),
      panel,
      btn('닫기', 'button', () => compare.node.close()),
    )
    showRows()
    compare.node.showModal()
  }
  function editCategory(id) {
    const item = find(id)
    if (!isUpload(item)) return
    category.title.textContent = '종류 수정 · ' + item.name
    const choice = select(categories, 'editCategory')
    const root=el('div','','garment-tags')
    const status = el('p', '', 'hint')
    status.setAttribute('role', 'status')
    const actions = el('div', '', 'actions')
    let tags
    const save = btn('종류 저장', 'primary', async () => {
      const recipe=tags.read()
      if (save.disabled||!recipe) return
      const next=recipe.category
      save.disabled = true
      if (await change((s) => {
        changeCategory(s,id,next)
        const row=s.items.find(i=>i.id===id)
        row.garmentRecipe=recipe
        if(next==='bottom') {
          if(recipe.kind==='denim')row.rearStyle='denim'
          else if(['slacks','cotton'].includes(recipe.kind))row.rearStyle='plain'
          else delete row.rearStyle
        }
        if(recipe.puffer)row.sleeve=recipe.puffer.shape==='vest'?'none':'long'
      })) {
        category.node.close(); onCategoryChanged?.(id); render(); toast('종류와 특징을 수정했어요.')
      } else save.disabled = false
    })
    actions.append(save, btn('취소', 'button', () => category.node.close()))
    tags=setupGarmentTags({root,select:choice,categories,initial:item.garmentRecipe||{category:item.cat},onChange:(recipe,state)=>{
      save.disabled=!recipe
      status.textContent=state.category===item.cat?'':'사진과 ID는 유지해요. 이전 착용 선택은 해제되며 이전 종류의 기장·실측을 새 종류에 적용하지 않아요.'
    }})
    save.disabled=!tags.read()
    category.body.replaceChildren(el('p', '잘못 고른 종류와 특징을 수정할 수 있어요. 과거에 저장한 코디는 변경되지 않아요.', 'hint'),root,choice,status,actions)
    category.node.showModal()
  }
  return (item) => {
    if (!isUpload(item)) return []
    const buttons = [btn('종류 수정', 'chip', () => editCategory(item.id))]
    if (supportsMeasurement(item)) {
      buttons.push(btn('실측 입력', 'chip', () => edit(item.id)))
      if (item.ownership === 'wishlist') buttons.push(btn('실측 비교', 'chip', () => showCompare(item.id)))
    }
    return buttons
  }
}
