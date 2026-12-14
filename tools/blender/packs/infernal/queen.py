"""Reina Fénix — Infernal Flaming Skeletons Queen (CC-212)."""
from __future__ import annotations

import math

import cc_rig as cc
from cc_rig import part
from _common import export_infernal, infernal_materials, medieval_module, ribcage, skull_head, torus, volcanic_base

_ref = medieval_module('queen')
CAPE_HEM_FROM, CAPE_HEM_Z, CAPE_TOP, CROWN_Z, HAND_R, HEM_Z, PROPORTIONS = _ref.CAPE_HEM_FROM, _ref.CAPE_HEM_Z, _ref.CAPE_TOP, _ref.CROWN_Z, _ref.HAND_R, _ref.HEM_Z, _ref.PROPORTIONS
away_from_front, ring_points, v_slit = _ref.away_from_front, _ref.ring_points, _ref.v_slit
NAME = 'InfernalQueen'


def model(m):
    volcanic_base(m, royal=True)

    for side, s in (('L', -1), ('R', 1)):
        x = s * 0.065
        part(f'Foot_{side}', 'box', f'Foot_{side}', m['dark'], location=(x, 0.028, 0.1), scale=(0.054, 0.12, 0.038), bevel=0.012)
        part(f'Shin_{side}', 'cylinder', f'Shin_{side}', m['armor'], location=(x, 0.004, 0.162), scale=(0.024, 0.024, 0.1), segments=8)
        part(f'Thigh_{side}', 'cylinder', f'Thigh_{side}', m['armor'], location=(x * 0.97, 0, 0.27), scale=(0.026, 0.026, 0.12), segments=8)

        part(f'Pauldron_{side}', 'cone', f'UpperArm_{side}', m['dark'], location=(s * 0.175, 0, 0.635), rotation=(0, -s * 42, 0),
             scale=(0.058, 0.068, 0.09), radius_top=0.1, segments=6)
        part(f'Humerus_{side}', 'cylinder', f'UpperArm_{side}', m['armor'], location=(s * 0.186, 0, 0.552), rotation=(0, s * 16, 0), scale=(0.02, 0.02, 0.1), segments=8)
        part(f'Forearm_{side}', 'cylinder', f'Forearm_{side}', m['armor'], location=(s * 0.21, 0.01, 0.437), rotation=(0, s * 5, 0), scale=(0.022, 0.022, 0.1), segments=8)
        part(f'Hand_{side}', 'box', f'Hand_{side}', m['dark'], location=(s * 0.215, 0.025, 0.358), scale=(0.044, 0.05, 0.046), bevel=0.01)

    open_front = v_slit(45, 20)
    skirt_h = 0.445 - HEM_Z
    part('FlameSkirt', 'cone', 'Hips', m['cloth'], location=(0, -0.004, (0.445 + HEM_Z) / 2), scale=(0.205, 0.195, skirt_h), radius_top=0.102 / 0.205,
         segments=14, solidify=0.01, sharp=60, bm_edit=open_front)
    torus('SkirtEmberHem', 'Hips', m['glow'], 0.206, 0.007, location=(0, -0.004, HEM_Z), squash_y=0.95, segments=14, rings=4, bm_edit=cc.cut(away_from_front(36)))
    part('PelvisBone', 'box', 'Hips', m['armor'], location=(0, 0.002, 0.405), scale=(0.145, 0.11, 0.068), bevel=0.016)

    ribcage(m, 0.505, 0.585, 0.92)
    part('NeckBone', 'cylinder', 'Neck', m['armor'], location=(0, 0, 0.69), scale=(0.024, 0.024, 0.06), segments=8)

    # Flaming phoenix-bone wing-plumes behind the Queen's shoulders.
    for side, s in (('L', -1), ('R', 1)):
        part(f'WingBone_{side}', 'cone', 'Chest', m['dark'], location=(s * 0.14, -0.075, 0.775), rotation=(18, -s * 24, s * 14),
             scale=(0.06, 0.025, 0.25), radius_top=0.08, segments=5)
        part(f'WingFlame_{side}', 'cone', 'Chest', m['glow'], location=(s * 0.165, -0.078, 0.80), rotation=(18, -s * 26, s * 14),
             scale=(0.055, 0.02, 0.24), radius_top=0.0, segments=5)

    def cape_shape(bm):
        cc.cut(lambda co: co.y < 0.15)(bm)
        for v in bm.verts:
            if v.co.z < 0:
                a = abs(math.atan2(v.co.x, v.co.y))
                b = math.radians(CAPE_HEM_FROM) + (a - math.pi / 2) * (math.pi - math.radians(CAPE_HEM_FROM)) / (math.pi / 2)
                r = math.hypot(v.co.x, v.co.y)
                v.co.x, v.co.y = math.copysign(math.sin(b) * r, v.co.x), math.cos(b) * r

    cape_h = CAPE_TOP[2] - CAPE_HEM_Z
    part('Cape', 'cone', 'Cape', m['cloth'], location=(0, -0.02, CAPE_HEM_Z + cape_h / 2), scale=(0.24, 0.22, cape_h),
         radius_top=0.11 / 0.24, segments=14, solidify=0.01, sharp=60, bm_edit=cape_shape)

    skull_head(m, 0.815, 0.92, flames=False, horns=False)

    # --- Tall Crown of Soulfire (Crown socket).
    torus('CrownBase', 'Crown', m['dark'], 0.095, 0.012, location=(0, 0, CROWN_Z + 0.012), squash_y=0.95, segments=12, rings=4)
    for i, a, (x, y, _) in ring_points(5, 0.095, 0.0):
        tall = 0.16 if i == 0 else 0.115
        part(f'CrownFlame_{i}', 'cone', 'Crown', m['glow'], location=(x * 1.03, y, CROWN_Z + tall * 0.55),
             rotation=(-10 * math.cos(a), 10 * math.sin(a), 0), scale=(0.024, 0.018, tall), radius_top=0.0, segments=5)

    # --- Long Flaming Soul-Rapier (Weapon_R).
    hx, hy, hz = HAND_R

    def tip(bm):
        for v in bm.verts:
            if v.co.y > 0:
                v.co.z *= 0.12
                v.co.x *= 0.5

    part('Grip', 'cylinder', 'Weapon_R', m['dark'], location=(hx, hy + 0.01, hz), rotation=(-90, 0, 0), scale=(0.013, 0.013, 0.08), segments=8)
    part('Guard', 'box', 'Weapon_R', m['trim'], location=(hx, hy + 0.052, hz), scale=(0.022, 0.02, 0.125), bevel=0.006)
    part('BladeIron', 'box', 'Weapon_R', m['steel'], location=(hx, hy + 0.21, hz), scale=(0.01, 0.29, 0.018), bevel=0.002)
    part('BladeFire', 'box', 'Weapon_R', m['glow'], location=(hx, hy + 0.26, hz), scale=(0.008, 0.40, 0.036), bevel=0.002, bm_edit=tip)


def build():
    cc.reset_scene()
    m = infernal_materials()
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
        raise RuntimeError(f'infernal queen parts sink into base: {bad}')
    return export_infernal('queen', NAME, rig, body, all_clips)
