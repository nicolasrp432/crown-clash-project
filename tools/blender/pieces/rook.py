"""El Guardián — Crown & Clash rook.

Run:  npm run blender:build -- rook
Out:  assets/blender/rook.blend, public/models/rook.glb, src/scene/characters/rook.manifest.json

A stone golem built like the chess rook: his torso is a tower crowned by a crenellated parapet, his
head sunk inside it, looking out through a gap in the battlements with glowing eyes. Little turrets
sit on his shoulders; huge fists, short pillar legs. Identity (docs/GAME_DESIGN.md): slow, loyal,
heavy; footsteps that shake the board; a downward smash.

Skeleton: the shared humanoid (cc_rig.humanoid_bones) with golem proportions, so leg IK and the clip
kit (cc_anim.Kit) work unchanged; plus two anchors, Turret_L and Turret_R (children of the upper
arms), that crack off and fall in Defeat. Default materials are the Ivory faction (sandstone, cream
plate, bronze, crimson banner, warm light); the runtime swaps palettes by name.
"""
from __future__ import annotations

import math

import cc_rig as cc
from cc_rig import HumanoidProportions, part

NAME = 'Rook'

PROPORTIONS = HumanoidProportions(
    base_top=0.08, ankle=0.115, knee=0.185, hip=0.275, waist=0.37, chest=0.52, neck=0.7,
    head_top=0.86, shoulder_width=0.215, hip_width=0.085, elbow_drop=0.16, forearm=0.155,
    hand=0.07, foot_length=0.1,
)

TOWER_TOP = 0.665      # parapet walk; merlons rise above it
SHOULDER_Z = PROPORTIONS.neck - 0.035
TURRET = (0.255, 0.0, SHOULDER_Z + 0.02)


