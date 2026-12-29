import bpy as b, math as m
from mathutils import Vector
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene;s.render.engine='CYCLES';s.cycles.samples=55;s.cycles.use_denoising=False;s.render.film_transparent=True;s.render.resolution_x=s.render.resolution_y=660;s.render.resolution_percentage=100
s.world=b.data.worlds.new('sky');s.world.color=(.5,.43,.45)
s.view_settings.view_transform='Standard'
def mat(c,rough=.6):
 a=b.data.materials.new('paint');a.use_nodes=True
 n=a.node_tree.nodes.get('Principled BSDF');n.inputs['Base Color'].default_value=(*c,1);n.inputs['Roughness'].default_value=rough
 return a
hair=mat((.095,.035,.026));skin=mat((1,.56,.36));eye=mat((.021,.008,.012),.19);pink=mat((1,.238,.19));white=mat((1,.98,.94));lip=mat((.2,.04,.026))
def ball(x,y,z,w,h,d,c,r=0,tilt=0):
 b.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32,location=(x/100,(275-y)/100,z/100))
 o=b.context.object;o.scale=(w/100,h/100,d/100);o.rotation_euler=(0,tilt,r);o.data.materials.append(c);b.ops.object.shade_smooth()
import os,sys
sin,cos,pi=m.sin,m.cos,m.pi
def xyz(x,y,z):return (x/100,(275-y)/100,z/100)
def sweep(rows,c,name='Lock',pleat=0):
 n=48;v=[];f=[]
 for j,(x,y,z,w,d) in enumerate(rows):
  for i in range(n):
   a=i*2*pi/n;k=1+pleat*cos(a*12)
   v.append(xyz(x+w*sin(a)*k,y,z+d*cos(a)*k))
   if j:
    u=(j-1)*n+i;t=(j-1)*n+(i+1)%n
    f.append((u,u+n,t+n,t))
 f.extend([tuple(range(n)),tuple(reversed(range(len(v)-n,len(v))))])
 mesh=b.data.meshes.new(name);mesh.from_pydata(v,[],f);mesh.materials.append(c)
 o=b.data.objects.new(name,mesh);s.collection.objects.link(o)
 for a in mesh.polygons:a.use_smooth=True
 o.modifiers.new('Soft','SUBSURF').render_levels=2
def line(points,r,c):
 a=b.data.curves.new('Detail','CURVE');a.dimensions='3D';a.bevel_depth=r/100;a.bevel_resolution=3;a.use_fill_caps=True
 t=a.splines.new('BEZIER');t.bezier_points.add(len(points)-1)
 for j,pt in enumerate(points):
  q=t.bezier_points[j];q.co=xyz(*pt);q.handle_left_type=q.handle_right_type='AUTO'
 o=b.data.objects.new('Detail',a);s.collection.objects.link(o);a.materials.append(c)
