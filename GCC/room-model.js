// 공유 가능한 방 스키마. 저장 좌표는 방 내부의 가로·세로 0~1000 앵커이며 CSS 크기와 독립적이다.
export const ROOM_ASSETS = Object.freeze({
  sofa: { label: '소파', category: 'furniture', layer: 'floor', col: 0, row: 0, width: 43, foot: 83 },
  cabinet: { label: '서랍장', category: 'furniture', layer: 'floor', col: 1, row: 0, width: 25, foot: 94 },
  plant: { label: '화분', category: 'decor', layer: 'floor', col: 2, row: 0, width: 23, foot: 97 },
  lamp: { label: '조명', category: 'decor', layer: 'floor', col: 0, row: 1, width: 22, foot: 96 },
  rug: { label: '러그', category: 'decor', layer: 'rug', col: 1, row: 1, width: 57, foot: 81 },
  picture: { label: '액자', category: 'decor', layer: 'wall', col: 2, row: 1, width: 23, foot: 87 },
  shelf: { label: '벽 선반', category: 'furniture', layer: 'wall', col: 0, row: 2, width: 29, foot: 77 },
  chair: { label: '암체어', category: 'furniture', layer: 'floor', col: 1, row: 2, width: 30, foot: 86 },
  table: { label: '테이블', category: 'furniture', layer: 'floor', col: 2, row: 2, width: 35, foot: 78 },
})
export const ROOM_CHOICES = Object.freeze({
  wall: {white:'화이트', sage:'세이지', gray:'라이트 그레이'},
  floor: {oak:'라이트 오크', stone:'스톤', white:'화이트'},
  window: {square:'사각 창문',arch:'아치 창문',none:'창문 없음'},
})
export const ROOM_LIMIT = 30
const plain = (v) => v != null && Object.getPrototypeOf(v) === Object.prototype
const exactKeys = (v, keys) => plain(v) && Object.keys(v).length === keys.length && keys.every((k)=>Object.hasOwn(v,k))
const inside = (v,min,max) => Number.isInteger(v) && min <= v && v <= max
const validId = (v) => typeof v === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(v)
export function isRoom(r) {
  if (!exactKeys(r,['schema','wall','floor','window','objects']) || r.schema !== 1 ||
      typeof r.wall !== 'string' || !Object.hasOwn(ROOM_CHOICES.wall,r.wall) || typeof r.floor !== 'string' || !Object.hasOwn(ROOM_CHOICES.floor,r.floor) ||
      typeof r.window !== 'string' || !Object.hasOwn(ROOM_CHOICES.window,r.window) || !Array.isArray(r.objects) || r.objects.length > ROOM_LIMIT) return false
  const ids = new Set()
  for (const o of r.objects) {
    if (!exactKeys(o,['id','asset','x','y','scale']) || !validId(o.id) || ids.has(o.id) ||
        typeof o.asset !== 'string' || !Object.hasOwn(ROOM_ASSETS,o.asset) || !inside(o.x,0,1000) || !inside(o.y,0,1000) || !inside(o.scale,50,150)) return false
    ids.add(o.id)
  }
  return true
}
export function defaultRoom() {
  return {schema:1,wall:'white',floor:'oak',window:'square',objects:[
    {id:'sample-picture',asset:'picture',x:205,y:435,scale:90},
    {id:'sample-sofa',asset:'sofa',x:180,y:795,scale:90},
    {id:'sample-plant',asset:'plant',x:369,y:748,scale:83},
    {id:'sample-rug',asset:'rug',x:535,y:980,scale:88},
    {id:'sample-cabinet',asset:'cabinet',x:850,y:794,scale:88},
  ]}
}
export const copyRoom = (r) => isRoom(r) ? structuredClone(r) : defaultRoom()
export function clampRoom(n,min=0,max=1000) { return Number.isFinite(n) ? Math.max(min,Math.min(max,Math.round(n))) : min }
export function addRoomObject(room,asset,id) {
  if (!isRoom(room) || !Object.hasOwn(ROOM_ASSETS,asset) || room.objects.length >= ROOM_LIMIT || !validId(id) || room.objects.some(o=>o.id===id)) return null
  const count = room.objects.length
  const object = {id,asset,x:500+(count%5-2)*65,y:ROOM_ASSETS[asset].layer==='wall'?400:ROOM_ASSETS[asset].layer==='rug'?930:830,scale:100}
  return {...room,objects:[...room.objects,object]}
}
export function changeRoomObject(room,id,patch) {
  if (!isRoom(room) || !room.objects.some(o=>o.id===id)) return room
  return {...room,objects:room.objects.map(o => o.id!==id?o:{...o,
    x:patch.x===undefined?o.x:clampRoom(patch.x),
    y:patch.y===undefined?o.y:clampRoom(patch.y),
    scale:patch.scale===undefined?o.scale:clampRoom(patch.scale,50,150)})}
}
export function deleteRoomObject(room,id) {
  return isRoom(room)?{...room,objects:room.objects.filter(o=>o.id!==id)}:room
}
// 벽 소품 → 러그 → 가구. 같은 층은 아래쪽 앵커가 앞에, 동률은 원래 배열 순서.
export function roomDrawOrder(room) {
  const layer = {wall:0,rug:1,floor:2}
  return copyRoom(room).objects.map((o,i)=>({...o,i})).sort((a,b)=>layer[ROOM_ASSETS[a.asset].layer]-layer[ROOM_ASSETS[b.asset].layer]||a.y-b.y||a.i-b.i).map(({i,...o})=>o)
}
