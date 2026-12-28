// Camera-space analog control. It sends a vector, not a character mesh or a position.
const pad=document.getElementById('analogPad'),knob=document.getElementById('analogKnob')
if(pad&&knob){
 let pointer=null
 function set(x,y){
  const length=Math.hypot(x,y)
  if(length>1){x/=length;y/=length}
  knob.style.transform='translate('+x*32+'px,'+y*32+'px)'
  window.__room3d?.setAnalogInput(x,-y)
 }
 function update(e){
  if(e.pointerId!==pointer)return
  const r=pad.getBoundingClientRect()
  set((e.clientX-r.left-r.width/2)/38,(e.clientY-r.top-r.height/2)/38)
 }
 function release(e){
  if(e&&e.pointerId!==pointer)return
  pointer=null
  set(0,0)
 }
 pad.addEventListener('pointerdown',e=>{
  if(pointer!==null||e.button!==0)return
  e.preventDefault();pointer=e.pointerId;pad.setPointerCapture(e.pointerId);update(e)
 })
 pad.addEventListener('pointermove',update)
 for(const event of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(event,release)
 window.addEventListener('blur',()=>release())
 document.addEventListener('visibilitychange',()=>{if(document.hidden)release()})
}
