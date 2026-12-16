"""La Soberana — Crown & Clash chunky_toy_3d_game_art queen (ADR-0010).

Run:  npm run blender:build -- queen
Out:  assets/blender/queen.blend, public/models/queen.glb, src/scene/characters/queen.manifest.json
"""
from __future__ import annotations

import math

import cc_rig as cc
from cc_rig import HumanoidProportions, part
from chunky_toy import chunky_base, chunky_face, chunky_fist, chunky_legs, chunky_materials, chunky_sword, torus

NAME = 'Queen'

PROPORTIONS = HumanoidProportions(
    base_top=0.08, ankle=0.112, knee=0.21, hip=0.33, waist=0.45, chest=0.57, neck=0.67,
    head_top=0.975, shoulder_width=0.165, hip_width=0.06, elbow_drop=0.14, forearm=0.115,
    hand=0.045, foot_length=0.08,
)

HAND_R = (0.215, 0.025, 0.358)
CROWN_Z = 0.915
CAPE_TOP = (0, -0.05, 0.64)
CAPE_HEM_Z = 0.16
HEM_Z = 0.21


def materials():
    return chunky_materials(
        hair_rgb=(0.86, 0.64, 0.22),
        extra=dict(
            gem=cc.material('CC_Gem', (0.18, 0.54, 1.0), metallic=0.1, roughness=0.12),
        ),
    )


def ring_points(count, radius, z, *, start=0.0, squash_y=1.0):
    for i in range(count):
        a = start + 2 * math.pi * i / count
        yield i, a, (math.sin(a) * radius, math.cos(a) * radius * squash_y, z)