wine=mat((.225,.014,.062));trim=mat((.31,.025,.078));black=mat((.019,.015,.022),.38);gray=mat((.048,.044,.062));gold=mat((1,.53,.14),.28);gold.node_tree.nodes.get('Principled BSDF').inputs['Metallic'].default_value=.64
caramel=mat((.18,.063,.026));tangerine=mat((.95,.215,.078))
red=mat((.53,.018,.036),.31);green=mat((.07,.23,.075));rose=mat((.63,.23,.23));lens=mat((.085,.025,.018));cream=mat((1,.81,.49))
def head(k):
 h=mat([(.133,.041,.021),(.029,.018,.033),(.33,.105,.04)][k],.44)
 skin2=mat([(1,.59,.39),(1,.62,.46),(.85,.41,.2)][k])
 ball(0,255,25,[163,149,159][k],147,138,skin2)
 ball(0,200,-19,184,167,158,h)
 def bang(rows):sweep(rows,h)
 if k==0:
  for i in [-1,1]:
   ball(i*149,96,-34,88,83,82,h)
   ball(i*152,91,-4,78,72,68,h)
   ball(i*148,299,53,27,31,25,skin2)
   bang([(0,50,38,42,25),(i*45,65,91,79,48),(i*78,133,125,96,47),(i*116,209,116,65,37),(i*148,237,99,21,15),(i*163,274,72,6,6)])
   ball(i*68,291,150,11,12,6,eye,0,i*.39)
   ball(i*96,319,124,16,8,4,pink,0,i*.72)
   line([(i*52,252,157),(i*61,248,154),(i*69,248,153)],2.7,h)
  line([(-13,325,145),(0,316,151),(13,325,145)],3,lip)
  for x,y in [(112,167),(140,159)]:
   ball(x,y,166,15,15,13,red)
   line([(x,y-10,163),(113,129,164)],2,green)
  ball(100,129,165,16,7,7,green,-.38)
 if k==1:
  ball(0,135,96,106,54,44,h)
  sweep([(0,116,-50,140,111),(0,211,-83,194,123),(0,377,-92,183,107),(0,474,-85,212,99),(0,499,-87,141,87)],h)
  for i in [-1,1]:
   bang([(i*40,59,16,28,21),(i*95,85,47,78,72),(i*164,173,47,53,69),(i*193,248,30,40,48),(i*128,320,37,61,64),(i*202,389,-4,52,60),(i*175,460,-8,55,61),(i*133,486,5,25,36),(i*128,463,16,4,8)])
   bang([(i*22,47,36,24,29),(i*59,73,108,66,43),(i*101,142,138,65,38),(i*144,211,92,39,40),(i*136,267,99,22,23),(i*120,291,109,2,2)])
   ball(i*62,282,149,27,30,6,white,0,i*.4)
   ball(i*59,282,156,22,29,7,eye,0,i*.4)
   ball(i*59,295,162,15,13,3,caramel,0,i*.4)
   ball(i*59,277,163,14,21,4,eye,0,i*.4)
   ball(i*59-7,273,168+i*3,6,6,3,white)
   ball(i*59+7,293,166-i*3,3,3,2,white)
   line([(i*37,268,161),(i*58,251,161),(i*78,256,151),(i*91,251,145)],3.7,eye)
   line([(i*40,232,160),(i*61,224,153),(i*77,227,145)],2.6,h)
   ball(i*91,319,117,18,7,4,rose,0,i*.74)
  line([(-14,329,146),(0,336,142),(14,329,146)],2.6,lip)
  bang([(-30,60,60,34,28),(-20,90,121,46,45),(-28,143,159,35,27),(-64,204,159,25,20),(-95,214,148,3,4)])
  for x,y,w in [(120,171,22),(146,200,13)]:
   for a in [0,1.57]:ball(x,y,155 if x==120 else 124,w,w*.22,5,gold,a+.27)
 if k==2:
  sweep([(0,118,-27,140,98),(0,261,-41,184,135),(0,388,-43,188,115),(0,390,-43,187,115)],h)
  for i in [-1,1]:
   bang([(i*130,140,33,41,52),(i*154,231,47,42,68),(i*159,378,52,32,56),(i*160,384,52,31,56)])
   ball(i*61,288,151,9,14,5,eye,0,i*.4)
   ball(i*91,337,113,16,7,4,pink,0,i*.71)
   pts=[(i*66+52*cos(a*pi/12),278+44*sin(a*pi/12),170-i*11*cos(a*pi/12)) for a in range(25)]
   line(pts,4.5,lens);line([(i*118,278,159),(i*157,274,96)],4,lens)
   for j in range(3):ball(i*(44+j*10),323-j%2*6,144-j*2,2,2,2,caramel)
  line([(-14,272,181),(0,267,183),(14,272,181)],4,lens)
  line([(-12,344,134),(0,336,140),(12,344,134)],2.8,lip)
  for x in [-106,-52,0,55,107]:
   bang([(x*.6,100,70,46,45),(x,153,133-abs(x)*.21,44,45),(x,219,159-abs(x)*.3,34,26),(x,222,158-abs(x)*.3,33,23)])
  ball(-16,111,4,207,81,192,wine,.16)
  ball(-12,48,55,14,39,15,wine,.15)
  ball(105,113,145,14,14,10,gold)
