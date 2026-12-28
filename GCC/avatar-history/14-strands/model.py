import bpy as b, numpy as np, math,os,sys
from math import pi,sin,cos
s=b.context.scene
for o in list(s.objects):
 if o.name.startswith('0'):b.data.objects.remove(o,do_unlink=True)
s.camera.data.ortho_scale=6.12;s.camera.location.y=-.72
s.render.resolution_x=366;s.render.resolution_y=480;s.render.resolution_percentage=100
s.cycles.samples=6;s.cycles.max_bounces=3;s.render.use_persistent_data=True
s.objects['Area.002'].data.energy=280
labels=['Sleek','Air','Layer','Wave','Tassel']
def surface(name,color,strength,rough,mesh=True):
 m=b.data.materials.new(name);m.use_nodes=True
 nt=m.node_tree;n=nt.nodes['Principled BSDF'];i=n.inputs
 i['Base Color'].default_value=(*color,1);m.diffuse_color=(*color,1)
 i['Anisotropic'].default_value=.68 if mesh else 0
 i['Roughness'].default_value=rough;i['Specular IOR Level'].default_value=strength
 i['Specular Tint'].default_value=(1,.83,.85,1)
 i['Emission Color'].default_value=(*color,1);i['Emission Strength'].default_value=.31
 if mesh:
  t=nt.nodes.new('ShaderNodeTangent');t.direction_type='UV_MAP';t.uv_map='Direction';t.location=(-350,-350)
  nt.links.new(t.outputs[0],i['Tangent'])
 return m
def ease(v):
 v=np.clip(v,0,1);return v*v*(3-2*v)
def spline(coords,N):
 arr=np.array(coords);a=np.concatenate([arr[:1],arr,arr[-1:]])
 ts=np.linspace(0,len(arr)-1,N);j=np.minimum(ts.astype(int),len(arr)-2);t=(ts-j)[:,None,None]
 p,q,r,h=a[j],a[j+1],a[j+2],a[j+3]
 return q+.5*t*(r-p+t*(2*p-5*q+4*r-h+t*(3*(q-r)+h-p)))
