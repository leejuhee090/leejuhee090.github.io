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
const names=['마을 친구','자수 인형','두 색 판화','레트로 만화','동화책']
const texts=['타원 눈과 작은 코','실밥과 펠트','선과 망점','파이 모양 눈','파스텔 색연필']
const defs='<defs><radialGradient id="cap" cx=".38" cy=".25" r=".74"><stop stop-color="#995236"/><stop offset="1" stop-color="#4a211e"/></radialGradient><radialGradient id="face" cx=".46" cy=".34" r=".72"><stop stop-color="#fff1c9"/><stop offset="1" stop-color="#fcaf80"/></radialGradient><pattern id="dots" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="2" fill="#ffe8be"/></pattern><pattern id="thread" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 0L5 5" stroke="#fee3bc" opacity=".23" stroke-width="2"/></pattern></defs>'
const bob='M67 260C64 -31 486 -31 483 260Q479 327 506 373Q488 437 275 402Q62 437 44 373Q71 327 67 260Z'
const fringe='M86 245 C99 39 429 24 464 242Q374 253 339 172Q335 204 346 217Q291 202 267 167Q209 242 86 245Z'
function alt(i,a){
let f='',black='#2e1a20'
function brows(x,y,w=7,col=black){
 return a?pair(d('M'+x+' '+y+'l27 13','none',col,w)):''
}
function mouth(y,w=6,col=black){return d('M259 '+y+'l16 -11 16 11','none',col,w)}
if(i===0){
 f=flat(bob,'#532721')+pair(e(114,300,34,33,'#fca674'))+e(275,273,164,144,'url(#face)')+
 flat('M73 244C59 -16 487 -15 477 244Q402 235 363 168Q372 204 389 215Q326 202 301 159Q263 227 176 230L199 195Q145 240 73 244','url(#cap)')+
 pair(e(202,290,28,38,'#fffdf2')+e(209,288,20,34,'#382328')+e(202,274,6,7,'white')+e(165,339,22,10,'#ff8b73')+e(162,337,3,3,'#ffe3bf')+e(173,334,3,3,'#ffe3bf'))+
 flat('M275 298L261 318H287Z','#e97640')+brows(183,240)+mouth(351,5)
}
if(i===1){
 const fringe2='M98 221Q115 80 275 80Q435 80 452 221Q433 260 389 217Q371 246 334 217Q297 250 275 217Q244 251 214 217Q174 247 157 217Q112 252 98 221Z'
 f=flat(bob,'#774136')+pair(e(123,348,76,73,'#774136'))+e(275,277,160,138,'#ffe3c3')+flat(fringe2,'#774136')+
 '<g stroke-dasharray="8 9">'+d(bob,'none','#b57c59',4)+d(fringe2,'none','#c18b68',4)+e(275,280,150,124,'none','#bc7751',3)+'</g>'+
 pair(e(204,298,13,14,ink)+e(201,295,3,3,'#fff')+e(170,332,22,13,'#ef8d80')+d('M157 331l7 -6M166 334l7 -7M175 335l7 -7','none','#ffd3b2',3))+
 flat(bob,'url(#thread)')+brows(195,260)+mouth(330,6)
}
if(i===2){
 const navy='#222747',red='#ef5037'
 f=flat('M53 389L102 133 209 52 353 60 451 131 495 385 366 417 149 417Z',navy)+
 flat('M124 224L312 122 428 230 413 355 337 409 222 409 136 358Z','#ffe8be')+
 flat('M117 245L160 143 326 89 431 237 331 187 334 217 291 187 181 251 211 210Z',navy)+flat('M89 372L122 160 217 85 333 82 438 160 461 377 415 347 408 235 309 118 149 209 131 367Z','url(#dots)')+
 pair(e(201,292,11,15,navy)+e(160,333,15,16,red))+
 flat('M274 291L261 313H278Z',red)+brows(187,251,9,navy)+mouth(350,7,navy)
}
if(i===3){
 const black='#29202c'
 f=flat(bob,black)+pair(e(131,346,92,78,black)+e(108,289,31,36,'#ffd2a2'))+
 d('M112 296Q106 157 211 170Q254 166 275 225Q296 166 339 170Q444 157 438 296C457 453 93 453 112 296Z','#ffe0b6',black,7)+
 pair(flat('M221 276L195 288L222 295C222 344 171 337 171 286C171 233 220 231 221 276',black)+d('M175 263L158 250M183 254L170 237','none',black,6)+e(163,337,21,9,'#f78764')+d('M94 186Q111 127 158 113','none','#645567',11))+
 e(275,309,11,8,black)+brows(190,221,8)+mouth(355,8)
}
if(i===4){
 const brown='#75413a'
 f=flat(bob,'#b56a4c')+e(275,265,159,149,'#ffe5c4')+flat(fringe,'#b56a4c')+
 pair(d('M116 253Q89 286 113 342T79 399M112 158Q164 80 237 86M130 181Q160 137 184 127','none','#d38a67',9)+e(195,296,8,11,brown)+e(161,332,19,13,'#ff9280')+d('M180 348l1 0M195 343l1 0M204 352l1 0','none','#b86747',5))+
 brows(184,259,5,brown)+mouth(332,5,brown)
 let r=91;const rnd=()=>((r=r*16807%2147483647)/2147483647)
 f+='<clipPath id="mask'+a+'">'+flat(bob,'white')+'</clipPath><g clip-path="url(#mask'+a+')" opacity=".24">'
 for(let j=0;j<2400;j++){let x=~~(rnd()*490+35),y=~~(rnd()*370+49);f+=d('M'+x+' '+y+'l4 -5','none',rnd()>.4?'#ffe4b5':'#b66044',1.5)}
 f+='</g>'
}
return wrap(f)}
let svg='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1550" height="1170" font-family="Noto Sans CJK KR"><defs><g id="body">'+image('fit',875)+'</g><g id="toy">'+''+'</g></defs>'+sq(0,0,1550,1170,'white')
function text(x,y,t,size=24,fill=ink){return '<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="'+size+'" font-weight="bold" fill="'+fill+'">'+t+'</text>'}
svg+=defs+text(775,58,'PIXEL DAY    /    기본 표정과 화난 표정',32)
for(let i=0;i<5;i++){
const x=25+i*302
svg+=text(x+146,120,String(i+6).padStart(2,'0')+'   '+names[i],28)+text(x+146,156,texts[i],20,'#726575')
for(let j=0;j<3;j++){
let ty=[182,462,736][j],scale=j===2?.46:.55
svg+='<rect x="'+x+'" y="'+ty+'" width="292" height="'+(j===2?406:261)+'" rx="20" fill="'+['#fff1e8','#ffefd9','#ffebee','#eeeaff','#e3f5ee'][i]+'"/><g transform="translate('+(x+146-275*scale)+' '+(ty-(j===2?7:10))+')scale('+scale+')">'+(j===2?'<use xlink:href="#body"/>':'')+alt(i,j===1)+'</g>'
}}
fs.writeFileSync('more.svg',svg+'</svg>')
