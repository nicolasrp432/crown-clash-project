"""Centinela de Piedra — Monumental Stone Chess Pawn (CC-212)."""
from __future__ import annotations

import cc_rig as cc
from cc_rig import part
from _common import export_monumental, medieval_module, monumental_materials, statue_helm, stone_plinth, torus

_ref = medieval_module('pawn')
HAND_R, PROPORTIONS, SHIELD_C, SHIELD_YAW, along = _ref.HAND_R, _ref.PROPORTIONS, _ref.SHIELD_C, _ref.SHIELD_YAW, _ref.along
NAME = 'MonumentalPawn'


def model(m):
    stone_plinth(m)

    for side, s in (('L', -1), ('R', 1)):
        x = s * 0.08
        part(f'Boot_{side}', 'box', f'Foot_{side}', m['dark'], location=(x, 0.022, 0.106), scale=(0.076, 0.138, 0.048), bevel=0.012)
        part(f'Greave_{side}', 'cylinder', f'Shin_{side}', m['armor'], location=(x, 0, 0.168), scale=(0.052, 0.056, 0.105), segments=8)
        part(f'Thigh_{side}', 'cylinder', f'Thigh_{side}', m['cloth'], location=(x * 0.96, 0, 0.27), scale=(0.056, 0.058, 0.105), segments=8)

        tilt = -s * 24
        part(f'Pauldron_{side}', 'box', f'UpperArm_{side}', m['armor'], location=(s * 0.174, 0, 0.585), rotation=(0, tilt, 0),
             scale=(0.095, 0.105, 0.074), bevel=0.016)
        part(f'PauldronTrim_{side}', 'box', f'UpperArm_{side}', m['trim'], location=(s * 0.174, 0, 0.62), rotation=(0, tilt, 0),
             scale=(0.082, 0.092, 0.014))
        part(f'UpperArm_{side}', 'cylinder', f'UpperArm_{side}', m['cloth'], location=(s * 0.19, 0, 0.515), rotation=(0, s * 17, 0), scale=(0.042, 0.042, 0.11), segments=8)
        part(f'Forearm_{side}', 'cylinder', f'Forearm_{side}', m['armor'], location=(s * 0.214, 0.01, 0.398), rotation=(0, s * 5, 0), scale=(0.045, 0.045, 0.105), segments=8)
        part(f'Gauntlet_{side}', 'box', f'Hand_{side}', m['dark'], location=(s * 0.22, 0.025, 0.32), scale=(0.058, 0.064, 0.056), bevel=0.01)

    part('StoneTunic', 'cone', 'Hips', m['cloth'], location=(0, 0, 0.335), scale=(0.165, 0.145, 0.175), radius_top=0.84, segments=8)
    part('Belt', 'cylinder', 'Hips', m['trim'], location=(0, 0, 0.402), scale=(0.15, 0.132, 0.03), segments=8)
    part('CuirassLow', 'cone', 'Spine', m['armor'], location=(0, 0, 0.468), scale=(0.142, 0.122, 0.115), radius_top=1.08, segments=8)
    part('Cuirass', 'box', 'Chest', m['armor'], location=(0, 0.005, 0.562), scale=(0.258, 0.20, 0.145), bevel=0.026)
    part('ChestRune', 'box', 'Chest', m['glow'], location=(0, 0.106, 0.562), scale=(0.03, 0.012, 0.085))
    part('Collar', 'cylinder', 'Neck', m['dark'], location=(0, 0, 0.646), scale=(0.078, 0.078, 0.055), segments=8)

    statue_helm(m, 0.768, 1.0, beard=False)

    # --- Carved Octagonal Stone Buckler (Shield_L).
    c = SHIELD_C
    face_rot = (-90, 0, SHIELD_YAW)
    part('StoneShield', 'cylinder', 'Shield_L', m['armor'], location=c, rotation=face_rot, scale=(0.152, 0.152, 0.026), segments=8, bevel=0.007)
    torus('ShieldBronzeRim', 'Shield_L', m['trim'], 0.146, 0.011, location=c, rotation=face_rot, segments=8, rings=4)
    part('ShieldRune', 'cylinder', 'Shield_L', m['glow'], location=along(SHIELD_YAW, 0.018, c), rotation=face_rot, scale=(0.044, 0.044, 0.014), segments=6)

    # --- Heavy Chiseled Stone Broadsword (Weapon_R).
    hx, hy, hz = HAND_R

    def tip(bm):
        for v in bm.verts:
            if v.co.y > 0:
                v.co.z *= 0.12
                v.co.x *= 0.4

    part('Hilt', 'cylinder', 'Weapon_R', m['dark'], location=(hx, hy + 0.012, hz), rotation=(-90, 0, 0), scale=(0.016, 0.016, 0.088), segments=8)
    part('Guard', 'box', 'Weapon_R', m['trim'], location=(hx, hy + 0.06, hz), scale=(0.028, 0.026, 0.12), bevel=0.006)
    part('Blade', 'box', 'Weapon_R', m['steel'], location=(hx, hy + 0.215, hz), scale=(0.016, 0.29, 0.05), bevel=0.004, bm_edit=tip)
    part('BladeRune', 'box', 'Weapon_R', m['glow'], location=(hx, hy + 0.17, hz), scale=(0.019, 0.15, 0.01))


def build():
    cc.reset_scene()
    m = monumental_materials()
    bones = cc.humanoid_bones(PROPORTIONS)
    cc.add_anchor(bones, 'Weapon_R', 'Hand_R', HAND_R, (HAND_R[0], HAND_R[1] + 0.1, HAND_R[2]))
    cc.add_anchor(bones, 'Shield_L', 'Forearm_L', (-0.214, 0.01, 0.40), SHIELD_C)
    rig = cc.build_armature(NAME, bones)
    model(m)
    body = cc.bind_parts(NAME, rig)
    from pawn_anim import clips
    all_clips = clips()
    cc.author_clips(rig, all_clips)
    return export_monumental('pawn', NAME, rig, body, all_clips)
