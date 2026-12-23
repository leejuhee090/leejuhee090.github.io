const outdoor = { outdoor: 1, active: -1, everyday: 0 }
const compare = (a, b) => a.id.localeCompare(b.id)

// 날씨 적합도와 반복 횟수로 조합 순위를 매긴다.
export function planOutfits(items, days, allowRepeats) {
  const groups = new Map()
  for (const item of items) {
    if (!groups.has(item.cat)) groups.set(item.cat, [])
    groups.get(item.cat).push(item)
  }
  const uses = new Map()
  const used = new Set()

  return days.map((day) => {
    const target = (day.feel < 8 ? 3 : day.feel < 18 ? 2 : day.feel < 26 ? 1 : 0) + outdoor[day.activity]
    const season = day.feel < 8 ? 'cold' : day.feel >= 26 ? 'hot' : 'mild'
    const cost = (item) =>
      (item.season === (day.rain ? 'rain' : season) ? -2 : item.season === 'all' || !item.season ? 0 : 3) +
      (uses.get(item.id) || 0)
    const choices = (cat) =>
      [...(groups.get(cat) || [])].sort((a, b) => cost(a) - cost(b) || compare(a, b)).slice(0, 7)
    const bottom = [...choices('bottom'), ...choices('skirt')]
    const bases = [...choices('dress'), ...choices('set')].map((item) => [item])
    for (const top of choices('top')) for (const lower of bottom) bases.push([top, lower])
    const layers = [null, ...choices('outer')]
    const shoes = choices('shoes')[0]
    const accessory = day.rain
      ? choices('accessory').find((item) => item.season === 'rain' || item.style === 'umbrella')
      : null

    let best
    for (const base of bases)
      for (const layer of layers) {
        const pieces = layer ? [...base, layer] : base
        const signature = JSON.stringify(pieces.map((item) => item.id))
        const repeated = used.has(signature)
        if (repeated && !allowRepeats) continue
        const warmth =
          (layer ? 2 : 0) +
          base.reduce(
            (sum, item) => sum + (item.season === 'cold' ? 2 : item.season === 'hot' ? 0 : 0.5),
            0,
          )
        const score =
          Math.abs(Math.max(0, target) - warmth) * 4 +
          pieces.reduce((sum, item) => sum + cost(item), 0) +
          (repeated ? 30 : 0)
        if (!best || best.score > score) best = { pieces, signature, score, repeated }
      }
    if (!best) return { ...day, items: [] }
    used.add(best.signature)
    for (const item of best.pieces) uses.set(item.id, (uses.get(item.id) || 0) + 1)
    return { ...day, repeated: best.repeated, items: [...best.pieces, shoes, accessory].filter(Boolean) }
  })
}

// 시간대 차이로 날짜가 밀리지 않도록 UTC를 사용한다.
export function dateRange(start, end, maxDays) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end)) return []
  const begin = Date.parse(start),
    last = Date.parse(end),
    span = (last - begin) / 86400000 + 1
  if (!Number.isInteger(span) || span < 1 || span > maxDays) return []
  return Array.from({ length: span }, (_, i) => new Date(begin + i * 86400000).toISOString().slice(0, 10))
}

// 여행지 예보를 날짜별 체감온도와 강수 여부로 변환한다.
export async function travelForecast(coordinates, signal) {
  const [latitude, longitude] = coordinates
  const query = new URLSearchParams({
    latitude,
    longitude,
    timezone: 'auto',
    forecast_days: 7,
    daily: 'apparent_temperature_max,apparent_temperature_min,precipitation_probability_max',
  })
  const response = await fetch('https://api.open-meteo.com/v1/forecast?' + query, { signal })
  if (!response.ok) throw new Error('Forecast unavailable')
  const { daily } = await response.json()
  return new Map(
    daily.time.flatMap((date, i) => {
      const high = daily.apparent_temperature_max[i],
        low = daily.apparent_temperature_min[i]
      if (![high, low].every(Number.isFinite)) return []
      return [
        [
          date,
          {
            feel: Math.round((high + low) / 2),
            rain: daily.precipitation_probability_max[i] >= 60,
            source: 'Open-Meteo 예보',
          },
        ],
      ]
    }),
  )
}
