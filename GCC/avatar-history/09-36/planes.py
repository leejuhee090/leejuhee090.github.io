import bpy as b,math,os
from math import exp
from mathutils import Vector
s=b.context.scene
style='Sleek' if 'Sleek' in b.data.filepath else 'Twin'
o=s.objects['Face • unified']
def smooth(t):
 t=min(1,max(0,t))
 return t*t*(3-2*t)
for v in o.data.vertices:
 x,y,z=o.matrix_world@v.co
 u=abs(x)
 def g(a,h,w,d):return exp(-((u-a)/w)**2-((y-h)/d)**2)
 # Preserve eye spacing and lip width. Narrow the mandibular outline.
 v.co.x*=1-(.107*g(.84,-.74,.68,.39)+.137*g(.40,-1.04,.59,.32))*smooth((u-.10)/.37)
 v.co.y-=.051*g(0,-1.16,.42,.24)/o.scale.y
 f=smooth((z-.22)/.61)
 # Upper orbit, lid recess, high cheek and its side plane
 dz=.053*g(.56,.21,.37,.12)-.051*g(.56,-.025,.31,.145)
 dz+=.050*g(.638,-.30,.28,.195)-.039*g(.88,-.61,.32,.25)
 # Bridge, tip, philtrum, chin pad
 dz+=.086*g(0,-.189,.119,.266)+.045*g(0,-.39,.103,.085)-.019*g(0,-.52,.13,.04)
 dz+=.056*g(0,-.69,.31,.20)-.014*g(0,-.84,.16,.048)+.088*g(0,-1.04,.38,.20)
 v.co.z+=f*dz/o.scale.z
o.data.update()
mod=o.modifiers.new('Smooth facial planes','SUBSURF')
mod.render_levels=1
s.world.color=(.17,.15,.182)
for i,(e,d,p) in enumerate([(665,3.5,(-5.8,4.6,6)),(142,5,(4,0,6)),(710,3.6,(3,4,-4))]):
 a=s.objects['Area'+('.00'+str(i) if i else '')]
 a.data.energy=e;a.data.size=d;a.location=p;a.rotation_euler=(-Vector(p)).to_track_quat('-Z','Y').to_euler()
preview=os.getenv('DRAFT')
s.cycles.samples=7 if preview else 26
s.render.resolution_x=s.render.resolution_y=440 if preview else 620
if not preview:b.ops.wm.save_as_mainfile(filepath='/mnt/data/Type3.6-'+style+'.blend',compress=True)
for i,x in enumerate([0,7.1]):
 s.camera.location.x=x
 s.camera.rotation_euler.y=math.atan2(x,14)
 s.render.filepath='/tmp/planes'+style+str(i)+'.png'
 b.ops.render.render(write_still=True)
