"""Corcel Esculpido — Monumental Stone Chess Knight (CC-212)."""
from __future__ import annotations

import cc_rig as cc
from cc_rig import part
from _common import export_monumental, medieval_module, monumental_materials, rod, statue_helm, stone_plinth

_ref = medieval_module('knight')
BARREL, BASE_TOP, FETLOCK, HAND_R, LANCE_TIP, LEGS, NECK, SEAT, TAIL, knight_bones, lerp = (
    _ref.BARREL, _ref.BASE_TOP, _ref.FETLOCK, _ref.HAND_R, _ref.LANCE_TIP, _ref.LEGS, _ref.NECK, _ref.SEAT, _ref.TAIL, _ref.knight_bones, _ref.lerp
)
NAME = 'MonumentalKnight'


def model(m):
    stone_plinth(m)

    # --- Sculpted Stone Warhorse with Gothic Caparison.
    bx, by, bz = BARREL
    part('HorseBody', 'box', 'Horse', m['armor'], location=(0, by, bz), scale=(0.24, 0.45, 0.21), bevel=0.045)
    part('Caparison', 'box', 'Horse', m['cloth'], location=(0, by - 0.01, bz - 0.02), scale=(0.258, 0.34, 0.16), bevel=0.025)
    part('CaparisonTrim', 'box', 'Horse', m['trim'], location=(0, by - 0.01, bz - 0.09), scale=(0.264, 0.345, 0.022))
    part('Saddle', 'box', 'Horse', m['dark'], location=(0, -0.035, 0.498), scale=(0.135, 0.165, 0.038), bevel=0.01)

    for k, (top, joint, hoof) in LEGS.items():
        rod(f'UpperLeg_{k}', f'Leg_{k}', m['armor'], top, joint, 0.044, 0.034, segments=8)
        part(f'Knee_{k}', 'sphere', f'Shin_{k}', m['trim'], location=joint, scale=(0.038, 0.038, 0.038), segments=8, rings=4)
        rod(f'LowerLeg_{k}', f'Shin_{k}', m['armor'], joint, hoof, 0.032, 0.028, segments=8)
        part(f'Hoof_{k}', 'cone', f'Hoof_{k}', m['dark'], location=(hoof[0], hoof[1] + 0.004, BASE_TOP + 0.018), scale=(0.038, 0.042, 0.036), radius_top=0.72, segments=8)

    # --- Chiseled Stone Neck, Stepped Mane & Faceted Horse Head!
    n0, n1 = NECK
    rod('HorseNeck', 'HorseNeck', m['armor'], n0, n1, 0.088, 0.068, segments=8)
    for i in range(5):
        p = lerp(n0, n1, 0.12 + i * 0.19)
        part(f'StoneMane_{i}', 'box', 'HorseNeck', m['cloth'], location=(0, p[1] - 0.055, p[2] + 0.04), rotation=(25, 0, 0),
             scale=(0.038, 0.055, 0.062), bevel=0.008)
    part('HorseHead', 'box', 'HorseHead', m['armor'], location=(0.0, 0.325, 0.625), scale=(0.125, 0.15, 0.13), bevel=0.028)
    part('HorseSnout', 'box', 'HorseHead', m['armor'], location=(0.0, 0.42, 0.558), rotation=(-32, 0, 0), scale=(0.095, 0.155, 0.082), bevel=0.02)
    part('Chamfron', 'box', 'HorseHead', m['trim'], location=(0.0, 0.405, 0.625), rotation=(-28, 0, 0), scale=(0.056, 0.14, 0.026), bevel=0.006)
    for side, s in (('L', -1), ('R', 1)):
        part(f'HorseEye_{side}', 'box', 'HorseHead', m['glow'], location=(s * 0.062, 0.36, 0.642), scale=(0.014, 0.022, 0.018))
        part(f'HorseEar_{side}', 'cone', 'HorseHead', m['armor'], location=(s * 0.044, 0.285, 0.72), rotation=(-12, s * 14, 0), scale=(0.022, 0.022, 0.072), radius_top=0.1, segments=5)
    part('StoneTail', 'cone', 'Tail', m['cloth'], location=(0, TAIL[1][1] + 0.03, TAIL[1][2] + 0.05), rotation=(28, 0, 0), scale=(0.042, 0.042, 0.11), radius_top=0.2, segments=6)

    # --- Chiseled Stone Knight Rider.
    seat_y = -0.03
    part('RiderPelvis', 'box', 'Hips', m['cloth'], location=(0, seat_y, SEAT + 0.035), scale=(0.13, 0.11, 0.07), bevel=0.016)
    part('RiderSpine', 'cylinder', 'Spine', m['armor'], location=(0, seat_y, SEAT + 0.115), scale=(0.062, 0.055, 0.08), segments=8)
    part('RiderChest', 'box', 'Chest', m['armor'], location=(0, seat_y, SEAT + 0.195), scale=(0.17, 0.145, 0.115), bevel=0.022)
    part('RiderRune', 'box', 'Chest', m['glow'], location=(0, seat_y + 0.076, SEAT + 0.20), scale=(0.028, 0.012, 0.048))
    part('RiderNeck', 'cylinder', 'Neck', m['dark'], location=(0, seat_y, SEAT + 0.255), scale=(0.042, 0.042, 0.04), segments=8)
    statue_helm(m, SEAT + 0.34, 0.76, bone='Head', beard=False)
    for side, s in (('L', -1), ('R', 1)):
        part(f'RiderLeg_{side}', 'cylinder', 'Hips', m['armor'], location=(s * 0.095, seat_y + 0.02, SEAT - 0.045), rotation=(25, 0, s * 15), scale=(0.034, 0.034, 0.12), segments=8)
        part(f'RiderPauldron_{side}', 'box', f'UpperArm_{side}', m['trim'], location=(s * 0.122, seat_y, 0.708), scale=(0.068, 0.072, 0.052), bevel=0.012)
        part(f'RiderUpperArm_{side}', 'cylinder', f'UpperArm_{side}', m['cloth'], location=(s * 0.132, seat_y + 0.005, 0.655), scale=(0.028, 0.028, 0.09), segments=8)
        part(f'RiderForearm_{side}', 'cylinder', f'Forearm_{side}', m['armor'], location=(s * 0.155, 0.0, 0.56), scale=(0.03, 0.03, 0.092), segments=8)
        part(f'RiderHand_{side}', 'box', f'Hand_{side}', m['dark'], location=(s * 0.165, 0.0, 0.49), scale=(0.044, 0.048, 0.042), bevel=0.008)

    # --- Fluted Stone Tournament Lance (Lance_R) & Kite Shield (Shield_L).
    gx, gy, gz = HAND_R
    part('LanceShaft', 'cone', 'Lance_R', m['armor'], location=(gx, gy, gz + 0.21), scale=(0.03, 0.03, 0.62), radius_top=0.35, segments=8)
    part('LanceVamplate', 'cone', 'Lance_R', m['trim'], location=(gx, gy, gz + 0.08), scale=(0.065, 0.065, 0.08), radius_top=0.4, segments=8)
    part('LanceTip', 'cone', 'Lance_R', m['glow'], location=(gx, gy, gz + LANCE_TIP - 0.07), scale=(0.024, 0.024, 0.20), radius_top=0.0, segments=6)
    sx, sy, sz = (-0.215, 0.0, 0.55)
    part('ShieldStone', 'box', 'Shield_L', m['armor'], location=(sx, sy, sz), scale=(0.02, 0.138, 0.168), bevel=0.007)
    part('ShieldEmblem', 'box', 'Shield_L', m['trim'], location=(sx - 0.01, sy, sz), scale=(0.008, 0.085, 0.115), bevel=0.003)


def build():
    cc.reset_scene()
    m = monumental_materials()
    rig = cc.build_armature(NAME, knight_bones())
    model(m)
    body = cc.bind_parts(NAME, rig)
    from knight_anim import clips
    all_clips = clips()
    cc.author_clips(rig, all_clips)
    bad = cc.clearance(rig, body, all_clips, floor=BASE_TOP - 0.001, exempt=('Root', 'Lance_R', 'Shield_L'))
    if bad:
        raise RuntimeError(f'monumental knight parts sink into base: {bad}')
    return export_monumental('knight', NAME, rig, body, all_clips)
