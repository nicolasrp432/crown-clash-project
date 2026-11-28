"""El Recluta — Crown & Clash pawn (quality reference for every other character).

Run:  npm run blender:build -- pawn
Out:  assets/blender/pawn.blend, public/models/pawn.glb, src/scene/characters/pawn.manifest.json

Coordinates follow cc_rig: Z up, +Y front, +X the character's right. Units = board squares.
Default materials are the Ivory faction; the runtime swaps palettes by material name.
"""
from __future__ import annotations

import math

import cc_rig as cc
from cc_rig import HumanoidProportions, part

NAME = 'Pawn'

PROPORTIONS = HumanoidProportions(
    base_top=0.08, ankle=0.115, knee=0.21, hip=0.32, waist=0.41, chest=0.52, neck=0.615,
    head_top=0.98, shoulder_width=0.17, hip_width=0.075, elbow_drop=0.13, forearm=0.105,
    hand=0.05, foot_length=0.085,
)

HAND_R = (0.22, 0.025, 0.32)
SHIELD_C = (-0.255, 0.09, 0.40)
SHIELD_YAW = 20.0  # degrees the shield face turns outward (towards -X)


def materials():
    return dict(
        armor=cc.material('CC_Armor', (0.80, 0.74, 0.62), metallic=0.45, roughness=0.36),
        trim=cc.material('CC_Trim', (0.72, 0.48, 0.18), metallic=0.9, roughness=0.3),
        cloth=cc.material('CC_Cloth', (0.42, 0.07, 0.09), roughness=0.82),
        leather=cc.material('CC_Leather', (0.20, 0.12, 0.07), roughness=0.62),
        skin=cc.material('CC_Skin', (0.85, 0.60, 0.44), roughness=0.58),
        wood=cc.material('CC_Wood', (0.33, 0.20, 0.11), roughness=0.72),
        base=cc.material('CC_Base', (0.12, 0.115, 0.11), roughness=0.78),
        dark=cc.material('CC_Dark', (0.02, 0.02, 0.025), roughness=0.4),
        steel=cc.material('CC_Steel', (0.72, 0.74, 0.78), metallic=1.0, roughness=0.22),
    )


def torus(name, bone, mat, radius, tube, *, location, rotation=(0, 0, 0), squash_y=1.0, segments=24):
    return part(name, 'torus', bone, mat, location=location, rotation=rotation,
                scale=(radius, radius * squash_y, radius), radius_top=tube / radius, segments=segments, rings=5)


def along(normal_yaw_deg: float, distance: float, origin):
    """Offset `origin` along the shield's facing direction."""
    a = math.radians(normal_yaw_deg)
    nx, ny = -math.sin(a), math.cos(a)
    return (origin[0] + nx * distance, origin[1] + ny * distance, origin[2])


