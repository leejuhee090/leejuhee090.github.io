exec(open('fixed.py').read().split("exec(old[old.index('sweep")[0])
from mathutils import Vector
hair=mat((.083,.027,.021),.54);brown=mat((.099,.034,.025),.54);cocoa=mat((.125,.044,.031),.55)
# Flattened curved sections follow the tangent of each lock.
def ribbon(rows,c):
 pts=[Vector(q[:3]) for q in rows];v=[];f=[];N=32
 for j,(_,_,_,w,d) in enumerate(rows):
  T=(pts[min(j+1,len(rows)-1)]-pts[max(0,j-1)]).normalized()
  U=Vector((T.y,-T.x,0)).normalized()
  D=U.cross(T)
  for i in range(N):
   a=2*pi*i/N
   pt=pts[j]+U*(w*cos(a))+D*(d*sin(a)*(1+.037*sin(11*cos(a))))
   v.append(xyz(*pt))
   if j:
    k=(j-1)*N+i;l=(j-1)*N+(i+1)%N;f.append((k,k+N,l+N,l))
 mesh=b.data.meshes.new('Ribbon');mesh.from_pydata(v,[],f);mesh.materials.append(c)
 ob=b.data.objects.new('Hair • ribbon',mesh);s.collection.objects.link(ob)
 for poly in mesh.polygons:poly.use_smooth=True
 ob.modifiers.new('Silk','SUBSURF').render_levels=2
sweep([(0,34,-6,5,5),(0,38,-8,100,86),(0,130,-25,181,149),(0,210,-31,190,148),(0,355,-70,185,111),(0,403,-86,145,86),(0,409,-95,12,10)],hair)
for i in [-1,1]:
 def strand(rows,c):ribbon([(x*i,y,z,w,d) for x,y,z,w,d in rows],c)
 strand([(10,48,10,2,2),(92,48,0,39,49),(173,136,4,49,73),(189,224,0,38,76),(164,299,14,47,69),(209,346,8,33,54),(174,402,12,26,34),(133,398,8,1,1)],hair)
 strand([(14,54,25,2,2),(103,71,69,37,44),(173,176,55,46,62),(170,252,52,35,49),(149,323,67,38,46),(194,371,67,24,31),(217,350,38,1,1)],brown)
 strand([(12,60,56,1,1),(89,67,93,36,49),(163,145,93,38,53),(157,207,117,26,43),(116,261,127,20,28),(125,313,133,16,19),(154,337,104,1,1)],cocoa)
 strand([(15,46,64,1,1),(65,59,112,34,35),(119,116,127,39,39),(121,174,146,21,26),(151,213,122,1,1)],brown)
 ball(i*142,299,54,20,23,16,skin)
ribbon([(-17,46,55,1,1),(-32,65,119,50,31),(-48,128,166,54,33),(-85,191,159,31,26),(-132,213,125,1,1)],brown)
ribbon([(-25,52,54,1,1),(12,58,113,41,36),(47,113,166,47,32),(67,184,166,29,25),(121,212,135,1,1)],cocoa)
ribbon([(-20,65,94,1,1),(-16,96,153,26,28),(3,157,180,27,17),(-16,197,184,15,14),(-47,212,166,1,1)],brown)
exec(src[src.index('# flower clip'):src.index('ball(0,401')])
headset=list(s.objects)
# Fixed neck, shoulder and hem anchors in the original garment space.
cream=mat((1,.88,.72));sock=mat((1,.96,.88))
sweep([(0,366,0,30,27),(0,421,0,34,30),(0,459,0,39,31)],skin,'Neck')
sweep([(0,437,0,34,32),(0,443,0,57,42),(0,464,0,71,53),(0,559,0,66,52),(0,625,0,71,52),(0,626,0,61,48)],cream,'Base shell')
for i in [-1,1]:
 def side(rows,c,name):sweep([(i*x,y,z,w,d) for x,y,z,w,d in rows],c,name)
 side([(39,589,0,21,25),(41,610,0,28,30),(42,676,0,26,26),(42,739,0,23,24)],skin,'Leg')
 side([(42,704,0,26,26),(42,709,0,29,29),(42,717,0,27,27),(42,770,0,28,31),(42,802,10,31,43),(42,810,10,17,25)],sock,'Sock')
torso=list(set(s.objects)-set(headset))
for i in [-1,1]:
 side([(61,446,0,7,7),(68,451,0,23,24),(83,497,2,23,25),(97,550,7,21,23),(111,605,13,18,19),(110,615,15,15,18)],skin,'Arm')
 side([(109,592,13,14,14),(110,611,16,26,24),(109,641,20,24,23),(108,653,22,6,6)],skin,'Hand')
arms=list(set(s.objects)-set(torso)-set(headset))
exec(src[src.index('def aim'):src.index('s.render.film_transparent=False')])
s.camera.data.ortho_scale=8.75;s.camera.location=(0,-1.625,14);s.camera.rotation_euler=(0,0,0)
s.render.resolution_x=550;s.render.resolution_y=875;s.cycles.samples=36;s.cycles.max_bounces=2
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
s.render.filepath='//Type2.png'
b.ops.wm.save_as_mainfile(filepath='/mnt/data/PIXEL-DAY-Type2.blend')
for k,parts in [('head',headset),('base',torso+arms),('torso',torso)]:
 for ob in headset+torso+arms:ob.hide_render=ob not in parts
 s.render.filepath=os.path.abspath('deploy/type2/'+k+'.png');b.ops.render.render(write_still=True)
