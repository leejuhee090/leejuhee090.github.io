import {frameColors} from './live-camera-colors.mjs'
export function setupLiveCamera({dialog,onCapture}){
 const $=id=>document.getElementById(id),panel=$('liveCameraPanel'),video=$('liveCameraVideo'),open=$('openLiveCamera'),snap=$('captureLivePhoto'),cancel=$('closeLiveCamera'),status=$('liveCameraStatus'),palette=$('liveCameraColors'),visual=$('liveScanVisual')
 const sample=document.createElement('canvas');sample.width=96;sample.height=96
 const g=sample.getContext('2d',{willReadFrequently:true})
 let stream=null,timer=null,epoch=0,active=false,capturing=false,previous=''
 const stop=({hide=true}={})=>{
  active=false;capturing=false;++epoch;clearTimeout(timer);timer=null
  if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}
  video.pause();video.srcObject=null
  snap.disabled=true;visual.hidden=true;palette.replaceChildren();previous=''
  if(hide)panel.hidden=true
  open.disabled=false
 }
 const scan=(token)=>{
  if(token!==epoch||!active||!stream)return
  if(video.readyState>=2&&video.videoWidth&&video.videoHeight){
   const w=video.videoWidth,h=video.videoHeight
   // Match the visible central 68% guide. No hidden crop or image storage.
   try{
    g.imageSmoothingEnabled=false;g.drawImage(video,w*.16,h*.16,w*.68,h*.68,0,0,96,96)
    const colors=frameColors(g.getImageData(0,0,96,96))
    const key=colors.map(c=>c.hex).join(',')
    if(key!==previous){
     previous=key;palette.replaceChildren(...colors.map(c=>{const el=document.createElement('span');el.className='live-color';el.style.setProperty('--swatch',c.hex);el.textContent=c.hex;el.title='RGBA('+c.rgba.join(', ')+')';return el}))
    }
    snap.disabled=capturing;visual.hidden=false
   }catch{status.textContent='색상 확인이 어려워요. 사진 찍기로 진행할 수 있어요.';visual.hidden=true;snap.disabled=capturing}
  }
  timer=setTimeout(()=>scan(token),350)
 }
 open.onclick=async()=>{
  if(active)return
  stop();active=true;const token=epoch;panel.hidden=false;open.disabled=true
  status.textContent='카메라 권한을 확인하는 중이에요.'
  if(!navigator.mediaDevices?.getUserMedia){stop({hide:false});status.textContent='이 브라우저에서는 카메라 미리보기가 지원되지 않아요. 사진 찍기 또는 앨범을 선택해 주세요.';return}
  try{
   const s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}})
   if(token!==epoch||!active||!dialog.open){s.getTracks().forEach(t=>t.stop());return}
   stream=s;video.srcObject=s
   for(const t of s.getVideoTracks())t.addEventListener('ended',()=>{if(token!==epoch)return;stop({hide:false});status.textContent='카메라 연결이 종료됐어요. 다시 열거나 사진 찍기를 선택해 주세요.'},{once:true})
   await video.play()
   if(token!==epoch||!active)return
   status.textContent='옷을 가이드 안에 맞춰 주세요. 색 후보만 실시간 확인하며 옷 종류는 촬영 후 선택합니다.'
   scan(token)
  }catch{if(token===epoch){stop({hide:false});status.textContent='카메라를 열 수 없어요. 권한을 확인하거나 사진 찍기·앨범을 이용해 주세요.'}}
 }
 snap.onclick=()=>{
  if(!active||capturing||!stream||video.readyState<2||!video.videoWidth)return
  const token=epoch;capturing=true;snap.disabled=true
  const canvas=document.createElement('canvas'),k=Math.min(1,1600/Math.max(video.videoWidth,video.videoHeight))
  canvas.width=Math.round(video.videoWidth*k);canvas.height=Math.round(video.videoHeight*k)
  const capture=canvas.getContext('2d');capture.imageSmoothingEnabled=false;capture.drawImage(video,0,0,canvas.width,canvas.height)
  canvas.toBlob(blob=>{
   if(token!==epoch||!active)return
   if(!blob){status.textContent='사진을 저장하지 못했어요. 다시 시도해 주세요.';capturing=false;snap.disabled=false;return}
   stop();void onCapture(new File([blob],'camera.png',{type:'image/png'}))
  },'image/png')
 }
 cancel.onclick=()=>stop()
 dialog.addEventListener('close',()=>stop())
 dialog.addEventListener('cancel',()=>stop())
 for(const id of ['openAlbum','openCamera','openBackPhoto'])$(id).addEventListener('click',()=>stop())
 window.addEventListener('pagehide',()=>stop())
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
}
