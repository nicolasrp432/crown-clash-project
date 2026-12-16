"""Emperatriz Escarlata — v2 Sculpted Chibi Vinyl Heroic Queen (CC-227, NO glass dome)."""
from __future__ import annotations

import math

import cc_rig as cc
from cc_rig import part
from _common import collectible_plinth, curved_tube, export_hero, hero_materials, medieval_module, sculpted_vinyl_head, torus, vinyl_boot

_ref = medieval_module('queen')
CAPE_HEM_FROM, CAPE_HEM_Z, CAPE_TOP, CROWN_Z, HAND_R, HEM_Z, PROPORTIONS = _ref.CAPE_HEM_FROM, _ref.CAPE_HEM_Z, _ref.CAPE_TOP, _ref.CROWN_Z, _ref.HAND_R, _ref.HEM_Z, _ref.PROPORTIONS
away_from_front, v_slit = _ref.away_from_front, _ref.v_slit
NAME = 'HeroQueen'


def model(m):
    collectible_plinth(m, royal=True)

    for side, s in (('L', -1), ('R', 1)):
        x = s * 0.065
        vinyl_boot(f'Boot_{side}', f'Foot_{side}', m['cloth'], (x, 0.022, 0.102), sx=0.040, sy=0.064, sz=0.036)
        part(f'Shin_{side}', 'cylinder', f'Shin_{side}', m['dark'], location=(x, 0.004, 0.168), scale=(0.030, 0.032, 0.094), segments=12)
        part(f'Thigh_{side}', 'cylinder', f'Thigh_{side}', m['dark'], location=(x * 0.97, 0, 0.27), scale=(0.038, 0.040, 0.112), segments=12)

        part(f'Pauldron_{side}', 'sphere', f'UpperArm_{side}', m['cloth'], location=(s * 0.175, 0, 0.635), scale=(0.062, 0.066, 0.056), segments=12, rings=6)
        part(f'UpperArm_{side}', 'cylinder', f'UpperArm_{side}', m['cloth'], location=(s * 0.186, 0, 0.552), rotation=(0, s * 16, 0), scale=(0.032, 0.032, 0.10), segments=12)
        part(f'Forearm_{side}', 'cylinder', f'Forearm_{side}', m['dark'], location=(s * 0.21, 0.01, 0.437), rotation=(0, s * 5, 0), scale=(0.034, 0.034, 0.10), segments=12)
        part(f'HandGlow_{side}', 'sphere', f'Hand_{side}', m['glow'], location=(s * 0.215, 0.025, 0.358), scale=(0.042, 0.044, 0.042), segments=12, rings=8)

    open_front = v_slit(44, 18)
    skirt_h = 0.445 - HEM_Z
    part('CoatSkirt', 'cone', 'Hips', m['cloth'], location=(0, -0.004, (0.445 + HEM_Z) / 2), scale=(0.208, 0.198, skirt_h), radius_top=0.102 / 0.208,
         segments=20, solidify=0.012, sharp=60, bm_edit=open_front)
    torus('CoatHem', 'Hips', m['trim'], 0.208, 0.008, location=(0, -0.004, HEM_Z), squash_y=0.95, segments=20, rings=5, bm_edit=cc.cut(away_from_front(36)))
    part('Waist', 'cylinder', 'Spine', m['armor'], location=(0, 0, 0.50), scale=(0.108, 0.098, 0.108), segments=14)
    part('Corset', 'sphere', 'Chest', m['cloth'], location=(0, 0.006, 0.595), scale=(0.132, 0.108, 0.104), segments=18, rings=10)
    curved_tube('GoldVCollar', 'Chest', m['trim'], [(-0.072, 0.088, 0.655), (0.0, 0.114, 0.562), (0.072, 0.088, 0.655)], [0.009, 0.012, 0.009], res_u=6, bevel_res=2)
    part('ChestGem', 'sphere', 'Chest', m['glow'], location=(0, 0.114, 0.605), scale=(0.024, 0.015, 0.030), segments=10, rings=6)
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
    part('Cape', 'cone', 'Cape', m['cloth'], location=(0, -0.02, CAPE_HEM_Z + cape_h / 2), scale=(0.242, 0.222, cape_h),
         radius_top=0.11 / 0.242, segments=20, solidify=0.012, sharp=60, bm_edit=cape_shape)

    # v2 Sculpted Monopoly GO! chibi face + swept chestnut hair locks
    sculpted_vinyl_head(m, 0.82, 1.05, helmet='hair', smile='smirk', hair_mat=m['hair'])

    # Sculpted Curved Scarlet Crescent Tiara (Crown socket)
    curved_tube('TiaraBand', 'Crown', m['cloth'], [
        (-0.115, 0.045, CROWN_Z + 0.005), (-0.062, 0.112, CROWN_Z + 0.016), (0.0, 0.132, CROWN_Z + 0.038),
        (0.062, 0.112, CROWN_Z + 0.016), (0.115, 0.045, CROWN_Z + 0.005),
    ], [0.011, 0.015, 0.019, 0.015, 0.011], res_u=7, bevel_res=2)
    for side, sg in (('L', -1), ('R', 1)):
        curved_tube(f'TiaraWing_{side}', 'Crown', m['cloth'], [
            (sg * 0.056, 0.105, CROWN_Z + 0.015),
            (sg * 0.088, 0.095, CROWN_Z + 0.085),
            (sg * 0.072, 0.065, CROWN_Z + 0.165),
        ], [0.017, 0.014, 0.004], res_u=6, bevel_res=2)
    part('TiaraGlow', 'sphere', 'Crown', m['glow'], location=(0, 0.138, CROWN_Z + 0.036), scale=(0.020, 0.014, 0.026), segments=10, rings=6)

    # Radiant Energy Chaos Blade (Weapon_R)
    hx, hy, hz = HAND_R

    def tip(bm):
        for v in bm.verts:
            if v.co.y > 0:
                v.co.z *= 0.12
                v.co.x *= 0.45

    part('Grip', 'cylinder', 'Weapon_R', m['trim'], location=(hx, hy + 0.01, hz), rotation=(-90, 0, 0), scale=(0.015, 0.015, 0.085), segments=10)
    part('Guard', 'sphere', 'Weapon_R', m['trim'], location=(hx, hy + 0.056, hz), scale=(0.036, 0.028, 0.062), segments=12, rings=6)
    part('ChaosBlade', 'box', 'Weapon_R', m['glow'], location=(hx, hy + 0.25, hz), scale=(0.014, 0.38, 0.044), bevel=0.005, bm_edit=tip)


def build():
    cc.reset_scene()
    m = hero_materials()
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
        raise RuntimeError(f'hero queen parts sink into base: {bad}')
    return export_hero('queen', NAME, rig, body, all_clips)
