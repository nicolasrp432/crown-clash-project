"""Generate a stylized Crown & Clash pawn using Blender Python.

Usage from repo root (Blender 4.2+ recommended):
    blender --background --python tools/blender/generate_pawn.py

Outputs:
    assets/blender/pawn-ivory.blend
    public/models/pawn-ivory.glb

The model is an original procedural prototype, not the final production rig.
It exports six named transform animations as NLA tracks; inspect the resulting
GLB clips in Blender and the browser after using a particular Blender version.
"""

from __future__ import annotations

import math
from pathlib import Path
import bpy

ROOT = Path(__file__).resolve().parents[2]
BLEND_OUT = ROOT / 'assets' / 'blender' / 'pawn-ivory.blend'
GLB_OUT = ROOT / 'public' / 'models' / 'pawn-ivory.glb'

# Start from a clean scene; this script runs only in Blender's isolated scene.
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
for mat in list(bpy.data.materials):
    if mat.users == 0:
        bpy.data.materials.remove(mat)


def material(name, rgb, metallic=0.0, roughness=0.58):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*rgb, 1)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get('Principled BSDF')
    if bsdf:
        bsdf.inputs['Base Color'].default_value = (*rgb, 1)
        bsdf.inputs['Metallic'].default_value = metallic
        bsdf.inputs['Roughness'].default_value = roughness
    return mat


IVORY = material('CC_IvoryArmor', (0.84, 0.73, 0.56), .12)
GOLD = material('CC_AntiqueGold', (0.54, 0.31, 0.10), .56, .34)
BURGUNDY = material('CC_CrimsonCloth', (0.35, 0.075, 0.09))
LEATHER = material('CC_DarkLeather', (0.15, 0.105, 0.095))
METAL = material('CC_Steel', (0.39, 0.47, 0.53), .65, .35)
SKIN = material('CC_WarmFace', (0.87, 0.64, 0.43))
DARK = material('CC_Eyes', (0.026, 0.033, 0.04))


def empty(name, parent=None, location=(0, 0, 0)):
    ob = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(ob)
    ob.empty_display_type = 'PLAIN_AXES'
    ob.empty_display_size = 0.15
    ob.parent = parent
    ob.location = location
    return ob


rig = empty('CC_Pawn_Root')  # Root at floor centre. Blender +Y points forward = glTF/Three local -Z.


