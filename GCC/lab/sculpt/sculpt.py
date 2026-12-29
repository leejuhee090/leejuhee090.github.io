src=open('demo.py').read()
exec(src[:src.index('ball(0,255')])
hair=mat((.154,.052,.042),.48);lock2=mat((.204,.072,.054),.5)
iris=mat((.138,.046,.028),.24);amber=mat((.41,.138,.049),.28);lash=mat((.034,.009,.015));brow=mat((.132,.041,.03))
ball(0,244,24,155,156,140,skin)
o=b.context.object;mesh=o.data
paint=mesh.color_attributes.new(name='Tint',type='FLOAT_COLOR',domain='POINT')
import math
for v in mesh.vertices:
 x,y,z=v.co;x*=155;y=244-y*156
 u=max(0,(y-318)/82)
 v.co.x*=1-.18*u
 if z>0:
  def ga(a,b,w,h):return math.exp(-((abs(x)-a)/w)**2-((y-b)/h)**2)
  v.co.z+=(9*ga(0,315,11,10)+4*ga(0,302,12,22)+6*ga(82,324,48,24)-4*ga(62,285,40,23))/140
  t=.68*ga(86,321,40,21)+.44*ga(0,316,13,10)+.32*ga(0,346,22,10)
 else:t=0
 paint.data[v.index].color=(1-.03*t,.585-.51*t,.405-.30*t,1)
n=skin.node_tree;vc=n.nodes.new('ShaderNodeVertexColor');vc.layer_name='Tint'
n.links.new(vc.outputs[0],n.nodes.get('Principled BSDF').inputs[0])
skin=mat((1,.585,.405))
o.modifiers.new('soft','SUBSURF').render_levels=2
sweep([(0,44,-10,12,12),(0,47,-10,88,78),(0,105,-19,169,145),(0,199,-24,192,169),(0,300,-42,179,141),(0,375,-55,193,108),(0,401,-56,115,63)],hair)
def stroke(pts,r,col,weights):
 line(pts,r,col)
 for pt,k in zip(list(s.objects)[-1].data.splines[0].bezier_points,weights):pt.radius=k
for i in [-1,1]:
 def lock(rows,c=hair):sweep([(x*i,y,z,w,d) for x,y,z,w,d in rows],c)
 lock([(8,47,0,12,13),(72,52,33,61,64),(158,127,40,47,75),(191,220,30,45,70),(161,304,43,39,64),(174,357,29,48,44),(224,369,10,14,20),(231,354,6,1,1)])
 lock([(21,65,42,8,18),(96,78,89,46,55),(164,160,90,40,48),(168,215,100,30,49),(128,279,113,22,37),(136,329,130,17,21),(159,346,119,1,1)],lock2)
 lock([(0,58,69,10,8),(62,79,121,62,36),(102,139,138,49,34),(108,185,144,31,28),(127,220,133,10,14),(140,244,120,1,1)])
 ball(i*145,302,51,22,27,16,skin);ball(i*145,327,75,12,13,12,white)
 def orb(x,y,z,w,h,d,c):ball(i*x,y,z,w,h,d,c,0,i*.41)
 orb(60,286,146,37,31,14,white)
 orb(59,287,154,28,30,10,lash)
 orb(59,288,157,25,27,9,iris)
 orb(59,299,162,20,14,5,amber)
 orb(59,282,164,16,21,5,eye)
 orb(59-i*9,273,171+i*4,6,6,3,white)
 orb(59+i*10,298,168-i*4,3,3,2,white)
 def arc(pts,r,c,w):stroke([(i*x,y,z) for x,y,z in pts],r,c,w)
 arc([(25,286,162),(35,264,165),(58,254,158),(83,258,144),(98,274,132),(95,295,130)],4.1,lash,[.1,.74,1,1.4,1,.04])
 arc([(80,259,144),(96,256,136),(104,249,133)],3.4,lash,[1,.83,.01])
 arc([(85,263,143),(100,264,135),(110,259,128)],3,lash,[1,.76,.01])
 arc([(33,233,163),(56,225,158),(88,231,143)],3.6,brow,[.5,1,.06])
stroke([(-12,345,132),(0,341,135),(12,345,132)],2.2,lip,[.34,1,.34])
for x,k,h,c in [(-70,-36,204,hair),(62,-19,224,lock2),(-17,28,246,hair)]:
 sweep([(x*.4,53,57,4,6),(x*.58,66,103,44,34),(x,124,157,55,39),(x+k*.38,180,167,42,29),(x+k,h-9,171,20,17),(x+k+6,h,168,2,2)],c)
exec(src[src.index('# flower clip'):src.index('root=')])
s.camera.data.ortho_scale=8.4
render(0,540,90,'/tmp/f.png')
b.ops.wm.save_as_mainfile(filepath='/mnt/data/PIXEL-DAY-Sculpt.blend')
s.camera.data.ortho_scale=6.4
s.camera.location=(7,.7,12.124);s.camera.rotation_euler=(-.055,pi/6,0)
s.render.filepath='/tmp/q.png';b.ops.render.render(write_still=True)
