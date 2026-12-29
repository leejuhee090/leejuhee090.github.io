import {V_DEPTHS,camisoleScoopY,clampVTip} from './body-fit-anchors.mjs';
// Device-local neckline geometry. Recognition is provisional, never an automatic inner-garment save.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const V_STYLES=new Set(['v-knit','deep-v','round-knit','deep-v-knit-outer','attached-scarf-v']);
export const OPEN_STYLES=new Set(['offshoulder','offshoulder-top','asym-offshoulder','u-neck','sweetheart-neck','halter-neck','one-shoulder','cowl-neck']);
export function needsInnerConfirmation(recipe){
 if(!recipe)return false;
 return V_STYLES.has(recipe.style)||(recipe.category==='top'&&recipe.kind==='knit'&&!recipe.style)||OPEN_STYLES.has(recipe.style);
}
export function validNecklineFit(f){
 return !!f&&f.schema===1&&['v','offshoulder','open'].includes(f.opening)&&Number.isInteger(f.tipY)&&f.tipY>=454&&f.tipY<=500&&Number.isInteger(f.visiblePx)&&f.visiblePx>=6&&f.visiblePx<=20&&['photo','manual','default'].includes(f.source);
}
export function necklineFitFor(recipe,detected,choice='auto'){
 if(!needsInnerConfirmation(recipe))return null;
 if(OPEN_STYLES.has(recipe.style))return {schema:1,opening:recipe.style.includes('offshoulder')?'offshoulder':'open',tipY:464,visiblePx:10,source:detected?'photo':'default'};
 const inferred=validNecklineFit(detected)?detected:null;
 const target=inferred?.tipY??(recipe.style==='deep-v'||recipe.style==='deep-v-knit-outer'||recipe.style==='attached-scarf-v'?496:473);
 const tipY=choice==='shallow'?V_DEPTHS.shallow:choice==='standard'?V_DEPTHS.standard:choice==='deep'?V_DEPTHS.deep:target<465?V_DEPTHS.shallow:target<480?V_DEPTHS.standard:V_DEPTHS.deep;
 return {schema:1,opening:'v',tipY,visiblePx:inferred?.visiblePx??10,source:choice==='auto'?(inferred?'photo':'default'):'manual',...(inferred?.anchorMethod?{anchorMethod:inferred.anchorMethod}:{})};
}
// Measure the local V from the actual contrasting-fabric point found by the existing recognizer.
// A source row with the main knit closing beneath the insert marks its lower edge.
export function measureVNeck({data,width:w,height:h},classes,hex,pt,anchors=null){
 if(!pt||!classes||classes.length!==w*h||!/^#[0-9a-f]{6}$/i.test(hex))return null;
 const main=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),d=Math.max(2,Math.round(w*.009));
 const fabric=(x,y)=>x>=0&&x<w&&y>=0&&y<h&&classes[y*w+x]===4&&data[4*(y*w+x)+3]>220;
 const same=(x,y)=>fabric(x,y)&&main.every((c,k)=>Math.abs(c-data[(y*w+x)*4+k])<45);
 const near=(x,y)=>{let n=0;for(let u=-d;u<=d;u++)if(same(x+u,y))n++;return n>=(2*d+1)*.7};
 let bottom=null;
 for(let y=pt.y+d;y<Math.min(h,pt.y+Math.round(h*.13));y++){
   if(near(pt.x,y)&&near(pt.x,y+d)&&near(pt.x,y+2*d)){bottom=y;break}
 }
 if(bottom===null)return null;
 // Central torso color extent excludes a raised sleeve at the edge of a photograph.
 let lo=h,hi=0;
 for(let y=0;y<h;y++){let n=0;for(let x=Math.max(0,pt.x-Math.round(w*.16));x<Math.min(w,pt.x+Math.round(w*.16));x+=2)if(same(x,y))n++;if(n>=Math.max(3,w*.025)){lo=Math.min(lo,y);hi=Math.max(hi,y)}}
 const total=hi-lo;if(total<h*.10||bottom<lo)return null;
 let depth=clamp((bottom-lo)/total,.20,.68),visible=clamp((bottom-pt.y)/total,.03,.12),anchorMethod='fabric';
 if(anchors?.width&&anchors.torso&&anchors.center&&anchors.v){const along=((pt.x-anchors.center.x)*anchors.v.x+(bottom-anchors.center.y)*anchors.v.y)/(anchors.width*anchors.torso);if(along>=.06&&along<=.65){depth=along;anchorMethod='shoulder';visible=clamp((bottom-pt.y)/(anchors.width*anchors.torso),.03,.12)}}
 // The canonical V2 torso is smaller than the source human; apply bounded proportions.
 const tipY=Math.round(clamp(anchorMethod==='shoulder'?460+depth*100:445+depth*108,474,500)),visiblePx=Math.round(clamp(visible*120,8,14));
 return {schema:1,opening:'v',tipY,visiblePx,source:'photo',anchorMethod,sourceDepthRatio:Number(depth.toFixed(3)),sourceInsertRatio:Number(visible.toFixed(3))};
}
export function vOpeningContains(x,y,fit){
 const tip=validNecklineFit(fit)&&fit.opening==='v'?clampVTip(fit.tipY):464;
 if(y<409||y>=tip)return false;
 // fixed shoulder/neck anchor width; extend down, not sideways.
 const half=38*(tip-y)/(tip-409);
 return Math.abs(x-275)<half;
}
export function scoopY(fit){return camisoleScoopY()}

export function vTemplate(fit){return fit?.tipY<465?'v-neck-shallow':fit?.tipY<480?'v-neck-standard':'v-neck-plain'}
