import {drawFittedGarment} from './fitted-garments.js?v=avatar-fit';
const croppedItems=new WeakMap();
function inkBounds(image, surface) {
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

// Original PIXEL DAY artwork. All drawing uses integer pixel coordinates.
export const categories = { top:'상의', bottom:'팬츠', skirt:'스커트', outer:'아우터', dress:'원피스', shoes:'슈즈', bag:'가방', set:'투피스', accessory:'날씨용품', hat:'모자', jewelry:'주얼리', scarf:'목도리' };
export const shell = '#413e39';
export function surface(w,h) {
  const c=document.createElement('canvas'); c.width=w; c.height=h; return c;
}
export function tone(hex,amount) {
  const n=parseInt(hex.slice(1),16);
  const rgb=[n>>16,n>>8&255,n&255].map(v=>Math.round(amount>=0?v+(255-v)*amount:v*(1+amount)));
  return '#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join('');
}
function brush(c) {
  const ctx=c.getContext('2d'); ctx.imageSmoothingEnabled=false;
  const box=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
  function poly(points,color) {
    const ys=points.map(p=>p[1]);
    for(let y=Math.min(...ys);y<Math.max(...ys);y++) {
      const xs=[]; const cy=y+.5;
      for(let i=0;i<points.length;i++) {
        const a=points[i], b=points[(i+1)%points.length];
        if((a[1]>cy)!==(b[1]>cy)) xs.push(a[0]+(cy-a[1])*(b[0]-a[0])/(b[1]-a[1]));
      }
      xs.sort((a,b)=>a-b);
      for(let i=0;i<xs.length;i+=2){const x=Math.ceil(xs[i]-.5);box(x,y,Math.ceil(xs[i+1]-.5)-x,1,color)}
    }
  }
  function line(x,y,x1,y1,color) {
    const n=Math.max(Math.abs(x-x1),Math.abs(y-y1),1);
    for(let i=0;i<=n;i++) box(Math.round(x+(x1-x)*i/n),Math.round(y+(y1-y)*i/n),1,1,color);
  }
  return {ctx,box,poly,line};
}
function ink(c,color=shell) {
  const ctx=c.getContext('2d'), copy=surface(c.width,c.height);copy.getContext('2d').drawImage(c,0,0);
  const edge=surface(c.width,c.height), e=edge.getContext('2d');
  for(const [x,y] of [[1,0],[-1,0],[0,-1],[0,1]]) e.drawImage(copy,x,y);
  e.globalCompositeOperation='source-in';e.fillStyle=color;e.fillRect(0,0,c.width,c.height);
  ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(edge,0,0);ctx.drawImage(copy,0,0);return c;
}
export function itemSprite(item) {
  if(item.sprite && photos.has(item.sprite)) return photos.get(item.sprite);
  const c=surface(32,32),{box,poly,line,ctx}=brush(c), col=item.color, dim=tone(col,-.24), hi=tone(col,.32);
  if(item.cat==='top'||item.cat==='outer') {
    const sleeve=item.style==='tee'?11:15;
    poly([[11,5],[13,4],[19,4],[21,5],[24,6],[27,9],[31,sleeve+4],[26,sleeve+6],[23,15],[24,27],[9,27],[9,15],[6,sleeve+6],[1,sleeve+4],[4,10],[8,6]],col);
    box(11,24,12,2,dim);line(4,sleeve+3,7,sleeve+4,hi);line(25,sleeve+4,29,sleeve+3,hi);
    box(13,5,6,2,dim);box(14,6,4,2,hi);line(10,11,9,21,dim);line(22,13,23,24,dim);
    if(item.style==='street-shirt') {
      ctx.globalCompositeOperation='source-atop';
      for(let x=5;x<29;x+=3)box(x,8,1,19,'#cbdcf3');
      ctx.globalCompositeOperation='source-over';
      box(13,6,2,3,'#e1ecfa');box(19,6,2,3,'#e1ecfa');
    }
    if(item.cat==='outer'){box(15,8,2,16,dim);box(11,16,3,2,hi);box(19,16,3,2,hi);for(let y=10;y<24;y+=4)box(17,y,1,1,shell);}
    if(item.style==='puffer') for(let y=11;y<25;y+=4) {box(10,y,13,1,dim);box(11,y+1,11,1,hi)}
  } else if(item.cat==='skirt') {
    poly([[9,5],[23,5],[29,27],[3,27]],col);
    box(9,5,15,2,dim);line(11,10,8,25,hi);line(21,10,24,25,dim);
  } else if(item.cat==='dress'||item.cat==='set') {
    poly([[11,4],[14,3],[16,6],[18,6],[20,3],[23,4],[27,9],[23,13],[21,12],[20,16],[26,28],[7,28],[12,16],[11,12],[8,13],[5,9]],col);
    box(12,13,9,2,dim);line(12,17,10,26,hi);line(20,18,23,26,dim);
    if(item.cat==='set')box(10,16,13,1,shell);
  } else if(item.cat==='bottom') {
    let hem=item.style==='shorts'?19:28;
    poly([[8,4],[24,4],[26,hem],[18,hem],[16,14],[14,hem],[6,hem]],col);box(9,5,14,2,dim);line(15,8,15,12,dim);
    line(9,10,8,hem-2,hi);line(20,12,22,hem-2,dim);box(8,hem-2,5,2,dim);box(19,hem-2,5,2,dim);
  } else if(item.cat==='shoes') {
    for(const x of [3,17]){poly([[x+3,12],[x+10,12],[x+10,20],[x+11,21],[x+11,24],[x,24],[x,21],[x+3,19]],col);box(x,23,11,2,dim);box(x+4,17,5,1,hi);box(x+3,19,5,1,hi);}
  } else if(item.cat==='bag') {
    box(8,12,17,15,col);box(11,8,3,5,dim);box(19,8,3,5,dim);box(12,6,9,3,dim);box(9,14,15,3,hi);box(15,16,3,4,dim);
  } else if(item.cat==='hat') {
    poly([[4,21],[6,12],[10,7],[22,7],[26,12],[28,21]],col);box(4,18,24,4,dim);box(8,13,14,2,hi);
  } else if(item.cat==='jewelry') {
    line(7,10,15,22,col);line(25,10,16,22,col);box(14,22,4,4,hi);
  } else if(item.style==='umbrella') {
    poly([[2,15],[5,9],[11,5],[15,4],[16,2],[18,4],[23,6],[28,10],[31,15]],col);line(16,5,10,14,hi);line(17,5,23,14,dim);box(16,15,2,12,dim);box(13,26,4,2,dim);
  } else {
    poly([[6,10],[25,10],[25,16],[19,18],[22,26],[16,28],[13,19],[7,17]],col);box(8,12,15,2,hi);box(12,16,10,2,dim);line(17,22,20,21,hi);
  }
  return ink(c,tone(col,-.53));
}
const photos=new Map();
export async function loadItemImages(items) {
  await Promise.all(items.filter(i=>i?.sprite&&!photos.has(i.sprite)).map(async item=>{
    const img=new Image();img.src=item.sprite;await img.decode();photos.set(item.sprite,img);
  }));
}
const fittedGarmentCache=new Map();
function fittedGarment(item){
  if(!item.id?.startsWith('photo-'))return null;
  if(!fittedGarmentCache.has(item.id)){
    fittedGarmentCache.set(item.id,drawFittedGarment(item,surface,brush,tone));
  }
  return fittedGarmentCache.get(item.id);
}
export function drawThumb(canvas,item) {
  canvas.width=40;canvas.height=38;
  const {ctx}=brush(canvas);
  const fitted=fittedGarment(item);
  const sprite=fitted||itemSprite(item);
  const bounds=inkBounds(sprite,surface);
  if(!bounds)return;
  const [, ,width,height]=bounds;
  const scale=Math.min(32/width,32/height);
  const w=Math.round(width*scale),h=Math.round(height*scale);
  ctx.drawImage(sprite,...bounds,Math.floor((40-w)/2),Math.floor((38-h)/2),w,h);
}
const streetSprite = new Image();
streetSprite.src = new URL('./assets/street-pixel.png',import.meta.url).href;
const coffeeSprite = new Image();
coffeeSprite.src = new URL('./assets/street-coffee.png',import.meta.url).href;
const approvedDefault = new Image();
approvedDefault.src = new URL('./assets/approved-default.png',import.meta.url).href;
export const streetSpriteReady = Promise.allSettled([streetSprite.decode(),coffeeSprite.decode(),approvedDefault.decode()]);

function hasOriginalPaletteAndHair(appearance) {
  return appearance.face?.color === '#edbf9d' && appearance.hair?.color === '#755438' &&
    appearance.hair?.shape === 'waist' && appearance.hair?.finish === 'wave' &&
    !appearance.hair.sprite && !appearance.reference?.hair;
}

// All layers share the original 45 × 106 pixel grid. Keep the portrait and the
// waves outside the shoulders separate from the shirt, trousers and heels.
let approvedLayers;
function portraitLayers() {
  if (approvedLayers) return approvedLayers;
  const base = surface(45,106);
  brush(base).ctx.drawImage(approvedDefault,0,0,45,106);
  const portrait = surface(45,106);
  const {ctx} = brush(portrait);
  ctx.drawImage(base,0,0);
  ctx.clearRect(0,51,45,55);
  // Shirt outline, from collar to the ends of the hair.
  for (const [y,bottom,left,right] of [
    [30,33,16,28], [33,34,14,30], [34,36,12,31], [36,39,11,32],
    [39,42,10,33], [42,45,9,34], [45,48,8,35], [48,51,7,36]
  ]) ctx.clearRect(left,y,right-left,bottom-y);
  approvedLayers = {base,portrait};
  return approvedLayers;
}

// The approved portrait uses a 45 × 106 grid. Face bounds contract from
// the cheeks to the chin so side locks can move without moving the face.
const faceRows=[
  [19,25,14,31],
  [25,26,15,30],
  [26,27,16,29],
  [27,28,17,28],
  [28,29,19,27],
  [29,31,20,26]
];
const hairEnds={short:24,bob:30,medium:37,chest:45,waist:51,straight:51,long:51};
function styledPortrait(portrait,appearance){
  if(hasOriginalPaletteAndHair(appearance))return portrait;
  const hair=appearance.hair||{};
  const color=appearance.reference?.hair?'#20191b':hair.color||'#755438';
  const skin=appearance.face?.color||'#edbf9d';
  const rgb=hex=>[1,3,5].map(index=>parseInt(hex.slice(index,index+2),16));
  const skinShift=rgb(skin).map((n,i)=>n-rgb('#edbf9d')[i]);
  const hairShift=rgb(color).map((n,i)=>n-rgb('#755438')[i]);
  const end=hairEnds[hair.shape]||51;
  const tied=hair.finish==='pony'||hair.finish==='bun';
  const canvas=surface(45,106);
  const {ctx,poly}=brush(canvas);
  ctx.drawImage(portrait,0,0);
  const original=ctx.getImageData(0,0,45,106).data;
  const image=ctx.createImageData(45,106), pixels=image.data;
  function copyPixel(x,y,sourceY,shift){
    const target=(y*45+x)*4,source=(sourceY*45+x)*4;
    for(let channel=0;channel<3;channel++)pixels[target+channel]=original[source+channel]+shift[channel];
    pixels[target+3]=original[source+3];
  }
  function inFace(x,y){
    return faceRows.some(([start,stop,left,right])=>y>=start&&y<stop&&x>=left&&x<right);
  }
  function skinColorAt(x,y){
    const i=(y*45+x)*4;
    const [r,g,b]=original.subarray(i,i+3);
    return r>=125&&r-g>=12&&g-b>=6&&r-b>=27;
  }
  for(let y=0;y<19;y++)for(let x=0;x<45;x++){
    const face=x>=11&&x<=34&&y>=8;
    copyPixel(x,y,y,face?(skinColorAt(x,y)?skinShift:[0,0,0]):hairShift);
  }
  const length=tied?28:end;
  for(let y=19;y<length;y++){
    const sourceY=Math.round(19+(y-19)*30/Math.max(1,length-20));
    for(let x=0;x<45;x++){
      if(inFace(x,sourceY)||inFace(x,y))continue;
      if(hair.shape==='short'&&(x<8||x>36))continue;
      if(hair.shape==='bob'&&(x<6||x>38))continue;
      if(hair.finish==='straight'&&y>=29&&(x<5||x>39))continue;
      copyPixel(x,y,sourceY,hairShift);
    }
  }
  for(const [start,stop,left,right] of faceRows){
    for(let y=start;y<stop;y++)for(let x=left;x<right;x++){
      copyPixel(x,y,y,skinColorAt(x,y)?skinShift:[0,0,0]);
    }
  }
  ctx.putImageData(image,0,0);
  ctx.globalCompositeOperation='destination-over';
  const hairPhoto=photos.get(hair.sprite);
  if(hairPhoto){
    const ratio=hairPhoto.width/hairPhoto.height;
    const height=Math.min(end,41/ratio);
    const width=height*ratio;
    ctx.drawImage(hairPhoto,Math.round((45-width)/2),0,Math.round(width),Math.round(height));
  }else if(tied){
    const shade=tone(color,-.22);
    if(hair.finish==='bun')poly([[30,9],[32,5],[36,4],[39,7],[39,12],[36,15],[31,14]],shade);
    else poly([[32,19],[37,20],[41,25],[42,end-5],[39,end],[36,end-2],[36,30],[33,25]],shade);
  }
  return canvas;
}

function dressApprovedPortrait(ctx,outfit,appearance) {
  const {base,portrait} = portraitLayers();
  const originalTop = outfit.top?.style === 'street-shirt';
  const originalPants = outfit.bottom?.style === 'street-pants';
  const originalShoes = outfit.shoes?.style === 'street-heels';
  ctx.save();
  ctx.translate(39,1);
  function wear(category,x,y,w,h) {
    const item = outfit[category];
    if (!item || item.style === 'umbrella') return;
    const fitted=fittedGarment(item);
    if(fitted){
      ctx.drawImage(fitted,0,0);
      return;
    }
    const sprite = itemSprite(item);
    const bounds = inkBounds(sprite,surface);
    if (!bounds) return;
    const [, ,width,height]=bounds;
    const scale=Math.min(w/width,h/height);
    const fitWidth=Math.max(1,Math.round(width*scale)),fitHeight=Math.max(1,Math.round(height*scale));
    const top=category==='shoes'?y+h-fitHeight:y;
    ctx.drawImage(sprite,...bounds,x+Math.floor((w-fitWidth)/2),top,fitWidth,fitHeight);
  }
  if (originalTop && originalPants && originalShoes && !outfit.outer && hasOriginalPaletteAndHair(appearance)) {
    ctx.drawImage(base,0,0);
  } else {
    const skin = appearance.face?.color||'#edbf9d';
    ctx.fillStyle = skin;
    ctx.fillRect(19,29,6,9);
    for (const x of [14,25]) ctx.fillRect(x,65,5,34);
    if (originalShoes) ctx.drawImage(base,0,97,45,9,0,97,45,9);
    else if (outfit.shoes?.id === 'photo-shoes-1') wear('shoes',9,73,27,32);
    else wear('shoes',8,89,24,15);
    if (originalPants) ctx.drawImage(base,9,52,27,45,9,52,27,45);
    else wear('bottom',9,51,27,47);
    wear('skirt',9,51,27,40);
    if (originalTop && !outfit.outer && hasOriginalPaletteAndHair(appearance)) {
      ctx.drawImage(base,0,30,45,23,0,30,45,23);
      for (const x of [7,31]) ctx.drawImage(base,x,53,7,11,x,53,7,11);
    } else {
      for (const x of [9,32]) ctx.fillRect(x,38,3,22);
      for (const x of [8,31]) ctx.drawImage(base,x,57,5,7,x,57,5,7);
      wear('top',7,32,31,24);
    }
    wear('dress',8,32,29,59);
    wear('set',8,32,29,59);
    wear('outer',7,31,31,29);
    ctx.drawImage(styledPortrait(portrait,appearance),0,0);
  }
  if (appearance.reference?.bag && !outfit.bag && !appearance.photoParts?.bag) {
    ctx.fillStyle='#302931';
    ctx.fillRect(32,49,2,8);
    ctx.fillRect(36,49,2,8);
    ctx.fillRect(32,49,6,2);
    ctx.fillRect(30,54,10,13);
    ctx.fillStyle='#62505a';
    ctx.fillRect(31,55,8,2);
  }
  if (appearance.reference?.coffee && !appearance.photoParts?.coffee) {
    ctx.fillStyle='#a37255';
    ctx.fillRect(4,55,5,8);
    ctx.fillStyle='#e1d6c3';
    ctx.fillRect(3,54,7,2);
  }
  wear('bag',31,48,14,20);
  wear('accessory',31,54,12,16);
  wear('jewelry',18,32,9,7);
  wear('scarf',13,30,19,14);
  wear('hat',5,0,35,14);
  ctx.restore();
}

export function drawRoom(canvas) {
  canvas.width=256;canvas.height=108;
  const {box,line,poly}=brush(canvas);
  box(0,79,256,29,'#f4f4f4');
  for(const y of [79,87,98,107])box(0,y,256,1,'#dadada');
  for(const [x,y] of [[17,79],[73,87],[190,79],[222,98]])line(x,y,x-4,y+8,'#dadada');
  poly([[56,87],[138,87],[160,106],[38,106]],'#dddddd');
  poly([[58,89],[137,89],[153,104],[44,104]],'#fafafa');
  box(4,52,42,2,'#a7a29a');box(6,54,38,32,'#f6f5f3');
  for(const y of [55,65,75]){
    box(7,y,36,9,'#c7c2ba');box(8,y+1,34,7,'#efeeeb');box(23,y+4,5,1,'#88837b');
  }
  box(9,86,3,2,'#a7a29a');box(38,86,3,2,'#a7a29a');
  box(13,43,10,9,'#a5a29c');box(14,44,8,7,'#dedbd5');
  poly([[17,43],[10,36],[12,32],[17,35],[19,42]],'#82907b');
  poly([[18,43],[19,35],[23,31],[26,34],[23,39]],'#667b62');
  box(22,14,16,18,'#a7a29a');box(23,15,14,16,'#f8f8f8');
  poly([[24,27],[28,22],[31,25],[36,20],[36,29],[24,29]],'#c0ccbc');
}
export function drawWindow(c,state) {
  c.width=123;c.height=83;
  const {box,poly,line}=brush(c);
  box(0,0,123,83,state==='hot'?'#f2d7ac':state==='thunder'?'#aab0c8':'#dceaf3');
  poly([[0,79],[23,60],[49,76],[72,63],[100,76],[123,59],[123,83],[0,83]],'#b6c6ab');
  function cloud(x,y,color){box(x,y+4,25,6,color);box(x+4,y+1,16,6,color);box(x+8,y,8,5,color)}
  const rain={drizzle:10,rain:20,downpour:36,thunder:40}[state];
  const snow={snow:10,blizzard:26}[state];
  if(state==='mild'||state==='hot'){
    poly([[91,14],[101,14],[105,18],[105,28],[101,32],[91,32],[87,28],[87,18]],state==='hot'?'#ef9c3b':'#e8b746');
    for(const [x,y,dx,dy] of [[96,7,0,4],[96,35,0,4],[80,23,4,0],[108,23,4,0],[85,12,3,3],[105,13,3,-3]])line(x,y,x+dx,y+dy,'#d68e37');
    if(state==='hot')for(let i=0;i<3;i++){line(14+i*7,43,17+i*7,38,'#e89966');line(17+i*7,38,15+i*7,34,'#e89966')}
  }
  if(state==='cloudy'||rain||snow){cloud(85,13,rain?'#a4abb6':'#ccd3dc');cloud(12,23,'#d9e0e7')}
  if(rain) for(let i=0;i<rain;i++){const x=7+i*31%110,y=31+i*13%67;line(x,y,x-2,y+(rain>25?7:4),'#78a9d2')}
  if(state==='thunder')poly([[101,26],[95,38],[101,38],[96,48],[110,34],[103,34],[108,26]],'#e2aa38');
  if(snow)for(let i=0;i<snow;i++){const x=7+i*29%109,y=28+i*17%68;box(x,y,2,2,'#98bfd9');if(i%3===0){box(x-1,y,4,1,'#98bfd9');box(x,y-1,1,4,'#98bfd9')}}
  if(state==='wind'||state==='breeze')for(let i=0;i<(state==='wind'?6:3);i++){const x=i%2?92:8,y=29+i*12;box(x,y,22,1,'#819eab');box(x+21,y-3,3,3,'#819eab');box(x+8,y+3,10,1,'#b2c5cd')}
}
export function drawScene(c,outfit,state,appearance) {
  c.width=123;c.height=111;
  const {ctx}=brush(c);
  const uploaded=appearance?.baseSprite&&photos.get(appearance.baseSprite);
  if (!appearance?.face && !appearance?.hair && !uploaded) return;
  const customParts=appearance.photoParts;
  if(uploaded){
    const scale=Math.min(65/uploaded.width,94/uploaded.height);
    const width=Math.round(uploaded.width*scale),height=Math.round(uploaded.height*scale);
    const x=Math.round((123-width)/2),y=102-height;
    ctx.drawImage(uploaded,x,y,width,height);
    if(outfit.hat)ctx.drawImage(itemSprite(outfit.hat),x+width*.13,Math.max(0,y-8),width*.74,Math.min(28,height*.3));
  }else if(approvedDefault.naturalWidth){
    dressApprovedPortrait(ctx,outfit,appearance);
  }
  for(const [key,position] of [['bag',[73,57,25,28]],['coffee',[40,47,16,20]]]){
    const sprite=customParts?.[key]?.sprite;
    if(sprite&&photos.has(sprite))ctx.drawImage(photos.get(sprite),...position);
  }
  if(outfit.accessory?.style==='umbrella')ctx.drawImage(itemSprite(outfit.accessory),67,22,44,44);
}
export function wordmark(canvas) {
  const letters={P:['11110','10001','10001','11110','10000','10000','10000'],I:['111','010','010','010','010','010','111'],X:['10001','10001','01010','00100','01010','10001','10001'],E:['11111','10000','10000','11110','10000','10000','11111'],L:['10000','10000','10000','10000','10000','10000','11111'],D:['11110','10001','10001','10001','10001','10001','11110'],A:['01110','10001','10001','11111','10001','10001','10001'],Y:['10001','10001','01010','00100','00100','00100','00100']};
  canvas.width=49;canvas.height=7;const {box}=brush(canvas);let x=0;
  for(const ch of 'PIXEL DAY'){if(ch===' '){x+=4;continue};const rows=letters[ch];rows.forEach((row,y)=>[...row].forEach((v,i)=>{if(v==='1')box(x+i,y,1,1,'#313c34')}));x+=rows[0].length+1;}
}