def model(m):
    chunky_base(m, royal=True)
    chunky_legs(m, x_off=0.068, boot_z=0.116, knee_z=0.21, thigh_z=0.278, armor_greave=True, scale=0.88)

    # --- Chunky flared toy dress / armored overskirt + beveled gold waist belt
    part('DressSkirt', 'cone', 'Hips', m['cloth'], location=(0, 0, 0.315), scale=(0.205, 0.188, 0.195), radius_top=0.66, segments=14)
    torus('DressHem', 'Hips', m['trim'], 0.202, 0.016, location=(0, 0, 0.222), squash_y=0.92)
    part('WaistBelt', 'cylinder', 'Hips', m['trim'], location=(0, 0, 0.425), scale=(0.142, 0.132, 0.046), segments=16, bevel=0.014)
    part('WaistGem', 'sphere', 'Hips', m['gem'], location=(0, 0.138, 0.425), scale=(0.028, 0.020, 0.028), segments=10, rings=6)

    # --- Sculpted toy bodice & iconic flared golden fan collar framing the head
    part('Bodice', 'sphere', 'Spine', m['armor'], location=(0, 0.008, 0.505), scale=(0.158, 0.144, 0.136), segments=14, rings=6)
    part('ChestPlate', 'sphere', 'Chest', m['cloth'], location=(0, 0.018, 0.578), scale=(0.162, 0.146, 0.118), segments=14, rings=6)
    part('ChestBrooch', 'sphere', 'Chest', m['trim'], location=(0, 0.160, 0.592), scale=(0.042, 0.024, 0.042), segments=12, rings=6)
    part('ChestGem', 'sphere', 'Chest', m['gem'], location=(0, 0.178, 0.592), scale=(0.024, 0.016, 0.024), segments=10, rings=6)
    # Chunky royal fan collar behind the neck (signature Queen silhouette!)
    part('FanCollar', 'cylinder', 'Chest', m['trim'], location=(0, -0.075, 0.725), rotation=(68, 0, 0),
         scale=(0.205, 0.148, 0.028), segments=16, bevel=0.011)

    # Back royal cape (bound to Cape anchor, elevated hem so kneel clears base!)
    part('CapeBack', 'cone', 'Cape', m['cloth'], location=(0, -0.148, 0.425), rotation=(13, 0, 0),
         scale=(0.188, 0.078, 0.42), radius_top=0.62, segments=14)
    part('CapeTrim', 'box', 'Cape', m['trim'], location=(0, -0.194, 0.235), rotation=(13, 0, 0),
         scale=(0.33, 0.040, 0.044), bevel=0.016, bevel_segments=1)

    # --- Puffy royal shoulders & expressive oversized hands
    for side, s in (('L', -1), ('R', 1)):
        part(f'PuffShoulder_{side}', 'sphere', f'UpperArm_{side}', m['cloth'],
             location=(s * 0.184, 0, 0.618), scale=(0.088, 0.088, 0.082), segments=14, rings=6)
        torus(f'ShoulderTrim_{side}', f'UpperArm_{side}', m['trim'], 0.074, 0.014,
              location=(s * 0.188, 0, 0.578), segments=14, rings=5)
        part(f'Sleeve_{side}', 'cylinder', f'UpperArm_{side}', m['armor'],
             location=(s * 0.196, 0, 0.518), rotation=(0, s * 14, 0), scale=(0.046, 0.046, 0.115), segments=12)
        part(f'Forearm_{side}', 'cylinder', f'Forearm_{side}', m['armor'],
             location=(s * 0.212, 0.015, 0.422), rotation=(0, s * 5, 0), scale=(0.044, 0.044, 0.098), segments=12, bevel=0.01)
        chunky_fist(side, s, (s * 0.215, 0.025, 0.358), m['skin'], m['trim'], scale=0.94)

    # --- Oversized friendly cartoon head with rosy cheeks, bright eyes & sculpted wood-grain hair clumps
    chunky_face(m, 0.802, rx=0.146, ry=0.138, rz=0.144, nose_scale=0.88, brow_angle=-6.0, smile=True)

    # Sculpted chunky hair clumps framing the face + royal bun
    part('HairDome', 'sphere', 'Head', m['hair'], location=(0, -0.012, 0.838), scale=(0.158, 0.152, 0.136), segments=14, rings=6)
    for side, s in (('L', -1), ('R', 1)):
        part(f'HairBangs_{side}', 'sphere', 'Head', m['hair'],
             location=(s * 0.078, 0.098, 0.884), scale=(0.078, 0.068, 0.054), segments=12, rings=6)
        part(f'HairLock_{side}', 'sphere', 'Head', m['hair'],
             location=(s * 0.138, -0.018, 0.768), scale=(0.062, 0.068, 0.105), segments=12, rings=6)
    part('HairBun', 'sphere', 'Head', m['hair'], location=(0, -0.142, 0.822), scale=(0.094, 0.088, 0.092), segments=14, rings=6)
    torus('BunBand', 'Head', m['trim'], 0.078, 0.014, location=(0, -0.114, 0.822), rotation=(90, 0, 0), segments=16, rings=5)

    # --- Tall glossy gold coronet with big pearl orbs (Crown anchor)
    cz = CROWN_Z
    part('CrownBase', 'cylinder', 'Crown', m['trim'], location=(0, 0.006, cz + 0.036),
         scale=(0.146, 0.140, 0.062), segments=16, bevel=0.015, bevel_segments=1)
    for i, a, (px, py, pz) in ring_points(7, 0.138, cz + 0.104, squash_y=0.95):
        h = 0.118 if i == 0 else 0.088
        part(f'Spire_{i}', 'cone', 'Crown', m['trim'],
             location=(px, py + 0.006, cz + 0.062 + h * 0.45),
             scale=(0.034, 0.026, h), radius_top=0.35, segments=10)
        part(f'Pearl_{i}', 'sphere', 'Crown', m['pearl'],
             location=(px, py + 0.006, cz + 0.068 + h), scale=(0.028 if i == 0 else 0.022,) * 3, segments=10, rings=6)
    part('CrownFrontGem', 'sphere', 'Crown', m['gem'], location=(0, 0.148, cz + 0.042), scale=(0.028, 0.020, 0.032), segments=10, rings=6)

    # --- Sleek chunky royal sword (Weapon_R)
    chunky_sword('Weapon_R', m, HAND_R, length=0.40, width=0.064, ornate=True)


def build():
    cc.reset_scene()
    m = materials()
    bones = cc.humanoid_bones(PROPORTIONS)
    cc.add_anchor(bones, 'Weapon_R', 'Hand_R', HAND_R, (HAND_R[0], HAND_R[1] + 0.1, HAND_R[2]))
    cc.add_anchor(bones, 'Cape', 'Chest', CAPE_TOP, (0, -0.15, 0.16))
    cc.add_anchor(bones, 'Crown', 'Head', (0, 0, CROWN_Z), (0, 0, CROWN_Z + 0.15))
    rig = cc.build_armature(NAME, bones)
    model(m)
    body = cc.bind_parts(NAME, rig)
    from queen_anim import clips
    all_clips = clips()
    cc.author_clips(rig, all_clips)
    bad = cc.clearance(rig, body, all_clips, floor=PROPORTIONS.base_top - 0.001, exempt=('Root', 'Weapon_R'))
    if bad:
        raise RuntimeError(f'parts sink into the base: {bad}')
    return cc.export(
        NAME, rig, body, all_clips,
        blend_path=cc.ROOT / 'assets' / 'blender' / 'chunky-kingdom' / 'queen.blend',
        glb_path=cc.ROOT / 'public' / 'models' / 'chunky-kingdom' / 'queen.glb',
        manifest_path=cc.ROOT / 'src' / 'scene' / 'characters' / 'chunky-kingdom' / 'queen.manifest.json',
    )
