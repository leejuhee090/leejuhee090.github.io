// Private review assets can be installed locally or imported by the administrator.
// No user profile, server, external endpoint or image upload.
const $=id=>document.getElementById(id),dir='./assets/admin-review/'
const manifest=await fetch(dir+'manifest.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null)
const bundled=manifest?.schema===1&&manifest?.source==='D3-A'&&manifest.privateReview===true
const assetsInstalled=bundled
const keys={top:'01-Tops.jpg',outer:'02-Outerwear.jpg',bottom:'03-Pants.jpg',skirt:'04-Skirts.jpg',dress:'05-Dresses.jpg',shoes:'06-Shoes.jpg',bag:'07-Bags.jpg',jewelry:'08-Jewelry.jpg'}
let db
function database(){return db??=new Promise((resolve,reject)=>{const r=indexedDB.open('pixelday-admin-review',1);r.onupgradeneeded=()=>r.result.createObjectStore('images');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
async function read(key){const d=await database();return new Promise((res,rej)=>{const q=d.transaction('images').objectStore('images').get(key);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})}
async function write(key,value){const d=await database();return new Promise((res,rej)=>{const tx=d.transaction('images','readwrite'),s=tx.objectStore('images');value?s.put(value,key):s.delete(key);tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error)})}
function urlFrom(blob){return URL.createObjectURL(blob)}
const current=new Map()
function show(img,empty,url,isBlob=false){
 const prior=current.get(img);if(prior)URL.revokeObjectURL(prior)
 current.delete(img);img.hidden=true;empty.hidden=false
 img.onload=()=>{img.hidden=false;empty.hidden=true}
 img.onerror=()=>{img.hidden=true;empty.hidden=false}
 if(isBlob)current.set(img,url)
 img.src=url
}
function valid(file){return file&&/^image\/(jpeg|png|webp)$/.test(file.type)&&file.size<=10*1024*1024}
function install(prefix,key,filePath){
 const img=$(prefix+'Image'),empty=$(prefix+'Empty'),input=$(prefix+'File'),reset=$(prefix+'Reset')
 const status=$('bodyReviewStatus')
 async function load(){try{const blob=await read(key);if(blob){show(img,empty,urlFrom(blob),true);return}}catch{}if(assetsInstalled)show(img,empty,dir+filePath);else{img.hidden=true;empty.hidden=false}}
 input.onchange=async()=>{const file=input.files[0];input.value='';if(!valid(file)){status.textContent='PNG, JPG 또는 WebP 10MB 이하의 검수 이미지를 선택해 주세요.';return}try{await createImageBitmap(file).then(b=>b.close());await write(key,file);show(img,empty,urlFrom(file),true);status.textContent='현재 브라우저에만 검수 이미지를 저장했어요.'}catch{status.textContent='검수 이미지를 저장하지 못했어요.'}}
 reset.onclick=async()=>{try{await write(key,null);await load();status.textContent='등록된 비공개 원본을 다시 표시합니다.'}catch{status.textContent='복원하지 못했어요.'}}
 void load()
}
install('body360','body360','body360.jpg')
install('bodyAnchors','bodyAnchors','anchors.jpg')
const quality=$('qualityCategory'),qm=$('qualityMode'),nativeKeys={top:'native-Tops.jpg',outer:'native-Outerwear.jpg',bottom:'native-Pants.jpg',skirt:'native-Skirts.jpg',dress:'native-Dresses.jpg',shoes:'native-Shoes.jpg',bag:'native-Bags.jpg',jewelry:'native-Jewelry.jpg'},qi=$('qualityImage'),qe=$('qualityEmpty'),qs=$('qualitySummary')
let qRev=0
async function selectQuality(){
 const token=++qRev,cat=quality.value,mode=qm.value,entry=mode==='native'?nativeKeys[cat]:keys[cat]
 qs.textContent=quality.selectedOptions[0].textContent+(mode==='native'?' · 실제 원본 바디 기반 입체 품질 개선 검수':' · 기존 데이터 37종 중 해당 분류 / 가변 3D 근사 검수표')
 try{const file=await read('quality-'+mode+'-'+cat);if(token!==qRev)return;if(file){show(qi,qe,urlFrom(file),true);return}}catch{}
 if(token===qRev){if(entry&&assetsInstalled)show(qi,qe,dir+entry);else{qi.hidden=true;qe.hidden=false;qe.textContent='이 분류의 원본 바디 입체 개선 검수 자료는 아직 없어요.'}}
}
quality.onchange=selectQuality;qm.onchange=selectQuality
$('qualityFile').onchange=async e=>{const file=e.target.files[0],cat=quality.value,mode=qm.value;e.target.value='';if(!valid(file)){qs.textContent='PNG, JPG 또는 WebP 10MB 이하를 선택하세요.';return}try{await createImageBitmap(file).then(b=>b.close());await write('quality-'+mode+'-'+cat,file);await selectQuality()}catch{qs.textContent='검수표 저장 실패'}}
$('qualityReset').onclick=async()=>{try{await write('quality-'+qm.value+'-'+quality.value,null);await selectQuality()}catch{qs.textContent='복원 실패'}}
void selectQuality()
if((bundled||manifest?.runtimeV2===true)&&manifest.bodyViewer===true)$('body3DLink').hidden=$('quality3DLink').hidden=false

// Responsive manager workspace. Hash links are stable across reload/deep links.
const sections=[...document.querySelectorAll('main>section')],links=[...document.querySelectorAll('main>nav a[href^="#"]')]
function selectTab(){const id=location.hash.slice(1);const chosen=sections.some(s=>s.id===id)?id:'bodyReview'
 for(const s of sections)s.hidden=s.id!==chosen
 for(const a of links)a.getAttribute('href')==='#'+chosen?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')
}
window.addEventListener('hashchange',selectTab);selectTab()
