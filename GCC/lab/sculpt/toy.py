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
ball(0,238,0,192,183,144,hair)
ball(0,270,50,160,146,133,skin)
for i in [-1,1]:
 ball(i*155,297,49,29,33,25,skin)
 for j in range(4):ball(i*(150+9*j),219+54*j,-12,49+j*3,69,83,hair,i*-.1)
 ball(i*142,220,80,31,85,47,hair,i*.25)
 ball(i*63,292,172,9,9,6,eye,0,i*.37)
 ball(i*99,327,141,12,6,4,pink,0,i*.57)
 ball(i*88,156,135,70,43,45,hair,-i*.82)
ball(-45,145,150,94,53,46,hair,.46)
ball(50,141,148,71,49,46,hair,-.56)
for x in range(-15,16):ball(x,311+abs(x)*.62,178,3,3,3,eye)
b.ops.object.camera_add(location=(0,0,12));s.camera=b.context.object;s.camera.data.type='ORTHO';s.camera.data.ortho_scale=5.5
for pos,power in [((-4,6,7),850),((4,1,6),340),((3,5,-3),850)]:
 b.ops.object.light_add(type='AREA',location=pos);o=b.context.object;o.data.energy=power;o.data.shape='DISK';o.data.size=5;o.rotation_euler=(-Vector(pos)).to_track_quat('-Z','Y').to_euler()
s.render.filepath='//toy.png'
import os
s.render.filepath=os.path.abspath('toy.png');b.ops.render.render(write_still=True)
