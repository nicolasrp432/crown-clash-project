"""Autómata de Hierro — v2 Sculpted Chibi Vinyl Legion Pawn (Doombot homage, CC-227, NO glass dome)."""
from __future__ import annotations

import cc_rig as cc
from cc_rig import part
from _common import collectible_plinth, doom_mask_head, export_legion, legion_materials, medieval_module, torus, vinyl_boot

_ref = medieval_module('pawn')
HAND_R, PROPORTIONS, SHIELD_C, SHIELD_YAW, along = _ref.HAND_R, _ref.PROPORTIONS, _ref.SHIELD_C, _ref.SHIELD_YAW, _ref.along
NAME = 'LegionPawn'


def model(m):
    collectible_plinth(m)

    for side, s in (('L', -1), ('R', 1)):
        x = s * 0.082
        vinyl_boot(f'Boot_{side}', f'Foot_{side}', m['steel'], (x, 0.022, 0.106), sx=0.048, sy=0.068, sz=0.042)
        part(f'Shin_{side}', 'sphere', f'Shin_{side}', m['armor'], location=(x, 0, 0.172), scale=(0.044, 0.046, 0.056), segments=12, rings=8)
        part(f'Thigh_{side}', 'sphere', f'Thigh_{side}', m['dark'], location=(x * 0.96, 0, 0.268), scale=(0.048, 0.050, 0.056), segments=12, rings=8)

        tilt = -s * 22
        part(f'Pauldron_{side}', 'sphere', f'UpperArm_{side}', m['steel'], location=(s * 0.178, 0, 0.585), rotation=(0, tilt, 0),
             scale=(0.072, 0.076, 0.064), segments=12, rings=8)
        part(f'UpperArm_{side}', 'cylinder', f'UpperArm_{side}', m['armor'], location=(s * 0.19, 0, 0.512), rotation=(0, s * 17, 0), scale=(0.038, 0.038, 0.106), segments=12)
        part(f'Forearm_{side}', 'cylinder', f'Forearm_{side}', m['steel'], location=(s * 0.214, 0.01, 0.398), rotation=(0, s * 5, 0), scale=(0.040, 0.040, 0.098), segments=12)
        part(f'Gauntlet_{side}', 'sphere', f'Hand_{side}', m['steel'], location=(s * 0.22, 0.025, 0.32), scale=(0.046, 0.048, 0.046), segments=12, rings=8)

    # Smooth Rounded Chibi Doombot Tunic & Torso (Zero Boxy Cubes!)
    part('Tunic', 'cone', 'Hips', m['cloth'], location=(0, 0, 0.34), scale=(0.168, 0.145, 0.17), radius_top=0.84, segments=18)
    torus('Belt', 'Hips', m['dark'], 0.148, 0.018, location=(0, 0, 0.402), squash_y=0.90, segments=18, rings=5)
    part('Buckle', 'sphere', 'Hips', m['trim'], location=(0, 0.144, 0.402), scale=(0.032, 0.016, 0.024), segments=10, rings=6)
    part('Torso', 'sphere', 'Chest', m['cloth'], location=(0, 0.006, 0.535), scale=(0.148, 0.126, 0.118), segments=18, rings=10)
    for side, s in (('L', -1), ('R', 1)):
        part(f'Clasp_{side}', 'cylinder', 'Chest', m['trim'], location=(s * 0.078, 0.112, 0.585), rotation=(90, 0, 0), scale=(0.022, 0.022, 0.012), segments=12)
    part('ChestCore', 'sphere', 'Chest', m['glow'], location=(0, 0.130, 0.535), scale=(0.026, 0.014, 0.026), segments=10, rings=6)
    part('Neck', 'cylinder', 'Neck', m['dark'], location=(0, 0, 0.642), scale=(0.052, 0.052, 0.050), segments=12)

    doom_mask_head(m, 0.772, 1.06, hooded=True, glowing_eyes=True)

    # Riveted Latverian Steel Buckler with Emerald Core (Shield_L)
    c = SHIELD_C
    face_rot = (-90, 0, SHIELD_YAW)
    part('ShieldSteel', 'cylinder', 'Shield_L', m['armor'], location=c, rotation=face_rot, scale=(0.152, 0.152, 0.024), segments=18, bevel=0.008)
    torus('ShieldGoldRim', 'Shield_L', m['trim'], 0.146, 0.011, location=c, rotation=face_rot, segments=18, rings=5)
    part('ShieldEmerald', 'cylinder', 'Shield_L', m['glow'], location=along(SHIELD_YAW, 0.018, c), rotation=face_rot, scale=(0.048, 0.048, 0.014), segments=14)

    # Emerald Cosmic Energy Blade (Weapon_R)
    hx, hy, hz = HAND_R

    def tip(bm):
        for v in bm.verts:
            if v.co.y > 0:
                v.co.z *= 0.15
                v.co.x *= 0.45

    part('Hilt', 'cylinder', 'Weapon_R', m['dark'], location=(hx, hy + 0.012, hz), rotation=(-90, 0, 0), scale=(0.016, 0.016, 0.088), segments=10)
    part('Guard', 'sphere', 'Weapon_R', m['trim'], location=(hx, hy + 0.058, hz), scale=(0.024, 0.020, 0.062), segments=10, rings=6)
    part('BladeSteel', 'box', 'Weapon_R', m['steel'], location=(hx, hy + 0.19, hz), scale=(0.014, 0.24, 0.036), bevel=0.004)
    part('BladeGlow', 'box', 'Weapon_R', m['glow'], location=(hx, hy + 0.22, hz), scale=(0.010, 0.29, 0.046), bevel=0.003, bm_edit=tip)


def build():
    cc.reset_scene()
    m = legion_materials()
    bones = cc.humanoid_bones(PROPORTIONS)
    cc.add_anchor(bones, 'Weapon_R', 'Hand_R', HAND_R, (HAND_R[0], HAND_R[1] + 0.1, HAND_R[2]))
    cc.add_anchor(bones, 'Shield_L', 'Forearm_L', (-0.214, 0.01, 0.40), SHIELD_C)
    rig = cc.build_armature(NAME, bones)
    model(m)
    body = cc.bind_parts(NAME, rig)
    from pawn_anim import clips
    all_clips = clips()
    cc.author_clips(rig, all_clips)
    return export_legion('pawn', NAME, rig, body, all_clips)
