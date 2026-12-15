// The original PIXEL DAY fashion portrait is reused across body, outfit and hair choices.
const portrait = new Image();
portrait.src = new URL('./assets/fashion-head.png', import.meta.url).href;
export const fashionAvatarReady = portrait.decode().catch(() => {});
const portraitColors = new Map();
const croppedItems = new WeakMap();
const ink = '#302a30';

const channels = hex => [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16));

function recolorPortrait(surface, skin, hair, cropHair) {
  if (!portrait.naturalWidth) return null;
  const key = [skin, hair, cropHair].join('/');
  if (portraitColors.has(key)) return portraitColors.get(key);
  const layer = surface(44, 40);
  const ctx = layer.getContext('2d');
  ctx.drawImage(portrait, 0, 0);
  const image = ctx.getImageData(0, 0, 44, 40);
  const skinShift = channels(skin).map((value, index) => value - [235, 193, 166][index]);
  const hairShift = channels(hair).map((value, index) => value - [105, 69, 53][index]);
  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 44; x++) {
      const i = (y * 44 + x) * 4;
      const r = image.data[i], g = image.data[i + 1], b = image.data[i + 2];
      if (image.data[i + 3] === 0) continue;
      const face = x >= 12 && x <= 32 && y >= 11 && (
        (r > 145 && r - b > 17) || (x >= 14 && x <= 30 && y >= 22 && y <= 30) ||
        (x >= 18 && x <= 27 && y >= 30)
      );
      if (!face && (cropHair === 'external' || (cropHair === 'short' && y > 26))) {
        image.data[i + 3] = 0;
        continue;
      }
      const shift = face ? skinShift : hairShift;
      for (let channel = 0; channel < 3; channel++) {
        image.data[i + channel] += shift[channel] * (face ? .92 : .72);
      }
    }
  }
  ctx.putImageData(image, 0, 0);
  if (portraitColors.size >= 32) portraitColors.delete(portraitColors.keys().next().value);
  portraitColors.set(key, layer);
  return layer;
}

export function inkBounds(image, surface) {
  if (croppedItems.has(image)) return croppedItems.get(image);
  const width = image.width, height = image.height;
  const temp = surface(width, height), ctx = temp.getContext('2d');
  ctx.drawImage(image, 0, 0);
  const data = ctx.getImageData(0, 0, width, height).data;
  let left = width, top = height, right = -1, bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] < 32) continue;
      left = Math.min(left, x); top = Math.min(top, y);
      right = Math.max(right, x); bottom = Math.max(bottom, y);
    }
  }
  const bounds = right < left ? null : [left, top, right - left + 1, bottom - top + 1];
  croppedItems.set(image, bounds);
  return bounds;
}

