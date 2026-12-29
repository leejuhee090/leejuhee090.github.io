// Align the garment opening without cutting away collar fabric or filling it with skin.
// The rest of the garment and photo hue/alpha are preserved.
export function alignNeckline(canvas,targetY,{halfWidth=48,pivot=545}={}){
 const w=canvas.width,h=canvas.height
 if(w!==550||h!==875||!Number.isFinite(targetY))return canvas
 const g=canvas.getContext('2d',{willReadFrequently:true}),pixels=g.getImageData(0,0,w,h).data
 let oldY=-1
 for(let y=398;y<530;y++){let n=0;for(let x=273;x<=277;x++)if(pixels[(y*w+x)*4+3]>160)n++;if(n>=3){oldY=y;break}}
 if(oldY<0||Math.abs(oldY-targetY)<=1)return canvas
 const c=document.createElement('canvas');c.width=w;c.height=h;c.left=canvas.left||0;c.top=canvas.top||0
 const p=c.getContext('2d');p.drawImage(canvas,0,0)
 const delta=targetY-oldY
 for(let x=275-halfWidth;x<=275+halfWidth;x++){
  const t=1-Math.abs(x-275)/halfWidth,move=delta*t,top=398
  p.clearRect(x,top,1,pivot-top)
  const mid=oldY+move,from=oldY-top,to=mid-top
  if(from>0&&to>0)p.drawImage(canvas,x,top,1,from,x,top,1,to)
  p.drawImage(canvas,x,oldY,1,pivot-oldY,x,mid,1,pivot-mid)
 }
 c.photoFit=canvas.photoFit
 return c
}
