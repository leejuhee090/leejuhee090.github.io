code=open('type2.py').read()
exec(code[:code.index('# Flattened')])
# Catmull-Rom guide splines with a ridged profile.
def ribbon(rows,c):
 ctrl=np.array([rows[0]]+rows+[rows[-1]],float)
 pts=[]
 for j in range(len(rows)-1):
  a,d,e,f=ctrl[j:j+4]
  for t in np.arange(0,1,.1):
   pts.append(d+.5*t*((e-a)+t*((2*a-5*d+4*e-f)+t*(3*d-a-3*e+f))))
 pts.append(ctrl[-2]);N=96;v=[];fs=[]
 for j,(x,y,z,w,h) in enumerate(pts):
  dx,dy,dz=(pts[min(len(pts)-1,j+1)]-pts[max(j-1,0)])[:3]
  U=Vector((dy,-dx,0)).normalized()
  for i in range(N):
   a=i*2*pi/N;q=cos(a)
   k=1-.035*(.5+.5*cos(14*q+j*.06+sin(q*6)))**5-.007*(.5+.5*cos(39*q+j*.085))**4
   pt=Vector((x,y,z+max(.1,h)*sin(a)*k))+U*(q*max(.2,w))
   v.append(xyz(*pt))
   if j:
    l=(j-1)*N+i;r=(j-1)*N+(i+1)%N;fs.append((l,l+N,r+N,r))
 mesh=b.data.meshes.new('Combed lock');mesh.from_pydata(v,[],fs);mesh.materials.append(c)
 ob=b.data.objects.new('Combed lock',mesh);s.collection.objects.link(ob)
 for p in mesh.polygons:p.use_smooth=True
# A closed crown with continuous waves, including the rear hemisphere.
rows=[(20,1,1,0),(22,50,49,0),(38,98,94,0),(78,151,137,-4),(144,190,164,-8),(214,201,168,-20),(290,189,134,-52),(356,205,125,-63),(391,190,104,-69),(403,163,88,-73),(399,128,67,-76),(383,99,53,-79),(375,2,2,-80)]
g=np.array([rows[0]]+rows+[rows[-1]],float)
vs=[];fs=[];N=384
for k in range((len(rows)-1)*8):
 j=k//8;t=k%8/8
 a,d,e,f=g[j:j+4]
 y,w,h,z=d+.5*t*((e-a)+t*((2*a-5*d+4*e-f)+t*(3*d-a-3*e+f)))
 for i in range(N):
  phi=2*pi*i/N
  u=phi+.095*sin(y/48+cos(phi)*1.5)+.038*sin(4*phi+y/69)
  wave=1+.022*cos(13*u)-.026*(.5-.5*cos(13*u))**7+.003*sin(48*u)
  # Keep the forehead and cheeks free.
  depth=h*wave*cos(phi)
  if depth>0:depth*=1-(.82-.64*abs(sin(phi))**6)*min(1,max(0,(y-94)/107))
  vs.append(xyz(w*wave*sin(phi),y+max(0,(y-315)/87)*(6*cos(13*u)+4*sin(5*u)),z+depth))
  if k:
   l=(k-1)*N+i;r=(k-1)*N+(i+1)%N;fs.append((l,l+N,r+N,r))
fs.extend([tuple(range(N)),tuple(reversed(range(len(vs)-N,len(vs))))])
mesh=b.data.meshes.new('Wave cap');mesh.from_pydata(vs,[],fs);mesh.materials.append(hair)
ob=b.data.objects.new('Continuous crown',mesh);s.collection.objects.link(ob)
for poly in mesh.polygons:poly.use_smooth=True
for i in [-1,1]:
 def lock(rows,c):ribbon([(x*i,y,z,w,h) for x,y,z,w,h in rows],c)
 lock([(8,48,35,2,2),(88,70,72,38,59),(154,144,73,37,55),(179,213,67,33,53),(153,296,68,36,44),(165,348,66,23,32),(201,361,43,11,21),(221,334,37,1,1)],brown)
 lock([(10,55,74,3,2),(95,94,109,37,47),(150,168,114,30,42),(138,232,118,23,34),(120,279,125,18,23),(135,324,126,11,12),(161,343,97,1,1)],cocoa)
 lock([(22,49,39,2,1),(77,82,113,37,45),(113,144,139,32,36),(131,197,134,16,20),(153,221,126,1,1)],brown)
 ball(i*142,299,54,20,23,16,skin)
ribbon([(-14,46,51,2,2),(-32,85,138,45,42),(-60,151,161,43,32),(-99,191,147,22,20),(-138,212,131,1,1)],brown)
ribbon([(-14,48,51,2,2),(29,81,138,42,41),(54,143,163,41,34),(83,185,160,21,22),(125,202,139,1,1)],cocoa)
ribbon([(-12,71,139,2,2),(-9,114,179,23,20),(0,157,191,20,16),(-15,195,182,12,11),(-50,214,164,1,1)],brown)
exec(src[src.index('# flower clip'):src.index('ball(0,401')])
headset=set(s.objects)
# Continuous neutral underbody with shared joints.
def mid(name,rows,c,p=0):sweep([(0,y,0,w,d) for y,w,d in rows],c,name,p)
def pair(name,rows,c):
 for i in [-1,1]:sweep([(x*i,y,z,w,d) for x,y,z,w,d in rows],c,name)
