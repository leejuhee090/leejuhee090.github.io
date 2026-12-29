import { surface } from './art.js?v=46-layered'
import { itemFromMask, selectMask } from './wardrobe.js?v=photo38'

export function setupPhotoParts({ preview, save, saveHair }) {
  const byId = (id) => document.getElementById(id)
  const dialog = byId('partsDialog'),
    photo = byId('partsPhoto'),
    file = byId('partsFile')
  const part = byId('partType'),
    status = byId('partsStatus'),
    apply = byId('partsApply')
  let raw,
    pending = {},
    revision = 0,
    ready = false,
    personPhoto,
    redrawRequest
  const redraw = byId('redrawAvatar')
  let redrawAvailable = false
  if (['127.0.0.1', 'localhost'].includes(location.hostname)) {
    fetch('/api/avatar/status')
      .then((r) => r.json())
      .then((r) => {
        redrawAvailable = r.available === true
        updateRedraw()
      })
      .catch(() => {})
  }
  function updateRedraw() {
    redraw.hidden = !redrawAvailable || !personPhoto || part.value !== 'person'
    redraw.disabled = Boolean(redrawRequest)
  }
  function cancelRedraw() {
    redrawRequest?.abort()
    redrawRequest = null
    personPhoto = null
    updateRedraw()
  }
  function removeGeneratedBackdrop(image) {
    const c = surface(image.width, image.height),
      ctx = c.getContext('2d')
    ctx.drawImage(image, 0, 0)
    const pixels = ctx.getImageData(0, 0, c.width, c.height),
      { data } = pixels
    const visited = new Uint8Array(c.width * c.height),
      queue = new Int32Array(visited.length)
    let head = 0,
      tail = 0
    function visit(i) {
      if (visited[i]) return
      const j = i * 4
      if (
        data[j + 3] > 10 &&
        (data[j] < 120 || data[j + 2] < 120 || Math.min(data[j], data[j + 2]) - data[j + 1] < 60)
      )
        return
      visited[i] = 1
      queue[tail++] = i
      data[j + 3] = 0
    }
    for (let x = 0; x < c.width; x++) {
      visit(x)
      visit((c.height - 1) * c.width + x)
    }
    for (let y = 0; y < c.height; y++) {
      visit(y * c.width)
      visit(y * c.width + c.width - 1)
    }
    while (head < tail) {
      const i = queue[head++],
        x = i % c.width
      if (x > 0) visit(i - 1)
      if (x < c.width - 1) visit(i + 1)
      if (i >= c.width) visit(i - c.width)
      if (i + c.width < visited.length) visit(i + c.width)
    }
    if (tail < visited.length * 0.15 || tail > visited.length * 0.98) throw Error('background')
    ctx.putImageData(pixels, 0, 0)
    let left = c.width,
      top = c.height,
      right = -1,
      bottom = -1
    for (let i = 0; i < visited.length; i++)
      if (data[i * 4 + 3] > 128) {
        const x = i % c.width,
          y = Math.floor(i / c.width)
        left = Math.min(left, x)
        right = Math.max(right, x)
        top = Math.min(top, y)
        bottom = Math.max(bottom, y)
      }
    if (right < left || bottom < top) throw Error('empty')
    const sprite = surface(right - left + 3, bottom - top + 3)
    sprite
      .getContext('2d')
      .drawImage(c, left, top, right - left + 1, bottom - top + 1, 1, 1, right - left + 1, bottom - top + 1)
    return sprite.toDataURL('image/png')
  }
  redraw.onclick = async () => {
    if (!personPhoto || redrawRequest) return
    const controller = new AbortController()
    redrawRequest = controller
    updateRedraw()
    apply.disabled = true
    status.textContent = 'CPU에서 픽셀 일러스트를 그리고 있어요. 완료될 때까지 이 창을 열어 주세요.'
    try {
      const response = await fetch('/api/avatar', {
        method: 'POST',
        headers: { 'Content-Type': 'image/png' },
        body: personPhoto,
        signal: controller.signal,
      })
      if (!response.ok) throw Error('request')
      const url = URL.createObjectURL(await response.blob())
      try {
        const image = new Image()
        image.src = url
        await image.decode()
        if (controller.signal.aborted) return
        pending = { ...pending, person: { sprite: removeGeneratedBackdrop(image) } }
        await refresh()
        status.textContent = '다시 그린 결과를 확인하고 적용해 주세요.'
      } finally {
        URL.revokeObjectURL(url)
      }
    } catch {
      if (!controller.signal.aborted) {
        status.textContent = '그리기 또는 배경 제거에 실패했어요. 기존 미리보기를 유지했어요.'
        apply.disabled = !Object.keys(pending).length
      }
    } finally {
      if (redrawRequest === controller) {
        redrawRequest = null
        updateRedraw()
      }
    }
  }
  const labels = { person: '캐릭터', bag: '가방', coffee: '커피', hair: '머리' }
  function refresh() {
    byId('partsSummary').textContent = Object.keys(pending)
      .map((k) => labels[k])
      .join(', ')
    apply.disabled = !Object.keys(pending).length
    byId('storeHair').disabled = !pending.hair
    return preview(byId('partsPreview'), pending)
  }
  function cropPerson(image, mask) {
    const { width, height, data } = image
    if (!mask) return null
    let left = width,
      top = height,
      right = -1,
      bottom = -1
    const cutout = surface(width, height),
      ctx = cutout.getContext('2d')
    const isolated = ctx.createImageData(width, height)
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++) {
        const i = y * width + x,
          j = i * 4
        if (!mask[i] || data[j + 3] < 128) continue
        left = Math.min(left, x)
        right = Math.max(right, x)
        top = Math.min(top, y)
        bottom = Math.max(bottom, y)
        isolated.data.set(data.subarray(j, j + 4), j)
      }
    if (right - left < 8 || bottom - top < 12) return null
    ctx.putImageData(isolated, 0, 0)
    const widthInPhoto = right - left + 1,
      heightInPhoto = bottom - top + 1
    const cropped = surface(widthInPhoto, heightInPhoto)
    cropped
      .getContext('2d')
      .drawImage(cutout, left, top, widthInPhoto, heightInPhoto, 0, 0, widthInPhoto, heightInPhoto)
    return cropped
  }
  function guide() {
    status.textContent =
      part.value === 'person'
        ? redrawAvailable
          ? '사진에서 본인의 몸통을 눌러 주세요. 선택한 인물만 다시 그려요.'
          : '전신 다시 그리기는 모델이 연결된 로컬 CPU 앱에서 사용할 수 있어요.'
        : part.value === 'hair'
          ? '머리 자동 분리를 눌러 주세요.'
          : '사진에서 ' + labels[part.value] + ' 안쪽을 눌러 주세요.'
  }
  async function extract(key, x, y) {
    if (!ready) return
    if (key === 'person') {
      if (!redrawAvailable) {
        status.textContent = '전신 다시 그리기는 모델이 연결된 로컬 CPU 앱에서 사용할 수 있어요.'
        return
      }
      cancelRedraw()
      delete pending.person
      refresh()
    }
    const token = ++revision
    status.textContent = labels[key] + ' 영역을 분리하는 중입니다.'
    try {
      const mask = await selectMask(raw, x, y, key === 'hair')
      if (token !== revision) return
      const image = raw.getContext('2d').getImageData(0, 0, raw.width, raw.height)
      const item = key === 'person' ? cropPerson(image, mask) : mask && itemFromMask(image, mask)
      if (!item) {
        status.textContent = '대상을 찾지 못했습니다. 선명한 사진이나 다른 지점을 사용해 주세요.'
        return
      }
      if (key === 'person') {
        const cropped = await new Promise((resolve) => item.toBlob(resolve, 'image/png'))
        if (token !== revision) return
        personPhoto = cropped
        updateRedraw()
        status.textContent = '사람을 분리했어요. 다시 그리기를 눌러 픽셀 캐릭터를 만들어 주세요.'
        return
      }
      pending = {
        ...pending,
        [key]:
          key === 'hair'
            ? { color: item.color, shape: byId('partsHairShape').value, sprite: item.sprite }
            : { color: item.color, sprite: item.sprite },
      }
      await refresh()
      if (token === revision)
        status.textContent = labels[key] + '을 미리보기에 추가했습니다. 다른 부분을 선택할 수 있습니다.'
    } catch {
      if (token === revision) status.textContent = '사진을 분리하지 못했습니다. 다시 시도해 주세요.'
    }
  }
  async function openFile(selected) {
    if (!selected) return
    const token = ++revision
    cancelRedraw()
    ready = false
    pending = {}
    byId('partsWork').hidden = true
    file.value = ''
    refresh()
    const url = URL.createObjectURL(selected)
    try {
      const img = new Image()
      img.src = url
      await img.decode()
      if (token !== revision) return
      const scale = Math.min(1, 720 / Math.max(img.width, img.height))
      raw = surface(Math.max(1, Math.round(img.width * scale)), Math.max(1, Math.round(img.height * scale)))
      raw.getContext('2d').drawImage(img, 0, 0, raw.width, raw.height)
      photo.width = raw.width
      photo.height = raw.height
      photo.getContext('2d').drawImage(raw, 0, 0)
      ready = true
      byId('partsWork').hidden = false
      guide()
    } catch {
      if (token === revision) status.textContent = '사진을 열지 못했습니다.'
    } finally {
      URL.revokeObjectURL(url)
    }
  }
  file.onchange = () => openFile(file.files[0])
  part.onchange = () => {
    revision++
    if (redrawRequest) cancelRedraw()
    updateRedraw()
    byId('partsHairControls').hidden = part.value !== 'hair'
    guide()
  }
  photo.onclick = (e) => {
    if (!ready || part.value === 'hair') return
    const rect = photo.getBoundingClientRect()
    const x = Math.max(
      0,
      Math.min(raw.width - 1, Math.floor(((e.clientX - rect.left) * raw.width) / rect.width)),
    )
    const y = Math.max(
      0,
      Math.min(raw.height - 1, Math.floor(((e.clientY - rect.top) * raw.height) / rect.height)),
    )
    extract(part.value, x, y)
  }
  let cursor = [0.5, 0.5]
  photo.onkeydown = (e) => {
    if (!ready || part.value === 'hair') return
    const moves = {
      ArrowLeft: [-0.04, 0],
      ArrowRight: [0.04, 0],
      ArrowUp: [0, -0.04],
      ArrowDown: [0, 0.04],
    }
    if (moves[e.key]) {
      e.preventDefault()
      cursor = cursor.map((v, i) => Math.max(0, Math.min(0.99, v + moves[e.key][i])))
      const ctx = photo.getContext('2d')
      ctx.drawImage(raw, 0, 0)
      ctx.strokeStyle = '#ffcb31'
      ctx.lineWidth = 3
      ctx.strokeRect(cursor[0] * raw.width - 5, cursor[1] * raw.height - 5, 10, 10)
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      extract(part.value, Math.floor(raw.width * cursor[0]), Math.floor(raw.height * cursor[1]))
    }
  }
  byId('extractHair').onclick = () => extract('hair', 0, 0)
  byId('partsHairShape').onchange = (e) => {
    if (pending.hair) {
      pending.hair.shape = e.target.value
      refresh()
    }
  }
  byId('clearParts').onclick = () => {
    revision++
    cancelRedraw()
    pending = {}
    refresh()
    guide()
  }
  byId('storeHair').onclick = async () => {
    if (pending.hair && (await saveHair({ ...pending.hair, name: byId('partsHairName').value.trim() })))
      dialog.close()
  }
  apply.onclick = async () => {
    if (
      await save(
        pending.hair
          ? { ...pending, hair: { ...pending.hair, name: byId('partsHairName').value.trim() } }
          : pending,
      )
    )
      dialog.close()
  }
  dialog.addEventListener('close', () => {
    revision++
    cancelRedraw()
    ready = false
    raw = null
    pending = {}
    photo.width = 1
    photo.height = 1
    file.value = ''
    byId('partsHairName').value = ''
    byId('storeHair').disabled = true
    apply.disabled = true
    status.textContent = ''
    byId('partsWork').hidden = true
  })
  return { openFile }
}
