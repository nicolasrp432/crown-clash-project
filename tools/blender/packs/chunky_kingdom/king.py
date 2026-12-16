"""El Monarca — Crown & Clash chunky_toy_3d_game_art king (ADR-0010).

Run:  npm run blender:build -- king
Out:  assets/blender/king.blend, public/models/king.glb, src/scene/characters/king.manifest.json
"""
from __future__ import annotations

import math

import cc_rig as cc
from cc_rig import HumanoidProportions, part
from chunky_toy import chunky_base, chunky_face, chunky_fist, chunky_legs, chunky_materials, chunky_sword, torus

NAME = 'King'

PROPORTIONS = HumanoidProportions(
    base_top=0.08, ankle=0.112, knee=0.2, hip=0.315, waist=0.42, chest=0.54, neck=0.65,
    head_top=0.95, shoulder_width=0.185, hip_width=0.07, elbow_drop=0.13, forearm=0.105,
    hand=0.05, foot_length=0.085,
)

HAND_R = (0.235, 0.025, 0.355)
CROWN_Z = 0.892   # crown seat on the big chunky royal head
CAPE_TOP = (0, -0.06, 0.63)


def materials():
    return chunky_materials(
        hair_rgb=(0.42, 0.22, 0.12),
        extra=dict(
            fur=cc.material('CC_Fur', (0.98, 0.96, 0.92), roughness=0.78),
            gem=cc.material('CC_Gem', (0.18, 0.54, 1.0), metallic=0.1, roughness=0.12),
        ),
    )


def ring_points(count, radius, z, *, start=0.0, squash_y=1.0):
    for i in range(count):
        a = start + 2 * math.pi * i / count
        yield i, a, (math.sin(a) * radius, math.cos(a) * radius * squash_y, z)


