"""El Guardián — Crown & Clash chunky_toy_3d_game_art rook (ADR-0010).

Run:  npm run blender:build -- rook
Out:  assets/blender/rook.blend, public/models/rook.glb, src/scene/characters/rook.manifest.json
"""
from __future__ import annotations

import math

import cc_rig as cc
from cc_rig import HumanoidProportions, part
from chunky_toy import chunky_base, chunky_materials, torus

NAME = 'Rook'

PROPORTIONS = HumanoidProportions(
    base_top=0.08, ankle=0.115, knee=0.185, hip=0.275, waist=0.37, chest=0.52, neck=0.7,
    head_top=0.86, shoulder_width=0.215, hip_width=0.085, elbow_drop=0.16, forearm=0.155,
    hand=0.07, foot_length=0.1,
)

TOWER_TOP = 0.68
SHOULDER_Z = PROPORTIONS.neck - 0.035
TURRET = (0.255, 0.0, SHOULDER_Z + 0.02)


def materials():
    glow = cc.material('CC_Glow', (1.0, 0.82, 0.32), roughness=0.2)
    bsdf = next(n for n in glow.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Emission Color'].default_value = (1.0, 0.82, 0.32, 1)
    bsdf.inputs['Emission Strength'].default_value = 1.2
    return chunky_materials(
        hair_rgb=(0.40, 0.36, 0.34),
        extra=dict(
            stone=cc.material('CC_Stone', (0.91, 0.85, 0.76), roughness=0.34),
            glow=glow,
        ),
    )


def merlons(prefix, bone, mat, centre, radius, z, count, *, size, skip_front=0.0, start=0.0):
    for i in range(count):
        a = start + 2 * math.pi * i / count
        if abs(math.degrees(math.atan2(math.sin(a), math.cos(a)))) < skip_front:
            continue
        x, y = centre[0] + math.sin(a) * radius, centre[1] + math.cos(a) * radius
        part(f'{prefix}_{i}', 'box', bone, mat,
             location=(x, y, z + size[2] / 2), rotation=(0, 0, -math.degrees(a)),
             scale=size, bevel=0.016, bevel_segments=1)


def model(m):
    chunky_base(m, royal=False)

    # --- Short stubby chunky castle-pillar legs & puffy beveled stone feet
    for side, s in (('L', -1), ('R', 1)):
        x = s * 0.115
        part(f'Foot_{side}', 'box', f'Foot_{side}', m['stone'],
             location=(x, 0.028, 0.125), scale=(0.132, 0.175, 0.088), bevel=0.034, bevel_segments=1)
        part(f'FootBand_{side}', 'box', f'Foot_{side}', m['trim'],
             location=(x, 0.068, 0.112), scale=(0.112, 0.082, 0.044), bevel=0.018, bevel_segments=1)
        part(f'Shin_{side}', 'cylinder', f'Shin_{side}', m['stone'],
             location=(x, 0.0, 0.195), scale=(0.072, 0.074, 0.095), segments=14, bevel=0.016)
        part(f'Thigh_{side}', 'sphere', f'Thigh_{side}', m['stone'],
             location=(x * 0.94, 0.0, 0.258), scale=(0.082, 0.082, 0.072), segments=12, rings=6)

    # --- Wide barrel castle-tower torso with softly beveled gold bands & glowing core gem
    part('WaistBlock', 'cylinder', 'Hips', m['stone'], location=(0, 0, 0.335), scale=(0.228, 0.212, 0.115), segments=16, bevel=0.026, bevel_segments=1)
    torus('WaistTrim', 'Hips', m['trim'], 0.228, 0.022, location=(0, 0, 0.378), squash_y=0.93, segments=16, rings=6)
    # Candy team banner tabard hanging in front
    part('Banner', 'box', 'Hips', m['cloth'], location=(0, 0.205, 0.295), scale=(0.145, 0.028, 0.145), bevel=0.012, bevel_segments=1)
    part('BannerTrim', 'box', 'Hips', m['trim'], location=(0, 0.210, 0.232), scale=(0.148, 0.030, 0.028), bevel=0.010, bevel_segments=1)

    part('TowerBody', 'cylinder', 'Chest', m['stone'], location=(0, 0, 0.535), scale=(0.242, 0.224, 0.275), segments=14, bevel=0.032, bevel_segments=1)
    torus('TowerGoldBand', 'Chest', m['trim'], 0.244, 0.022, location=(0, 0, 0.635), squash_y=0.93, segments=14, rings=6)
    # Glowing chunky heart crystal in chest frame
    part('ChestFrame', 'box', 'Chest', m['trim'], location=(0, 0.218, 0.515), scale=(0.145, 0.048, 0.145), bevel=0.020, bevel_segments=1)
    part('ChestCore', 'sphere', 'Chest', m['glow'], location=(0, 0.238, 0.515), scale=(0.056, 0.036, 0.056), segments=14, rings=6)

    # Chunky beveled castle parapet crown & rounded merlons (signature Rook silhouette!)
    part('ParapetRing', 'cylinder', 'Chest', m['armor'], location=(0, 0, TOWER_TOP - 0.025),
         scale=(0.268, 0.248, 0.072), segments=14, bevel=0.024, bevel_segments=1)
    merlons('Merlon', 'Chest', m['stone'], (0, 0), 0.218, TOWER_TOP, 8, size=(0.095, 0.082, 0.092), skip_front=34.0)

    # --- Friendly/fierce chunky cartoon golem head nestled inside the castle crown
    part('GolemHead', 'box', 'Head', m['stone'], location=(0, 0.055, 0.725),
         scale=(0.195, 0.185, 0.145), bevel=0.048, bevel_segments=1)
    # Chunky beveled stone brow ridge & big glowing cartoon golem eyes
    part('GolemBrow', 'box', 'Head', m['armor'], location=(0, 0.155, 0.768),
         scale=(0.185, 0.062, 0.048), bevel=0.020, bevel_segments=1)
    part('GolemNose', 'box', 'Head', m['trim'], location=(0, 0.162, 0.720),
         scale=(0.044, 0.048, 0.048), bevel=0.016, bevel_segments=1)
    for side, s in (('L', -1), ('R', 1)):
        part(f'EyeSocket_{side}', 'box', 'Head', m['dark'], location=(s * 0.055, 0.146, 0.728),
             scale=(0.056, 0.024, 0.046), bevel=0.010, bevel_segments=1)
        part(f'GolemEye_{side}', 'sphere', 'Head', m['glow'], location=(s * 0.055, 0.158, 0.728),
             scale=(0.024, 0.018, 0.026), segments=10, rings=6)

    # --- Shoulder mini-turrets (Turret_L / Turret_R anchors — pop off in Defeat!) & HUGE chunky stone fists!
    for side, s in (('L', -1), ('R', 1)):
        tx, ty, tz = s * TURRET[0], TURRET[1], TURRET[2]
        t_bone = f'Turret_{side}'
        part(f'TurretBody_{side}', 'cylinder', t_bone, m['stone'], location=(tx, ty, tz),
             scale=(0.076, 0.076, 0.082), segments=14, bevel=0.014, bevel_segments=1)
        torus(f'TurretBand_{side}', t_bone, m['trim'], 0.078, 0.011, location=(tx, ty, tz + 0.024), segments=14, rings=4)
        merlons(f'TMerlon_{side}', t_bone, m['armor'], (tx, ty), 0.062, tz + 0.042, 4, size=(0.034, 0.032, 0.032), start=math.pi / 4)

        # Massive chunky golem arms & ENORMOUS rounded beveled fists
        part(f'UpperArm_{side}', 'sphere', f'UpperArm_{side}', m['stone'],
             location=(s * 0.255, 0.0, 0.565), scale=(0.086, 0.086, 0.102), segments=12, rings=6)
        part(f'Forearm_{side}', 'cylinder', f'Forearm_{side}', m['stone'],
             location=(s * 0.278, 0.015, 0.435), rotation=(0, s * 6, 0), scale=(0.088, 0.088, 0.142), segments=14, bevel=0.024, bevel_segments=1)
        torus(f'Cuff_{side}', f'Forearm_{side}', m['trim'], 0.090, 0.018, location=(s * 0.282, 0.018, 0.375), segments=14, rings=5)
        # Huge chunky toy golem fist (sits cleanly on the base in Defeat!)
        part(f'Fist_{side}', 'box', f'Hand_{side}', m['armor'],
             location=(s * 0.288, 0.022, 0.336), scale=(0.142, 0.132, 0.112), bevel=0.036, bevel_segments=1)
        part(f'Thumb_{side}', 'sphere', f'Hand_{side}', m['armor'],
             location=(s * 0.228, 0.070, 0.340), scale=(0.040, 0.046, 0.040), segments=10, rings=6)
        part(f'KnuckleBand_{side}', 'box', f'Hand_{side}', m['trim'],
             location=(s * 0.288, 0.084, 0.336), scale=(0.115, 0.028, 0.040), bevel=0.011, bevel_segments=1)


def build():
    cc.reset_scene()
    m = materials()
    bones = cc.humanoid_bones(PROPORTIONS)
    for side, s in (('L', -1), ('R', 1)):
        head = (s * TURRET[0], TURRET[1], TURRET[2])
        cc.add_anchor(bones, f'Turret_{side}', f'UpperArm_{side}', head, (head[0], head[1], head[2] + 0.1))
    rig = cc.build_armature(NAME, bones)
    model(m)
    body = cc.bind_parts(NAME, rig)
    from rook_anim import clips
    all_clips = clips()
    cc.author_clips(rig, all_clips)
    bad = cc.clearance(rig, body, all_clips, floor=PROPORTIONS.base_top - 0.001, exempt=('Root',))
    if bad:
        raise RuntimeError(f'parts sink into the base: {bad}')
    return cc.export(
        NAME, rig, body, all_clips,
        blend_path=cc.ROOT / 'assets' / 'blender' / 'chunky-kingdom' / 'rook.blend',
        glb_path=cc.ROOT / 'public' / 'models' / 'chunky-kingdom' / 'rook.glb',
        manifest_path=cc.ROOT / 'src' / 'scene' / 'characters' / 'chunky-kingdom' / 'rook.manifest.json',
    )
