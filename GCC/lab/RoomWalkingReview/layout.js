export const ROOM_W=10, ROOM_D=8, AVATAR_RADIUS=.39
export const SAMPLE={schema:1,wall:'white',floor:'oak',window:'square',objects:[
{id:'sofa',asset:'sofa',x:260,y:225,scale:100},
{id:'table',asset:'table',x:280,y:525,scale:100},
{id:'rug',asset:'rug',x:280,y:520,scale:125},
{id:'cabinet',asset:'cabinet',x:785,y:191,scale:100},
{id:'plant',asset:'plant',x:90,y:140,scale:92},
{id:'lamp',asset:'lamp',x:464,y:140,scale:100},
{id:'picture',asset:'picture',x:635,y:110,scale:90},
{id:'shelf',asset:'shelf',x:900,y:520,scale:92},
{id:'chair',asset:'chair',x:730,y:670,scale:100}
]}
export const ASSETS={sofa:{w:2.7,d:1.2,blocks:true},cabinet:{w:1.8,d:.73,blocks:true},plant:{w:.7,d:.7,blocks:true},lamp:{w:.6,d:.6,blocks:true},rug:{w:2.9,d:2.45,blocks:false},picture:{w:.75,d:.5,blocks:true},shelf:{w:1.2,d:.65,blocks:true},chair:{w:.95,d:1,blocks:true},table:{w:1.25,d:.95,blocks:true}}
export const WALLS=['white','sage','gray'], FLOORS=['oak','stone','white'], WINDOWS=['square','arch','none']
const num=Number.isInteger
const exact=(v,keys)=>v!=null&&Object.getPrototypeOf(v)===Object.prototype&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k))
export function validateLayout(raw){
 if(!exact(raw,['schema','wall','floor','window','objects'])||raw.schema!==1||!WALLS.includes(raw.wall)||!FLOORS.includes(raw.floor)||!WINDOWS.includes(raw.window)||!Array.isArray(raw.objects)||raw.objects.length>30)throw Error('schema:1 방 형식을 확인해 주세요.')
 let ids=new Set()
 const objects=raw.objects.map(o=>{
  if(!exact(o,['id','asset','x','y','scale'])||typeof o.id!=='string'||!/^[A-Za-z0-9_-]{1,64}$/.test(o.id)||ids.has(o.id)||!Object.hasOwn(ASSETS,o.asset)||!num(o.x)||!num(o.y)||!num(o.scale)||o.x<0||o.x>1000||o.y<0||o.y>1000||o.scale<50||o.scale>150)throw Error('가구 ID·종류·위치·크기를 확인해 주세요.')
  ids.add(o.id)
  return {id:o.id,asset:o.asset,x:o.x,y:o.y,scale:o.scale}
 })
 return {schema:1,wall:raw.wall,floor:raw.floor,window:raw.window,objects}
}
export function toWorld(o){
 const size=ASSETS[o.asset],s=o.scale/100, hw=size.w*s/2, hd=size.d*s/2
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
 return {x:clamp(o.x/1000*ROOM_W-ROOM_W/2,-ROOM_W/2+hw+.08,ROOM_W/2-hw-.08),z:clamp(o.y/1000*ROOM_D-ROOM_D/2,-ROOM_D/2+hd+.08,ROOM_D/2-hd-.08),hw,hd,s,id:o.id,asset:o.asset,blocks:size.blocks}
}
export function canStand(x,z,bounds){
 if(Math.abs(x)>ROOM_W/2-AVATAR_RADIUS-.12||Math.abs(z)>ROOM_D/2-AVATAR_RADIUS-.12)return false
 for(const b of bounds){
  if(!b.blocks)continue
  const px=Math.max(b.x-b.hw,Math.min(x,b.x+b.hw)),pz=Math.max(b.z-b.hd,Math.min(z,b.z+b.hd))
  if(Math.hypot(x-px,z-pz)<AVATAR_RADIUS-.002)return false
 }
 return true
}
export function locateStart(bounds){
 for(let r=0;r<=6;r+=.35) for(let i=0;i<20;i++){
  const a=i/20*Math.PI*2,x=Math.cos(a)*r,z=1.7+Math.sin(a)*r
  if(canStand(x,z,bounds))return{x,z}
 }
 return null
}
