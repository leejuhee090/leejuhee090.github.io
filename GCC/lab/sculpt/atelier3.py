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
 ribbon([(i*x,y,z,w,h) for x,y,z,w,h in [(80,69,47,1,1),(136,140,27,29,34),(157,226,26,29,42),(157,300,37,30,42),(160,361,39,17,28),(135,390,31,1,1)]],brown)
s.cycles.samples=23
b.ops.wm.save_as_mainfile(filepath='/mnt/data/PIXEL-DAY-Atelier.blend',compress=True)
for i in [0,1]:
 b.data.collections['Olive cardigan'].hide_render=bool(i)
 for j in [2,3,0,1,4,5,6]:
  a=pi*j/6;s.camera.location=(14*sin(a),-1.625,14*cos(a));s.camera.rotation_euler=(0,a,0)
  s.render.filepath='/tmp/art%d%d.png'%(i,j);b.ops.render.render(write_still=True)
