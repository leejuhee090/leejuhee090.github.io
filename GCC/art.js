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
export function drawThumb(canvas,item) {
  canvas.width=40;canvas.height=38;const g=canvas.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(itemSprite(item),4,3,32,32);
}
const slots={skirt:[9,36,24,23],dress:[4,24,32,36],set:[4,24,32,36],shoes:[7,49,24,18],bottom:[9,37,20,23],top:[4,23,30,25],outer:[2,22,34,29],bag:[23,35,13,15],accessory:[6,25,25,15],hat:[5,-4,29,24],jewelry:[10,23,19,20],scarf:[6,25,25,15]};
const streetSprite = new Image();
streetSprite.src = new URL('./assets/street-pixel.png',import.meta.url).href;
const coffeeSprite = new Image();
coffeeSprite.src = new URL('./assets/street-coffee.png',import.meta.url).href;
export const streetSpriteReady = Promise.allSettled([streetSprite.decode(),coffeeSprite.decode()]);

export function character(outfit, appearance={}) {
  const c=surface(41,65),{box,ctx,poly}=brush(c),skin=appearance.face?.color||'#f4c7a4',shadow=appearance.face?tone(skin,-.18):'#d79e80',hair=appearance.reference?.hair?'#20191b':appearance.hair?.color||'#755438';
  const finish=appearance.hair?.finish;
  const tied=finish==='pony'||finish==='bun';
  const straight=finish!=='wave'&&(finish==='straight'||appearance.reference?.hair||appearance.hair?.shape==='straight');
  const naturalLength={short:25,bob:33,medium:38,chest:44,waist:49}[appearance.hair?.shape]||45;
  const length=tied?25:naturalLength;
  const faceInset=appearance.face?.shape==='slim'?2:0;
  box(13,49,5,10,skin);box(22,49,5,10,skin);box(11,58,8,3,shell);box(21,58,8,3,shell);
  box(13,29,14,19,'#f5e6ce');box(5,39,4,5,shadow);box(6,39,4,4,skin);box(31,39,4,5,shadow);box(31,39,3,4,skin);
  function wear(cat) {const item=outfit[cat];if(!item)return;let s=slots[cat];if(item.style==='umbrella')return;
    const img=itemSprite(item);
    if(item.sprite){const pos={skirt:[10,39,22,20],dress:[6,29,29,26],set:[6,29,29,26],top:[7,29,26,14],outer:[4,28,32,19],bottom:[12,43,16,14],shoes:item.id.startsWith('photo-shoes-')?[10,44,23,18]:[8,55,23,5],bag:[25,37,11,12],accessory:[9,28,22,10],hat:[6,1,26,13],jewelry:[13,25,13,12],scarf:[9,28,22,10]}[cat];ctx.drawImage(img,1,1,img.width-2,img.height-2,...pos);}
    else ctx.drawImage(img,...s);
  }
  wear('shoes');wear('bottom');wear('skirt');wear('top');wear('dress');wear('set');wear('outer');wear('bag');
  const photoHair=appearance.hair?.sprite&&photos.get(appearance.hair.sprite);
  if(photoHair){
    ctx.drawImage(photoHair,3,0,35,Math.min(44,length+4));
  } else {
  poly([[7,13],[11,9],[26,9],[31,14],[32,27],[35,length-2],[29,length],[25,29],[13,29],[10,length],[4,length-3],[6,25]],hair);
  if(finish==='pony'){
    poly([[26,12],[33,13],[36,18],[38,naturalLength-6],[34,naturalLength],[30,naturalLength-4],[30,22]],hair);
    box(31,16,3,2,tone(hair,.4));
  }
  if(finish==='bun'){
    poly([[24,5],[24,2],[27,0],[32,0],[35,3],[35,8],[30,11],[26,8]],hair);
    box(27,2,5,1,tone(hair,.28));
  }
  if(straight&&!tied){
    const lower=Math.min(30,length-3);
    poly([[7,17],[12,18],[12,lower],[10,length-1],[5,length],[6,lower]],hair);
    poly([[26,13],[31,13],[34,lower],[35,length-1],[29,length-1],[27,lower]],hair);
    box(8,20,1,length-22,tone(hair,.28));box(30,20,2,length-23,tone(hair,.23));
  }
  for(const [x,y] of (straight?[]:[[7,22],[29,22],[6,29],[30,29],[5,36],[31,36]])){
    const strand=Math.min(7,length-y-1);if(strand<=0)continue;
    box(x,y,3,strand,tone(hair,.31));box(x+1,y,1,Math.min(5,strand),tone(hair,.54));
  }
  }
  box(17,26,7,6,shadow);box(18,28,5,3,skin);
  poly([[10,12],[27,12],[30,16],[30,23],[26,27],[23-faceInset,29],[16+faceInset,29],[12,27],[9,23],[9,17]],shadow);
  poly([[10,13],[26,13],[29,16],[29,23],[25-faceInset,26],[22-faceInset,27],[15+faceInset,26],[11,23]],skin);
  if(!photoHair){
  poly([[6,14],[7,10],[9,9],[10,6],[15,5],[17,3],[23,3],[26,5],[29,6],[30,9],[32,12],[32,19],[29,22],[27,17],[25,16],[24,12],[21,16],[16,16],[17,13],[13,17],[9,18],[9,22],[6,20]],hair);
  poly([[8,12],[10,8],[16,6],[22,5],[27,8],[20,7],[15,9],[12,9],[11,12]],tone(hair,.25));
  box(17,5,5,1,tone(hair,.40));box(8,22,2,4,tone(hair,.11));box(29,22,2,5,tone(hair,.11));
  }
  box(12,18,5,5,'#fff5e2');box(23,18,5,5,'#fff5e2');box(13,18,3,4,'#463837');box(24,18,3,4,'#463837');box(13,18,1,1,'#fff');box(24,18,1,1,'#fff');box(15,24,3,1,'#efac8f');box(24,23,3,1,'#efac8f');box(19,24,3,1,'#9d6251');
  wear('accessory');wear('jewelry');wear('scarf');wear('hat');
  if(appearance.reference?.bag&&!appearance.photoParts?.bag){
    box(28,35,10,12,'#19191d');box(27,38,12,8,'#25262d');
    box(30,31,1,7,'#202128');box(35,31,1,7,'#202128');box(30,30,6,1,'#202128');
    box(28,40,10,1,'#454550');box(34,42,1,1,'#b4afb1');
  }
  if(appearance.reference?.coffee&&!appearance.photoParts?.coffee){
    poly([[4,32],[12,32],[11,41],[6,41]],'#b89572');box(4,31,9,2,'#eee1cf');
    box(7,34,3,3,'#d9c6a7');box(9,27,1,5,'#8b7567');box(4,36,2,3,skin);
  }
  return c;
}
export function drawScene(c,outfit,state,appearance) {
  c.width=123;c.height=111;
  const {box,poly,line,ctx}=brush(c);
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
  const uploaded=appearance?.baseSprite&&photos.get(appearance.baseSprite);
  const customParts=appearance?.photoParts;
  if(uploaded){
    const scale=Math.min(65/uploaded.width,94/uploaded.height);
    const width=Math.round(uploaded.width*scale),height=Math.round(uploaded.height*scale);
    const x=Math.round((123-width)/2),y=102-height;
    ctx.drawImage(uploaded,x,y,width,height);
    if(outfit.hat)ctx.drawImage(itemSprite(outfit.hat),x+width*.13,Math.max(0,y-8),width*.74,Math.min(28,height*.3));
  }else if(appearance?.face||appearance?.hair){
    ctx.drawImage(character(outfit,appearance),31,7,59,94);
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
