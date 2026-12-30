"""Export the game's doner machine as a small GLB for the site.
Usage: blender -b Doner_System.blend -P scripts/export_doner.py -- public/models/doner.glb
The source .blend is only read, never saved."""
import bpy, sys
out = sys.argv[sys.argv.index('--') + 1]
SMALL = ('Steel', 'Ceramic')
for img in bpy.data.images:
    if img.size[0] > 512 and img.name.startswith(SMALL):
        img.scale(512, 512)
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
keep = {'Layered_Meat_Stack': 'Meat', 'Metal_Skewer': 'Skewer'}
slices = [o for o in meshes if o.name.startswith('Slice_Variant')]
for o in meshes:
    o.hide_set(False); o.hide_viewport = False
    o.data = o.data.copy()
groups = {}
for o in meshes:
    if o.name in keep: o.name = keep[o.name]; continue
    if o in slices: continue
    mat = o.data.materials[0].name if o.data.materials else 'none'
    groups.setdefault(mat, []).append(o)
for i, o in enumerate(slices):
    o.name = f'Slice_{i}'; o.location = (0, 0, 0)
for mat, objs in groups.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    objs[0].name = 'Machine_' + mat
bpy.ops.object.select_all(action='SELECT')
for o in list(bpy.context.selected_objects):
    if o.type != 'MESH': o.select_set(False)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_yup=True,
    export_apply=True, export_image_format='WEBP', export_image_quality=80, export_animations=False)
print('DONE', [(o.name, len(o.data.polygons)) for o in bpy.context.selected_objects])
