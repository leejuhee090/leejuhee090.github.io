exec(open('model.py').read())
s.cycles.samples=20
s.render.resolution_x=460;s.render.resolution_y=602
s.frame_start=1;s.frame_end=5
s.camera.location.x=0;s.camera.rotation_euler.y=0
collections=[]
for i in range(1,6):
 col=create(i);collections.append(col)
 s.timeline_markers.new(col.name,frame=i)
 for ob in col.objects:
  for frame,off in ((0,True),(i,False),(i+1,True)):
   ob.hide_render=ob.hide_viewport=off
   for attr in ('hide_render','hide_viewport'):ob.keyframe_insert(data_path=attr,frame=frame)
for screen in b.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   sp=area.spaces.active;sp.region_3d.view_perspective='CAMERA';sp.shading.color_type='TEXTURE';sp.overlay.show_overlays=False
s.frame_set(1)
s.render.filepath='//Hair5_'
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('PIXEL-DAY-Strands.blend'),compress=True)
for i in range(1,6):
 s.frame_set(i)
 assert [j+1 for j,c in enumerate(collections) if any(not ob.hide_render for ob in c.objects)]==[i]
 for side,x in enumerate([0,6.4]):
  s.camera.location.x=x;s.camera.rotation_euler.y=math.atan2(x,14)
  s.render.filepath=os.path.abspath('out/%d-%d.png'%(i,side))
  b.ops.render.render(write_still=True)
