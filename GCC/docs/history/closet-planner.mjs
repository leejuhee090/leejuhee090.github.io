// Proof of concept for a user-selected capsule, independent of AI services.
const basePairs = (items) => {
  const tops = items.filter(item => item.category === 'top');
  const bottoms = items.filter(item => ['pants', 'skirt'].includes(item.category));
  const dresses = items.filter(item => item.category === 'dress');
  return [...tops.flatMap(top => bottoms.map(bottom => [top, bottom])), ...dresses.map(dress => [dress])];
};

function score(items, weather, uses) {
  const target = weather.feelsLike < 8 ? 5 : weather.feelsLike < 18 ? 3 : 1;
  const warmth = items.reduce((sum, item) => sum + item.warmth, 0);
  const rainPenalty = weather.rain && !items.some(item => item.rainReady) ? 2 : 0;
  const repeats = items.filter(item => item.category !== 'shoes')
    .reduce((sum, item) => sum + (uses.get(item.id) ?? 0), 0);
  return Math.abs(warmth - target) * 3 + rainPenalty + repeats;
}

export function planCapsule(selectedItems, days) {
  const items = [...new Map(selectedItems.map(item => [item.id, item])).values()];
  const outer = items.filter(item => item.category === 'outer');
  const shoes = items.filter(item => item.category === 'shoes');
  const combinations = basePairs(items).flatMap(base =>
    [null, ...outer].flatMap(layer =>
      (shoes.length ? shoes : [null]).map(shoe => [...base, layer, shoe].filter(Boolean))
    )
  );
  const remaining = new Map(combinations.map(parts => [
    JSON.stringify(parts.filter(item => item.category !== 'shoes').map(item => item.id).sort()), []
  ]));
  for (const parts of combinations) {
    const key = JSON.stringify(parts.filter(item => item.category !== 'shoes').map(item => item.id).sort());
    remaining.get(key).push(parts);
  }

  const uses = new Map();
  return days.map(day => {
    let best;
    for (const [key, variations] of remaining) {
      for (const parts of variations) {
        const cost = score(parts, day, uses);
        if (!best || cost < best.cost) best = {key, parts, cost};
      }
    }
    if (!best) return {date: day.date, itemIds: [], status: 'insufficient-combinations'};
    remaining.delete(best.key);
    for (const item of best.parts) uses.set(item.id, (uses.get(item.id) ?? 0) + 1);
    return {date: day.date, itemIds: best.parts.map(item => item.id), status: 'planned'};
  });
}
