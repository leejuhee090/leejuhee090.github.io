// Shared D-2 body-space fitting guide. Coordinates are the approved skin skeleton,
// not a guess from a single clothing photograph. Neck openings remain independent.
export const GARMENT_GUIDE=Object.freeze({
 schema:1,neck:[0,-1.46,0],shoulderX:.66,shoulderY:-1.73,armholeY:-2.08,
 elbowX:1.1968,elbowY:-2.2859,wristX:1.6378,wristY:-2.7425,clavicleY:-1.595,
 chestY:-2.10,navelY:-2.74,hipY:-2.91,thighX:.34,thighY:-3.38,kneeX:.38,kneeY:-4.26,ankleX:.39,ankleY:-5.041
})
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
export const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)}
const G=GARMENT_GUIDE,dx=G.wristX-G.shoulderX,dy=G.shoulderY-G.wristY,armLen=Math.hypot(dx,dy)
export const armAlong=(x,y)=>(Math.abs(x)-G.shoulderX)*dx/armLen+(G.shoulderY-y)*dy/armLen
// Smooth union of torso/upper-sleeve coverage in the shoulder joint region.
// Unlike an abrupt 0.23 skin-weight cutoff this preserves a continuous armhole.
const smoothMax=(a,b,k)=>{const h=clamp(.5+.5*(a-b)/k);return b+(a-b)*h+k*h*(1-h)}
export function shoulderCoverage(armWeight,torso,arm,sleeve){
 const t=Math.min(torso,(.44-armWeight)*2.8)
 if(sleeve<=0)return Math.min(torso,(.23-armWeight)*3)
 const a=Math.min(arm,(armWeight-.075)*2.8)
 return smoothMax(t,a,.065)
}
export function shoulderAllowance(kind,fit,armWeight,x,y){
 const joint=1-smooth(.02,.38,Math.hypot(Math.abs(x)-G.shoulderX,y-G.shoulderY))
 const shell=/puffer|coat|jacket|fur-high|lapel|belted/.test(kind)?1:/shirt|blouse|cardigan/.test(kind)?.54:.30
 const fitScale=fit==='avantgarde'?1.7:fit==='oversized'?1.35:fit==='slim'?.5:1
 return joint*.038*shell*fitScale*(.55+.45*smooth(.08,.45,armWeight))
}
export const wristLength=armLen
// Monotone garment shoulder envelope: a soft fabric seam follows the natural
// neck-to-upper-arm slope rather than copying the small ball-joint ridge.
const SHOULDER_CURVE=[
 [.35,-1.40],[.45,-1.455],[.55,-1.49],[.67,-1.525],[.80,-1.575],[.95,-1.70],[1.10,-1.87]
]
export function shoulderEnvelope(x){
 const u=Math.abs(x);let i=0;while(i<SHOULDER_CURVE.length-2&&u>SHOULDER_CURVE[i+1][0])i++
 const [a,b]=SHOULDER_CURVE.slice(i,i+2),t=clamp((u-a[0])/(b[0]-a[0]));
 return a[1]+(b[1]-a[1])*t
}
export function shoulderSurfaceLift(x,y,skinTop,sleeve,kind){
 const u=Math.abs(x)
 if(sleeve<=0||u<.34||u>1.10||!Number.isFinite(skinTop))return 0
 const target=shoulderEnvelope(x),distance=Math.max(0,skinTop-y)
 const influence=(1-smooth(.015,.18,distance))*smooth(.34,.45,u)*(1-smooth(.90,1.10,u))
 const cap=/puffer|coat|lapel|belted|fur-high/.test(kind)?.105:.080
 return clamp(target-skinTop,0,cap)*influence
}
