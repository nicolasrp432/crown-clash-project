"""Emperatriz de Alabastro — Monumental Stone Chess Queen (CC-212)."""
from __future__ import annotations

import math

import cc_rig as cc
from cc_rig import part
from _common import export_monumental, medieval_module, monumental_materials, statue_helm, stone_plinth, torus

_ref = medieval_module('queen')
CAPE_HEM_FROM, CAPE_HEM_Z, CAPE_TOP, CROWN_Z, HAND_R, HEM_Z, PROPORTIONS = _ref.CAPE_HEM_FROM, _ref.CAPE_HEM_Z, _ref.CAPE_TOP, _ref.CROWN_Z, _ref.HAND_R, _ref.HEM_Z, _ref.PROPORTIONS
away_from_front, ring_points, v_slit = _ref.away_from_front, _ref.ring_points, _ref.v_slit
NAME = 'MonumentalQueen'


def model(m):
    stone_plinth(m, royal=True)

    for side, s in (('L', -1), ('R', 1)):
        x = s * 0.065
        part(f'Foot_{side}', 'box', f'Foot_{side}', m['dark'], location=(x, 0.028, 0.1), scale=(0.056, 0.122, 0.038), bevel=0.01)
        part(f'Shin_{side}', 'cylinder', f'Shin_{side}', m['armor'], location=(x, 0.004, 0.168), scale=(0.032, 0.034, 0.095), segments=8)
        part(f'Thigh_{side}', 'cylinder', f'Thigh_{side}', m['cloth'], location=(x * 0.97, 0, 0.27), scale=(0.044, 0.046, 0.12), segments=8)

        part(f'Pauldron_{side}', 'cone', f'UpperArm_{side}', m['armor'], location=(s * 0.175, 0, 0.635), rotation=(0, -s * 38, 0),
             scale=(0.068, 0.074, 0.088), radius_top=0.2, segments=8)
        part(f'UpperArm_{side}', 'cylinder', f'UpperArm_{side}', m['cloth'], location=(s * 0.186, 0, 0.552), rotation=(0, s * 16, 0), scale=(0.034, 0.034, 0.105), segments=8)
        part(f'Forearm_{side}', 'cylinder', f'Forearm_{side}', m['armor'], location=(s * 0.21, 0.01, 0.437), rotation=(0, s * 5, 0), scale=(0.036, 0.036, 0.105), segments=8)
        part(f'Hand_{side}', 'box', f'Hand_{side}', m['dark'], location=(s * 0.215, 0.025, 0.358), scale=(0.046, 0.052, 0.046), bevel=0.008)

    open_front = v_slit(44, 18)
    skirt_h = 0.445 - HEM_Z
    part('MarbleGown', 'cone', 'Hips', m['cloth'], location=(0, -0.004, (0.445 + HEM_Z) / 2), scale=(0.208, 0.198, skirt_h), radius_top=0.102 / 0.208,
         segments=12, solidify=0.012, sharp=60, bm_edit=open_front)
    torus('GownTrim', 'Hips', m['trim'], 0.208, 0.008, location=(0, -0.004, HEM_Z), squash_y=0.95, segments=12, rings=4, bm_edit=cc.cut(away_from_front(36)))

    part('Waist', 'cylinder', 'Spine', m['armor'], location=(0, 0, 0.50), scale=(0.115, 0.105, 0.115), segments=10)
    part('Corset', 'box', 'Chest', m['armor'], location=(0, 0.006, 0.595), scale=(0.23, 0.175, 0.145), bevel=0.026)
    part('ChestRune', 'box', 'Chest', m['glow'], location=(0, 0.095, 0.598), scale=(0.026, 0.012, 0.088))
    part('Neck', 'cylinder', 'Neck', m['armor'], location=(0, 0, 0.69), scale=(0.056, 0.056, 0.062), segments=8)

    # Tall regal gothic stone fan-collar behind the shoulders.
    part('HighCollar', 'cone', 'Chest', m['trim'], location=(0, -0.055, 0.745), rotation=(18, 0, 0),
         scale=(0.17, 0.055, 0.19), radius_top=1.25, segments=8, solidify=0.01)

    def cape_shape(bm):
        cc.cut(lambda co: co.y < 0.15)(bm)
        for v in bm.verts:
            if v.co.z < 0:
                a = abs(math.atan2(v.co.x, v.co.y))
                b = math.radians(CAPE_HEM_FROM) + (a - math.pi / 2) * (math.pi - math.radians(CAPE_HEM_FROM)) / (math.pi / 2)
                r = math.hypot(v.co.x, v.co.y)
                v.co.x, v.co.y = math.copysign(math.sin(b) * r, v.co.x), math.cos(b) * r

    cape_h = CAPE_TOP[2] - CAPE_HEM_Z
    part('Cape', 'cone', 'Cape', m['cloth'], location=(0, -0.02, CAPE_HEM_Z + cape_h / 2), scale=(0.242, 0.222, cape_h),
         radius_top=0.11 / 0.242, segments=10, solidify=0.012, sharp=60, bm_edit=cape_shape)

    statue_helm(m, 0.815, 0.90, beard=False)

    # --- Tiered Gothic Spire Coronet (Crown socket).
    torus('CrownRing', 'Crown', m['trim'], 0.098, 0.014, location=(0, 0, CROWN_Z + 0.014), squash_y=0.95, segments=10, rings=4)
    for i, a, (x, y, _) in ring_points(6, 0.096, 0.0):
        tall = 0.155 if i % 2 == 0 else 0.10
        part(f'Spire_{i}', 'cone', 'Crown', m['armor'], location=(x * 1.02, y, CROWN_Z + tall * 0.52),
             rotation=(-8 * math.cos(a), 8 * math.sin(a), 0), scale=(0.022, 0.018, tall), radius_top=0.08, segments=5)
    part('CrownGem', 'sphere', 'Crown', m['glow'], location=(0, 0, CROWN_Z + 0.11), scale=(0.036, 0.036, 0.044), segments=8, rings=4)

    # --- Tall Sculpted Runed Greatsword (Weapon_R).
    hx, hy, hz = HAND_R

    def tip(bm):
        for v in bm.verts:
            if v.co.y > 0:
                v.co.z *= 0.12
                v.co.x *= 0.4

    part('Grip', 'cylinder', 'Weapon_R', m['dark'], location=(hx, hy + 0.01, hz), rotation=(-90, 0, 0), scale=(0.015, 0.015, 0.085), segments=8)
    part('Guard', 'box', 'Weapon_R', m['trim'], location=(hx, hy + 0.055, hz), scale=(0.026, 0.022, 0.145), bevel=0.006)
    part('Blade', 'box', 'Weapon_R', m['steel'], location=(hx, hy + 0.26, hz), scale=(0.014, 0.40, 0.038), bevel=0.003, bm_edit=tip)
    part('BladeRune', 'box', 'Weapon_R', m['glow'], location=(hx, hy + 0.21, hz), scale=(0.017, 0.22, 0.009))


def build():
    cc.reset_scene()
    m = monumental_materials()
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
        raise RuntimeError(f'monumental queen parts sink into base: {bad}')
    return export_monumental('queen', NAME, rig, body, all_clips)
