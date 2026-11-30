"""Review renders for a generated character (no MCP needed).

    Blender -b assets/blender/pawn.blend -P tools/blender/review.py -- <out_dir> [faction]

Renders the turnaround in rest/guard pose and key frames of every clip, so proportions,
silhouette, joints and clip poses can be inspected as images.
"""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
out = Path(args[0] if args else '/tmp/cc-review')
out.mkdir(parents=True, exist_ok=True)

ARCANE = {
    'CC_Armor': ((0.26, 0.34, 0.42), 0.8, 0.3), 'CC_Trim': ((0.74, 0.78, 0.82), 0.95, 0.28),
    'CC_Cloth': ((0.08, 0.32, 0.36), 0.0, 0.82), 'CC_Leather': ((0.09, 0.09, 0.12), 0.0, 0.62),
    'CC_Wood': ((0.14, 0.11, 0.10), 0.0, 0.72), 'CC_Base': ((0.08, 0.10, 0.13), 0.0, 0.78),
    'CC_Skin': ((0.80, 0.64, 0.55), 0.0, 0.58),
    'CC_Fur': ((0.70, 0.73, 0.78), 0.0, 0.9), 'CC_Hair': ((0.13, 0.14, 0.18), 0.0, 0.85),
    'CC_Gem': ((0.05, 0.45, 0.55), 0.1, 0.12), 'CC_Pearl': ((0.58, 0.66, 0.72), 0.0, 0.22),
    'CC_Linen': ((0.012, 0.018, 0.035), 0.0, 0.85), 'CC_Glow': ((0.11, 0.77, 0.82), 0.0, 0.3),
    'CC_Coat': ((0.023, 0.025, 0.033), 0.0, 0.58),
    'CC_Stone': ((0.12, 0.147, 0.2), 0.0, 0.86),
}
if len(args) > 1 and args[1] == 'arcane':
    for name, (rgb, metal, rough) in ARCANE.items():
        mat = bpy.data.materials.get(name)
        if mat is None:
            continue
        bsdf = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        bsdf.inputs['Base Color'].default_value = (*rgb, 1)
        bsdf.inputs['Metallic'].default_value = metal
        bsdf.inputs['Roughness'].default_value = rough
        if bsdf.inputs['Emission Strength'].default_value > 0:
            bsdf.inputs['Emission Color'].default_value = (*rgb, 1)

scene = bpy.context.scene
rig = next(o for o in scene.objects if o.type == 'ARMATURE')
body = next(o for o in scene.objects if o.type == 'MESH')
height = max(v.co.z for v in body.data.vertices)

engines = [i.identifier for i in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
scene.render.engine = next(e for e in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE') if e in engines)
scene.render.resolution_x = scene.render.resolution_y = 520
scene.render.film_transparent = False
try:
    scene.eevee.taa_render_samples = 24
except AttributeError:
    pass

world = bpy.data.worlds.new('Review')
world.use_nodes = True
bg = next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND')
bg.inputs['Color'].default_value = (0.035, 0.045, 0.065, 1)
bg.inputs['Strength'].default_value = 0.6
scene.world = world

ground_mesh = bpy.data.meshes.new('Ground')
ground_mesh.from_pydata([(-3, -3, 0), (3, -3, 0), (3, 3, 0), (-3, 3, 0)], [], [(0, 1, 2, 3)])
ground = bpy.data.objects.new('Ground', ground_mesh)
gm = bpy.data.materials.new('GroundMat'); gm.use_nodes = True
next(n for n in gm.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value = (0.32, 0.29, 0.25, 1)
ground_mesh.materials.append(gm)
scene.collection.objects.link(ground)


def light(name, kind, energy, color, loc, rot):
    data = bpy.data.lights.new(name, kind)
    data.energy = energy
    data.color = color
    obj = bpy.data.objects.new(name, data)
    obj.location = loc
    obj.rotation_euler = [math.radians(a) for a in rot]
    scene.collection.objects.link(obj)
    return obj


light('Key', 'SUN', 3.4, (1.0, 0.87, 0.7), (2, 3, 4), (-48, 0, 28))
light('Rim', 'SUN', 2.2, (0.4, 0.7, 0.8), (-2, -3, 3), (58, 0, -150))
light('Fill', 'AREA', 40, (0.8, 0.85, 1.0), (-2, 2.5, 1.5), (-65, 0, -40))

cam_data = bpy.data.cameras.new('Cam')
cam_data.lens = 70
cam = bpy.data.objects.new('Cam', cam_data)
scene.collection.objects.link(cam)
scene.camera = cam
target = Vector((0, 0, height * 0.51))
zoom = height / 0.92  # framing tuned on El Recluta


def shoot(name, yaw_deg, pitch_deg=14, distance=3.1):
    distance *= zoom
    yaw, pitch = math.radians(yaw_deg), math.radians(pitch_deg)
    # yaw 0 = looking at the character's face (camera on +Y).
    cam.location = target + Vector((math.sin(yaw) * math.cos(pitch), math.cos(yaw) * math.cos(pitch), math.sin(pitch))) * distance
    cam.rotation_euler = (target - cam.location).to_track_quat('-Z', 'Y').to_euler()
    scene.render.filepath = str(out / f'{name}.png')
    bpy.ops.render.render(write_still=True)


def use_clip(name):
    ad = rig.animation_data
    for t in ad.nla_tracks:
        t.mute = True
    ad.action = bpy.data.actions[name]
    if hasattr(ad, 'action_slot') and ad.action_slot is None and ad.action.slots:
        ad.action_slot = ad.action.slots[0]


# Rest + guard turnaround.
use_clip('Idle')
scene.frame_set(0)
for yaw in (0, 35, 90, 180):
    shoot(f'guard_{yaw:03d}', yaw)
shoot('guard_top', 25, pitch_deg=55, distance=3.6)  # roughly the strategic camera angle

def fcurves(action):
    """Blender 5 stores keys in layered actions (layers > strips > channelbags)."""
    if getattr(action, 'fcurves', None):
        return list(action.fcurves)
    return [fc for layer in action.layers for strip in layer.strips for bag in strip.channelbags for fc in bag.fcurves]


def key_frames(action):
    """Interior key frames of a clip (the authored poses); Defeat also shows its held last pose."""
    # Full poses key every bone; IK leg refinements only key legs and hips, so read the Chest.
    frames = sorted({round(k.co.x) for fc in fcurves(action) if '"Chest"' in fc.data_path for k in fc.keyframe_points})
    inner = frames[1:-1] or frames[:1]
    return inner + ([frames[-1]] if action.name == 'Defeat' else [])


for clip in [t.name for t in rig.animation_data.nla_tracks if t.name != 'Idle']:
    use_clip(clip)
    for f in key_frames(bpy.data.actions[clip]):
        scene.frame_set(f)
        shoot(f'{clip.lower()}_{f:02d}', 40)
print('REVIEW_DONE', out)
