"""Rey Ceniza — Infernal Flaming Skeletons King (CC-212)."""
from __future__ import annotations

import math

import cc_rig as cc
from cc_rig import part
from _common import export_infernal, infernal_materials, medieval_module, ribcage, skull_head, torus, volcanic_base

_ref = medieval_module('king')
CAPE_TOP, CROWN_Z, HAND_R, PROPORTIONS, ring_points = _ref.CAPE_TOP, _ref.CROWN_Z, _ref.HAND_R, _ref.PROPORTIONS, _ref.ring_points
NAME = 'InfernalKing'


def model(m):
    volcanic_base(m, royal=True)

    for side, s in (('L', -1), ('R', 1)):
        x = s * 0.075
        part(f'Boot_{side}', 'box', f'Foot_{side}', m['dark'], location=(x, 0.028, 0.104), scale=(0.07, 0.138, 0.048), bevel=0.014)
        part(f'Shin_{side}', 'cylinder', f'Shin_{side}', m['armor'], location=(x, 0, 0.16), scale=(0.028, 0.028, 0.1), segments=8)
        part(f'Thigh_{side}', 'cylinder', f'Thigh_{side}', m['armor'], location=(x * 0.95, 0, 0.26), scale=(0.032, 0.032, 0.12), segments=8)

        tilt = -s * 22
        part(f'Pauldron_{side}', 'sphere', f'UpperArm_{side}', m['dark'], location=(s * 0.194, 0, 0.602), rotation=(0, tilt, 0),
             scale=(0.09, 0.095, 0.072), hemisphere=True, solidify=0.012, segments=12, rings=6)
        part(f'HornPauldron_{side}', 'cone', f'UpperArm_{side}', m['glow'], location=(s * 0.23, 0, 0.675), rotation=(0, -s * 28, 0),
             scale=(0.024, 0.024, 0.088), radius_top=0.0, segments=5)
        part(f'Humerus_{side}', 'cylinder', f'UpperArm_{side}', m['armor'], location=(s * 0.208, 0, 0.53), rotation=(0, s * 17, 0), scale=(0.026, 0.026, 0.11), segments=8)
        part(f'Vambrace_{side}', 'box', f'Forearm_{side}', m['dark'], location=(s * 0.23, 0.01, 0.432), rotation=(0, s * 5, 0), scale=(0.06, 0.064, 0.102), bevel=0.012)
        part(f'Gauntlet_{side}', 'box', f'Hand_{side}', m['dark'], location=(s * 0.235, 0.025, 0.355), scale=(0.06, 0.066, 0.058), bevel=0.012)

    part('WarSkirt', 'cone', 'Hips', m['cloth'], location=(0, 0, 0.305), scale=(0.192, 0.182, 0.245), radius_top=0.72, segments=12)
    part('Belt', 'cylinder', 'Hips', m['dark'], location=(0, 0.005, 0.42), scale=(0.15, 0.142, 0.038), segments=14)
    part('BeltSkull', 'sphere', 'Hips', m['glow'], location=(0, 0.148, 0.42), scale=(0.032, 0.018, 0.034), segments=8, rings=5)

    ribcage(m, 0.47, 0.555, 1.15)
    torus('CollarSpike', 'Chest', m['dark'], 0.118, 0.028, location=(0, 0, 0.638), squash_y=0.92, segments=12, rings=4)
    part('NeckBone', 'cylinder', 'Neck', m['armor'], location=(0, 0, 0.675), scale=(0.03, 0.03, 0.06), segments=8)

    back_only = cc.cut(lambda co: co.y < 0.2)
    part('Cape', 'cone', 'Cape', m['cloth'], location=(0, -0.02, 0.405), scale=(0.255, 0.23, 0.44), radius_top=0.52,
         segments=14, solidify=0.012, sharp=60, bm_edit=back_only)
    torus('CapeEmberHem', 'Cape', m['glow'], 0.256, 0.008, location=(0, -0.02, 0.186), squash_y=0.9, segments=14, rings=4,
          bm_edit=cc.cut(lambda co: co.y < 0.2))

    skull_head(m, 0.785, 1.06, flames=False, horns=True)

    # --- Jagged Iron Crown of Flames (Crown socket).
    torus('CrownIron', 'Crown', m['dark'], 0.128, 0.018, location=(0, 0, CROWN_Z + 0.02), squash_y=0.96, segments=12, rings=4)
    for i, a, (x, y, _) in ring_points(5, 0.128, 0.0):
        tilt = 15.0
        part(f'CrownSpike_{i}', 'cone', 'Crown', m['trim'], location=(x * 1.04, y, CROWN_Z + 0.115),
             rotation=(-tilt * math.cos(a), tilt * math.sin(a), 0), scale=(0.03, 0.02, 0.11), radius_top=0.0, segments=4)
        part(f'CrownFlame_{i}', 'cone', 'Crown', m['glow'], location=(x * 1.15, y * 1.1, CROWN_Z + 0.175),
             rotation=(-tilt * math.cos(a), tilt * math.sin(a), 0), scale=(0.026, 0.022, 0.075), radius_top=0.0, segments=5)
    part('CrownCore', 'cone', 'Crown', m['glow'], location=(0, 0, CROWN_Z + 0.11), scale=(0.075, 0.075, 0.12), radius_top=0.0, segments=6)

    # --- Hellfire Greatsword (Weapon_R).
    hx, hy, hz = HAND_R

    def tip(bm):
        for v in bm.verts:
            if v.co.y > 0:
                v.co.z *= 0.12
                v.co.x *= 0.5

    part('Grip', 'cylinder', 'Weapon_R', m['dark'], location=(hx, hy + 0.012, hz), rotation=(-90, 0, 0), scale=(0.016, 0.016, 0.088), segments=8)
    part('Guard', 'box', 'Weapon_R', m['trim'], location=(hx, hy + 0.06, hz), scale=(0.028, 0.026, 0.16), bevel=0.008)
    part('BladeIron', 'box', 'Weapon_R', m['steel'], location=(hx, hy + 0.22, hz), scale=(0.014, 0.28, 0.032), bevel=0.003)
    part('BladeFlame', 'box', 'Weapon_R', m['glow'], location=(hx, hy + 0.255, hz), scale=(0.009, 0.34, 0.058), bevel=0.002, bm_edit=tip)


def build():
    cc.reset_scene()
    m = infernal_materials()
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
        raise RuntimeError(f'infernal king parts sink into base: {bad}')
    return export_infernal('king', NAME, rig, body, all_clips)
