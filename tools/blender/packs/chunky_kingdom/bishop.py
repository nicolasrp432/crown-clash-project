"""El Arcanista — Crown & Clash chunky_toy_3d_game_art bishop (ADR-0010).

Run:  npm run blender:build -- bishop
Out:  assets/blender/bishop.blend, public/models/bishop.glb, src/scene/characters/bishop.manifest.json
"""
from __future__ import annotations

import math

import bmesh
import bpy
from mathutils import Euler, Vector

import cc_rig as cc
from cc_rig import HumanoidProportions, part
from chunky_toy import chunky_base, chunky_face, chunky_fist, chunky_legs, chunky_materials, torus

NAME = 'Bishop'

PROPORTIONS = HumanoidProportions(
    base_top=0.08, ankle=0.112, knee=0.21, hip=0.33, waist=0.45, chest=0.575, neck=0.675,
    head_top=0.925, shoulder_width=0.16, hip_width=0.055, elbow_drop=0.14, forearm=0.115,
    hand=0.045, foot_length=0.07,
)

HAND_R = (0.21, 0.025, 0.36)
STAFF_FOOT = 0.09
STAFF_TOP = 0.925
ORB = (HAND_R[0], HAND_R[1], 0.985)
ORB_R = 0.052
MITRE_Z = 0.885
MITRE_H = 0.21
HEM_Z = 0.16


def materials():
    glow = cc.material('CC_Glow', (1.0, 0.82, 0.32), roughness=0.2)
    bsdf = next(n for n in glow.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Emission Color'].default_value = (1.0, 0.82, 0.32, 1)
    bsdf.inputs['Emission Strength'].default_value = 1.2
    return chunky_materials(
        hair_rgb=(0.92, 0.90, 0.86),
        extra=dict(
            linen=cc.material('CC_Linen', (0.98, 0.94, 0.86), roughness=0.74),
            gem=cc.material('CC_Gem', (0.18, 0.54, 1.0), metallic=0.1, roughness=0.12),
            glow=glow,
        ),
    )


def mitre_cut(obj, center, normal_deg, thickness):
    """Carve the iconic diagonal chess-bishop cleft into the rounded chunky mitre."""
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=center, rotation=Euler(tuple(math.radians(a) for a in normal_deg), 'XYZ'))
    cutter = bpy.context.active_object
    cutter.scale = (0.5, 0.5, thickness)
    bpy.ops.object.transform_apply(scale=True)
    if obj.data.materials:
        cutter.data.materials.append(obj.data.materials[0])
    mod = obj.modifiers.new('Cleft', 'BOOLEAN')
    mod.operation = 'DIFFERENCE'
    mod.solver = 'EXACT'
    mod.object = cutter
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cutter, do_unlink=True)


