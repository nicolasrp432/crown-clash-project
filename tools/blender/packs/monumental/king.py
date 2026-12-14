"""Monarca de Mármol — Monumental Stone Chess King (CC-212)."""
from __future__ import annotations

import math

import cc_rig as cc
from cc_rig import part
from _common import export_monumental, medieval_module, monumental_materials, statue_helm, stone_plinth, torus

_ref = medieval_module('king')
CAPE_TOP, CROWN_Z, HAND_R, PROPORTIONS, ring_points = _ref.CAPE_TOP, _ref.CROWN_Z, _ref.HAND_R, _ref.PROPORTIONS, _ref.ring_points
NAME = 'MonumentalKing'


def model(m):
    stone_plinth(m, royal=True)

    for side, s in (('L', -1), ('R', 1)):
        x = s * 0.075
        part(f'Boot_{side}', 'box', f'Foot_{side}', m['dark'], location=(x, 0.028, 0.104), scale=(0.074, 0.142, 0.048), bevel=0.012)
        part(f'Shin_{side}', 'cylinder', f'Shin_{side}', m['armor'], location=(x, 0, 0.168), scale=(0.036, 0.038, 0.095), segments=8)
        part(f'Thigh_{side}', 'cylinder', f'Thigh_{side}', m['cloth'], location=(x * 0.95, 0, 0.26), scale=(0.058, 0.06, 0.12), segments=8)

        tilt = -s * 20
        part(f'Pauldron_{side}', 'box', f'UpperArm_{side}', m['armor'], location=(s * 0.194, 0, 0.602), rotation=(0, tilt, 0),
             scale=(0.115, 0.125, 0.088), bevel=0.018)
        part(f'PauldronTrim_{side}', 'box', f'UpperArm_{side}', m['trim'], location=(s * 0.194, 0, 0.648), rotation=(0, tilt, 0),
             scale=(0.102, 0.112, 0.018))
        part(f'UpperArm_{side}', 'cylinder', f'UpperArm_{side}', m['cloth'], location=(s * 0.208, 0, 0.53), rotation=(0, s * 17, 0), scale=(0.044, 0.044, 0.115), segments=8)
        part(f'Vambrace_{side}', 'cylinder', f'Forearm_{side}', m['armor'], location=(s * 0.23, 0.01, 0.432), rotation=(0, s * 5, 0), scale=(0.052, 0.054, 0.108), segments=8)
        part(f'Gauntlet_{side}', 'box', f'Hand_{side}', m['dark'], location=(s * 0.235, 0.025, 0.355), scale=(0.062, 0.068, 0.058), bevel=0.01)

    part('StoneRobe', 'cone', 'Hips', m['cloth'], location=(0, 0, 0.305), scale=(0.202, 0.19, 0.245), radius_top=0.72, segments=10)
    part('Belt', 'cylinder', 'Hips', m['trim'], location=(0, 0.005, 0.422), scale=(0.156, 0.148, 0.036), segments=10)
    part('BeltRune', 'box', 'Hips', m['glow'], location=(0, 0.15, 0.422), scale=(0.042, 0.016, 0.036))

    part('TorsoLow', 'cone', 'Spine', m['armor'], location=(0, 0, 0.49), scale=(0.145, 0.132, 0.12), radius_top=1.1, segments=10)
    part('TorsoChest', 'box', 'Chest', m['armor'], location=(0, 0.008, 0.582), scale=(0.285, 0.215, 0.155), bevel=0.028)
    part('ChestCrossV', 'box', 'Chest', m['trim'], location=(0, 0.116, 0.582), scale=(0.034, 0.014, 0.125))
    part('ChestCrossH', 'box', 'Chest', m['trim'], location=(0, 0.116, 0.602), scale=(0.115, 0.014, 0.03))
    part('ChestGem', 'box', 'Chest', m['glow'], location=(0, 0.124, 0.602), scale=(0.026, 0.012, 0.026))
    part('Collar', 'cylinder', 'Neck', m['dark'], location=(0, 0, 0.672), scale=(0.088, 0.088, 0.06), segments=8)

    back_only = cc.cut(lambda co: co.y < 0.2)
    part('StoneMantle', 'cone', 'Cape', m['cloth'], location=(0, -0.02, 0.405), scale=(0.258, 0.232, 0.44), radius_top=0.52,
         segments=10, solidify=0.014, sharp=60, bm_edit=back_only)
    torus('MantleTrim', 'Cape', m['trim'], 0.258, 0.009, location=(0, -0.02, 0.186), squash_y=0.9, segments=10, rings=4,
          bm_edit=cc.cut(lambda co: co.y < 0.2))

    statue_helm(m, 0.785, 1.04, beard=True)

    # --- Monumental Gothic Stone & Bronze Crown with Cross Finial (Crown socket).
    torus('CrownRing', 'Crown', m['trim'], 0.125, 0.018, location=(0, 0, CROWN_Z + 0.018), squash_y=0.96, segments=10, rings=4)
    for i, a, (x, y, _) in ring_points(5, 0.125, 0.0):
        part(f'CrownArch_{i}', 'box', 'Crown', m['armor'], location=(x * 0.98, y, CROWN_Z + 0.085),
             rotation=(0, 0, math.degrees(a)), scale=(0.032, 0.022, 0.105), bevel=0.004)
    part('CrownCrossV', 'box', 'Crown', m['trim'], location=(0, 0, CROWN_Z + 0.165), scale=(0.026, 0.024, 0.095), bevel=0.003)
    part('CrownCrossH', 'box', 'Crown', m['trim'], location=(0, 0, CROWN_Z + 0.178), scale=(0.082, 0.024, 0.024), bevel=0.003)
    part('CrownCore', 'sphere', 'Crown', m['glow'], location=(0, 0, CROWN_Z + 0.115), scale=(0.042, 0.042, 0.042), segments=8, rings=4)

    # --- Monumental Stone Claymore (Weapon_R).
    hx, hy, hz = HAND_R

    def tip(bm):
        for v in bm.verts:
            if v.co.y > 0:
                v.co.z *= 0.12
                v.co.x *= 0.4

    part('Grip', 'cylinder', 'Weapon_R', m['dark'], location=(hx, hy + 0.012, hz), rotation=(-90, 0, 0), scale=(0.018, 0.018, 0.092), segments=8)
    part('Guard', 'box', 'Weapon_R', m['trim'], location=(hx, hy + 0.062, hz), scale=(0.032, 0.028, 0.175), bevel=0.008)
    part('Blade', 'box', 'Weapon_R', m['steel'], location=(hx, hy + 0.255, hz), scale=(0.018, 0.36, 0.056), bevel=0.004, bm_edit=tip)
    part('BladeRune', 'box', 'Weapon_R', m['glow'], location=(hx, hy + 0.20, hz), scale=(0.021, 0.19, 0.012))


def build():
    cc.reset_scene()
    m = monumental_materials()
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
        raise RuntimeError(f'monumental king parts sink into base: {bad}')
    return export_monumental('king', NAME, rig, body, all_clips)
