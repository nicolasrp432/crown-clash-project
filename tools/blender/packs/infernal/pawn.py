"""Esqueleto Brasa — Infernal Flaming Skeletons Pawn (CC-212)."""
from __future__ import annotations

import cc_rig as cc
from cc_rig import part
from _common import export_infernal, infernal_materials, medieval_module, ribcage, skull_head, torus, volcanic_base

_ref = medieval_module('pawn')
HAND_R, PROPORTIONS, SHIELD_C, SHIELD_YAW, along = _ref.HAND_R, _ref.PROPORTIONS, _ref.SHIELD_C, _ref.SHIELD_YAW, _ref.along
NAME = 'InfernalPawn'


def model(m):
    volcanic_base(m)

    for side, s in (('L', -1), ('R', 1)):
        x = s * 0.08
        part(f'Boot_{side}', 'box', f'Foot_{side}', m['dark'], location=(x, 0.022, 0.106), scale=(0.068, 0.13, 0.048), bevel=0.014)
        part(f'ShinBone_{side}', 'cylinder', f'Shin_{side}', m['armor'], location=(x, 0, 0.165), scale=(0.026, 0.026, 0.095), segments=8)
        part(f'Knee_{side}', 'sphere', f'Shin_{side}', m['dark'], location=(x, 0.024, 0.212), scale=(0.032, 0.028, 0.03), segments=8, rings=5)
        part(f'Femur_{side}', 'cylinder', f'Thigh_{side}', m['armor'], location=(x * 0.96, 0, 0.268), scale=(0.028, 0.028, 0.10), segments=8)

        tilt = -s * 24
        part(f'Pauldron_{side}', 'sphere', f'UpperArm_{side}', m['dark'], location=(s * 0.172, 0, 0.585), rotation=(0, tilt, 0),
             scale=(0.078, 0.082, 0.064), hemisphere=True, solidify=0.01, segments=12, rings=6)
        part(f'PauldronSpike_{side}', 'cone', f'UpperArm_{side}', m['trim'], location=(s * 0.21, 0, 0.635), rotation=(0, -s * 35, 0),
             scale=(0.02, 0.02, 0.065), radius_top=0.0, segments=5)
        part(f'Humerus_{side}', 'cylinder', f'UpperArm_{side}', m['armor'], location=(s * 0.19, 0, 0.515), rotation=(0, s * 17, 0), scale=(0.022, 0.022, 0.11), segments=8)
        part(f'Radius_{side}', 'cylinder', f'Forearm_{side}', m['armor'], location=(s * 0.214, 0.01, 0.398), rotation=(0, s * 5, 0), scale=(0.024, 0.024, 0.10), segments=8)
        part(f'Gauntlet_{side}', 'box', f'Hand_{side}', m['dark'], location=(s * 0.22, 0.025, 0.32), scale=(0.052, 0.058, 0.052), bevel=0.012)

    part('PelvisBone', 'box', 'Hips', m['armor'], location=(0, 0, 0.345), scale=(0.175, 0.13, 0.072), bevel=0.018)
    part('TatterFront', 'box', 'Hips', m['cloth'], location=(0, 0.088, 0.30), rotation=(8, 0, 0), scale=(0.115, 0.016, 0.135), bevel=0.005)
    part('Belt', 'cylinder', 'Hips', m['dark'], location=(0, 0, 0.392), scale=(0.142, 0.125, 0.03), segments=14)
    part('BuckleGlow', 'box', 'Hips', m['glow'], location=(0, 0.128, 0.392), scale=(0.036, 0.016, 0.03))

    ribcage(m, 0.46, 0.545, 1.0)
    part('NeckBone', 'cylinder', 'Neck', m['armor'], location=(0, 0, 0.642), scale=(0.028, 0.028, 0.055), segments=8)
    skull_head(m, 0.765, 1.0, flames=True, horns=False)

    # --- Jagged Iron-and-Flame Buckler Shield (Shield_L).
    c = SHIELD_C
    face_rot = (-90, 0, SHIELD_YAW)
    part('ShieldIron', 'cylinder', 'Shield_L', m['dark'], location=c, rotation=face_rot, scale=(0.15, 0.15, 0.022), segments=8, bevel=0.006)
    torus('ShieldFlameRim', 'Shield_L', m['glow'], 0.146, 0.011, location=c, rotation=face_rot, segments=8, rings=4)
    part('ShieldBoss', 'cone', 'Shield_L', m['trim'], location=along(SHIELD_YAW, 0.026, c), rotation=face_rot, scale=(0.044, 0.044, 0.042), radius_top=0.0, segments=6)

    # --- Flaming Cleaver Blade (Weapon_R).
    hx, hy, hz = HAND_R

    def tip(bm):
        for v in bm.verts:
            if v.co.y > 0:
                v.co.z *= 0.15
                v.co.x *= 0.5

    part('Hilt', 'cylinder', 'Weapon_R', m['dark'], location=(hx, hy + 0.012, hz), rotation=(-90, 0, 0), scale=(0.015, 0.015, 0.085), segments=8)
    part('Guard', 'box', 'Weapon_R', m['trim'], location=(hx, hy + 0.058, hz), scale=(0.026, 0.024, 0.105), bevel=0.006)
    part('BladeIron', 'box', 'Weapon_R', m['steel'], location=(hx, hy + 0.18, hz), scale=(0.013, 0.22, 0.036), bevel=0.003)
    part('BladeFire', 'box', 'Weapon_R', m['glow'], location=(hx, hy + 0.21, hz + 0.012), scale=(0.009, 0.26, 0.038), bevel=0.002, bm_edit=tip)


def build():
    cc.reset_scene()
    m = infernal_materials()
    bones = cc.humanoid_bones(PROPORTIONS)
    cc.add_anchor(bones, 'Weapon_R', 'Hand_R', HAND_R, (HAND_R[0], HAND_R[1] + 0.1, HAND_R[2]))
    cc.add_anchor(bones, 'Shield_L', 'Forearm_L', (-0.214, 0.01, 0.40), SHIELD_C)
    rig = cc.build_armature(NAME, bones)
    model(m)
    body = cc.bind_parts(NAME, rig)
    from pawn_anim import clips
    all_clips = clips()
    cc.author_clips(rig, all_clips)
    return export_infernal('pawn', NAME, rig, body, all_clips)
