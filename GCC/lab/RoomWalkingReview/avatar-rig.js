// Versioned art adapter. Motion consumes joints and dimensions only; a future approved GLB may replace this implementation.
export const RIG_CONTRACT = 'pixelday.avatar-rig.v1'
export const ART_ADAPTER = 'studio120-extruded-art.v1'
const STEP = 5, W = 550, H = 875, S = .0022
const width = Math.ceil(W/STEP), height = Math.ceil(H/STEP)
function pixels(canvas) { return canvas.getContext('2d',{willReadFrequently:true}).getImageData(0,0,W,H).data }
function point(data,x,y) {
  const i=(Math.min(H-1,Math.max(0,y|0))*W+Math.min(W-1,Math.max(0,x|0)))*4
  return [data[i],data[i+1],data[i+2],data[i+3]]
}
function makeVolume(T,canvas,data,filter,pivot,depth,options={}) {
  // Closed mesh: front with original texture UV, connected perimeter, solid back. No camera-facing sprite.
  const cells = new Uint8Array(width*height), front=[], rear=[], wall=[], uv=[], colorsRear=[], colorsWall=[]
  const rgb = new T.Color()
  const toColor = (p, out) => { rgb.setRGB(p[0]/255,p[1]/255,p[2]/255,T.SRGBColorSpace);out.push(rgb.r,rgb.g,rgb.b) }
  const center = (x,y) => point(data,x*STEP+STEP/2,y*STEP+STEP/2)
  const inside = (x,y) => x>=0 && y>=0 && x<width && y<height && !!cells[y*width+x]
  for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
    const cx=x*STEP+STEP/2,cy=y*STEP+STEP/2
    if(filter(cx,cy) && center(x,y)[3]>32) cells[y*width+x]=1
  }
  const frontZ = options.frontZ ?? depth/2, backZ=frontZ-depth
  const rowBounds = Array.from({length:height},(_,y)=>{
    let lo=width,hi=-1
    for(let x=0;x<width;x++)if(inside(x,y)){lo=Math.min(lo,x);hi=Math.max(hi,x+1)}
    return [lo*STEP,hi*STEP]
  })
  const widest=Math.max(...rowBounds.map(([lo,hi])=>hi-lo),STEP)
  const topY=Math.max(0,rowBounds.findIndex(([lo,hi])=>hi>lo))*STEP
  const bottomY=(1+rowBounds.findLastIndex(([lo,hi])=>hi>lo))*STEP
  const shapeZ=(x,y,z)=>{
    const row=Math.max(0,Math.min(height-1,Math.floor((y-.01)/STEP)))
    let [lo,hi]=rowBounds[row]
    if(hi<=lo && row+1<height) [lo,hi]=rowBounds[row+1]
    if(hi<=lo)return z
    const radius=(hi-lo)/2, offset=Math.min(1,Math.abs(x-(lo+hi)/2)/Math.max(radius,STEP))
    let round=Math.sqrt(Math.max(0,1-offset*offset))*Math.sqrt(Math.min(1,(hi-lo)/widest))
    let shift=0
    if(options.headY){
      const end=options.headY+12
      if(y<end) {
        const t=Math.max(0,Math.min(1,(y-topY)/Math.max(STEP,end-topY)))
        const oval=Math.sqrt(Math.max(0,1-(2*t-1)**2))
        round*=.20+.80*oval
      } else {
        const tail=Math.max(0,1-(y-end)/Math.max(STEP,bottomY-end))
        round*=(.13+.07*tail)
      }
      const blend=Math.max(0,Math.min(1,(y-(end-65))/130))
      shift=(options.tailShift||0)*blend*blend*(3-2*blend)
    }
    const amount=depth*.48*(1-round)
    return (z===frontZ?z-amount:z+amount)+shift
  }
  const vertex = (x,y,z) => [(x-pivot[0])*S,(pivot[1]-y)*S,z]
  const emit = (dest,coords,zs,texture,cols,color) => {
    for(let i of [0,1,2,0,2,3]){
      const [x,y]=coords[i]; dest.push(...vertex(x,y,shapeZ(x,y,zs[i])));
      if(texture) uv.push(x/W,1-y/H)
      if(cols) toColor(color,cols)
    }
  }
  for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
    if(!inside(x,y))continue
    const l=x*STEP,r=Math.min(W,l+STEP),t=y*STEP,b=Math.min(H,t+STEP)
    const p=center(x,y), shade=options.backColor || p
    // Front triangles face +Z, back face -Z.
    emit(front,[[l,t],[l,b],[r,b],[r,t]],[frontZ,frontZ,frontZ,frontZ],true)
    emit(rear,[[r,t],[r,b],[l,b],[l,t]],[backZ,backZ,backZ,backZ],false,colorsRear,shade)
    const edges = [[x-1,y,[l,t],[l,b]],[x+1,y,[r,b],[r,t]],[x,y-1,[r,t],[l,t]],[x,y+1,[l,b],[r,b]]]
    for(const [nx,ny,a,b] of edges) if(!inside(nx,ny)) emit(wall,[a,b,b,a],[backZ,backZ,frontZ,frontZ],false,colorsWall,options.sideColor || p)
  }
  if(!front.length)return null
  const g=(positions,colors,tex)=> {
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    if(colors)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    if(tex)geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
    geo.computeVertexNormals();geo.computeBoundingSphere();return geo
  }
  const group=new T.Group(), texture=options.texture
  const original=new T.MeshBasicMaterial({map:texture,alphaTest:.13,side:T.DoubleSide})
  const solid=new T.MeshStandardMaterial({vertexColors:true,roughness:.84,side:T.DoubleSide})
  const meshA=new T.Mesh(g(front,null,uv),original)
  const meshB=new T.Mesh(g(rear,colorsRear),solid)
  const meshC=new T.Mesh(g(wall,colorsWall),solid)
  group.add(meshA,meshB,meshC)
  for(const mesh of group.children){mesh.castShadow=true;mesh.receiveShadow=true}
  return group
}
function rgbHex(hex, fallback) {
  if(!/^#[a-f0-9]{6}$/i.test(hex||''))return fallback
  return [parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)]
}
export function createAvatarRig(T,snapshot,artwork) {
  if(!artwork?.front || !artwork?.body || !artwork?.face) throw Error('Original art unavailable')
  const type=artwork.avatarType, ground=type===2?811:834, hip=565,knee=684,ankle=760
  const avatar=new T.Group(), body=new T.Group()
  avatar.name='Studio120 walking avatar';avatar.add(body)
  const group=(parent,x,y,px=275,py=ground,name='')=>{
    const g=new T.Group();g.name=name;g.position.set((x-px)*S,(py-y)*S,0);parent.add(g);return g
  }
  const asset = canvas => {
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.minFilter=T.LinearFilter;texture.magFilter=T.LinearFilter
    return {canvas,data:pixels(canvas),texture}
  }
  const dressed=asset(artwork.body), face=asset(artwork.face),back=asset(artwork.back)
  const skin=rgbHex(snapshot.appearance.face?.color,[251,197,159]),hair=rgbHex(snapshot.appearance.hair?.color,[88,57,50])
  const actualHair=type===2?[79,56,44]:hair
  // The exact front of each existing body part is preserved; its unobserved depth/back is an approximation.
  const headY=type===2?388:410, head=group(body,275,headY,275,ground,'head')
  const attach=(part,src,filter,pivot,depth,opts={})=>{
    const volume=makeVolume(T,src.canvas,src.data,filter,pivot,depth,{texture:src.texture,...opts})
    if(volume)part.add(volume)
  }
  // Head back is an actual separate layer when Studio120 has it; Type2 rear is approximate.
  attach(head,face,()=>true,[275,headY],.43,{frontZ:.24,backColor:actualHair,sideColor:actualHair,headY,tailShift:.11})
  attach(head,back,()=>true,[275,headY],.32,{frontZ:.04,headY,tailShift:-.03})
  const outer=artwork.look.outer,dress=artwork.look.dress,skirt=artwork.look.skirt,set=artwork.look.set
  const hem = dress || skirt ? Math.max(565,Math.min(834,565+119*(Number((dress||skirt).hemPct)||0)/100)) : set ? 727 : 565
  const garmentHem=Math.max(hip,hem,outer?622:565)
  const armSide=(x,y)=>y>=385&&y<654&&(x<183||x>367)
  const isTorso=(x,y)=>!armSide(x,y)&&(y<hip||y<garmentHem && x>=165&&x<=385)
  const bodyPivot=[275,ground]
  attach(body,dressed,isTorso,bodyPivot,.22,{frontZ:.095})
  const upperArms=[],forearms=[],upperLegs=[],lowerLegs=[],ankles=[]
  for(let i=0;i<2;i++){
    const left=i===0,x=left?183:367, side=(xx)=>left?xx<275:xx>=275
    const shoulder=group(body,x,420,275,ground,'shoulder-'+i), elbow=group(shoulder,left?143:407,523,x,420,'elbow-'+i)
    upperArms.push(shoulder);forearms.push(elbow)
    attach(shoulder,dressed,(xx,y)=>side(xx)&&armSide(xx,y)&&y<523,[x,420],.10,{frontZ:.067})
    attach(elbow,dressed,(xx,y)=>side(xx)&&armSide(xx,y)&&y>=523,[left?143:407,523],.09,{frontZ:.07})
    const lx=left?225:325
    const u=group(body,lx,hip,275,ground,'hip-'+i),l=group(u,lx,knee,lx,hip,'knee-'+i),a=group(l,lx,ankle,lx,knee,'ankle-'+i)
    upperLegs.push(u);lowerLegs.push(l);ankles.push(a)
    const lower=(xx,y)=>side(xx)&&!armSide(xx,y)&&!isTorso(xx,y)
    attach(u,dressed,(xx,y)=>lower(xx,y)&&y>=hip&&y<knee,[lx,hip],.12,{frontZ:.07})
    attach(l,dressed,(xx,y)=>lower(xx,y)&&y>=knee&&y<ankle,[lx,knee],.10,{frontZ:.07})
    attach(a,dressed,(xx,y)=>lower(xx,y)&&y>=ankle,[lx,ankle],.17,{frontZ:.10})
  }
  avatar.userData={rigContract:RIG_CONTRACT,artAdapter:ART_ADAPTER,avatarType:type,garmentIds:Object.values(artwork.look).map(i=>i.id)}
  return {avatar,body,head,arms:upperArms,legs:upperLegs,upperArms,forearms,upperLegs,lowerLegs,ankles,
    motionConfig:{upperLeg:(knee-hip)*S,lowerLeg:(ankle-knee)*S,hipY:(ground-hip)*S,ankleY:(ground-ankle)*S,strideDistance:.60},
    metadata:{...avatar.userData,source:'actual Studio120 front raster; reconstructed volume, unobserved depth/rear approximate',skin,faceModel:artwork.faceModel,hairModel:artwork.hairModel}}
}