def mesh(name, shape, location, scale, mat, parent=rig, vertices=16, rotation=None):
    if shape == 'cube':
        bpy.ops.mesh.primitive_cube_add(size=1)
    elif shape == 'sphere':
        bpy.ops.mesh.primitive_uv_sphere_add(segments=vertices, ring_count=max(8, vertices // 2))
    elif shape == 'cylinder':
        bpy.ops.mesh.primitive_cylinder_add(vertices=vertices)
    elif shape == 'cone':
        bpy.ops.mesh.primitive_cone_add(vertices=vertices)
    else:
        raise ValueError(f'Unknown shape {shape}')
    ob = bpy.context.object
    ob.name = name
    ob.parent = parent
    ob.location = location
    ob.scale = scale
    if rotation is not None:
        ob.rotation_euler = rotation
    ob.data.materials.append(mat)
    return ob


# Coordinate note: Blender Z is up; Blender +Y becomes glTF/Three -Z.
mesh('BootLeft', 'cube', (-0.15, 0.01, 0.12), (0.23, 0.3, 0.18), LEATHER)
mesh('BootRight', 'cube', (0.15, 0.01, 0.12), (0.23, 0.3, 0.18), LEATHER)
mesh('BodyArmor', 'sphere', (0, 0.0, 0.49), (0.34, 0.28, 0.41), IVORY)
mesh('CrimsonTabard', 'cube', (0, 0.235, 0.41), (.28, .055, .42), BURGUNDY)
mesh('GoldenBelt', 'cylinder', (0, 0.0, 0.37), (.30, .29, .048), GOLD)
mesh('Neck', 'cylinder', (0, 0, 0.81), (.115, .115, .10), SKIN)
mesh('Head', 'sphere', (0, 0, 1.03), (.26, .23, .24), SKIN)
mesh('Helmet', 'sphere', (0, 0.025, 1.16), (.29, .26, .19), METAL)
mesh('HelmetRim', 'cylinder', (0, .015, 1.09), (.295, .265, .04), GOLD)
mesh('HelmetCrest', 'cone', (0, .02, 1.37), (.075, .075, .17), BURGUNDY)
# Face looks toward Blender +Y, which maps to local -Z in Three.js.
mesh('LeftEye', 'sphere', (-.105, .211, 1.055), (.032, .025, .04), DARK, vertices=12)
mesh('RightEye', 'sphere', (.105, .211, 1.055), (.032, .025, .04), DARK, vertices=12)
mesh('Nose', 'sphere', (0, .225, .995), (.05, .07, .04), SKIN, vertices=12)
mesh('LeftArm', 'sphere', (-.33, 0.0, .66), (.13, .15, .25), IVORY)
mesh('RightArm', 'sphere', (.33, 0.0, .66), (.13, .15, .25), IVORY)
mesh('Shield', 'sphere', (-.42, .20, .58), (.26, .065, .29), BURGUNDY)
mesh('ShieldEmblem', 'sphere', (-.42, .267, .58), (.085, .022, .09), GOLD)

sword_pivot = empty('CC_Sword_Pivot', rig, (.36, .09, .52))
mesh('SwordGrip', 'cylinder', (0, 0, .14), (.04, .04, .14), LEATHER, parent=sword_pivot)
mesh('SwordGuard', 'cube', (0, 0, .25), (.24, .09, .06), GOLD, parent=sword_pivot)
mesh('SwordBlade', 'cube', (0, 0, .48), (.065, .055, .43), METAL, parent=sword_pivot)
mesh('SwordPommel', 'sphere', (0, 0, .01), (.075, .075, .075), GOLD, parent=sword_pivot)

# Store self-contained animations as separate NLA tracks on transform controls.
# When exporting, tracks with the same name on different objects are merged
# by the glTF exporter into one clip where supported.
def clips_on(ob, clips, rotation=False):
    ob.animation_data_create()
    original = list(ob.location)
    original_rotation = list(ob.rotation_euler)
    for name, keyframes in clips.items():
        action = bpy.data.actions.new(f'{ob.name}_{name}')
        try:
            ob.animation_data.action = action
        except AttributeError:
            # Blender API changes should fail clearly rather than silently
            # producing a GLB without animations.
            raise RuntimeError('Update NLA authoring for this Blender version')
        for frame, dz, angle in keyframes:
            ob.location = (original[0], original[1], original[2] + dz)
            ob.rotation_euler = (original_rotation[0], original_rotation[1] + angle, original_rotation[2])
            ob.keyframe_insert(data_path='location', frame=frame)
            ob.keyframe_insert(data_path='rotation_euler', frame=frame)
        action.frame_range  # Ensures action data was created.
        track = ob.animation_data.nla_tracks.new()
        track.name = name
        track.strips.new(name, int(keyframes[0][0]), action)
        ob.animation_data.action = None
    ob.location = original
    ob.rotation_euler = original_rotation


# keyframe tuples: frame, vertical delta, yaw radians
clips_on(rig, {
    'Idle': [(1, 0, 0), (13, .026, .018), (25, 0, 0)],
    'Move': [(1, 0, 0), (5, .09, -.05), (9, 0, 0), (13, .09, .05), (17, 0, 0)],
    'Attack_A': [(1, 0, 0), (6, 0, -.12), (10, .025, .30), (15, 0, 0)],
    'Hit': [(1, 0, 0), (4, .03, -.20), (9, 0, .10), (13, 0, 0)],
    'Defeat': [(1, 0, 0), (10, -.20, .4), (20, -.43, .92)],
    'Victory': [(1, 0, 0), (8, .12, .15), (14, 0, 0)],
})
# Placeholder sword swing syncs with character Attack_A.
clips_on(sword_pivot, {
    'Attack_A': [(1, 0, 0), (5, 0, -.55), (11, 0, 1.0), (15, 0, 0)],
})

bpy.context.scene.frame_start = 1
bpy.context.scene.frame_end = 25
bpy.context.scene.render.fps = 24
bpy.context.scene.frame_set(1)

BLEND_OUT.parent.mkdir(parents=True, exist_ok=True)
GLB_OUT.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_OUT))

kwargs = dict(filepath=str(GLB_OUT), export_format='GLB', export_animations=True,
              export_nla_strips=True, export_yup=True)
try:
    bpy.ops.export_scene.gltf(export_animation_mode='NLA_TRACKS', **kwargs)
except TypeError:
    # Older supported Blender versions use export_nla_strips alone.
    bpy.ops.export_scene.gltf(**kwargs)
print(f'Crown & Clash pawn saved to {BLEND_OUT} and {GLB_OUT}')