def body():
 ball(0,401,0,34,40,32,skin)
 def dress(rows,c,name,p=0):sweep([(0,y,0,w,d) for y,w,d in rows],c,name,p)
 dress([(391,35,38),(401,77,58),(430,88,67),(507,94,71),(536,107,76),(548,94,72),(549,87,68)],wine,'Knit')
 dress([(526,95,72),(532,98,75),(549,95,74),(551,89,68)],trim,'Rib')
 dress([(541,88,66),(560,97,73),(617,125,91),(621,122,89)],gray,'Culotte',.044)
 for i in [-1,1]:
  line([(i*47,405,48),(i*28,432,66),(0,465,72)],6,trim)
  line([(i*42,405,49),(i*27,451,73),(0,483,78)],1.3,gold)
  ball(i*5,489,80,6,10,4,gold,i*-.55)
  def side(rows,c):sweep([(i*x,y,z,w,d) for x,y,z,w,d in rows],c,'Garment')
  side([(65,410,0,15,19),(84,418,0,34,43),(104,468,5,37,47),(131,516,14,38,43),(131,526,16,28,30)],wine)
  side([(128,507,15,32,36),(132,516,16,35,37),(137,537,18,28,30)],trim)
  ball(i*141,544,18,25,28,26,skin)
  ball(i*49,652,0,29,79,31,skin)
  side([(671,672,0,1,1)] if False else [(50,668,0,38,39),(50,673,0,39,40),(52,735,0,32,36),(56,748,8,39,46),(56,769,13,39,47)],black)
  ball(i*58,755,26,41,25,62,black)
  ball(i*58,772,24,43,11,66,eye)
  side([(50,680,0,40,41),(51,686,0,41,42),(51,696,0,39,41)],gray)
  line([(i*63,681,42),(i*78,681,34),(i*78,696,34),(i*63,696,42),(i*63,681,42)],2,gold)
for k in range(3):
 prev=set(s.objects);head(k);body()
 pivot=b.data.objects.new('Pose'+str(k),None);s.collection.objects.link(pivot)
 for o in set(s.objects)-prev-{pivot}:o.parent=pivot
 pivot.location.x=(k-1)*5.6
b.ops.mesh.primitive_plane_add(size=1200,location=xyz(0,782,0),rotation=(-pi/2,0,0));b.context.object.data.materials.append(mat((1,.93,.91)))
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
for pos,power,size in [((-4,5,7),920,5),((5,0,6),480,6),((3,5,-4),750,4)]:
 b.ops.object.light_add(type='AREA',location=pos);o=b.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=size;aim(o,(0,-1,0))
b.ops.object.camera_add();s.camera=b.context.object;s.camera.data.type='ORTHO';s.camera.data.ortho_scale=8.65
s.render.film_transparent=False
s.world.color=(.58,.52,.55)
s.cycles.max_bounces=3;s.cycles.sample_clamp_indirect=2;s.cycles.use_adaptive_sampling=False
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
s.camera.location=(0,.10,17);s.camera.rotation_euler=(-.08,0,0);s.camera.data.ortho_scale=17.6
s.render.resolution_percentage=100
for o in s.objects:
 if o.type=='LIGHT':o.data.size*=1.6;o.data.energy*=1.12
def sheet(name,w,n,angle):
 for k in range(3):s.objects['Pose'+str(k)].rotation_euler.y=angle
 s.render.resolution_x=w;s.render.resolution_y=int(w*.521);s.cycles.samples=n;s.render.filepath=os.path.abspath(name+'.png');b.ops.render.render(write_still=True)
b.ops.wm.save_as_mainfile(filepath='/mnt/data/PIXEL-DAY-Set.blend',compress=True)
sheet('/mnt/data/PIXEL-DAY-Set',1480,36,0)
sheet('/mnt/data/PIXEL-DAY-Angle',1280,32,.66)
