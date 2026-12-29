import bpy as b,math
s=b.context.scene
sin,cos,pi=math.sin,math.cos,math.pi
from mathutils import Vector
import numpy as np
def xyz(x,y,z):return (x/100,(275-y)/100,z/100)
code=open('finish.py').read()
exec(code[code.index('def ribbon'):code.index('# A closed crown')])
brown=b.data.objects['Combed lock'].data.materials[0]
for i in [-1,1]:
 ribbon([(i*x,y,z,w,h) for x,y,z,w,h in [(80,69,47,1,1),(158,140,42,41,48),(177,226,34,36,48),(162,300,42,32,45),(171,361,47,19,33),(135,390,31,1,1)]],brown)
s.cycles.samples=26
b.ops.wm.save_as_mainfile(filepath='/mnt/data/PIXEL-DAY-Studio.blend',compress=True)
for i in [0,1]:
 b.data.collections['Olive cardigan'].hide_render=bool(i)
 for j in [2,3,0,1,4,5,6]:
  a=pi*j/6;s.camera.location=(14*sin(a),-1.625,14*cos(a));s.camera.rotation_euler=(0,a,0)
  s.render.filepath='/tmp/st%d%d.png'%(i,j);b.ops.render.render(write_still=True)