def model(m):
    # --- Miniature base: stone disc with a faction-coloured band (readable from above).
    part('Base', 'cylinder', 'Root', m['base'], location=(0, 0, 0.035), scale=(0.34, 0.34, 0.07), segments=32, bevel=0.012)
    part('BaseBand', 'cylinder', 'Root', m['cloth'], location=(0, 0, 0.05), scale=(0.346, 0.346, 0.016), segments=32)
    part('BaseTop', 'cylinder', 'Root', m['base'], location=(0, 0, 0.073), scale=(0.315, 0.315, 0.012), segments=32)

    for side, s in (('L', -1), ('R', 1)):
        x = s * 0.08
        # Legs: iron-capped boots, tapered greaves, knee cops, padded thighs.
        part(f'Boot_{side}', 'box', f'Foot_{side}', m['leather'], location=(x, 0.022, 0.108), scale=(0.075, 0.135, 0.058), bevel=0.022)
        part(f'ToeCap_{side}', 'box', f'Foot_{side}', m['armor'], location=(x, 0.08, 0.104), scale=(0.072, 0.04, 0.04), bevel=0.014)
        part(f'Greave_{side}', 'cone', f'Shin_{side}', m['armor'], location=(x, 0, 0.165), scale=(0.04, 0.042, 0.085), radius_top=1.2, segments=12)
        part(f'Knee_{side}', 'sphere', f'Shin_{side}', m['armor'], location=(x, 0.03, 0.212), scale=(0.035, 0.03, 0.03), segments=10, rings=6)
        part(f'Thigh_{side}', 'cylinder', f'Thigh_{side}', m['leather'], location=(x * 0.96, 0, 0.268), scale=(0.05, 0.052, 0.1), segments=12)

        # Arms: domed pauldrons with bronze rims, cloth sleeves, leather bracers, gauntlets.
        tilt = -s * 25
        part(f'Pauldron_{side}', 'sphere', f'UpperArm_{side}', m['armor'], location=(s * 0.172, 0, 0.585), rotation=(0, tilt, 0),
             scale=(0.078, 0.084, 0.066), hemisphere=True, solidify=0.012, segments=16, rings=8)
        torus(f'PauldronRim_{side}', f'UpperArm_{side}', m['trim'], 0.079, 0.009, location=(s * 0.172, 0, 0.585), rotation=(0, tilt, 0), squash_y=1.06, segments=16)
        part(f'Sleeve_{side}', 'cylinder', f'UpperArm_{side}', m['cloth'], location=(s * 0.19, 0, 0.515), rotation=(0, s * 17, 0), scale=(0.036, 0.036, 0.11), segments=10)
        part(f'Bracer_{side}', 'cone', f'Forearm_{side}', m['leather'], location=(s * 0.214, 0.01, 0.397), rotation=(0, s * 5, 0), scale=(0.035, 0.035, 0.1), radius_top=1.15, segments=10)
        part(f'BracerBand_{side}', 'cylinder', f'Forearm_{side}', m['armor'], location=(s * 0.216, 0.012, 0.37), scale=(0.041, 0.041, 0.026), segments=10)
        part(f'Gauntlet_{side}', 'sphere', f'Hand_{side}', m['leather'], location=(s * 0.22, 0.025, 0.32), scale=(0.038, 0.042, 0.04), segments=10, rings=6)

        # Face details.
        part(f'Ear_{side}', 'sphere', 'Head', m['skin'], location=(s * 0.11, 0.0, 0.765), scale=(0.02, 0.03, 0.035), segments=8, rings=6)
        part(f'Eye_{side}', 'sphere', 'Head', m['dark'], location=(s * 0.042, 0.1, 0.778), scale=(0.016, 0.013, 0.021), segments=8, rings=6)
        part(f'Brow_{side}', 'box', 'Head', m['leather'], location=(s * 0.045, 0.104, 0.805), rotation=(0, -s * 14, 0), scale=(0.036, 0.012, 0.011), bevel=0.004)

    # --- Hips: flared tabard skirt with gold hem, belt, buckle, pouch.
    part('Skirt', 'cone', 'Hips', m['cloth'], location=(0, 0, 0.315), scale=(0.165, 0.15, 0.12), radius_top=0.8, segments=24)
    torus('SkirtHem', 'Hips', m['trim'], 0.163, 0.01, location=(0, 0, 0.257), squash_y=0.92)
    part('Belt', 'cylinder', 'Hips', m['leather'], location=(0, 0, 0.39), scale=(0.15, 0.137, 0.032), segments=24)
    part('Buckle', 'box', 'Hips', m['trim'], location=(0, 0.138, 0.39), scale=(0.046, 0.02, 0.038), bevel=0.006)
    part('Pouch', 'box', 'Hips', m['leather'], location=(0.105, 0.09, 0.372), rotation=(0, 0, -32), scale=(0.042, 0.03, 0.048), bevel=0.012)

    # --- Torso: padded gambeson under a keeled breastplate with a gold medallion.
    part('Gambeson', 'sphere', 'Spine', m['cloth'], location=(0, 0, 0.47), scale=(0.15, 0.132, 0.13), segments=16, rings=8)
    part('Breastplate', 'sphere', 'Chest', m['armor'], location=(0, 0.014, 0.535), scale=(0.146, 0.13, 0.118), segments=18, rings=8)
    part('Keel', 'box', 'Chest', m['armor'], location=(0, 0.138, 0.53), scale=(0.014, 0.022, 0.14), bevel=0.006)
    part('Medallion', 'cylinder', 'Chest', m['trim'], location=(0, 0.146, 0.556), rotation=(-90, 0, 0), scale=(0.034, 0.034, 0.008), segments=14)
    torus('Collar', 'Chest', m['cloth'], 0.074, 0.022, location=(0, 0, 0.612), segments=16)
    part('Neck', 'cylinder', 'Neck', m['skin'], location=(0, 0, 0.64), scale=(0.04, 0.04, 0.06), segments=10)

    # --- Head: oversized head, nose, mouth; kettle hat with sloped brim, band and rivets.
    part('Head', 'sphere', 'Head', m['skin'], location=(0, 0.01, 0.765), scale=(0.115, 0.108, 0.115), segments=16, rings=10)
    part('Nose', 'sphere', 'Head', m['skin'], location=(0, 0.114, 0.755), scale=(0.022, 0.03, 0.026), segments=8, rings=6)
    part('Mouth', 'box', 'Head', m['dark'], location=(0, 0.105, 0.722), scale=(0.032, 0.006, 0.007), bevel=0.002)
    part('Helmet', 'sphere', 'Head', m['armor'], location=(0, 0, 0.795), scale=(0.128, 0.122, 0.112), hemisphere=True, solidify=0.01, segments=20, rings=8)
    part('Brim', 'cone', 'Head', m['armor'], location=(0, 0, 0.79), scale=(0.19, 0.18, 0.03), radius_top=0.8, segments=24, bevel=0.005)
    torus('BrimRim', 'Head', m['trim'], 0.19, 0.008, location=(0, 0, 0.776), squash_y=0.947, segments=24)
    torus('HelmBand', 'Head', m['trim'], 0.126, 0.009, location=(0, 0, 0.804), squash_y=0.95, segments=24)
    for i in range(6):
        a = 2 * math.pi * (i + 0.5) / 6
        part(f'Rivet_{i}', 'sphere', 'Head', m['trim'], location=(math.cos(a) * 0.129, math.sin(a) * 0.123, 0.822), scale=(0.012, 0.012, 0.012), segments=6, rings=4)
    part('Crest', 'box', 'Head', m['armor'], location=(0, 0, 0.9), scale=(0.016, 0.17, 0.034), bevel=0.007)

    # --- Shield (Shield_L socket): painted face, iron rim, cross straps, bronze boss.
    c = SHIELD_C
    face_rot = (-90, 0, SHIELD_YAW)
    part('ShieldWood', 'cylinder', 'Shield_L', m['wood'], location=c, rotation=face_rot, scale=(0.155, 0.155, 0.024), segments=24, bevel=0.006)
    part('ShieldPaint', 'cylinder', 'Shield_L', m['cloth'], location=along(SHIELD_YAW, 0.013, c), rotation=face_rot, scale=(0.13, 0.13, 0.004), segments=24)
    torus('ShieldRim', 'Shield_L', m['armor'], 0.152, 0.013, location=c, rotation=face_rot, segments=24)
    part('StrapV', 'box', 'Shield_L', m['armor'], location=along(SHIELD_YAW, 0.016, c), rotation=(0, 0, SHIELD_YAW), scale=(0.024, 0.006, 0.27), bevel=0.003)
    part('StrapH', 'box', 'Shield_L', m['armor'], location=along(SHIELD_YAW, 0.016, c), rotation=(0, 0, SHIELD_YAW), scale=(0.27, 0.006, 0.024), bevel=0.003)
    part('Boss', 'sphere', 'Shield_L', m['trim'], location=along(SHIELD_YAW, 0.017, c), rotation=face_rot, scale=(0.046, 0.046, 0.036), hemisphere=True, segments=14, rings=5)

    # --- Short sword (Weapon_R socket): rest pose points forward from the right fist.
    hx, hy, hz = HAND_R

    def point_tip(bm):
        for v in bm.verts:
            if v.co.y > 0:
                v.co.z *= 0.12
                v.co.x *= 0.6

    part('Grip', 'cylinder', 'Weapon_R', m['leather'], location=(hx, hy + 0.012, hz), rotation=(-90, 0, 0), scale=(0.014, 0.014, 0.08), segments=8)
    part('Pommel', 'sphere', 'Weapon_R', m['trim'], location=(hx, hy - 0.035, hz), scale=(0.022, 0.022, 0.022), segments=8, rings=6)
    part('Guard', 'box', 'Weapon_R', m['trim'], location=(hx, hy + 0.058, hz), scale=(0.022, 0.02, 0.11), bevel=0.007)
    part('Blade', 'box', 'Weapon_R', m['steel'], location=(hx, hy + 0.2, hz), scale=(0.012, 0.26, 0.046), bevel=0.003, bevel_segments=2, sharp=30, bm_edit=point_tip)


def build():
    cc.reset_scene()
    m = materials()
    bones = cc.humanoid_bones(PROPORTIONS)
    cc.add_anchor(bones, 'Weapon_R', 'Hand_R', HAND_R, (HAND_R[0], HAND_R[1] + 0.1, HAND_R[2]))
    cc.add_anchor(bones, 'Shield_L', 'Forearm_L', (-0.214, 0.01, 0.40), SHIELD_C)
    rig = cc.build_armature(NAME, bones)
    model(m)
    body = cc.bind_parts(NAME, rig)
    all_clips = []  # animations arrive with pawn_anim.py
    cc.author_clips(rig, all_clips)
    return cc.export(
        NAME, rig, body, all_clips,
        blend_path=cc.ROOT / 'assets' / 'blender' / 'pawn.blend',
        glb_path=cc.ROOT / 'public' / 'models' / 'pawn.glb',
        manifest_path=cc.ROOT / 'src' / 'scene' / 'characters' / 'pawn.manifest.json',
    )