def model(m):
    chunky_base(m, royal=False)
    # Short tucked boots visible underneath the hovering robe (armor toe caps keep CC_Armor in the GLB)
    chunky_legs(m, x_off=0.062, boot_z=0.118, knee_z=0.205, thigh_z=0.275, armor_greave=True, scale=0.82)

    # --- Chunky knitted wizard robe (hovering cleanly above base) & glowing rune stole
    part('RobeLower', 'cone', 'Hips', m['linen'], location=(0, 0, 0.295), scale=(0.195, 0.180, 0.25), radius_top=0.72, segments=14)
    torus('RobeHem', 'Hips', m['trim'], 0.192, 0.016, location=(0, 0, 0.175), squash_y=0.92)
    part('Sash', 'cylinder', 'Hips', m['cloth'], location=(0, 0, 0.422), scale=(0.164, 0.152, 0.056), segments=16, bevel=0.016)
    part('SashBuckle', 'box', 'Hips', m['trim'], location=(0, 0.155, 0.422), scale=(0.068, 0.032, 0.058), bevel=0.013, bevel_segments=1)
    # Chunky spellbook hanging on left hip
    part('Grimoire', 'box', 'Hips', m['leather'], location=(-0.152, 0.045, 0.365), rotation=(0, 12, -16),
         scale=(0.058, 0.105, 0.125), bevel=0.016, bevel_segments=1)
    part('GrimoireClasp', 'box', 'Hips', m['trim'], location=(-0.180, 0.045, 0.365), rotation=(0, 12, -16),
         scale=(0.016, 0.045, 0.032), bevel=0.006)
    # Front stole panel with glowing cartoon rune diamonds
    part('Stole', 'box', 'Hips', m['cloth'], location=(0, 0.165, 0.298), rotation=(-12, 0, 0),
         scale=(0.088, 0.024, 0.20), bevel=0.009, bevel_segments=1)
    for i, rz in enumerate((0.245, 0.305, 0.365)):
        part(f'Rune_{i}', 'sphere', 'Hips', m['glow'], location=(0, 0.182 - i * 0.012, rz),
             scale=(0.022, 0.012, 0.022), segments=8, rings=6)

    # --- Rounded barrel torso & plush knitted capelet
    part('TorsoRobe', 'sphere', 'Spine', m['linen'], location=(0, 0, 0.505), scale=(0.175, 0.160, 0.145), segments=14, rings=6)
    part('Capelet', 'cone', 'Chest', m['cloth'], location=(0, 0, 0.602), scale=(0.205, 0.188, 0.125), radius_top=0.58, segments=16)
    torus('CapeletHem', 'Chest', m['trim'], 0.202, 0.016, location=(0, 0, 0.544), squash_y=0.92)
    part('Brooch', 'sphere', 'Chest', m['trim'], location=(0, 0.172, 0.618), scale=(0.046, 0.026, 0.046), segments=12, rings=6)
    part('BroochGem', 'sphere', 'Chest', m['glow'], location=(0, 0.194, 0.618), scale=(0.026, 0.016, 0.026), segments=10, rings=6)

    # --- Bell sleeves & huge expressive wizard hands
    for side, s in (('L', -1), ('R', 1)):
        part(f'ShoulderPuff_{side}', 'sphere', f'UpperArm_{side}', m['cloth'],
             location=(s * 0.182, 0, 0.612), scale=(0.088, 0.088, 0.082), segments=14, rings=6)
        part(f'Sleeve_{side}', 'cone', f'UpperArm_{side}', m['linen'],
             location=(s * 0.195, 0, 0.515), rotation=(0, s * 14, 0), scale=(0.068, 0.068, 0.125), radius_top=0.72, segments=12)
        part(f'ForearmBell_{side}', 'cone', f'Forearm_{side}', m['cloth'],
             location=(s * 0.208, 0.015, 0.422), rotation=(0, s * 6, 0), scale=(0.072, 0.072, 0.105), radius_top=0.68, segments=12)
        chunky_fist(side, s, (s * 0.21, 0.025, 0.36), m['skin'], m['trim'], scale=0.98)

    # --- Oversized wise cartoon wizard face: big rosy nose, huge carved wood-grain beard, thick brows
    chunky_face(m, 0.785, rx=0.146, ry=0.138, rz=0.142, nose_scale=1.32, brow_angle=10.0, mustache='big', beard='wizard')

    # --- Iconic chunky beveled Bishop Mitre with bold diagonal chess notch
    torus('MitreBand', 'Head', m['trim'], 0.150, 0.022, location=(0, 0.008, MITRE_Z), squash_y=0.95, segments=16, rings=6)
    mitre = part('MitreBody', 'sphere', 'Head', m['cloth'],
                 location=(0, 0.008, MITRE_Z + 0.112), scale=(0.154, 0.146, 0.175), segments=16, rings=6)
    mitre_cut(mitre, (0.045, 0.035, MITRE_Z + 0.155), (0, -38, 0), 0.048)
    part('MitreLining', 'sphere', 'Head', m['trim'], location=(0, 0.008, MITRE_Z + 0.095),
         scale=(0.118, 0.112, 0.128), segments=16, rings=6)
    part('MitreFinial', 'sphere', 'Head', m['trim'], location=(-0.018, 0.008, MITRE_Z + 0.282),
         scale=(0.038, 0.038, 0.038), segments=12, rings=6)
    part('MitreGem', 'sphere', 'Head', m['glow'], location=(0, 0.152, MITRE_Z + 0.042),
         scale=(0.030, 0.020, 0.036), segments=10, rings=6)

    # --- Chunky wizard staff (Staff_R) with glossy gold crescent cradle + floating glowing Orb
    sx, sy = HAND_R[0], HAND_R[1]
    staff_h = STAFF_TOP - STAFF_FOOT
    part('StaffShaft', 'cylinder', 'Staff_R', m['wood'], location=(sx, sy, (STAFF_FOOT + STAFF_TOP) / 2),
         scale=(0.028, 0.028, staff_h), segments=14, bevel=0.008)
    part('StaffFoot', 'sphere', 'Staff_R', m['trim'], location=(sx, sy, STAFF_FOOT + 0.02),
         scale=(0.038, 0.038, 0.042), segments=12, rings=6)
    part('StaffCollar', 'cylinder', 'Staff_R', m['trim'], location=(sx, sy, STAFF_TOP - 0.02),
         scale=(0.046, 0.046, 0.056), segments=14, bevel=0.012)
    # Chunky gold crescent cradle (3 rounded segments)
    for side, s in (('L', -1), ('R', 1)):
        part(f'Crescent_{side}', 'sphere', 'Staff_R', m['trim'],
             location=(sx + s * 0.068, sy, STAFF_TOP + 0.055), rotation=(0, -s * 24, 0),
             scale=(0.030, 0.032, 0.072), segments=12, rings=6)
    part('CrescentBase', 'sphere', 'Staff_R', m['trim'], location=(sx, sy, STAFF_TOP + 0.015),
         scale=(0.068, 0.036, 0.036), segments=12, rings=6)

    # Big glowing magical Orb (child of Staff_R via Orb anchor)
    part('OrbCore', 'sphere', 'Orb', m['glow'], location=ORB, scale=(ORB_R, ORB_R, ORB_R), segments=16, rings=6)
    torus('OrbHalo', 'Orb', m['trim'], ORB_R * 1.24, 0.010, location=ORB, rotation=(65, 22, 0), segments=14, rings=5)


