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
ball(0,255,25,155,147,138,skin)
sweep([(0,39,-8,12,10),(0,44,-12,84,77),(0,90,-13,164,135),(0,181,-18,194,160),(0,303,-39,186,145),(0,377,-50,206,128),(0,408,-55,167,100),(0,409,-58,95,73)],hair)
for i in [-1,1]:
 def lock(rows):sweep([(x*i,y,z,w,d) for x,y,z,w,d in rows],hair)
 lock([(50,64,14,24,25),(101,85,42,44,51),(155,163,54,49,63),(164,245,55,37,53),(149,307,72,40,45),(164,370,60,49,49),(191,382,33,41,32),(215,365,24,4,4)])
 lock([(41,70,65,19,16),(100,102,83,48,41),(130,160,102,45,40),(146,208,107,30,30),(147,274,101,6,6)])
 ball(i*60,283,151,10,10,6,eye,0,i*.38)
 ball(i*96,314,119,19,9,5,pink,0,i*.74)
line([(-15,322,147),(0,312,154),(15,322,147)],2.6,lip)
for x,k in [(-87,-28),(-22,-19),(48,4),(101,20)]:
 sweep([(x*.48,52,29,12,17),(x*.64,65,81,51,44),(x*.87,121,132,55,48),(x,183,149-abs(x)*.22,43,36),(x+k,214-abs(x)*.12,34,21,18) if False else (x+k,217-abs(x)*.13,156-abs(x)*.26,30,21),(x+k-12,221-abs(x)*.13,146-abs(x)*.26,4,4)],hair)
# flower clip
for j in range(5):
 a=2*pi*j/5;ball(129+17*sin(a),171-17*cos(a),157,11,16,8,white,-a)
ball(129,171,166,11,11,8,gold)
ball(0,401,0,34,40,32,skin)
def dress(rows,c,name,p=0):sweep([(0,y,0,w,d) for y,w,d in rows],c,name,p)
dress([(391,35,38),(401,77,58),(430,88,67),(507,94,71),(536,107,76),(548,94,72),(549,87,68)],wine,'Knit')
dress([(526,95,72),(532,98,75),(549,95,74),(551,89,68)],trim,'Rib')
dress([(541,88,66),(560,97,73),(617,125,91),(621,122,89)],gray,'Culotte',.044)
for i in [-1,1]:
 line([(i*47,405,48),(i*28,432,66),(0,465,72)],6,trim)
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
b.ops.mesh.primitive_plane_add(size=200,location=xyz(0,782,0),rotation=(-pi/2,0,0));b.context.object.data.materials.append(mat((1,.93,.91)))
def aim(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
for pos,power,size in [((-4,5,7),920,5),((5,0,6),480,6),((3,5,-4),750,4)]:
 b.ops.object.light_add(type='AREA',location=pos);o=b.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=size;aim(o,(0,-1,0))
b.ops.object.camera_add();s.camera=b.context.object;s.camera.data.type='ORTHO';s.camera.data.ortho_scale=8.65
s.render.film_transparent=False
s.world.color=(.58,.52,.55)
s.cycles.max_bounces=3;s.cycles.sample_clamp_indirect=2;s.cycles.use_adaptive_sampling=False
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
def render(angle,w,samples,file):
 s.camera.location=(14*sin(angle),.35,14*cos(angle));aim(s.camera,(0,-1.34,0))
 s.camera.rotation_euler=(-.12,angle,0)
 s.render.resolution_x=w;s.render.resolution_y=int(w*1.38);s.cycles.samples=samples;s.render.filepath=os.path.abspath(file);b.ops.render.render(write_still=True)
root='/mnt/data/PIXEL-DAY-'
for mat1 in b.data.materials:
 if not mat1.use_nodes:continue
 tree=mat1.node_tree
 base=tree.nodes.get('Principled BSDF')
 if not base:continue
 rgb=base.inputs['Base Color'].default_value[:3]
 def node(t):return tree.nodes.new('ShaderNode'+t)
 geom=node('NewGeometry');dot=node('VectorMath');dot.operation='DOT_PRODUCT';dot.inputs[1].default_value=(-.43,.57,.70)
 ramp=node('ValToRGB');ramp.color_ramp.interpolation='CONSTANT'
 ramp.color_ramp.elements.remove(ramp.color_ramp.elements[1])
 for p,v in [(0,.56),(.31,.91),(.78,1.14)]:
  el=ramp.color_ramp.elements.new(p) if p else ramp.color_ramp.elements[0]
  el.color=tuple(min(1,c*v+.008) for c in rgb)+(1,)
 em=node('Emission');link=tree.links.new
 link(geom.outputs['Normal'],dot.inputs[0]);link(dot.outputs['Value'],ramp.inputs['Fac']);link(ramp.outputs[0],em.inputs[0]);link(em.outputs[0],tree.nodes.get('Material Output').inputs[0])
s.view_settings.view_transform='Standard';s.view_settings.look='None'
s.render.use_freestyle=True
ls=s.view_layers[0].freestyle_settings.linesets[0]
if not ls.linestyle:ls.linestyle=b.data.linestyles.new('ink')
ls.linestyle.color=(.12,.045,.05);ls.linestyle.thickness=1.55
ls.select_crease=False
render(0,500,3,root+'Cel.png')