def create(k):
 rng=np.random.default_rng(450+k);col=b.data.collections.new('%02d '%k+labels[k-1]);s.collection.children.link(col)
 base=np.array([(.023,.016,.021),(.046,.024,.023),(.089,.039,.025),(.053,.023,.028),(.029,.019,.025)][k-1])
 root=[surface(labels[k-1]+str(j),base*v,.24,.405) for j,v in enumerate([1,.74,1.19,.51])]
 fibers=[surface(labels[k-1]+' strand'+str(j),base*v,.115,.48,False) for j,v in enumerate([.30,1.85,3.45])]
 strands=[[],[],[]]
 def sheet(name,co,idx,closed=False):
  n,m,_=co.shape;v=co.reshape(-1,3)
  a=np.arange(n*m).reshape(n,m)[:-1,:-1].ravel()
  quad=np.stack((a,a+m,a+m+1,a+1),1)
  me=b.data.meshes.new(name);me.from_pydata(v.tolist(),[],quad.tolist());me.update()
  ob=b.data.objects.new(name,me);col.objects.link(ob)
  me.materials.append(root[idx]);me.polygons.foreach_set('use_smooth',np.ones(len(quad),dtype=bool))
  uv=me.uv_layers.new(name='Direction')
  uv.data.foreach_set('uv',np.stack((quad//m/(n-1),quad%m/(m-1)),axis=-1).astype('f').ravel())
  if not closed:
   mod=ob.modifiers.new('Soft edge','SOLIDIFY');mod.thickness=.019;mod.offset=0
 def fibersOn(co,count,fly=False):
  for it in range(count):
   j=rng.uniform(.05,co.shape[1]-1.05);r=int(j);t=np.linspace(0,1,len(co))
   a=co[:,r]*(1-j+r)+co[:,r+1]*(j-r)
   a[:,2]+=.008+.007*np.sin(t*7+it)
   a[:,0]+=rng.uniform(-.014,.014)*np.sin(t*5.2)
   if fly:a[:,0]+=rng.uniform(-.13,.13)*np.sin(t*5)*t
   a[:,1]-=(rng.uniform(.002,.035) if k==5 else rng.uniform(.015,.078))*t**8
   strands[it%3 if it%5==2 else it%2].append((a,rng.uniform(.003,.0078)))
 L=[3.04,2.73,2.62,3.04,1.28][k-1]
 part=[-.035,.12,-.24,-.37,.155][k-1]
 # Lining from part to nape prevents a hole in the far temple at oblique views.
 a=np.linspace(-pi,pi,141);cap=[]
 for r in np.linspace(0,1,61):
  front=np.clip(np.cos(a),0,1)
  bottom=-1.17+2.31*front**1.34
  phi=np.arccos((bottom-.13)/1.75)*r
  cap.append(np.stack((1.445*np.sin(a)*np.sin(phi),.13+1.65*np.cos(phi),.025+1.51*np.cos(a)*np.sin(phi)),1))
 sheet('Inner lining',np.array(cap),1)
 # A narrow dark seam under the roots.
 a=np.linspace(0,1,52);h=np.linspace(-.105,.105,8)
 sheet("Seam",np.stack(np.broadcast_arrays(part+h[None,:],1.06+.785*np.sin(a[:,None]*1.8),1.409-1.59*a[:,None]),axis=2),1)
 # Occipital section, behind the ears and the shoulders.
 a=np.linspace(0,pi,100);co=[]
 for r in np.linspace(0,1,70):
  top=min(1,r*2);w=1.49*sin(top*pi/2)
  y=1.78*cos(top*pi/2)-max(0,r*2-1)*L
  w+=ease(-y)*(.12*sin(3*y) if k==4 else -.11)*np.ones_like(a)
  co.append(np.stack((w*np.cos(a),y+(.013*np.sin(a*35)+.022*np.cos(a*2))*r**6,-.02-w*np.sin(a)),1))
 sheet('Nape',np.array(co),1)
 for side in [-1,1]:
  # The part is a line from front hairline to crown. Fan sections out to the temple.
  count=10
  for j in range(count):
   q=np.linspace(max(0,j/count-.014),min(1,(j+1)/count+.014),15);t=np.linspace(0,1,len(q))
   rnd=rng.uniform(-1,1);wave=k==4;layer=k==3;bob=k==5
   h=.05*np.sin(q*pi)+.015*rnd
   def P(x,y,z):return np.stack(np.broadcast_arrays(x,y,z),1)
   lo=np.sin(q*pi/2);lift=.13 if wave else .04
   rows=[P(part-side*.012,1.09+.79*np.sin(q*1.8),1.44-1.59*q),
    P(part*.91+side*(.34+.26*lo),.91+.91*lo+h+lift,1.51-1.64*q),
    P(part*.58+side*(.77+.32*lo),.60+.84*lo+h+lift,1.40-1.49*q),
    P(part*.21+side*(1.03+.39*lo),.19+.72*lo+h,1.24-1.32*q),
    P(side*(1.105+.46*lo),-.26+.57*lo,1.135-1.23*q)]
   length=L+(.012 if bob else .083)*rnd
   if not bob:
    length-=((.91 if layer else .73) if j==0 else (.47 if layer else .27) if j==1 else .45*(1-j/7) if layer and j<7 else 0)
   for f in [.19,.42,.66,.85,1.]:
    y=(1-f)*(-.26+.57*lo)-f*length
    xx=1.105+.46*lo-.10*f+.025*np.sin(q*12+f*4)
    z=1.135-1.23*q+f*.13*(1-q)
    if not bob:xx-=.084*ease(-y-.45)*(1-q)**2
    if wave:
     ph=-y*3.08+q*1.8+side*.36
     xx+=.208*np.sin(ph)*ease(.36-y)
     z+=.145*np.cos(ph)
    if layer:xx+=.125*sin(pi*f)-.205*f**5+.057*rnd*f
    if k==2:xx+=.045*sin(f*pi)-.084*f**4
    if bob:xx+=.042*f+.028*f**4
    if j==0 and not bob:xx+=.095*sin(pi*f)-.042*f*f
    rows.append(P(side*xx,y,z))
   co=spline(rows,85);r=np.linspace(0,1,len(co))[:,None]
   # Give each lock a soft ridge and tapered ends.
   profile=np.sin(pi*t)[None,:]*np.sin(r*pi*.87)
   co[:,:,2]+=(.036+.012*rnd)*profile+.003*np.sin(t*18)[None,:]*profile
   co[:,:,0]+=side*.023*profile
   if not bob:
    co[:,:,1]+=ease((r-.85)/.15)*(.065+.049*(layer or wave))*(t[None,:]-.44)**2*3
   if not bob:
    # Different ends for face-framing locks. Fan in towards the shoulder.
    co[:,:,0]-=side*ease((r-.68)/.32)*(.165+.045*np.sin(q*9))[None,:]
    co[:,:,1]+=ease((r-.77)/.23)*(.076*(1-np.sin(pi*t))[None,:]+.057*np.cos(q*64)[None,:])
    if layer:co[:,:,0]+=side*.135*ease((r-.77)/.23)
   if bob:
    co[:,:,1]+=.045*ease((r-.82)/.18)*np.sin(q*18)
    co[:,:,0]+=side*.025*np.sin(pi*t)[None,:]*ease((r-.78)/.22)
   if j==0 and (k==1 or k==4):
    co[:,:,0]+=side*(.035*np.sin(14*r)+.055)*ease((r-.3)/.29)
   sheet('Part %s %02d'%(side,j),co,0 if j%4!=1 else 2)
   fibersOn(co,9,j in (0,9))
   # Narrow highlights and lowlights follow the curvature of each panel.
   for n in range(3 if k>2 else 1):
    t0=rng.uniform(.155,.211)+(.034 if side<0 else 0)
    t1=t0+rng.uniform(.04,.122)
    u=np.linspace(t0,t1,17)
    curve=np.stack([np.interp(u,r[:,0],co[:,3+n*4,l]) for l in range(3)],1)
    curve[:,2]+=.018
    strands[2].append((curve,.0075 if n!=1 else .012))
   if j==0 and not bob:
    a=co[23:].copy()
    for n in range(4):
     v=np.linspace(0,1,len(a));pts=a[:,min(3*n,14)].copy()
     pts[:,0]-=side*(.10+.028*n)*np.sin(pi*v)**1.4
     pts[:,2]+=.09*np.sin(pi*v)
     pts[:,1]-=.14*v**4
     strands[0].append((pts,.006+n*.001))
 if k==5:
  # Long side fringe swept over the brow.
  for side in [-1,1]:
   t=np.linspace(0,1,22)
   def row(x,y,z):return np.stack(np.broadcast_arrays(x,y,z),1)
   co=spline([row(.155+side*.015,1.09+.57*t,1.45-.53*t),
    row(.155+side*(.115+.26*t),.765+.73*t,1.53-.29*t),
    row(.155+side*(.48+.23*t),.57+.68*t,1.49-.17*t),
    row(side*(.92+.16*t),.525+.38*t,1.28-.01*t),
    row(side*(1.10+.20*t),.18+.29*t,1.14-.08*t),
    row(side*(1.24+.09*t),-.41+.2*t,1.02-.25*t)],64)
   co[:,:,2]+=.036*np.sin(pi*t)
   sheet('Swept fringe',co,0);fibersOn(co,11)
 # Fine fringe locks with a shared triangular root section.
 if k==2:
  for j,d in enumerate([-.93,-.77,-.66,-.49,-.38,-.22,-.15,-.075,.12,.21,.31,.43,.57,.64,.79,.91]):
   t=np.linspace(0,1,9);a=np.linspace(0,1,48)[:,None]
   w=(.011+.035*abs(d)+rng.random()*.024)*(1-a**3.5)
   x=part*(1-a)**2+d*(.15+.85*np.sin(a*1.66))+(t-.5)*w*1.6+.106*np.sin(a*3.4+j*.26)*a
   y=1.68-(1.17+.093*abs(d)+.075*sin(j*2.3))*a+.014*t
   z=1.12+.46*np.sin(a*1.95)-.29*d*d*a+.019*np.sin(t*pi)
   co=np.stack([x,y,z],2);sheet('Air fringe',co,0);fibersOn(co,2)
 for j,items in enumerate(strands):
  cr=b.data.hair_curves.new('Strands');cr.add_curves([len(a) for a,_ in items])
  cr.position_data.foreach_set('vector',np.concatenate([a for a,_ in items]).astype('f').ravel())
  rad=cr.attributes.new('radius','FLOAT','POINT')
  rad.data.foreach_set('value',np.concatenate([w*np.sin(np.linspace(0,pi,len(a)))**.45 for a,w in items]).astype('f'))
  cr.materials.append(fibers[j]);ob=b.data.objects.new('Fine hair',cr);col.objects.link(ob)
 return col
