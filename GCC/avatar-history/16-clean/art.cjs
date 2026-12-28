const sin=Math.sin
const fs=require('fs')
const looks=[
 ['블루블랙 생머리','가운데 가르마와 긴 생머리','131323 232239 38374e 696985 b6b7d7'],
 ['밀크티 레이어드','길게 쓸어 넘긴 사이드뱅','3b2025 6c3e38 96594b ce8970 ffdbad'],
 ['체리 웨이브','옆으로 넘긴 앞머리와 큰 S컬','311625 542337 77334c b95e78 f9afad'],
 ['흑발 히메컷','수평으로 자른 앞머리와 옆선','12121c 242331 343342 606079 c2c1de'],
 ['모카 보브','턱선을 감싸는 둥근 C컬','321e25 503035 774744 b67966 f8c3a0'],
 ['내추럴 하이 번','귀 옆을 정리한 올림머리','221724 392531 543644 966272 edb594']]
const shape=(d,c,w=0,o=1)=>'<path d="'+d+'" fill="'+c+'" stroke="'+(w?'var(--a)':'none')+'" stroke-width="'+w+'" opacity="'+o+'"/>'
const line=(d,c='var(--a)',w=1,o=1)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" opacity="'+o+'"/>'
const flip=x=>'<g transform="translate(450 0) scale(-1 1)">'+x+'</g>'
const both=x=>x+flip(x)
const [a,b,c,d,e]='abcde'.split('').map(l=>'var(--'+l+')')
function make(k){
const [title,blurb,pal]=looks[k], colors=pal.split(' ')
const svg=x=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 450 600" width="900" height="1200" stroke-linecap="round" stroke-linejoin="round" style="'+colors.map((p,i)=>'--'+'abcde'[i]+':#'+p).join(';')+'">'+x+'</svg>'
const tail=[
'M225 64C-4 49 117 365 56 524Q66 529 85 500L74 530Q145 511 225 520',
'M225 61C37 35 85 299 36 397Q54 393 70 376Q61 413 31 437Q97 438 119 412Q130 447 225 459',
'M225 56C81 21 41 147 61 244C88 365 3 302 45 410Q68 464 51 490Q84 484 87 466Q91 519 136 543L225 531',
'M225 60C41 42 80 273 59 527L225 533',
'M225 57C77 45 52 179 76 288Q87 346 149 350L225 350',
'M225 63C73 56 63 231 124 277Q149 313 225 313'][k]
let back=both(shape(tail+'Z',a,1.7)),hair='',ink='',light='',fringe=''
if(k===5){
back+=shape('M163 93C135 77 143 23 178 29C195 2 234 10 244 22C283 4 317 45 291 77Q287 116 163 93',b,2)
back+=shape('M158 65Q149 26 180 33Q178 65 214 78Q182 75 158 65M191 28Q229 2 261 51Q221 26 191 28',c)
back+=line('M180 32Q213 64 267 73M164 39Q200 72 249 77M214 17Q255 17 277 67M246 24Q265 34 286 62',a,1.4)
back+=shape('M190 27Q212 12 234 26L222 24L225 29L207 25L209 30Z M260 34Q278 31 285 48L275 43L277 48Z',d)
}
// Each silhouette has a separate cut line around the cheeks and shoulders.
let side=[
'M225 61 C171 50 85 92 78 197 C70 290 99 393 43 530 Q63 519 78 491L64 539Q113 499 125 440L120 486Q158 419 122 304C97 214 116 161 188 140Q213 131 225 113Z',
'M225 60C118 37 53 147 78 272Q98 385 38 426Q84 416 95 374Q96 422 61 455Q111 453 133 392Q137 430 158 435C138 390 156 361 122 296Q83 198 152 151Q201 149 225 110Z',
'M225 57C129 31 51 121 67 218C82 300 14 301 54 373C96 449 20 455 65 512Q58 489 78 477Q88 521 149 520C78 489 163 455 116 385C90 334 169 327 122 259Q95 195 139 165Q191 157 225 118Z',
'M225 62Q79 46 73 208L61 539L106 544L114 351L116 532L135 526L119 220Q121 162 225 129Z',
'M225 58C127 41 56 134 72 261Q81 349 156 356Q134 346 130 332Q149 346 166 340C83 314 82 169 177 152Q212 136 225 118Z',
'M225 65C155 60 85 95 86 197Q87 242 114 265Q104 221 132 185C150 151 197 161 225 117Z'][k]
hair=both(shape(side,b,1.8))
hair+=shape('M202 72Q224 56 245 69L242 108L225 116L205 102Z',b)
let temple='M224 66Q111 62 85 189Q116 127 172 113L155 126Q203 111 224 78Z'
hair+=both(shape(temple,c,0,.86))
for(let i=0;i<6;i++){
let x=225-i*5
ink+=both(line('M'+x+' '+(63+i*7)+' Q'+(97+i*9)+' '+(69+i*14)+' '+(80+5*i)+' '+(200+3*i),i%3?a:d,i%3?.85:.65,.51))
}
let lock=[
'M84 200C74 312 111 394 64 494Q111 430 102 316L112 345Q94 259 110 205Q86 262 96 317Z',
'M81 210C87 262 123 358 67 405Q125 377 103 287Q121 330 114 365Q136 329 111 283Z',
'M79 190C78 267 110 247 68 309Q48 341 90 391Q63 338 103 316Q122 298 98 264Q73 228 104 183Z M77 453Q113 423 88 381Q131 429 93 469Q107 445 105 439Z',
'M82 202L73 525L92 489L94 295L102 330L104 195Z',
'M81 200Q76 328 138 339Q102 309 105 258L95 287Z',
'M105 148Q81 207 103 237Q93 211 124 164Z'][k]
hair+=both(shape(lock,c))
if(k===2)hair+=both(shape('M63 331Q45 353 78 397Q65 377 86 352Q111 322 92 291Q96 312 63 331M83 417Q78 435 57 447Q36 465 45 494Q48 470 73 462Q105 446 83 417',b,1.4))
if(k===3)hair+=both(shape('M109 170Q89 260 96 322L106 321L140 315Q123 240 134 184Z',b,1.8)+line('M115 203L117 314M129 251L133 309',c,2))
// Broken brush strokes across the crown, with a second, smaller reflected light.
let sheen='M96 146Q118 103 164 90L148 101L170 94L144 110L154 107L128 123L134 114L114 134L117 127Z'
light+=both(shape(sheen,d,0,.59)+shape('M118 123L138 105L129 116L143 109L128 122L132 116Z M151 102L158 98L152 104Z',e,0,.75))
light+=both(line('M102 145Q123 110 178 91M110 135Q134 116 144 114',d,1,.66))
if(k===2)light+=both(shape('M59 324Q66 308 86 303L81 311L92 303L85 318L74 321L79 314Z M81 450L94 434L92 444L105 430Q100 446 81 450',d,0,.78))
if(k===0||k===3)light+=both(shape('M84 233L89 306L93 278L98 315L91 355L91 323L86 341Z',d,0,.31))
if(k===0||k===5){
fringe+=both(shape('M225 84Q221 126 181 143Q111 167 112 227Q123 175 177 156Q214 140 225 113Z',b,1.1))
}
if(k===1||k===4){
fringe+=shape('M280 91C244 53 167 78 122 147Q86 203 108 277Q110 200 165 178Q229 157 248 125Q256 115 266 130C273 194 341 166 343 246Q368 176 311 126Q289 102 280 91',b,1.7)
fringe+=shape('M265 92Q186 75 122 177Q155 147 181 142L167 154Q234 133 265 92',c)
fringe+=line('M272 88Q186 81 120 191M269 102C227 161 117 150 115 255M275 112Q279 156 340 184',a,1.2)
fringe+=shape('M131 153Q160 107 217 97L194 108L218 102L185 117L191 109L169 125L176 115Z',d,0,.83)
fringe+=line('M151 136L182 114M162 131L176 120M188 112L197 107',e,1.6,.87)
if(k===1)fringe=flip(fringe)
}
if(k===2){
 fringe+=shape('M112 200C116 122 168 72 230 73Q318 83 338 210C318 165 293 175 275 139Q282 157 305 185Q261 175 239 128C224 159 185 182 152 178Q184 167 195 144Q169 173 141 176Q120 184 112 200Z',b,1.4)
 fringe+=shape('M139 156Q170 92 232 87Q204 100 196 112L207 108Q188 132 139 156M249 88Q284 98 306 144Q269 126 249 88',c)
 fringe+=line('M240 97Q211 157 159 173M248 105Q259 153 289 172',a,1.15)
 fringe+=shape('M155 136Q176 111 198 109L188 117L200 114L171 133L176 124Z M267 109L285 119L282 119L293 131L275 122Z',d,0,.72)
}
if(k===3){
fringe+=shape('M108 189Q119 65 225 69Q330 77 342 192L315 190L310 174L310 191L256 188L251 163L251 188L198 188L195 176L194 188L143 191L141 177L138 190Z',b,1.8)
fringe+=shape('M125 163Q147 76 225 73Q292 79 329 165Q302 123 265 120L264 131L223 120Q177 120 125 163',c)
for(let i=0;i<7;i++){let u=126+i*32;fringe+=line('M'+(225+(u-225)*.36)+' 87Q'+u+' 126 '+u+' '+(178+7*sin(i)),a,i%2?1:.65,.75)}
fringe+=shape('M134 140Q165 114 231 118L218 123L251 121L255 125L265 122L302 135L285 135L292 140L266 135L257 138L213 131L210 135L182 132L178 137L156 135Z',d,0,.75)
fringe+=line('M186 126L208 124M249 128L263 130M158 132L169 129',e,2)
}
// Keep texture inside the outline, including at narrow temples.
const mask='<defs><clipPath id="sil"><path d="'+side+'"/><path transform="translate(450 0) scale(-1 1)" d="'+side+'"/></clipPath></defs>'
const flow=['M86 211C77 314 119 391 67 503Q110 425 96 323Z','M86 218Q132 334 71 431Q127 378 86 218','M83 205C116 297 48 302 70 354C60 295 130 284 83 205','M84 235L71 525L85 472Z','M85 196Q62 302 135 341Q73 296 85 196','M98 175Q112 120 174 104Q109 133 98 175'][k]
ink+=both(shape(flow,a,0,.58))
ink=mask+'<g clip-path="url(#sil)">'+ink+'</g>'
let front='<g id="blocks">'+hair+'</g><g id="ink">'+ink+'</g><g id="glints">'+light+'</g><g id="fringe">'+fringe+'</g>'
for(const [layer,markup] of Object.entries({front,back})){
let out=svg(markup)
colors.forEach((v,i)=>out=out.replaceAll('var(--'+'abcde'[i]+')','#'+v))
fs.writeFileSync('assets/'+(k+1)+'-'+layer+'.svg',out)
}
}
looks.forEach((_,i)=>make(i));fs.writeFileSync('looks.json',JSON.stringify(looks))