def model(m):
    chunky_base(m, royal=True)
    chunky_legs(m, x_off=0.082, boot_z=0.115, knee_z=0.20, thigh_z=0.265, armor_greave=True, scale=1.02)

    # --- Wide barrel royal torso, plush ermine mantle & oversized beveled gold belt
    part('TunicSkirt', 'cone', 'Hips', m['cloth'], location=(0, 0, 0.305), scale=(0.215, 0.195, 0.145), radius_top=0.84, segments=16)
    torus('SkirtTrim', 'Hips', m['trim'], 0.212, 0.016, location=(0, 0, 0.242), squash_y=0.90)
    part('Belt', 'cylinder', 'Hips', m['leather'], location=(0, 0, 0.398), scale=(0.204, 0.188, 0.052), segments=16, bevel=0.014)
    part('Buckle', 'box', 'Hips', m['trim'], location=(0, 0.190, 0.398), scale=(0.092, 0.042, 0.072), bevel=0.016, bevel_segments=1)
    part('BuckleGem', 'sphere', 'Hips', m['gem'], location=(0, 0.210, 0.398), scale=(0.024, 0.018, 0.024), segments=10, rings=6)

    part('BarrelBelly', 'sphere', 'Spine', m['armor'], location=(0, 0.01, 0.482), scale=(0.214, 0.194, 0.158), segments=16, rings=6)
    part('ChestPlate', 'sphere', 'Chest', m['armor'], location=(0, 0.022, 0.562), scale=(0.204, 0.182, 0.138), segments=16, rings=6)
    # Chunky gold royal crest badge on chest
    part('SunMedallion', 'cylinder', 'Chest', m['trim'], location=(0, 0.204, 0.568), rotation=(-90, 0, 0),
         scale=(0.076, 0.076, 0.024), segments=16, bevel=0.009)
    part('SunCoreGem', 'sphere', 'Chest', m['gem'], location=(0, 0.218, 0.568), scale=(0.032, 0.020, 0.032), segments=10, rings=6)

    # Thick puffy ermine collar & royal mantle cape
    torus('ErmineMantle', 'Chest', m['fur'], 0.168, 0.052, location=(0, -0.01, 0.635), squash_y=0.88, segments=16, rings=6)
    part('ClaspGem', 'sphere', 'Chest', m['trim'], location=(0, 0.154, 0.635), scale=(0.036, 0.024, 0.036), segments=12, rings=6)

    # Royal chunky knitted cape (bound to Cape anchor, back-only so it never clips base on Defeat kneel)
    part('CapeBack', 'cone', 'Cape', m['cloth'], location=(0, -0.155, 0.395), rotation=(12, 0, 0),
         scale=(0.205, 0.092, 0.44), radius_top=0.68, segments=14)
    part('CapeFurHem', 'box', 'Cape', m['fur'], location=(0, -0.205, 0.205), rotation=(12, 0, 0),
         scale=(0.36, 0.052, 0.056), bevel=0.022, bevel_segments=1)

    # --- Huge royal pauldrons, thick sleeves & BIG cartoon fists
    for side, s in (('L', -1), ('R', 1)):
        tilt = -s * 20
        part(f'Pauldron_{side}', 'sphere', f'UpperArm_{side}', m['trim'],
             location=(s * 0.214, 0, 0.602), rotation=(0, tilt, 0),
             scale=(0.112, 0.114, 0.098), segments=16, rings=6)
        part(f'PauldronCap_{side}', 'sphere', f'UpperArm_{side}', m['armor'],
             location=(s * 0.214, 0, 0.616), rotation=(0, tilt, 0),
             scale=(0.092, 0.096, 0.076), segments=14, rings=6)
        part(f'Sleeve_{side}', 'cylinder', f'UpperArm_{side}', m['cloth'],
             location=(s * 0.220, 0, 0.515), rotation=(0, s * 14, 0), scale=(0.056, 0.056, 0.115), segments=12)
        part(f'Bracer_{side}', 'cylinder', f'Forearm_{side}', m['armor'],
             location=(s * 0.232, 0.015, 0.418), rotation=(0, s * 5, 0), scale=(0.052, 0.052, 0.096), segments=12, bevel=0.01)
        chunky_fist(side, s, (s * 0.235, 0.025, 0.355), m['skin'], m['trim'], scale=1.08)

    # --- Oversized expressive royal head with giant carved mustache, full wood-grain beard & rosy nose
    chunky_face(m, 0.785, rx=0.156, ry=0.146, rz=0.152, nose_scale=1.28, brow_angle=12.0, mustache='royal', beard='royal')
    # Carved chunky hair back clumps
    part('HairBack', 'sphere', 'Head', m['hair'], location=(0, -0.056, 0.785), scale=(0.154, 0.118, 0.132), segments=14, rings=6)

    # --- Iconic OVERSIZED chunky beveled gold royal crown (Crown anchor — lifts off in Defeat surrender!)
    cz = CROWN_Z
    torus('CrownFurRim', 'Crown', m['fur'], 0.158, 0.032, location=(0, 0.008, cz), squash_y=0.95, segments=16, rings=5)
    part('CrownVelvet', 'sphere', 'Crown', m['cloth'], location=(0, 0.008, cz + 0.052), scale=(0.148, 0.142, 0.105), segments=14, rings=6)
    part('CrownBand', 'cylinder', 'Crown', m['trim'], location=(0, 0.008, cz + 0.052), scale=(0.172, 0.164, 0.074), segments=16, bevel=0.016, bevel_segments=1)
    for i, a, (px, py, pz) in ring_points(6, 0.168, cz + 0.112, squash_y=0.95):
        part(f'CrownProng_{i}', 'box', 'Crown', m['trim'],
             location=(px, py + 0.008, pz), rotation=(0, 0, -math.degrees(a)),
             scale=(0.062, 0.036, 0.088), bevel=0.013, bevel_segments=1)
        part(f'CrownTip_{i}', 'sphere', 'Crown', m['trim'],
             location=(px, py + 0.008, pz + 0.048), scale=(0.026, 0.026, 0.026), segments=8, rings=5)
    for i, _, (gx, gy, gz) in ring_points(4, 0.176, cz + 0.056, squash_y=0.95):
        part(f'CrownGem_{i}', 'sphere', 'Crown', m['gem'], location=(gx, gy + 0.008, gz), scale=(0.026, 0.026, 0.032), segments=8, rings=5)
    # Chunky royal cross atop the crown (signature King chess silhouette!)
    part('CrossV', 'box', 'Crown', m['trim'], location=(0, 0.008, cz + 0.195), scale=(0.040, 0.036, 0.135), bevel=0.012, bevel_segments=1)
    part('CrossH', 'box', 'Crown', m['trim'], location=(0, 0.008, cz + 0.212), scale=(0.112, 0.036, 0.038), bevel=0.012, bevel_segments=1)

    # --- Ornate chunky royal broadsword (Weapon_R)
    chunky_sword('Weapon_R', m, HAND_R, length=0.40, width=0.082, ornate=True)


def build():
    cc.reset_scene()
    m = materials()
    bones = cc.humanoid_bones(PROPORTIONS)
    cc.add_anchor(bones, 'Weapon_R', 'Hand_R', HAND_R, (HAND_R[0], HAND_R[1] + 0.1, HAND_R[2]))
    cc.add_anchor(bones, 'Cape', 'Chest', CAPE_TOP, (0, -0.16, 0.2))
    cc.add_anchor(bones, 'Crown', 'Head', (0, 0, CROWN_Z), (0, 0, CROWN_Z + 0.15))
    rig = cc.build_armature(NAME, bones)
    model(m)
    body = cc.bind_parts(NAME, rig)
    from king_anim import clips
    all_clips = clips()
    cc.author_clips(rig, all_clips)
    bad = cc.clearance(rig, body, all_clips, floor=PROPORTIONS.base_top - 0.001, exempt=('Root', 'Weapon_R'))
    if bad:
        raise RuntimeError(f'parts sink into the base: {bad}')
    return cc.export(
        NAME, rig, body, all_clips,
        blend_path=cc.ROOT / 'assets' / 'blender' / 'chunky-kingdom' / 'king.blend',
        glb_path=cc.ROOT / 'public' / 'models' / 'chunky-kingdom' / 'king.glb',
        manifest_path=cc.ROOT / 'src' / 'scene' / 'characters' / 'chunky-kingdom' / 'king.manifest.json',
    )