export function drawFashionAvatar(outfit, appearance, {surface, brush, tone, itemSprite, photos}) {
  const canvas = surface(88, 178), {box, ctx, poly, line} = brush(canvas);
  const skin = appearance.face?.color || '#edbf9d';
  const hair = appearance.reference?.hair ? '#20191b' : appearance.hair?.color || '#755438';
  const shade = tone(skin, -.23), hairDark = tone(hair, -.43), highlight = tone(hair, .26);
  const style = appearance.hair?.shape || 'bob';
  const finish = appearance.hair?.finish;
  const hairLength = {short:26,bob:34,medium:47,chest:61,waist:84,straight:82,long:75}[style] || 34;
  const hairPhoto = photos.get(appearance.hair?.sprite);
  const tied = finish === 'pony' || finish === 'bun';
  const wave = finish === 'wave' || style === 'long';
  const refBag = appearance.reference?.bag && !appearance.photoParts?.bag;
  const refCoffee = appearance.reference?.coffee && !appearance.photoParts?.coffee;
  function strand(points, highlights) {
    poly(points, hairDark);
    for (const [x,y,x1,y1] of highlights) line(x,y,x1,y1,highlight);
  }
  if (!hairPhoto && (hairLength > 34 || tied)) {
    const end = finish === 'bun' ? 25 : hairLength;
    if (finish === 'bun') strand([[46,10],[47,3],[53,1],[60,4],[59,13]],[[50,4,56,5]]);
    else if (tied) strand([[54,18],[64,25],[68,33],[67,end-6],[63,end],[57,end-3],[57,34]],[[63,31,63,end-8]]);
    else {
      const edge = wave ? 4 : 0;
      strand([[25,16],[62,17],[64,34],[64+edge,end-11],[64,end],[57,end+1],[49,end-6],[35,end-4],[25,end],[20,end-7],[22,34]],[[25,27,25,end-9],[60,30,62,end-8]]);
    }
  }

  // One consistent, straight silhouette; clothing layers define the outfit, not the body.
  poly([[38,27],[49,27],[50,35],[60,39],[65,45],[69,80],[68,93],[65,96],[62,91],[58,58],[58,88],[57,162],[38,162],[36,103],[33,162],[24,162],[28,88],[29,59],[24,91],[20,96],[17,93],[17,84],[21,51],[24,42],[37,35]], ink);
  poly([[39,28],[48,28],[49,37],[59,40],[64,47],[67,81],[67,92],[64,94],[62,89],[58,58],[56,91],[56,160],[40,160],[36,100],[32,160],[26,160],[30,90],[29,57],[23,89],[20,94],[18,91],[19,79],[22,52],[25,43],[38,36]], skin);
  poly([[39,29],[48,29],[49,36],[54,39],[49,43],[39,43],[34,39],[38,35]],shade);
  line(23,62,20,85,shade);line(62,61,65,86,shade);
  box(24,160,11,9,ink);box(43,160,14,9,ink);
  poly([[24,161],[33,161],[33,164],[37,166],[37,170],[23,170],[22,167]],'#41383c');
  poly([[43,161],[55,161],[56,165],[61,168],[60,171],[43,171],[42,168]],'#41383c');
  line(24,168,35,168,'#817077');line(44,169,59,169,'#817077');

  // Preview clothing doubles as the default layer, and is replaced by selected garment sprites.
  if (!outfit.bottom && !outfit.skirt && !outfit.dress && !outfit.set) {
    poly([[29,79],[58,79],[60,94],[59,158],[43,160],[41,117],[38,102],[35,129],[33,160],[19,160],[23,120],[26,92]],ink);
    poly([[30,81],[57,81],[58,94],[57,155],[45,157],[43,118],[38,98],[34,126],[32,157],[21,158],[25,121],[28,93]],'#4a5569');
    line(31,93,24,152,'#69758a');line(48,103,52,153,'#69758a');
    line(29,85,55,85,'#778296');line(44,91,45,103,'#323c50');
    poly([[27,120],[33,111],[30,126],[24,145]],'#606d83');
  }
  if (!outfit.top && !outfit.dress && !outfit.set) {
    poly([[26,40],[36,36],[39,42],[49,42],[52,36],[61,41],[61,82],[28,83],[24,56]],ink);
    poly([[27,41],[36,38],[39,44],[49,44],[52,38],[59,41],[59,80],[29,81],[26,56]],'#b09e8a');
    poly([[28,42],[35,38],[37,47],[36,77],[29,77],[28,62],[23,61]],'#ded1bd');
    poly([[52,39],[58,42],[61,62],[58,79],[51,78],[50,58]],'#d6c6af');
    line(37,48,37,76,'#786e65');line(50,49,51,76,'#786e65');
    for(const y of [51,58,65,72])box(39,y,1,1,'#e8c989');
  }

  const placements = {
    top:[23,38,41,48], bottom:[20,80,44,81], skirt:[24,80,39,66],
    dress:[22,38,45,112], set:[22,38,45,112], outer:[19,36,50,62],
    shoes:[20,151,43,20], bag:[55,67,24,34], accessory:[61,77,18,27],
    hat:[23,0,42,19], jewelry:[36,32,15,13], scarf:[31,31,28,27]
  };
  function wear(category) {
    const item=outfit[category];
    if(!item || item.style === 'umbrella')return;
    const sprite=itemSprite(item);
    const bounds=inkBounds(sprite,surface);
    if (!bounds) return;
    const [x,y,w,h] = category==='shoes' && item.id==='photo-shoes-1' ? [20,118,43,53] : placements[category];
    ctx.drawImage(sprite,...bounds,x,y,w,h);
  }
  for (const category of ['shoes','bottom','skirt','top','dress','set','outer','bag'])wear(category);
  if(refBag) {
    line(62,61,71,84,'#392f34');
    poly([[63,79],[75,79],[77,96],[63,97],[60,90]],'#302931');
    line(64,83,74,83,'#6b5961');
  }
  if(refCoffee){
    poly([[13,80],[22,80],[20,93],[15,93]],'#a37255');
    box(12,79,11,2,'#e1d6c3');box(18,73,1,7,'#78553e');
  }
  if(hairPhoto)ctx.drawImage(hairPhoto,24,1,43,Math.max(32,hairLength));
  if(!hairPhoto && !tied && hairLength>34){
    const end=hairLength;
    const drift=wave?4:0;
    strand([[29,22],[32,34],[30,43],[29-drift,52],[30,end-2],[25,end],[23,end-8],[23+drift,49],[25,35]],[[27,36,25+drift,50],[25+drift,50,27,end-7]]);
    strand([[56,23],[61,31],[59,43],[63+drift,51],[62,end-2],[57,end],[56,end-8],[58+drift,53],[55,43]],[[58,35,57,43],[57,43,60+drift,52],[60+drift,53,59,end-7]]);
  }
  const head=recolorPortrait(surface,skin,hair,hairPhoto?'external':style==='short'?'short':'bob');
  if(head)ctx.drawImage(head,27,4,33,32);
  else poly([[29,10],[37,5],[52,6],[59,13],[57,27],[50,34],[38,34],[30,27]],skin);
  for (const category of ['accessory','jewelry','scarf','hat'])wear(category);
  return canvas;
}
