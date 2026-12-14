"""Jinete Espectral — Infernal Flaming Skeletons Knight (CC-212)."""
from __future__ import annotations

import cc_rig as cc
from cc_rig import part
from _common import export_infernal, infernal_materials, medieval_module, rod, skull_head, torus, volcanic_base

_ref = medieval_module('knight')
BARREL, BASE_TOP, FETLOCK, HAND_L, HAND_R, LANCE_BUTT, LANCE_TIP, LEGS, NECK, SEAT, TAIL, knight_bones, lerp = (
    _ref.BARREL, _ref.BASE_TOP, _ref.FETLOCK, _ref.HAND_L, _ref.HAND_R, _ref.LANCE_BUTT, _ref.LANCE_TIP, _ref.LEGS, _ref.NECK, _ref.SEAT, _ref.TAIL, _ref.knight_bones, _ref.lerp
)
NAME = 'InfernalKnight'


def model(m):
    volcanic_base(m)

    # --- Skeletal Warhorse with exposed bone ribs and blazing hellfire chest core!
    bx, by, bz = BARREL
    part('HorseSpine', 'cylinder', 'Horse', m['armor'], location=(0, by, bz + 0.045), rotation=(90, 0, 0), scale=(0.042, 0.042, 0.44), segments=8)
    part('HorseFireCore', 'sphere', 'Horse', m['glow'], location=(0, by + 0.03, bz), scale=(0.095, 0.16, 0.092), segments=10, rings=6)
    for i, dy in enumerate((-0.12, -0.04, 0.04, 0.12)):
        torus(f'HorseRib_{i}', 'Horse', m['armor'], 0.118, 0.014, location=(0, by + dy, bz), rotation=(90, 0, 0), segments=14, rings=4)
    part('TatterBarding', 'box', 'Horse', m['cloth'], location=(0, by, bz + 0.065), scale=(0.245, 0.28, 0.095), bevel=0.018)
    part('Saddle', 'box', 'Horse', m['dark'], location=(0, -0.035, 0.495), scale=(0.13, 0.16, 0.034), bevel=0.01)

    for k, (top, joint, hoof) in LEGS.items():
        rod(f'UpperBone_{k}', f'Leg_{k}', m['armor'], top, joint, 0.03, 0.022, segments=6)
        part(f'Joint_{k}', 'sphere', f'Shin_{k}', m['dark'], location=joint, scale=(0.03, 0.03, 0.03), segments=6, rings=4)
        rod(f'LowerBone_{k}', f'Shin_{k}', m['armor'], joint, hoof, 0.022, 0.019, segments=6)
        part(f'Hoof_{k}', 'cone', f'Hoof_{k}', m['glow'], location=(hoof[0], hoof[1] + 0.004, BASE_TOP + 0.017), scale=(0.036, 0.04, 0.034), radius_top=0.72, segments=8)

    # --- Bone Neck + Equine Skull with Blazing Eyes & Flame Mane!
    n0, n1 = NECK
    rod('NeckBone', 'HorseNeck', m['armor'], n0, n1, 0.062, 0.048, segments=8)
    for i in range(5):
        p = lerp(n0, n1, 0.1 + i * 0.2)
        part(f'FlameMane_{i}', 'cone', 'HorseNeck', m['glow'], location=(0, p[1] - 0.055, p[2] + 0.05), rotation=(28, 0, 0),
             scale=(0.032, 0.042, 0.078), radius_top=0.0, segments=5)
    part('EquineSkull', 'box', 'HorseHead', m['armor'], location=(0.0, 0.325, 0.625), scale=(0.115, 0.145, 0.12), bevel=0.028)
    part('EquineSnout', 'box', 'HorseHead', m['armor'], location=(0.0, 0.42, 0.558), rotation=(-32, 0, 0), scale=(0.088, 0.15, 0.076), bevel=0.02)
    for side, s in (('L', -1), ('R', 1)):
        part(f'HorseEye_{side}', 'sphere', 'HorseHead', m['glow'], location=(s * 0.056, 0.36, 0.64), scale=(0.016, 0.018, 0.018), segments=6, rings=4)
        part(f'HorseHorn_{side}', 'cone', 'HorseHead', m['dark'], location=(s * 0.042, 0.285, 0.715), rotation=(-15, s * 16, 0), scale=(0.018, 0.018, 0.075), radius_top=0.0, segments=5)
    part('TailFlame', 'cone', 'Tail', m['glow'], location=(0, TAIL[1][1] + 0.03, TAIL[1][2] + 0.05), rotation=(28, 0, 0), scale=(0.042, 0.042, 0.11), radius_top=0.0, segments=6)

    # --- Skeletal Rider with Flaming Skull.
    seat_y = -0.03
    part('RiderPelvis', 'box', 'Hips', m['armor'], location=(0, seat_y, SEAT + 0.035), scale=(0.12, 0.1, 0.065), bevel=0.014)
    part('RiderSpine', 'cylinder', 'Spine', m['armor'], location=(0, seat_y, SEAT + 0.115), scale=(0.028, 0.028, 0.08), segments=6)
    part('RiderChest', 'box', 'Chest', m['dark'], location=(0, seat_y, SEAT + 0.195), scale=(0.155, 0.13, 0.11), bevel=0.02)
    part('RiderCore', 'sphere', 'Chest', m['glow'], location=(0, seat_y + 0.06, SEAT + 0.20), scale=(0.036, 0.02, 0.036), segments=8, rings=4)
    part('RiderNeck', 'cylinder', 'Neck', m['armor'], location=(0, seat_y, SEAT + 0.255), scale=(0.022, 0.022, 0.04), segments=6)
    skull_head(m, SEAT + 0.34, 0.76, bone='Head', flames=True, horns=True)
    for side, s in (('L', -1), ('R', 1)):
        part(f'RiderThigh_{side}', 'cylinder', 'Hips', m['armor'], location=(s * 0.095, seat_y + 0.02, SEAT - 0.045), rotation=(25, 0, s * 15), scale=(0.022, 0.022, 0.12), segments=6)
        part(f'RiderPauldron_{side}', 'sphere', f'UpperArm_{side}', m['dark'], location=(s * 0.122, seat_y, 0.708), scale=(0.056, 0.06, 0.046), hemisphere=True, segments=10, rings=5)
        part(f'RiderUpperArm_{side}', 'cylinder', f'UpperArm_{side}', m['armor'], location=(s * 0.132, seat_y + 0.005, 0.655), scale=(0.019, 0.019, 0.09), segments=6)
        part(f'RiderForearm_{side}', 'cylinder', f'Forearm_{side}', m['armor'], location=(s * 0.155, 0.0, 0.56), scale=(0.02, 0.02, 0.092), segments=6)
        part(f'RiderHand_{side}', 'box', f'Hand_{side}', m['dark'], location=(s * 0.165, 0.0, 0.49), scale=(0.04, 0.044, 0.04), bevel=0.008)

    # --- Blazing Bone-Lance (Lance_R) & Skull Shield (Shield_L).
    gx, gy, gz = HAND_R
    part('LanceShaft', 'cone', 'Lance_R', m['dark'], location=(gx, gy, gz + 0.21), scale=(0.026, 0.026, 0.58), radius_top=0.4, segments=8)
    part('LanceGuard', 'cone', 'Lance_R', m['trim'], location=(gx, gy, gz + 0.08), scale=(0.058, 0.058, 0.07), radius_top=0.4, segments=8)
    part('LanceFireTip', 'cone', 'Lance_R', m['glow'], location=(gx, gy, gz + LANCE_TIP - 0.08), scale=(0.024, 0.024, 0.24), radius_top=0.0, segments=6)
    sx, sy, sz = (-0.215, 0.0, 0.55)
    part('ShieldIron', 'box', 'Shield_L', m['dark'], location=(sx, sy, sz), scale=(0.016, 0.13, 0.16), bevel=0.006)
    part('ShieldFlame', 'box', 'Shield_L', m['glow'], location=(sx - 0.008, sy, sz), scale=(0.008, 0.085, 0.11), bevel=0.004)


def build():
    cc.reset_scene()
    m = infernal_materials()
    rig = cc.build_armature(NAME, knight_bones())
    model(m)
    body = cc.bind_parts(NAME, rig)
    from knight_anim import clips
    all_clips = clips()
    cc.author_clips(rig, all_clips)
    bad = cc.clearance(rig, body, all_clips, floor=BASE_TOP - 0.001, exempt=('Root', 'Lance_R', 'Shield_L'))
    if bad:
        raise RuntimeError(f'infernal knight parts sink into base: {bad}')
    return export_infernal('knight', NAME, rig, body, all_clips)
