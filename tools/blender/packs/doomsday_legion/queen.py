"""Emperatriz del Engaño — v2 Sculpted Chibi Vinyl Legion Queen (Exact Monopoly GO! Loki, CC-227, NO glass dome)."""
from __future__ import annotations

import math

import cc_rig as cc
from cc_rig import part
from _common import collectible_plinth, curved_tube, export_legion, legion_materials, loki_chibi_head, medieval_module, torus, vinyl_boot

_ref = medieval_module('queen')
CAPE_HEM_FROM, CAPE_HEM_Z, CAPE_TOP, CROWN_Z, HAND_R, HEM_Z, PROPORTIONS = _ref.CAPE_HEM_FROM, _ref.CAPE_HEM_Z, _ref.CAPE_TOP, _ref.CROWN_Z, _ref.HAND_R, _ref.HEM_Z, _ref.PROPORTIONS
away_from_front, v_slit = _ref.away_from_front, _ref.v_slit
NAME = 'LegionQueen'


def model(m):
    collectible_plinth(m, royal=True)

    for side, s in (('L', -1), ('R', 1)):
        x = s * 0.065
        vinyl_boot(f'Boot_{side}', f'Foot_{side}', m['dark'], (x, 0.020, 0.102), sx=0.040, sy=0.064, sz=0.036)
        part(f'Shin_{side}', 'cylinder', f'Shin_{side}', m['dark'], location=(x, 0.004, 0.168), scale=(0.030, 0.032, 0.094), segments=12)
        part(f'Thigh_{side}', 'cylinder', f'Thigh_{side}', m['dark'], location=(x * 0.97, 0, 0.27), scale=(0.038, 0.040, 0.112), segments=12)

        part(f'Pauldron_{side}', 'sphere', f'UpperArm_{side}', m['cloth'], location=(s * 0.172, 0, 0.635), scale=(0.058, 0.062, 0.052), segments=12, rings=6)
        part(f'UpperArm_{side}', 'cylinder', f'UpperArm_{side}', m['cloth'], location=(s * 0.186, 0, 0.552), rotation=(0, s * 16, 0), scale=(0.032, 0.032, 0.10), segments=12)
        part(f'Forearm_{side}', 'cylinder', f'Forearm_{side}', m['cloth'], location=(s * 0.21, 0.01, 0.437), rotation=(0, s * 5, 0), scale=(0.032, 0.032, 0.10), segments=12)
        torus(f'GoldCuff_{side}', f'Forearm_{side}', m['trim'], 0.035, 0.007, location=(s * 0.213, 0.016, 0.392), rotation=(0, s * 5, 0), segments=12, rings=4)
        part(f'Hand_{side}', 'sphere', f'Hand_{side}', m['skin'], location=(s * 0.215, 0.025, 0.358), scale=(0.038, 0.040, 0.038), segments=12, rings=8)

    open_front = v_slit(44, 18)
    skirt_h = 0.445 - HEM_Z
    part('LokiCoat', 'cone', 'Hips', m['cloth'], location=(0, -0.004, (0.445 + HEM_Z) / 2), scale=(0.208, 0.198, skirt_h), radius_top=0.102 / 0.208,
         segments=20, solidify=0.012, sharp=60, bm_edit=open_front)
    torus('CoatGoldHem', 'Hips', m['trim'], 0.208, 0.008, location=(0, -0.004, HEM_Z), squash_y=0.95, segments=20, rings=4, bm_edit=cc.cut(away_from_front(36)))
    torus('GoldBelt', 'Spine', m['trim'], 0.114, 0.014, location=(0, 0.004, 0.468), squash_y=0.90, segments=18, rings=5)
    part('Waist', 'cylinder', 'Spine', m['armor'], location=(0, 0, 0.505), scale=(0.106, 0.096, 0.106), segments=14)
    part('TunicChest', 'sphere', 'Chest', m['cloth'], location=(0, 0.006, 0.595), scale=(0.130, 0.106, 0.104), segments=18, rings=10)
    curved_tube('GoldChestV', 'Chest', m['trim'], [(-0.072, 0.088, 0.655), (0.0, 0.112, 0.556), (0.072, 0.088, 0.655)], [0.009, 0.012, 0.009], res_u=6, bevel_res=2)
    part('ChestGem', 'sphere', 'Chest', m['glow'], location=(0, 0.116, 0.605), scale=(0.022, 0.014, 0.026), segments=10, rings=6)
    part('Neck', 'cylinder', 'Neck', m['skin'], location=(0, 0, 0.69), scale=(0.046, 0.046, 0.055), segments=12)

    def cape_shape(bm):
        cc.cut(lambda co: co.y < 0.15)(bm)
        for v in bm.verts:
            if v.co.z < 0:
                a = abs(math.atan2(v.co.x, v.co.y))
                b = math.radians(CAPE_HEM_FROM) + (a - math.pi / 2) * (math.pi - math.radians(CAPE_HEM_FROM)) / (math.pi / 2)
                r = math.hypot(v.co.x, v.co.y)
                v.co.x, v.co.y = math.copysign(math.sin(b) * r, v.co.x), math.cos(b) * r

    cape_h = CAPE_TOP[2] - CAPE_HEM_Z
    part('Cape', 'cone', 'Cape', m['cloth'], location=(0, -0.02, CAPE_HEM_Z + cape_h / 2), scale=(0.244, 0.224, cape_h),
         radius_top=0.11 / 0.244, segments=20, solidify=0.012, sharp=60, bm_edit=cape_shape)

    # v2 Exact Monopoly GO! Loki chibi face, confident smirk & sculpted dark swept locks!
    loki_chibi_head(m, 0.818, 1.05)

    # Iconic Sweeping Curved NURBS Golden Tiara & Twin Curved Loki Horns (Crown socket — NO crystal dome!)
    curved_tube('LokiTiara', 'Crown', m['trim'], [
        (-0.118, 0.042, CROWN_Z + 0.005), (-0.064, 0.112, CROWN_Z + 0.016), (0.0, 0.132, CROWN_Z + 0.036),
        (0.064, 0.112, CROWN_Z + 0.016), (0.118, 0.042, CROWN_Z + 0.005),
    ], [0.010, 0.015, 0.019, 0.015, 0.010], res_u=7, bevel_res=2)
    for side, sg in (('L', -1), ('R', 1)):
        curved_tube(f'LokiHorn_{side}', 'Crown', m['trim'], [
            (sg * 0.056, 0.102, CROWN_Z + 0.018),
            (sg * 0.108, 0.108, CROWN_Z + 0.092),
            (sg * 0.130, 0.072, CROWN_Z + 0.195),
            (sg * 0.095, 0.028, CROWN_Z + 0.272),
            (sg * 0.044, -0.004, CROWN_Z + 0.296),
        ], [0.022, 0.019, 0.016, 0.010, 0.003], res_u=6, bevel_res=1)

    # Golden Multiverse Scepter with Blazing Emerald Gem (Weapon_R)
    hx, hy, hz = HAND_R
    part('ScepterShaft', 'cylinder', 'Weapon_R', m['trim'], location=(hx, hy + 0.16, hz), rotation=(-90, 0, 0), scale=(0.016, 0.016, 0.36), segments=12)
    part('ScepterProng', 'sphere', 'Weapon_R', m['trim'], location=(hx, hy + 0.34, hz), scale=(0.020, 0.052, 0.048), segments=12, rings=6)
    part('ScepterGem', 'sphere', 'Weapon_R', m['glow'], location=(hx, hy + 0.39, hz), scale=(0.034, 0.050, 0.034), segments=12, rings=6)


def build():
    cc.reset_scene()
    m = legion_materials()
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
        raise RuntimeError(f'legion queen parts sink into base: {bad}')
    return export_legion('queen', NAME, rig, body, all_clips)