mid('Core',[(366,30,26),(414,31,27),(437,66,43),(500,64,45),(580,65,46),(615,58,44),(620,36,28)],skin)
pair('Arm',[(47,431,0,6,9),(66,446,0,23,23),(82,494,4,20,21),(96,548,10,19,19),(110,608,19,16,17),(111,628,23,23,21),(109,643,26,19,19),(108,650,26,7,7)],skin)
pair('Thumb',[(98,611,29,4,5),(94,627,36,10,11),(96,639,37,3,2)],skin)
pair('Leg',[(37,560,0,21,25),(40,619,0,27,28),(43,679,0,24,25),(45,757,0,19,19),(45,791,12,21,28)],skin)
b.ops.object.select_all(action='DESELECT')
for ob in set(s.objects)-headset:ob.select_set(True);b.context.view_layer.objects.active=ob
b.ops.object.convert(target='MESH');b.ops.object.join()
body=b.context.object;body.name='Body • continuous';body.data.remesh_voxel_size=.035;b.ops.object.voxel_remesh();b.ops.object.shade_smooth()
mod=body.modifiers.new('Joint blending','SMOOTH');mod.iterations=5
# Separate dress and shoes.
gray=mat((.242,.222,.248));olive=mat((.153,.128,.052));edge=mat((.114,.093,.036));cream=mat((.95,.71,.4));leather=mat((.048,.023,.017),.43);sole=mat((.016,.009,.008))
mid('Dress',[(407,35,34),(423,65,45),(468,76,57),(535,74,56),(559,76,56),(628,98,73),(643,105,80),(644,98,70)],gray,.034)
mid('Rib collar',[(407,37,34),(413,40,37),(434,47,42)],gray)
pair('Knit sleeve',[(49,424,1,12,14),(70,436,2,30,35),(90,507,7,31,34),(112,592,17,29,31),(110,615,20,23,24)],gray)
pair('Tall boot',[(43,662,0,32,34),(43,664,0,36,37),(44,696,0,34,36),(47,757,1,29,31),(48,777,12,33,43),(48,805,19,36,50)],leather)
pair('Top welt',[(43,662,0,36,38),(43,666,0,37,38),(43,669,0,36,38)],sole)
for i in [-1,1]:
 ball(i*50,787,22,36,25,62,leather,0,.12*i)
 ball(i*50,803,22,37,14,64,sole,0,.12*i)
pair('Ankle seam',[(47,751,0,31,35),(47,754,1,32,35),(47,757,2,31,35)],sole)
for i in [-1,1]:
 line([(i*65,670,31),(i*63,718,29),(i*63,750,30)],.9,sole)
mid('Dress edge',[(632,99,76),(642,105,81),(647,102,78)],gray,.026)
pair('Dress cuff',[(109,593,17,28,29),(110,607,18,27,28),(110,614,19,26,27)],gray)
for y in [454,479,504]:ball(0,y,58,3.6,3.6,4,cream)
before=set(s.objects)
mid('Cardigan',[(408,38,40),(426,75,58),(477,84,67),(544,88,69),(583,97,72),(599,86,68),(604,81,67)],olive)
mid('Hem',[(581,96,77),(589,97,78),(603,96,78),(605,93,76)],edge)
pair('Balloon sleeve',[(54,423,0,16,21),(75,440,0,38,43),(91,487,6,39,43),(113,555,15,41,43),(115,581,17,38,38),(110,593,19,30,32)],olive)
pair('Cuff',[(112,579,17,32,32),(112,586,19,33,34),(111,617,21,30,33),(110,619,21,29,31)],edge)
for i in [-1,1]:
 line([(i*34,411,42),(i*24,442,64),(0,476,69)],6,edge)
 ribbon([(i*29,409,39,8,6),(i*41,422,48,17,9),(i*43,440,54,15,8),(i*33,457,63,1,1)],olive)
# Knit relief follows the garment surface.
for cloth in [olive,gray,edge]:
 tree=cloth.node_tree
 wave=tree.nodes.new('ShaderNodeTexWave');wave.inputs['Scale'].default_value=13
 bump=tree.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.19;bump.inputs['Distance'].default_value=.012
 tree.links.new(wave.outputs[0],bump.inputs['Height']);tree.links.new(bump.outputs[0],tree.nodes['Principled BSDF'].inputs['Normal'])
line([(0,474,68),(0,542,70),(0,602,79)],4,edge)
for j in range(5):ball(0,485+25*j,74+j*1.6,4.6,4.6,3,cream)
coat=set(s.objects)-before
col=b.data.collections.new('Olive cardigan');s.collection.children.link(col)
for ob in coat:col.objects.link(ob);s.collection.objects.unlink(ob)
exec(code[code.index('exec(src[src.index(\'def aim'):code.index("s.render.filepath='//Type2")])
s.render.resolution_percentage=100;s.cycles.samples=32
s.render.filepath='//Look.png'
b.ops.wm.save_as_mainfile(filepath='/mnt/data/PIXEL-DAY-Contour.blend',compress=True)
for i in [0,1]:
 col.hide_render=bool(i)
 for j in [3,0,6,2,1,4,5]:
  a=pi*j/6;s.camera.location=(14*sin(a),-1.625,14*cos(a));s.camera.rotation_euler=(0,a,0)
  s.render.filepath='/tmp/final%d%d.png'%(i,j);b.ops.render.render(write_still=True)