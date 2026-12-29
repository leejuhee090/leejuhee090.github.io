const fs=require('fs'),png=f=>'data:image/png;base64,'+fs.readFileSync(f+'.png').toString('base64')
const ink='#392029',skin='#ffdbbd',h='#512e2b',rose='#ff9586'
const e=(x,y,a,b,c,s='none',w=0)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>'
const d=(a,c='none',s=ink,w=6)=>'<path d="'+a+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>'
const flat=(a,c)=>d(a,c,'none',0)
const pair=a=>a+'<g transform="translate(550 0) scale(-1 1)">'+a+'</g>'
const wrap=a=>'<g stroke-linejoin="round" stroke-linecap="round">'+a+'</g>'
const sticker=wrap(
d('M275 58C148 50 66 138 71 261Q76 327 44 363Q48 413 117 413Q148 461 211 415L339 415Q402 461 433 413Q502 413 506 363Q474 327 479 261C484 138 402 50 275 58Z',h,ink,13)+
pair(e(115,307,32,33,skin,ink,10))+
d('M112 256Q100 120 273 118Q445 120 438 256L438 314C438 457 112 457 112 314Z',skin,ink,11)+
d('M91 251C94 125 158 73 275 73C392 73 456 128 459 248Q395 238 352 169L355 213Q325 209 307 181Q244 255 141 245L171 210Q130 248 91 251',h,h,6)+
pair(d('M141 170Q180 117 229 112','none','#92584a',15)+d('M67 363Q109 372 118 331','none',ink,9)))
const print=wrap(flat('M73 244C73 -2 465 -6 472 231Q465 341 512 381Q447 448 277 402Q125 451 37 383Q78 323 73 244','#37202c')+
pair(e(112,296,28,32,'#ff9972'))+
flat('M113 221Q122 125 260 131Q440 140 436 251C459 470 91 467 113 221','#ffbb88')+
flat('M89 256Q71 69 275 61Q496 80 455 267Q382 231 346 135L338 204L305 177Q241 242 89 256','#37202c')+
pair(d('M69 383Q95 361 98 340','none','#a75559',8))+
d('M370 139l39 42M385 124l39 42','none','#fcd562',10))
const sketch=wrap(d('M68 306Q81 235 86 202C95 5 449 15 465 219Q469 314 502 386Q475 428 407 419Q361 454 300 411L242 409Q204 447 138 418Q59 433 47 379Z','#ac7154','#502822',6)+
d('M127 219C101 339 141 409 277 414Q446 409 420 214Q352 151 287 136Q194 158 127 219','#fff4dc','#502822',6)+
d('M99 232C113 121 191 89 290 89Q419 103 438 238Q397 224 362 169Q369 215 388 231Q321 220 291 157Q276 218 189 241Q213 213 212 188Q187 242 99 252','#ac7154','#532e26',5)+
flat('M93 211Q140 80 290 77Q410 87 448 211L419 187Q281 63 107 219','#ac7154')+
pair(d('M113 196Q129 137 195 113M110 332Q109 380 82 390M137 362Q137 393 114 402M143 182L185 146','none','#75402b',4))+
d('M232 77Q258 40 308 53M276 78Q300 43 335 63','none','#512821',5))
const sq=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>'
function pixel(angry){
let s=''
const rows=['                xxxxxxx','            xxxxhhhhhhh','          xxhhhhhhhhhhh','        xxhhhhhhhhhhhhh','       xhhhhhhhhhhhhhhh','      xhhhhhhhhhhhhhhha','     xhhhhhhhhhhhhhhhaa','    xhhhhhhhhhhhhhhhaaa','    xhhhhhlllhhhhhhaaaf','   xhhhllllhhhhhhhaaaff','   xhhlllhhhhhhhaaaafff','   xhhhhhhhhhhaaaafffff','   xhhhhhhhaaaaafffffff','   xhhhhhaaaaffffffffff','   xhhhhaafffffffffffff','   xhhhaaffffffffffffff','   xhhhafffffffffffffff','   xhhhafffffffffffffff','   xhhhafffffffffffffff','   xhhhafffffffffffffff','   xhhhafffffffffffffff','   xhhhafffffffffffffff','  xhhhhafffffffffffffff','  xhhhhafffffffffffffff',' xhhhhhafffffffffffffff',' xhhhhaasffffffffffffff','xhhhaaaaasfffffffffffff','xhhhaaaaaassfffffffffff',' xhaaaaaaaaasssffffffff','  xxaaaaaaaxxxxssssssss','    xxxxxxx    xxxxxxxx']
let map={x:'#271d32',h:'#603850',a:'#41253c',l:'#a75b64',f:'#ffe1c6',s:'#ec9887'}
rows.forEach((r,y)=>[...r].forEach((c,x)=>{if(map[c])s+=sq(45+x*10,53+y*12,11.8,13.8,map[c])}))
s+=sq(195,292,20,20,ink)+sq(155,325,30,10,rose)+sq(269,318,6,7,ink)+sq(261,325,9,7,ink)+sq(253,332,9,7,ink)
if(angry)s+=sq(205,264,11,8,ink)+sq(216,272,11,8,ink)
return '<g shape-rendering="crispEdges">'+pair(s)+'</g>'}
function face(i,anger){
let x=[202,213,192,212][i],y=[301,303,298,292][i],r=[12,9,10,9][i],w=[8,6,7,6][i]
let marks=anger?pair(d('M'+x+' '+(y-35)+'l24 13','none',ink,w)):''
if(i===3)return wrap(marks)
if(i===4)return pixel(anger)
return [sticker,sketch,print][i]+wrap(marks+pair(e(x,y,r,r,ink)+(i===1?d('M163 330l7 -10M174 330l7 -10M185 330l7 -10','none',rose,4):e(x-24,y+26,18,8,i===0?'#ffa592':'#fb674e')))+d('M256 328L275 314L294 328','none',ink,w))
}
const image=(f,size)=>'<image width="550" height="'+size+'" xlink:href="'+png(f)+'"/>'
const names=['스티커','연필선','색종이','클레이','도트']
const texts=['굵은 테두리','가는 선과 빗금','윤곽 없는 색면','Blender 입체','픽셀 아트']
let svg='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1550" height="1170" font-family="Noto Sans CJK KR"><defs><g id="body">'+image('fit',875)+'</g><g id="toy">'+image('toy',550)+'</g></defs>'+sq(0,0,1550,1170,'white')
function text(x,y,t,size=24,fill=ink){return '<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="'+size+'" font-weight="bold" fill="'+fill+'">'+t+'</text>'}
svg+=text(775,58,'PIXEL DAY    /    기본 표정과 화난 표정',32)
for(let i=0;i<5;i++){
const x=25+i*302
svg+=text(x+146,120,'0'+(i+1)+'   '+names[i],28)+text(x+146,156,texts[i],20,'#726575')
for(let j=0;j<3;j++){
let ty=[182,462,736][j],scale=j===2?.46:.55
svg+='<rect x="'+x+'" y="'+ty+'" width="292" height="'+(j===2?406:261)+'" rx="20" fill="'+['#fff1e8','#ffefd9','#ffebee','#eeeaff','#e3f5ee'][i]+'"/><g transform="translate('+(x+146-275*scale)+' '+(ty-(j===2?7:10))+')scale('+scale+')">'+(j===2?'<use xlink:href="#body"/>':'')+(i===3?'<use xlink:href="#toy"/>':'')+face(i,j===1)+'</g>'
}}
fs.writeFileSync('study.svg',svg+'</svg>')
