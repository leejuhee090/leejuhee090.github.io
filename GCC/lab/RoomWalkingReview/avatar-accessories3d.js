// Real local 3D accessory volumes on the unchanged source D3 body.
// Construction details follow stock category/name and existing palette; not a reconstruction of an unknown rear photo.
const S=.23045,FLOOR=-5.42
const ids=new Set(['photo-bag-1','photo-bag-2','photo-bag-3','photo-bag-4','photo-bag-5','photo-jewelry-1','photo-jewelry-2'])
const wy=y=>(y-FLOOR)*S
function mat(T,c,r=.8,m=0){return new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,side:T.DoubleSide})}
function cube(T,w,h,d,x,y,z){const g=new T.BoxGeometry(w*S,h*S,d*S);g.translate(x*S,wy(y),z*S);return g}
function sphere(T,x,y,z,rx,ry,rz){const g=new T.SphereGeometry(1,24,16);g.scale(rx*S,ry*S,rz*S);g.translate(x*S,wy(y),z*S);return g}
function roundRect(T,w,h,d,r,x,y,z){
 const sh=new T.Shape();let l=-w/2,b=-h/2;sh.moveTo(l+r,b);sh.lineTo(l+w-r,b);sh.quadraticCurveTo(l+w,b,l+w,b+r);sh.lineTo(l+w,b+h-r);sh.quadraticCurveTo(l+w,b+h,l+w-r,b+h);sh.lineTo(l+r,b+h);sh.quadraticCurveTo(l,b+h,l,b+h-r);sh.lineTo(l,b+r);sh.quadraticCurveTo(l,b,l+r,b)
 const g=new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:true,bevelSegments:4,steps:1,bevelSize:.028,bevelThickness:.027,curveSegments:16});g.translate(0,0,-d/2);g.scale(S,S,S);g.translate(x*S,wy(y),z*S);g.computeVertexNormals();return g
}
function tube(T,pts,r=.014,closed=false){
 const curve=new T.CatmullRomCurve3(pts.map(([x,y,z])=>new T.Vector3(x*S,wy(y),z*S)),closed)
 return new T.TubeGeometry(curve,Math.max(18,pts.length*5),r*S,9,closed)
}
function heart(T,x,y,z){
 const s=new T.Shape();s.moveTo(0,-.11);s.bezierCurveTo(-.16,.01,-.13,.17,0,.09);s.bezierCurveTo(.13,.17,.16,.01,0,-.11)
 const g=new T.ExtrudeGeometry(s,{depth:.035,bevelEnabled:true,bevelSegments:3,bevelSize:.009,bevelThickness:.01});g.scale(S,S,S);g.translate(x*S,wy(y),z*S);return g
}
export function buildAccessory3D(T,item){
 if(!ids.has(item?.id))throw Error('Unsupported native accessory')
 const parts=[],add=(geometry,material,name,anchor='body')=>parts.push({geometry,material,name,anchor})
 const n=Number(item.id.at(-1)),base=mat(T,item.color,n===5?.96:.78),dim=mat(T,new T.Color(item.color).multiplyScalar(.66),.86),metal=mat(T,'#c7b18a',.37,.65)
 if(item.cat==='bag'){
  const cx=n===2?1.32:1.24,cy=n===2?-3.58:-3.02,cz=n===2?.43:.48
  const sizes={1:[.78,.80,.32,.10],2:[.85,.56,.40,.18],3:[.72,.58,.30,.12],4:[.73,.57,.30,.13],5:[.78,.60,.39,.21]},[w,h,d,r]=sizes[n]
  add(roundRect(T,w,h,d,r,cx,cy,cz),base,item.id+' rounded bag body')
  if(n===1){
   // actual multi stripe tote; volumetric panels on both face and rear, not a planar bag
   const colors=['#566988','#a68779','#e1d8bc','#33465e','#8c6f62','#e0d2b3']
   for(const sign of [-1,1])for(let i=0;i<colors.length;i++){
    const x=cx-w*.39+i*w*.78/(colors.length-1)
    add(roundRect(T,.042,h*.79,.007,.012,x,cy-.045,cz+sign*(d/2+.027)),mat(T,colors[i],.9),'woven vertical stripe')
   }
  }
  if(n===2){
   add(tube(T,[[cx-w*.40,cy+h/2+.03,cz],[cx,cy+h/2+.05,cz+.02],[cx+w*.40,cy+h/2+.03,cz]],.016),dim,'Boston zipper')
   add(cube(T,.055,.085,.022,cx+w*.25,cy+h/2+.012,cz+.10),metal,'zipper pull')
  }
  if(n===3||n===4){
   add(roundRect(T,w*.95,h*.44,.05,.13,cx,cy+h*.21,cz+d*.54),mat(T,new T.Color(item.color).lerp(new T.Color('#d1b39a'),.08),n===4?.94:.71),'curved shoulder bag flap')
   add(roundRect(T,.10,.065,.04,.018,cx,cy+h*.045,cz+d*.73),metal,'front clasp')
  }
  if(n===5){
   // soft fur shell follows the bag volume, subtle rounded tuft geometry.
   const fur=mat(T,new T.Color(item.color).lerp(new T.Color('#d4c8b5'),.11),1)
   for(let i=0;i<24;i++){const a=i/24*2*Math.PI;const x=cx+(w/2-.03)*Math.sin(a),y=cy+(h/2-.03)*Math.cos(a);add(sphere(T,x,y,cz+d*.45,.045,.055,.025),fur,'fur edge tuft')}
  }
  if(n===1||n===2){
   for(const z of [cz-d*.18,cz+d*.25])add(tube(T,n===1?[[cx-w*.29,cy+h*.45,z],[.79,-1.65,.18+z*.2],[.91,-1.66,.32+z*.2],[cx+w*.29,cy+h*.45,z]]:[[cx-w*.29,cy+h*.45,z],[cx-w*.27,cy+h*.70,z],[cx,cy+h*.90,z],[cx+w*.27,cy+h*.70,z],[cx+w*.29,cy+h*.45,z]],.027),dim,'rounded bag handle')
  }else{
   add(tube(T,[[cx-w*.39,cy+h*.42,cz],[.80,-1.60,.20],[.93,-1.72,.38],[cx+w*.36,cy+h*.42,cz]],.023),dim,'shoulder strap')
  }
 } else if(n===1){
  const gold=mat(T,item.color,.35,.72),points=[]
  // collar anchor on exact source neck. Chain closes around back, front pendant dips.
  for(let i=0;i<=72;i++){const a=i/72*2*Math.PI,f=Math.max(0,Math.cos(a)),y=-1.40-.72*Math.pow(f,1.9);points.push([.41*Math.sin(a),y,(Math.cos(a)>=0?.73:.40)*Math.cos(a)])}
  add(tube(T,points,.011),gold,'gold necklace chain')
  add(heart(T,0,-2.13,.765),gold,'heart pendant')
 } else {
  const silver=mat(T,item.color,.32,.82)
  for(const sign of [-1,1])for(let j=0;j<2;j++){
   const g=new T.TorusGeometry((.097+j*.015)*S,.014*S,10,36);g.rotateY(sign*.20);g.translate(sign*(1.26+j*.035)*S,wy(-.57-j*.075),(.47+j*.02)*S)
   add(g,silver,'double hoop earring','head')
  }
 }
 return {parts,source:'Real local accessory template, calibrated stock palette and original body/ear attachment positions'}
}
