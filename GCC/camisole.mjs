import {needsInnerConfirmation,scoopY,validNecklineFit} from './neckline-fit.mjs'
import {checkChestCoverage,NECKLINE_ANCHORS} from './body-fit-anchors.mjs'
// A candidate needs a fabric island inside a narrowing V, below the neck.
// The local person mask supplies context only. Nothing gets registered here.
const delta=(a,b)=>Math.max(...a.slice(0,3).map((c,i)=>Math.abs(c-b[i])))
export function neckline({data,width:w,height:h},classes,hex){
 if(!classes||classes.length!==w*h||!/^#[0-9a-f]{6}$/i.test(hex))return null
 const base=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))
 const fabric=i=>classes[i]===4&&data[4*i+3]>220
 const main=i=>fabric(i)&&Math.max(...base.map((c,k)=>Math.abs(data[4*i+k]-c)))<54
 const step=Math.max(1,Math.floor(w/320)),d=Math.max(2,Math.round(w*.009))
 let best=null
 for(let y=Math.max(5*d,Math.floor(.09*h));y<h*.73;y+=step){
  for(let x=Math.floor(w*.18);x<w*.82;x+=step){
   const n=y*w+x
   if(!fabric(n)||main(n)||!fabric(n-d)||!fabric(n+d))continue
   const seek=(v,dir)=>{for(let a=d;a<w*.19;a+=step)if(main(v+dir*a)&&main(v+dir*(a+step)))return a;return Infinity}
   const l=seek(n,-1),r=seek(n,1),wide=l+r
   if(wide<w*.035||wide>w*.25||Math.min(l,r)<d*1.6)continue
   const down=n+2*d*w
   if(!main(n+5*d*w)&&!main(n+4*d*w)&&!main(n+7*d*w))continue
   if(seek(down,-1)+seek(down,1)>wide-d)continue
   if(![3,4,5,6,7,8].some(a=>classes[n-a*d*w]===2))continue
   const rgb=i=>Array.from(data.subarray(i*4,i*4+3))
   const c=rgb(n)
   if(delta(c,base)<64||Math.max(delta(c,rgb(n-d)),delta(c,rgb(n+d)))>42)continue
   const score=wide-Math.abs(l-r)-Math.abs(x-w*.5)*.18-Math.abs(y-h*.39)*.08
   if(!best||score>best.score)best={x,y,score}
  }
 }
 return best
}
export function tankPattern(color,back=false,opacity=100,fit=null){
 const c=document.createElement('canvas');c.width=550;c.height=875
 const g=c.getContext('2d')
 // V2 rest coordinates. Only the fabric is rasterized, never skin or hair.
 const hiddenStraps=validNecklineFit(fit)&&fit.opening==='v'
 // Shoulder strap starts are anchored at the V2 shoulder, not the neck height.
 const strapY=hiddenStraps?433:414,outerY=strapY+6,control=Math.round(strapY+(scoopY(fit)-strapY)/.75)
 const left=hiddenStraps?222:242,right=hiddenStraps?328:308,outerLeft=hiddenStraps?210:230,outerRight=hiddenStraps?340:320
 const neck=back?'Q274 454 '+right+' '+strapY:'C260 '+control+' 290 '+control+' '+right+' '+strapY
 const path=new Path2D('M'+left+' '+strapY+' '+neck+' L'+outerRight+' '+outerY+' Q316 467 347 480 L346 571 Q275 585 204 571 L203 480 Q234 467 '+outerLeft+' '+outerY+' Z')
 g.fillStyle=color;g.fill(path)
 g.save();g.clip(path)
 const shade=g.createLinearGradient(203,0,347,0)
 for(const [stop,rgba] of [[0,'#0003'],[.18,'#0000'],[.52,'#fff1'],[.8,'#0000'],[1,'#0003']])shade.addColorStop(stop,rgba)
 g.fillStyle=shade;g.fillRect(202,412,147,174)
 g.strokeStyle='#0003';g.lineWidth=3;g.stroke(path)
 g.restore()
 if(opacity!==100){g.globalCompositeOperation='destination-in';g.fillStyle='rgba(0,0,0,'+opacity/100+')';g.fillRect(0,0,c.width,c.height)}
 c.left=c.top=0;c.photoFit={style:'camisole',source:'estimated-v2-pattern',color,...(!back?{chestCoverage:checkChestCoverage(g.getImageData(0,0,c.width,c.height).data,c.width,c.height)}:{})}
 return c
}
export function splitTank(knit,choice,rgba,createId){
 if(choice!=='yes'||!rgba||!needsInnerConfirmation(knit.garmentRecipe))return [knit]
 const color='#'+rgba.slice(0,3).map(n=>n.toString(16).padStart(2,'0')).join('')
 const group=knit.id
 const tank={id:createId(),name:'나시 · '+knit.name.slice(0,190),cat:'top',layerRole:'inner',layerGroupId:group,
  sleeve:'none',color,colorSamples:{main:[...rgba]},colorAccuracy:1,materialOpacity:100,estimatedPattern:true,
  garmentRecipe:{schema:1,category:'top',kind:'sleeveless',fit:'regular',style:'camisole'},...(validNecklineFit(knit.necklineFit)?{necklineFit:{...knit.necklineFit}}:{})}
 if(group){
  const front=tankPattern(color,false,100,tank.necklineFit)
  if(!front.photoFit.chestCoverage.covered)throw new Error('나시 앞면의 가슴 가림 범위를 확인해주세요.')
  tank.sprite=front.toDataURL()
  tank.backSprite=tankPattern(color,true,100,tank.necklineFit).toDataURL()
  tank.photo=tank.sprite
 }
 return [{...knit,...(knit.cat==='top'?{layerRole:'outer-knit'}:{}),layerGroupId:group},tank]
}

// Generic, locally drawn white inner template. It is not an uploaded photo or stock garment.
export function uNeckPattern(color,back=false){
 const c=document.createElement('canvas');c.width=550;c.height=875;
 const g=c.getContext('2d');
 const start=416,clavicle=NECKLINE_ANCHORS.uY,control=Math.round(start+(clavicle-start)/.75);
 const cut=back?'Q275 437 309 '+start:'C263 '+control+' 287 '+control+' 309 '+start;
 const path=new Path2D('M241 '+start+' '+cut+' L336 429 Q354 457 373 472 L355 497 L339 488 L347 570 Q275 582 203 570 L211 488 L195 497 L177 472 Q196 457 214 429 Z');
 g.fillStyle=color;g.fill(path);g.save();g.clip(path);const shade=g.createLinearGradient(177,0,373,0);
 shade.addColorStop(0,'#0002');shade.addColorStop(.5,'#fff0');shade.addColorStop(1,'#0002');g.fillStyle=shade;g.fillRect(175,435,200,150);g.restore();
 c.left=0;c.top=0;return c;
}
