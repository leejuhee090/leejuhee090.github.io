const fs=require('fs'),get=n=>fs.readFileSync(n).toString('base64')
fs.writeFileSync('/mnt/data/PIXEL-DAY-3D.html',`<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PIXEL DAY 3D</title>
<style>body{margin:0;text-align:center;font:15px system-ui;background:#f6f0ed;color:#462938}h2{letter-spacing:2px;font-size:17px;margin:20px}canvas,img{height:70dvh;max-width:100%;object-fit:contain;touch-action:none;cursor:grab}button{border:0;border-radius:25px;background:white;padding:11px 19px;margin:4px;color:inherit;font:inherit}button:focus{background:#662743;color:white}</style><h2>PIXEL DAY · 3D</h2>
<div id="stage"><img src="data:image/png;base64,${get('/mnt/data/PIXEL-DAY-Village.png')}"></div>
<p id="msg">3D를 열 수 없으면 정면 시안이 표시됩니다.</p>
<button>정면</button><button>사선</button><button>옆면</button><button>뒷면</button>
<script type=module>
/* ${fs.readFileSync('methods/LICENSE-three.txt')} */
import * as T from 'data:text/javascript;base64,${get('methods/three.mjs')}'
const bytes=Uint8Array.from(atob('${get('/mnt/data/PIXEL-DAY-Village.glb')}'),c=>c.charCodeAt(0)),len=new DataView(bytes.buffer).getUint32(12,true),g=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+len)))
function attr(i){
 const a=g.accessors[i],v=g.bufferViews[a.bufferView],size={VEC3:3,SCALAR:1}[a.type],kind={5126:Float32Array,5123:Uint16Array,5125:Uint32Array}[a.componentType]
 return new T.BufferAttribute(new kind(bytes.buffer,28+len+(v.byteOffset||0)+(a.byteOffset||0),size*a.count),size)
}
const s=new T.Scene(),m=new T.Group(),cam=new T.OrthographicCamera(-.65,.65,.68,-.68,.01,20),r=new T.WebGLRenderer({antialias:true,alpha:true})
r.setSize(910,952,false)
cam.position.set(0,.72,5);cam.lookAt(0,.6,0)
for(const part of g.meshes[0].primitives){
const a=new T.BufferGeometry();a.setAttribute('position',attr(part.attributes.POSITION));a.setAttribute('normal',attr(part.attributes.NORMAL));a.setIndex(attr(part.indices))
const b=g.materials[part.material].pbrMetallicRoughness
m.add(new T.Mesh(a,new T.MeshStandardMaterial({color:new T.Color(...b.baseColorFactor),roughness:b.roughnessFactor,metalness:.05,side:T.DoubleSide})))
}
s.add(m,new T.HemisphereLight(0xfff8f5,0xffdfda,1.68))
for(const [x,y,z,v] of [[-3,5,6,1.8],[4,3,-5,2.1],[5,1,4,.8]]){const l=new T.DirectionalLight(0xffffff,v);l.position.set(x,y,z);s.add(l)}
function draw(a){m.rotation.y=a;r.render(s,cam)}
draw(.15);document.querySelector('#stage').replaceChildren(r.domElement);document.querySelector('#msg').textContent='좌우로 드래그해서 돌려 보세요.'
let last=0;r.domElement.onpointerdown=e=>{last=e.clientX;r.domElement.setPointerCapture(e.pointerId)}
r.domElement.onpointermove=e=>{if(r.domElement.hasPointerCapture(e.pointerId)){draw(m.rotation.y+(e.clientX-last)*.013);last=e.clientX}}
document.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>draw([0,-.72,-Math.PI/2,Math.PI][i]))
</script></html>`)
