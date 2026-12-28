import bpy as b, os, math
s=b.context.scene
style='Sleek' if 'Sleek' in b.data.filepath else 'Twin'
o=s.objects['Face • unified']
tree=o.active_material.node_tree
nodes=tree.nodes
bs=nodes['Principled BSDF']
def packed(name):
 im=b.data.images.load(os.path.abspath(name+'.png'))
 im.pack()
 return im
# Same UV coordinates and lip mesh as 3.5. The mask only controls the surface.
old=nodes['Image Texture'].image
nodes['Image Texture'].image=packed('rose-satin')
if not old.users:b.data.images.remove(old)
mask=nodes.new('ShaderNodeTexImage')
mask.image=packed('lip-mask')
mask.image.colorspace_settings.name='Non-Color'
mask.extension='EXTEND'
mask.label='Lip surface only'
mask.location=(-950,-470)
def drive(name,skin,lip,y):
 n=nodes.new('ShaderNodeMapRange')
 n.label=name
 n.location=(-540,y)
 n.inputs['To Min'].default_value=skin
 n.inputs['To Max'].default_value=lip
 tree.links.new(mask.outputs[0],n.inputs[0])
 tree.links.new(n.outputs[0],bs.inputs[name])
drive('Roughness',bs.inputs['Roughness'].default_value,.235,-300)
drive('Coat Weight',0,.70,-570)
bs.inputs['Coat Roughness'].default_value=.20
bs.inputs['Coat Tint'].default_value=(1,.52,.61,1)
quick=os.getenv('TEST')
if quick:
 s.render.use_border=s.render.use_crop_to_border=True
 s.render.border_min_x=.365;s.render.border_max_x=.635
 s.render.border_min_y=.213;s.render.border_max_y=.386
 s.render.resolution_percentage=300
 s.cycles.samples=10
else:
 s.cycles.samples=24
 b.ops.wm.save_as_mainfile(filepath='/mnt/data/Type3.5-Satin-'+style+'.blend',compress=True)
for i,x in enumerate([0] if quick else [0,7.1]):
 s.camera.location.x=x
 s.camera.rotation_euler.y=math.atan2(x,14)
 s.render.filepath='/tmp/satin'+style+str(i)+'.png'
 b.ops.render.render(write_still=True)
