old=open('sculpt.py').read()
exec(old[:old.index('ball(0,244')])
import numpy as np
# One continuous face surface. Map expressions in local coordinates.
b.ops.mesh.primitive_uv_sphere_add(segments=144,ring_count=96,location=xyz(0,249,21))
o=b.context.object;o.name='Face • unified';o.scale=(1.55,1.51,1.40);o.data.materials.append(skin);b.ops.object.shade_smooth()
mesh=o.data;uv=mesh.uv_layers.active
for v in mesh.vertices:
 x,y,z=v.co
 v.co.y=m.copysign(abs(y)**.88,y)
 v.co.x=x*(1+.1*max(0,-y)-.13*max(0,-y)**4)
 if z>0:
  X=abs(v.co.x)*155;Y=249-v.co.y*151
  def ga(a,b,w,h):return m.exp(-((X-a)/w)**2-((Y-b)/h)**2)
  v.co.z=z**.68+(8*ga(0,319,10,9)+3*ga(0,308,14,16)+4*ga(85,329,44,22)-3*ga(62,291,36,22))/140
for loop in mesh.loops:
 x,y,z=mesh.vertices[loop.vertex_index].co
 uv.data[loop.index].uv=(.5+x*155/340,.5+y*151/340) if z>0 else (.01,.01)
N=1280
Y,X=np.mgrid[0:N,0:N].astype('f')/N*340-170
Y=249-Y;A=abs(X);T=np.ones((N,N,4),'f');T[:,:,:3]=[1,.783,.68]
def tint(a,c):
 a=np.clip(a,0,1)[:,:,None];T[:,:,:3]+=(np.array(c,dtype='f')-T[:,:,:3])*a
def g(x,y,w,h):return np.exp(-((A-x)/w)**2-((Y-y)/h)**2)
tint(.62*g(86,327,37,17)+.48*g(0,320,10,7)+.28*g(0,347,20,8),[1,.32,.39])
tint(.4*g(65,270,41,19),[.66,.24,.23])
u=(A-62)/34;v=(Y-292+u*2)/29
mask=(abs(u)**2.25+abs(v)**2.25<1)
tint(mask,[1,.95,.92])
r=((A-59)/26)**2+((Y-293)/28)**2
ink=[.19,.094,.132]
tint(mask&(r<1),ink)
tint(mask*(r<.81)*np.clip((Y-276)/38,0,1),[.79,.43,.26])
tint(((A-59)/14)**2+((Y-287)/18)**2<1,ink)
tint(mask*np.clip((279-Y)/13,0,.45),ink)
for x,y,h in [(-9,281,5.1),(9,305,2.6)]:
 tint((X-np.sign(X)*59-x)**2+(Y-y)**2<h*h,[1,.99,.94])
up=292-u*2-29*np.maximum(0,1-abs(u)**2.25)**(1/2.25)
tint((abs(u)<1)&(abs(Y-up)<(3.8+1.8*u)),ink)
for x,y in [(81,269),(89,275)]:
 t=(A-x)/16;tint((t>0)&(t<1)&(abs(Y-y+8*t**2)<5*(1-t)),ink)
t=(A-63)/28
tint((abs(t)<1)&(abs(Y-240-4*t-3*t*t)<3*(1-t*t)**.5),[.39,.19,.17])
tint((A<12)&(abs(Y-344-.023*A*A)<1.85-.08*A),[.46,.17,.16])
im=b.data.images.new('Face atlas',width=N,height=N);im.pixels.foreach_set(T.ravel());im.pack()
n=skin.node_tree;tex=n.nodes.new('ShaderNodeTexImage');tex.image=im;n.links.new(tex.outputs[0],n.nodes.get('Principled BSDF').inputs[0])
skin=mat((1,.585,.405))
exec(old[old.index('sweep([(0,44'):old.index(' def orb')].replace('224,369,10,14,20','188,393,9,31,35').replace('231,354,6,1,1','133,396,18,3,3').replace('159,346,119,1,1','158,360,119,1,1'))
exec(old[old.index('for x,k,h,c'):old.index('s.camera.data.ortho_scale=8.4')])
def pose(angle,w,samples,out):
 s.camera.data.ortho_scale=5.12
 s.camera.location=(14*sin(angle),.28,14*cos(angle));s.camera.rotation_euler=(-.02,angle,0)
 s.render.resolution_x=s.render.resolution_y=w;s.cycles.samples=samples;s.render.filepath=out;b.ops.render.render(write_still=True)
pose(0,510,58,'/tmp/rev0.png')
s.render.filepath='//PIXEL-DAY-Front.png'
b.ops.wm.save_as_mainfile(filepath='/mnt/data/PIXEL-DAY-FaceV2.blend')
for j in [1,2]:pose(j*pi/12,510,58,'/tmp/rev%d.png'%j)
