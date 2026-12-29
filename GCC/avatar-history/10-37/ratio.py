import bpy as b, math, os
from math import exp
s=b.context.scene
style='Sleek' if 'Sleek' in b.data.filepath else 'Twin'
o=s.objects['Face • unified']
def ease(v):
 t=max(0,min(v,1))
 return t*t*(3-2*t)
# Keep the scalp fixed. Move textured features with their local geometry.
for v in o.data.vertices:
 x,y,z=o.matrix_world@v.co
 u=abs(x)
 f=ease((z-.33)/.55)
 eye=ease((y+.54)/.28)*ease((.66-y)/.35)
 # Vertical spacing based on the front panel, measured between iris centres.
 side=ease((u-.14)/.22)
 dy=.081*eye-.123*ease((-.13-.12*side-y)/.39)*ease((y+1.20)/.37)
 dy+=.016*exp(-((y+.43)/.10)**2)
 dy+=.055*eye*ease((y-.082)/.15)
 v.co.y+=dy*f/o.scale.y
 v.co.x*=1-.064*eye*f-.119*exp(-((y+.385)/.32)**2)*ease((u-.48)/.58)
 # Preserve the full lip contour, adding a little width.
 v.co.x*=1+.083*f*exp(-(u/.31)**4-((y+.66)/.145)**4)
o.data.update()
for key in ["Sphere.002","Sphere.007"]:
 a=s.objects[key];a.location.x*=.927;a.location.y+=.045;a.scale*=.93
preview=os.getenv('DRAFT')
s.cycles.samples=6 if preview else 24
s.render.resolution_x=s.render.resolution_y=620
if not preview:b.ops.wm.save_as_mainfile(filepath='/mnt/data/Type3.7-'+style+'.blend',compress=True)
for i,x in enumerate([0] if preview else [0,7.1]):
 s.camera.location.x=x
 s.camera.rotation_euler.y=math.atan2(x,14)
 s.render.filepath='/tmp/ratio'+style+str(i)+'.png'
 b.ops.render.render(write_still=True)
