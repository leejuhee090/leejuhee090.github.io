// V2 rest-pose garment anchors. This is a neutral body mesh; the chest points
// are virtual fit references, not modeled anatomical features. Never move the
// body or infer actual anatomy from the uploaded photo.
const projectY=y=>Math.round(437.5+(-1.625-y)*875/8.95);
const projectX=x=>Math.round(275+x*875/8.95);
const source=Object.freeze({shoulderY:-1.62,clavicleRootY:-1.46,clavicleShoulderY:-1.73,upperChestY:-1.95,chestCenterY:-2.10,lowerChestY:-2.25,hipY:-3.04,chestHalfX:.27});
export const BODY_FIT=Object.freeze({
 schema:1,source,
 shoulderY:projectY(source.shoulderY),clavicleY:projectY((source.clavicleRootY+source.clavicleShoulderY)/2),upperChestY:projectY(source.upperChestY),
 chestCenterY:projectY(source.chestCenterY),lowerChestY:projectY(source.lowerChestY),
 hipY:projectY(source.hipY),centerX:275,
 chestPoints:Object.freeze([-1,1].map(sign=>Object.freeze({x:projectX(sign*source.chestHalfX),y:projectY(source.chestCenterY)}))),
 safetyRadius:8,
});
// User-confirmed design anchors: deepest V at the virtual chest line,
// U at the clavicle midpoint; camisole exactly halfway between these lines.
export const NECKLINE_ANCHORS=Object.freeze({uY:BODY_FIT.clavicleY,camisoleY:Math.round((BODY_FIT.clavicleY+BODY_FIT.chestCenterY)/2),vY:BODY_FIT.chestCenterY})
export const V_DEPTHS=Object.freeze({shallow:BODY_FIT.upperChestY-15,standard:BODY_FIT.upperChestY+4,deep:NECKLINE_ANCHORS.vY});
export function camisoleScoopY(){return NECKLINE_ANCHORS.camisoleY}
export const clampVTip=tip=>Math.min(NECKLINE_ANCHORS.vY,tip)

export function checkChestCoverage(pixels,width,height,{minAlpha=240,radius=BODY_FIT.safetyRadius}={}){
 if(width!==550||height!==875||!pixels||pixels.length!==width*height*4)return {valid:false,covered:false,missing:[]};
 const missing=[];
 for(const pt of BODY_FIT.chestPoints){let samples=0,uncovered=0;for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
 if(dx*dx+dy*dy>radius*radius)continue;samples++;
 if(pixels[4*((pt.y+dy)*width+pt.x+dx)+3]<minAlpha)uncovered++;
 }if(uncovered)missing.push({x:pt.x,y:pt.y,uncovered,samples})}
 return {valid:true,covered:missing.length===0,missing};
}
