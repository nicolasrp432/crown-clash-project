"""CC-248. Run headless in Blender with -- <output directory>. No source is saved."""
import json
import sys
from pathlib import Path

import bpy
from mathutils import Matrix

sys.path.insert(0, str(Path(__file__).parent.parent / 'captain_study'))
import studio

root = Path(__file__).resolve().parents[4]
out = Path(sys.argv[sys.argv.index('--') + 1])
sources = root / 'assets/blender/legends'
manifests = root / 'src/scene/characters/legends'
# CC-258. Two tiers, same role order. Measure each model at its actual board scale.
light = ('pawn', 'knight', 'king', 'queen', 'bishop', 'rook')
dark = ('doombot', 'lancer', 'rival', 'scarlet', 'oracle', 'bastion')
poses = [(name, (2.5-i)*.86, -.12 if name == 'lancer' else (2.5-i)*.067)
         for row in (light, dark) for i, name in enumerate(row)]
assert set(light + dark) == {m.name.split('.')[0] for m in manifests.glob('*.manifest.json')}
reports = {}
for role, _, _ in poses:
    data = json.loads((manifests / (role + '.manifest.json')).read_text())
    reports[role] = data
    bpy.ops.wm.open_mainfile(filepath=str(sources / (role + '.blend')), load_ui=False)
    objects = bpy.context.scene.objects
    obj = objects[data['asset'] + '_Body']
    rig = objects[data['asset'] + '_Rig']
    assert obj.parent == rig and not obj.data.validate(), role
    assert len(obj.data.loop_triangles) == data['triangles'] <= 8000, role
    assert all(len(v.groups) == 1 and v.groups[0].weight > .999 for v in obj.data.vertices), role
    assert {t.name for t in rig.animation_data.nla_tracks} == set(data['clips']), role
    textures = [n.image for n in obj.data.materials['CC_Armor'].node_tree.nodes if n.type == 'TEX_IMAGE']
    assert textures and all(img and img.packed_file for img in textures), role
    print('Verified', role, data['triangles'], len(data['clips']), 'clips, packed maps')

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
studio.setup(1080)
for role, x, yaw in poses:
    name = reports[role]['asset']
    scale = reports[role]['boardScale']
    with bpy.data.libraries.load(str(sources / (role + '.blend')), link=False) as (_, dest):
        dest.objects = [name + '_Rig', name + '_Body']
    arm, obj = dest.objects
    for part in (arm, obj):
        sc.collection.objects.link(part)
    sc.frame_set(0)
    dg = bpy.context.evaluated_depsgraph_get()
    mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(dg), depsgraph=dg)
    snap = bpy.data.objects.new(name, mesh)
    sc.collection.objects.link(snap)
    snap.matrix_world = (Matrix.Translation((x, -.76, 1.075) if role in light else (x,.53,0))
                         @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Scale(scale, 4))
    obj.hide_render = True

for offset, depth, height in ((1.85,.5,0), (-1.85,.5,0), (1.85,-.76,1.075), (-1.85,-.76,1.075), (0,-.76,1.075)):
    for name in ('Key', 'Fill', 'Rim'):
        lamp = sc.objects[name].copy()
        lamp.data = lamp.data.copy()
        lamp.location.x += offset
        lamp.location.y += depth
        lamp.location.z += height
        lamp.data.energy *= .75
        sc.collection.objects.link(lamp)
bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.00015))
floor = bpy.data.materials.new('Cyclorama')
floor.use_nodes = True
shader = floor.node_tree.nodes.get('Principled BSDF')
shader.inputs['Base Color'].default_value = (.055, .09, .125, 1)
shader.inputs['Roughness'].default_value = .78
shader.inputs['Emission Color'].default_value = (.045,.07,.095,1)
shader.inputs['Emission Strength'].default_value = .26
bpy.context.object.data.materials.append(floor)
bpy.ops.mesh.primitive_cube_add(size=1, location=(0,-6.34,.537425))
tier = bpy.context.object
tier.dimensions = (45,12,1.075)
bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
tier.data.materials.append(floor)
# The rear bounce card sits inside the riser. Keep its transition off the backdrop.
riser = bpy.data.materials.new('Deep blue backdrop')
riser.use_nodes = True
nodes = riser.node_tree.nodes
unlit = nodes.new('ShaderNodeEmission')
unlit.inputs['Color'].default_value = (.055, .09, .125, 1)
riser.node_tree.links.new(unlit.outputs[0], nodes.get('Material Output').inputs[0])
tier.data.materials.append(riser)
for face in tier.data.polygons:
    if face.normal.y > .99:
        face.material_index = 1
rim = tier.modifiers.new('Round edge', 'BEVEL')
rim.width=.027
rim.segments=4
tier.modifiers.new('Crisp highlight','WEIGHTED_NORMAL')
sc.render.resolution_x = 2520
sc.render.resolution_y = 1480
sc.cycles.samples = 10
sc.render.film_transparent = False
studio.aim((0, 5, 2.45), (0, 0, 1.10), 5.58)
studio.shoot(out / 'Leyendas.png')
