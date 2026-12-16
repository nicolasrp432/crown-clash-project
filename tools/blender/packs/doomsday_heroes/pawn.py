"""Capitán Vanguardia — v2 Sculpted Chibi Vinyl Heroic Pawn (CC-227, NO glass dome)."""
from __future__ import annotations

import cc_rig as cc
from cc_rig import part
from _common import collectible_plinth, export_hero, hero_materials, medieval_module, sculpted_vinyl_head, torus, vinyl_boot

_ref = medieval_module('pawn')
HAND_R, PROPORTIONS, SHIELD_C, SHIELD_YAW, along = _ref.HAND_R, _ref.PROPORTIONS, _ref.SHIELD_C, _ref.SHIELD_YAW, _ref.along
NAME = 'HeroPawn'


def model(m):
    collectible_plinth(m)

    for side, s in (('L', -1), ('R', 1)):
        x = s * 0.082
        vinyl_boot(f'Boot_{side}', f'Foot_{side}', m['cloth'], (x, 0.022, 0.106), sx=0.048, sy=0.068, sz=0.042)
        part(f'Shin_{side}', 'sphere', f'Shin_{side}', m['armor'], location=(x, 0, 0.172), scale=(0.044, 0.046, 0.056), segments=12, rings=8)
        part(f'Thigh_{side}', 'sphere', f'Thigh_{side}', m['armor'], location=(x * 0.96, 0, 0.268), scale=(0.048, 0.050, 0.056), segments=12, rings=8)

        tilt = -s * 22
        part(f'Pauldron_{side}', 'sphere', f'UpperArm_{side}', m['armor'], location=(s * 0.178, 0, 0.585), rotation=(0, tilt, 0),
             scale=(0.072, 0.076, 0.064), segments=12, rings=8)
        part(f'UpperArm_{side}', 'cylinder', f'UpperArm_{side}', m['armor'], location=(s * 0.19, 0, 0.512), rotation=(0, s * 17, 0), scale=(0.038, 0.038, 0.106), segments=12)
        part(f'Forearm_{side}', 'cylinder', f'Forearm_{side}', m['steel'], location=(s * 0.214, 0.01, 0.398), rotation=(0, s * 5, 0), scale=(0.040, 0.040, 0.098), segments=12)
        part(f'Glove_{side}', 'sphere', f'Hand_{side}', m['cloth'], location=(s * 0.22, 0.025, 0.32), scale=(0.046, 0.048, 0.046), segments=12, rings=8)

    # Smooth Rounded Chibi Vanguard Torso (Zero Boxy Cubes!)
    part('Hips', 'sphere', 'Hips', m['armor'], location=(0, 0, 0.348), scale=(0.142, 0.126, 0.082), segments=16, rings=10)
    torus('Belt', 'Hips', m['trim'], 0.145, 0.018, location=(0, 0, 0.402), squash_y=0.90, segments=18, rings=5)
    part('Buckle', 'sphere', 'Hips', m['glow'], location=(0, 0.142, 0.402), scale=(0.030, 0.015, 0.024), segments=10, rings=6)
    part('Torso', 'sphere', 'Chest', m['armor'], location=(0, 0.006, 0.532), scale=(0.148, 0.126, 0.118), segments=18, rings=10)
    part('ChestEmblem', 'cylinder', 'Chest', m['steel'], location=(0, 0.130, 0.545), rotation=(90, 0, 0), scale=(0.052, 0.052, 0.014), segments=5)
    part('ChestCore', 'sphere', 'Chest', m['glow'], location=(0, 0.138, 0.545), scale=(0.020, 0.012, 0.020), segments=10, rings=6)
    part('Neck', 'cylinder', 'Neck', m['skin'], location=(0, 0, 0.642), scale=(0.052, 0.052, 0.050), segments=12)

    # v2 Expressive Monopoly GO! Chibi Winged-Cap Head!
    sculpted_vinyl_head(m, 0.772, 1.12, helmet='cap', smile='hero')

    # Iconic Concentric Tri-Ring Hero Shield (Shield_L)
    c = SHIELD_C
    face_rot = (-90, 0, SHIELD_YAW)
    part('ShieldOuter', 'cylinder', 'Shield_L', m['cloth'], location=c, rotation=face_rot, scale=(0.158, 0.158, 0.024), segments=22, bevel=0.008)
    torus('ShieldRing', 'Shield_L', m['pearl'], 0.118, 0.018, location=along(SHIELD_YAW, 0.012, c), rotation=face_rot, segments=22, rings=5)
    part('ShieldCenter', 'cylinder', 'Shield_L', m['armor'], location=along(SHIELD_YAW, 0.014, c), rotation=face_rot, scale=(0.072, 0.072, 0.014), segments=18)
    part('ShieldStar', 'cylinder', 'Shield_L', m['steel'], location=along(SHIELD_YAW, 0.022, c), rotation=face_rot, scale=(0.042, 0.042, 0.010), segments=5)

    # Glowing Cyan Energy Blade (Weapon_R)
    hx, hy, hz = HAND_R
    part('Hilt', 'cylinder', 'Weapon_R', m['dark'], location=(hx, hy + 0.012, hz), rotation=(-90, 0, 0), scale=(0.018, 0.018, 0.088), segments=12)
    part('Guard', 'cylinder', 'Weapon_R', m['trim'], location=(hx, hy + 0.06, hz), rotation=(-90, 0, 0), scale=(0.042, 0.042, 0.024), segments=14)
    part('BladeCore', 'sphere', 'Weapon_R', m['glow'], location=(hx, hy + 0.21, hz), scale=(0.022, 0.155, 0.028), segments=12, rings=8)


def build():
    cc.reset_scene()
    m = hero_materials()
    bones = cc.humanoid_bones(PROPORTIONS)
    cc.add_anchor(bones, 'Weapon_R', 'Hand_R', HAND_R, (HAND_R[0], HAND_R[1] + 0.1, HAND_R[2]))
    cc.add_anchor(bones, 'Shield_L', 'Forearm_L', (-0.214, 0.01, 0.40), SHIELD_C)
    rig = cc.build_armature(NAME, bones)
    model(m)
    body = cc.bind_parts(NAME, rig)
    from pawn_anim import clips
    all_clips = clips()
    cc.author_clips(rig, all_clips)
    return export_hero('pawn', NAME, rig, body, all_clips)
