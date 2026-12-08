// Original PIXEL DAY artwork. All drawing uses integer pixel coordinates.
export const categories = { top:'상의', bottom:'하의', outer:'아우터', shoes:'신발', bag:'가방', accessory:'액세서리' };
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
  const c=surface(32,32),{box,poly,line}=brush(c), col=item.color, dim=tone(col,-.24), hi=tone(col,.32);
  if(item.cat==='top'||item.cat==='outer') {
    const sleeve=item.style==='tee'?11:15;
    poly([[11,5],[13,4],[19,4],[21,5],[24,6],[27,9],[31,sleeve+4],[26,sleeve+6],[23,15],[24,27],[9,27],[9,15],[6,sleeve+6],[1,sleeve+4],[4,10],[8,6]],col);
    box(11,24,12,2,dim);line(4,sleeve+3,7,sleeve+4,hi);line(25,sleeve+4,29,sleeve+3,hi);
    box(13,5,6,2,dim);box(14,6,4,2,hi);line(10,11,9,21,dim);line(22,13,23,24,dim);
    if(item.cat==='outer'){box(15,8,2,16,dim);box(11,16,3,2,hi);box(19,16,3,2,hi);for(let y=10;y<24;y+=4)box(17,y,1,1,shell);}
    if(item.style==='puffer') for(let y=11;y<25;y+=4) {box(10,y,13,1,dim);box(11,y+1,11,1,hi)}
  } else if(item.cat==='bottom') {
    let hem=item.style==='shorts'?19:28;
    poly([[8,4],[24,4],[26,hem],[18,hem],[16,14],[14,hem],[6,hem]],col);box(9,5,14,2,dim);line(15,8,15,12,dim);
    line(9,10,8,hem-2,hi);line(20,12,22,hem-2,dim);box(8,hem-2,5,2,dim);box(19,hem-2,5,2,dim);
  } else if(item.cat==='shoes') {
    for(const x of [3,17]){poly([[x+3,12],[x+10,12],[x+10,20],[x+11,21],[x+11,24],[x,24],[x,21],[x+3,19]],col);box(x,23,11,2,dim);box(x+4,17,5,1,hi);box(x+3,19,5,1,hi);}
  } else if(item.cat==='bag') {
    box(8,12,17,15,col);box(11,8,3,5,dim);box(19,8,3,5,dim);box(12,6,9,3,dim);box(9,14,15,3,hi);box(15,16,3,4,dim);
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
const slots={shoes:[7,49,24,18],bottom:[9,37,20,23],top:[4,23,30,25],outer:[2,22,34,29],bag:[23,35,13,15],accessory:[6,25,25,15]};
export function character(outfit) {
  const c=surface(41,65),{box,ctx,poly}=brush(c),skin='#f4c7a4',shadow='#d79e80',hair='#564137';
  box(13,49,5,10,skin);box(22,49,5,10,skin);box(11,58,8,3,shell);box(21,58,8,3,shell);
  box(14,29,12,14,'#f5e6ce');box(5,39,4,5,shadow);box(6,39,4,4,skin);box(31,39,4,5,shadow);box(31,39,3,4,skin);
  function wear(cat) {const item=outfit[cat];if(!item)return;let s=slots[cat];if(item.style==='umbrella')return;
    const img=itemSprite(item);
    if(item.sprite){const pos={top:[7,29,26,14],outer:[4,28,32,19],bottom:[12,43,16,14],shoes:[8,55,23,5],bag:[25,37,11,12],accessory:[9,28,22,10]}[cat];ctx.drawImage(img,1,1,30,30,...pos);}
    else ctx.drawImage(img,...s);
  }
  wear('shoes');wear('bottom');wear('top');wear('outer');wear('bag');
  poly([[7,13],[11,9],[26,9],[31,14],[32,27],[29,33],[25,32],[25,27],[12,29],[11,33],[7,31],[6,25]],hair);
  box(17,26,7,6,shadow);box(18,28,5,3,skin);
  poly([[10,12],[27,12],[30,16],[30,23],[26,27],[23,29],[16,29],[12,27],[9,23],[9,17]],shadow);
  poly([[10,13],[26,13],[29,16],[29,23],[25,26],[22,27],[15,26],[11,23]],skin);
  poly([[6,14],[7,10],[9,9],[10,6],[15,5],[17,3],[23,3],[26,5],[29,6],[30,9],[32,12],[32,19],[29,22],[27,17],[25,16],[24,12],[21,16],[16,16],[17,13],[13,17],[9,18],[9,22],[6,20]],hair);
  poly([[8,12],[10,8],[16,6],[22,5],[27,8],[20,7],[15,9],[12,9],[11,12]],'#895f48');
  box(17,5,5,1,'#ae8060');box(8,22,2,4,'#795642');box(29,22,2,5,'#795642');
  box(13,19,2,3,'#463837');box(23,19,2,3,'#463837');box(15,24,3,1,'#efac8f');box(24,23,3,1,'#efac8f');box(19,24,3,1,'#9d6251');
  wear('accessory'); return c;
}
function scene(c,state) {
  c.width=232;c.height=111;
  const {box,poly,line}=brush(c), rainy=state==='rain', cold=state==='cold', sky=rainy?'#aec5c8':cold?'#c8dce1':'#bfe1dc';
  box(0,0,232,111,sky);
  function cloud(x,y,s) {const color=rainy?'#dae2da':'#f8f5dc';[[0,3,27,3],[4,1,6,3],[8,0,9,5],[16,2,7,3]].forEach(([a,b,w,h])=>box(x+a*s,y+b*s,w*s,h*s,color));}
  cloud(8,19,1);cloud(41,5,1);cloud(127,18,1);cloud(197,9,1);cloud(162,35,1);
  if(!rainy){const yellow='#f4d47c';poly([[177,11],[184,11],[187,14],[187,20],[184,23],[177,23],[174,20],[174,14]],yellow);box(177,13,6,1,'#ffe6a0');}
  poly([[0,56],[18,49],[28,52],[49,41],[67,44],[96,29],[105,29],[123,39],[142,38],[165,49],[191,43],[216,51],[232,46],[232,74],[0,74]],'#94beb1');
  box(99,15,1,17,'#709f97');box(97,21,5,3,'#709f97');box(98,25,3,7,'#709f97');box(99,12,1,4,'#769d99');
  poly([[0,60],[18,54],[38,63],[57,51],[70,53],[95,43],[113,52],[126,47],[155,54],[181,48],[199,56],[214,52],[232,58],[232,82],[0,82]],'#80a994');
  for(const [x,y,w,h] of [[0,50,12,23],[14,55,9,16],[41,50,10,17],[146,53,11,15],[161,47,9,19],[176,51,13,19],[197,47,11,27],[215,56,8,15]]) {
    box(x,y,w,h,'#a5bcad');box(x+1,y-2,w-2,2,'#99afa3');for(let yy=y+3;yy<y+h-2;yy+=5)for(let xx=x+2;xx<x+w-1;xx+=4)box(xx,yy,2,2,'#849f96');
  }
  function house(x,y,w,h,roof,wall) {
    box(x,y,w,h,wall);box(x+w-4,y,4,h,tone(wall,-.13));
    poly([[x-3,y+1],[x+3,y-6],[x+w-4,y-6],[x+w+2,y+1]],roof);box(x-3,y+1,w+5,2,tone(roof,-.21));
    for(let xx=x+3;xx<x+w-4;xx+=8){box(xx,y+5,5,6,'#728782');box(xx+1,y+5,1,5,'#bdd3bd');}
  }
  house(-6,64,23,12,'#b77f68','#e5c9a3');house(16,61,26,15,'#9b8070','#e4cfaa');house(41,65,18,11,'#c58b6c','#eed0a0');house(159,61,26,17,'#c08369','#ead3ae');house(187,64,30,16,'#877e70','#e1c19b');house(218,61,23,18,'#b9826b','#efddbf');
  const leaf=cold?'#9cab91':'#769d75';box(0,76,232,10,'#a3b88a');
  function tree(x,y,s) {
    const b=(a,h,w,d,col)=>box(x+a*s,y+h*s,w*s,d*s,col);
    b(-1,11,3,14,'#856f55');b(1,12,1,11,'#a48968');
    [[-4,1,9,4],[-7,4,15,4],[-9,8,18,7],[-7,15,14,4],[-4,19,9,2]].forEach(([a,h,w,d])=>b(a,h,w,d,tone(leaf,-.17)));
    [[-4,1,9,4],[-7,4,13,5],[-8,9,13,5],[-6,14,11,3]].forEach(([a,h,w,d])=>b(a,h,w,d,leaf));
    b(-4,4,5,2,tone(leaf,.25));b(-6,7,4,2,tone(leaf,.25));b(1,10,3,2,tone(leaf,.15));
  }
  tree(19,49,1);tree(146,55,1);tree(224,39,2);tree(-4,37,2);
  box(0,84,232,2,'#7e926e');box(0,86,232,3,'#c9bd94');box(0,89,232,22,cold?'#dddcc5':'#e5d5ae');
  for(const x of [0,19,38,57,76,152,171,190,209,228]){box(x,77,2,8,'#9d9175');box(x,77,2,1,'#dfd3ae');}
  box(0,79,78,2,'#b1a485');box(152,79,80,2,'#b1a485');
  for(let i=0;i<60;i++){const x=i*37%232,y=92+i*11%18;box(x,y,i%3+1,1,i%4===0?'#c3b898':'#d2c39f');}
  function flower(x,y){box(x,y,1,4,'#7a906e');box(x-1,y-1,3,2,'#d59276');box(x,y-2,1,1,'#eeb493');}
  for(const x of [8,11,42,62,153,156,204,213])flower(x,82+(x%2));
  box(34,80,23,2,'#996e51');box(33,84,25,2,'#92694c');box(36,86,2,5,'#746b55');box(53,86,2,5,'#746b55');
  if(rainy)for(let i=0;i<67;i++){let x=i*41%232,y=i*23%86;line(x,y,x-1,y+3,'#d7e5df');}
}
export function drawScene(c,outfit,state) {
  scene(c,state); const g=c.getContext('2d');g.imageSmoothingEnabled=false;
  g.fillStyle='#b8ac89';g.fillRect(97,96,38,3);g.fillRect(102,99,28,1);
  g.drawImage(character(outfit),90,20,52,81);
  if(outfit.accessory?.style==='umbrella'){g.drawImage(itemSprite(outfit.accessory),117,20,43,43);}
}
export function wordmark(canvas) {
  const letters={P:['11110','10001','10001','11110','10000','10000','10000'],I:['111','010','010','010','010','010','111'],X:['10001','10001','01010','00100','01010','10001','10001'],E:['11111','10000','10000','11110','10000','10000','11111'],L:['10000','10000','10000','10000','10000','10000','11111'],D:['11110','10001','10001','10001','10001','10001','11110'],A:['01110','10001','10001','11111','10001','10001','10001'],Y:['10001','10001','01010','00100','00100','00100','00100']};
  canvas.width=49;canvas.height=7;const {box}=brush(canvas);let x=0;
  for(const ch of 'PIXEL DAY'){if(ch===' '){x+=4;continue};const rows=letters[ch];rows.forEach((row,y)=>[...row].forEach((v,i)=>{if(v==='1')box(x+i,y,1,1,'#313c34')}));x+=rows[0].length+1;}
}