def build():
    cc.reset_scene()
    m = materials()
    bones = cc.humanoid_bones(PROPORTIONS)
    cc.add_anchor(bones, 'Staff_R', 'Hand_R', HAND_R, (HAND_R[0], HAND_R[1], HAND_R[2] + 0.1))
    cc.add_anchor(bones, 'Orb', 'Staff_R', ORB, (ORB[0], ORB[1], ORB[2] + 0.05))
    rig = cc.build_armature(NAME, bones)
    model(m)
    body = cc.bind_parts(NAME, rig)
    from bishop_anim import clips
    all_clips = clips()
    cc.author_clips(rig, all_clips)
    bad = cc.clearance(rig, body, all_clips, floor=PROPORTIONS.base_top - 0.001, exempt=('Root', 'Staff_R', 'Orb'))
    if bad:
        raise RuntimeError(f'parts sink into the base: {bad}')
    return cc.export(
        NAME, rig, body, all_clips,
        blend_path=cc.ROOT / 'assets' / 'blender' / 'chunky-kingdom' / 'bishop.blend',
        glb_path=cc.ROOT / 'public' / 'models' / 'chunky-kingdom' / 'bishop.glb',
        manifest_path=cc.ROOT / 'src' / 'scene' / 'characters' / 'chunky-kingdom' / 'bishop.manifest.json',
    )