def materials():
    m = dict(
        stone=cc.material('CC_Stone', (0.70, 0.57, 0.40), roughness=0.86),
        armor=cc.material('CC_Armor', (0.86, 0.81, 0.70), metallic=0.45, roughness=0.32),
        trim=cc.material('CC_Trim', (0.66, 0.42, 0.18), metallic=0.9, roughness=0.34),
        cloth=cc.material('CC_Cloth', (0.40, 0.04, 0.08), roughness=0.74),
        base=cc.material('CC_Base', (0.12, 0.115, 0.11), roughness=0.78),
        dark=cc.material('CC_Dark', (0.02, 0.02, 0.025), roughness=0.4),
        glow=cc.material('CC_Glow', (1.0, 0.80, 0.46), roughness=0.3),
    )
    bsdf = next(n for n in m['glow'].node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Emission Color'].default_value = (1.0, 0.80, 0.46, 1)
    bsdf.inputs['Emission Strength'].default_value = 1.0
    return m


def torus(name, bone, mat, radius, tube, *, location, rotation=(0, 0, 0), squash_y=1.0, segments=24, rings=5, bm_edit=None):
    return part(name, 'torus', bone, mat, location=location, rotation=rotation, scale=(radius, radius * squash_y, radius),
                radius_top=tube / radius, segments=segments, rings=rings, bm_edit=bm_edit)


def merlons(prefix, bone, mat, centre, radius, z, count, *, size, skip_front=0.0, start=0.0):
    """Battlement blocks on a ring (a=0 is the front, +Y); `skip_front` (deg) leaves a gap at the front."""
    for i in range(count):
        a = start + 2 * math.pi * i / count
        if abs(math.degrees(math.atan2(math.sin(a), math.cos(a)))) < skip_front:
            continue
        x, y = centre[0] + math.sin(a) * radius, centre[1] + math.cos(a) * radius
        part(f'{prefix}_{i}', 'box', bone, mat, location=(x, y, z + size[2] / 2), rotation=(0, 0, -math.degrees(a)), scale=size, bevel=0.006, bevel_segments=1)


def model(m):
    p = PROPORTIONS
    # --- Miniature base, identical footprint to every piece.
    part('Base', 'cylinder', 'Root', m['base'], location=(0, 0, 0.035), scale=(0.34, 0.34, 0.07), segments=32, bevel=0.012)
    part('BaseBand', 'cylinder', 'Root', m['cloth'], location=(0, 0, 0.05), scale=(0.346, 0.346, 0.016), segments=32)
    part('BaseTop', 'cylinder', 'Root', m['base'], location=(0, 0, 0.073), scale=(0.315, 0.315, 0.012), segments=32)

    for side, s in (('L', -1), ('R', 1)):
        x = s * (p.hip_width + 0.005)
        # Legs: squat stone pillars on block feet, a cream knee plate, bronze bands.
        part(f'Foot_{side}', 'box', f'Foot_{side}', m['stone'], location=(x, 0.03, 0.104), scale=(0.11, 0.155, 0.045), bevel=0.014)
        part(f'Toe_{side}', 'box', f'Foot_{side}', m['stone'], location=(x, 0.1, 0.1), scale=(0.1, 0.04, 0.035), bevel=0.012)
        part(f'Shin_{side}', 'cylinder', f'Shin_{side}', m['stone'], location=(x, 0, 0.172), scale=(0.058, 0.062, 0.07), segments=8, bevel=0.01)
        torus(f'Ankle_{side}', f'Shin_{side}', m['trim'], 0.064, 0.009, location=(x, 0, 0.134), squash_y=1.05, segments=8, rings=4)
        part(f'KneePlate_{side}', 'box', f'Shin_{side}', m['armor'], location=(x, 0.058, p.knee + 0.005), rotation=(-10, 0, 0), scale=(0.075, 0.016, 0.06), bevel=0.008, taper=0.8)
        part(f'Thigh_{side}', 'cylinder', f'Thigh_{side}', m['stone'], location=(x, 0, 0.235), scale=(0.058, 0.062, 0.09), segments=8, bevel=0.01)

        # Arms: stone upper arms, massive forearms banded in bronze, block fists with knuckles.
        sx = s * p.shoulder_width
        elbow_x = s * (p.shoulder_width + 0.04)
        part(f'UpperArm_{side}', 'cylinder', f'UpperArm_{side}', m['stone'], location=(s * (p.shoulder_width + 0.02), 0, SHOULDER_Z - 0.08), rotation=(0, s * 15, 0),
             scale=(0.055, 0.058, 0.16), segments=8, bevel=0.01)
        part(f'Elbow_{side}', 'sphere', f'Forearm_{side}', m['stone'], location=(elbow_x, 0, SHOULDER_Z - p.elbow_drop), scale=(0.058, 0.058, 0.055), segments=8, rings=5)
        part(f'Forearm_{side}', 'cone', f'Forearm_{side}', m['stone'], location=(s * (p.shoulder_width + 0.045), 0.01, SHOULDER_Z - p.elbow_drop - 0.075),
             rotation=(-9, -s * 4, 0), scale=(0.066, 0.07, 0.145), radius_top=0.8, segments=8, bevel=0.01)
        torus(f'Bracer_{side}', f'Forearm_{side}', m['trim'], 0.07, 0.011, location=(s * (p.shoulder_width + 0.048), 0.015, SHOULDER_Z - p.elbow_drop - 0.125),
              rotation=(-9, 0, 0), squash_y=1.04, segments=10, rings=4)
        wrist = (s * (p.shoulder_width + 0.05), 0.02, SHOULDER_Z - p.elbow_drop - p.forearm)
        part(f'Fist_{side}', 'box', f'Hand_{side}', m['stone'], location=(wrist[0], wrist[1] + 0.01, wrist[2] - 0.045), scale=(0.1, 0.11, 0.1), bevel=0.02)
        part(f'Knuckles_{side}', 'box', f'Hand_{side}', m['stone'], location=(wrist[0], wrist[1] + 0.055, wrist[2] - 0.055), scale=(0.095, 0.035, 0.07), bevel=0.012)
        part(f'Thumb_{side}', 'box', f'Hand_{side}', m['stone'], location=(wrist[0] - s * 0.045, wrist[1] + 0.035, wrist[2] - 0.03), scale=(0.03, 0.045, 0.05), bevel=0.01)

        # Shoulder turrets (Turret_*): little crenellated towers that crack off when he falls.
        tx, ty, tz = s * TURRET[0], TURRET[1], TURRET[2]
        part(f'Turret_{side}', 'cylinder', f'Turret_{side}', m['stone'], location=(tx, ty, tz), scale=(0.082, 0.082, 0.085), segments=10, bevel=0.008)
        torus(f'TurretBand_{side}', f'Turret_{side}', m['trim'], 0.083, 0.008, location=(tx, ty, tz + 0.02), segments=10, rings=4)
        merlons(f'TurretMerlon_{side}', f'Turret_{side}', m['stone'], (tx, ty), 0.066, tz + 0.042, 4, size=(0.04, 0.03, 0.04), start=math.pi / 4)

        # Face inside the parapet: heavy brow, glowing eyes in dark sockets.
        part(f'Socket_{side}', 'box', 'Head', m['dark'], location=(s * 0.033, 0.072, 0.77), scale=(0.038, 0.012, 0.024))
        part(f'Eye_{side}', 'sphere', 'Head', m['glow'], location=(s * 0.033, 0.077, 0.77), scale=(0.013, 0.006, 0.01), segments=8, rings=5)

    # --- Pelvis and belt: a squat stone drum, bronze belt with a square buckle, crimson banner.
    part('Pelvis', 'cylinder', 'Hips', m['stone'], location=(0, 0, 0.33), scale=(0.15, 0.13, 0.11), segments=12, bevel=0.012)
    torus('Belt', 'Hips', m['trim'], 0.15, 0.014, location=(0, 0, 0.37), squash_y=0.88, segments=16, rings=4)
    part('Buckle', 'box', 'Hips', m['trim'], location=(0, 0.135, 0.37), scale=(0.05, 0.016, 0.045), bevel=0.006)

    def banner_tail(bm):
        for v in bm.verts:     # swallow-tail cut at the bottom
            if v.co.z < -0.45 and abs(v.co.x) < 0.1:
                v.co.z += 0.12
    part('Banner', 'box', 'Hips', m['cloth'], location=(0, 0.13, 0.25), rotation=(8, 0, 0), scale=(0.1, 0.008, 0.2), bm_edit=banner_tail)
    part('BannerTower', 'box', 'Hips', m['trim'], location=(0, 0.145, 0.27), rotation=(8, 0, 0), scale=(0.03, 0.006, 0.05))
    for i, x in enumerate((-0.013, 0.013)):
        part(f'BannerMerlon_{i}', 'box', 'Hips', m['trim'], location=(x, 0.149, 0.302), rotation=(8, 0, 0), scale=(0.01, 0.006, 0.014))

    # --- Torso: the tower. Stone drum flaring to the parapet, bronze bands, a cream chest plate with a
    # glowing rune (his heart), an arrow slit, and the crenellated parapet open at the front.
    part('Tower', 'cone', 'Spine', m['stone'], location=(0, 0, 0.47), scale=(0.165, 0.15, 0.2), radius_top=1.1, segments=14, bevel=0.01)
    part('TowerUpper', 'cone', 'Chest', m['stone'], location=(0, 0, 0.61), scale=(0.18, 0.165, 0.11), radius_top=1.06, segments=14, bevel=0.01)
    torus('Band_Low', 'Spine', m['trim'], 0.168, 0.01, location=(0, 0, 0.44), squash_y=0.91, segments=14, rings=4)
    torus('Band_High', 'Chest', m['trim'], 0.188, 0.01, location=(0, 0, 0.585), squash_y=0.92, segments=14, rings=4)
    part('ChestPlate', 'box', 'Chest', m['armor'], location=(0, 0.158, 0.56), rotation=(-6, 0, 0), scale=(0.15, 0.022, 0.13), bevel=0.012, taper=1.12)
    part('Heart', 'box', 'Chest', m['glow'], location=(0, 0.172, 0.555), rotation=(-6, 45, 0), scale=(0.028, 0.008, 0.028))
    part('HeartRim', 'box', 'Chest', m['trim'], location=(0, 0.169, 0.555), rotation=(-6, 45, 0), scale=(0.044, 0.008, 0.044))
    part('Slit', 'box', 'Spine', m['dark'], location=(0, 0.158, 0.43), rotation=(-4, 0, 0), scale=(0.016, 0.01, 0.06))
    torus('Parapet', 'Chest', m['stone'], 0.185, 0.03, location=(0, 0, TOWER_TOP), squash_y=0.93, segments=16, rings=4)
    merlons('Merlon', 'Chest', m['stone'], (0, 0), 0.178, TOWER_TOP + 0.01, 8, size=(0.075, 0.05, 0.07), skip_front=30, start=math.pi / 8)

    # --- Head: a squat stone block sunk in the parapet, brow ridge, jaw.
    part('Head', 'box', 'Head', m['stone'], location=(0, 0.015, 0.765), scale=(0.15, 0.13, 0.115), bevel=0.02)
    part('Brow', 'box', 'Head', m['stone'], location=(0, 0.07, 0.792), rotation=(-12, 0, 0), scale=(0.16, 0.04, 0.03), bevel=0.01)
    part('Jaw', 'box', 'Head', m['stone'], location=(0, 0.05, 0.722), scale=(0.12, 0.07, 0.04), bevel=0.012)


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
        blend_path=cc.ROOT / 'assets' / 'blender' / 'rook.blend',
        glb_path=cc.ROOT / 'public' / 'models' / 'rook.glb',
        manifest_path=cc.ROOT / 'src' / 'scene' / 'characters' / 'rook.manifest.json',
    )
