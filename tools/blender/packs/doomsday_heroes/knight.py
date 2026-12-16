"""Señor del Trueno — v2 Sculpted Chibi Vinyl Heroic Knight (CC-227, NO glass dome)."""
from __future__ import annotations

import cc_rig as cc
from cc_rig import part
from _common import collectible_plinth, export_hero, hero_materials, medieval_module, rod, sculpted_vinyl_head, torus

_ref = medieval_module('knight')
BARREL, BASE_TOP, FETLOCK, HAND_R, LANCE_TIP, LEGS, NECK, SEAT, TAIL, knight_bones, lerp = (
    _ref.BARREL, _ref.BASE_TOP, _ref.FETLOCK, _ref.HAND_R, _ref.LANCE_TIP, _ref.LEGS, _ref.NECK, _ref.SEAT, _ref.TAIL, _ref.knight_bones, _ref.lerp
)
NAME = 'HeroKnight'


def model(m):
    collectible_plinth(m)

    # --- Cute Rounded Pearly-White Chibi Celestial Warhorse (Zero Boxy Cubes!)
    bx, by, bz = BARREL
    part('HorseBody', 'sphere', 'Horse', m['pearl'], location=(0, by, bz), scale=(0.145, 0.245, 0.125), segments=18, rings=10)
    part('HorseSaddle', 'sphere', 'Horse', m['cloth'], location=(0, -0.025, bz + 0.068), scale=(0.140, 0.120, 0.068), segments=14, rings=8)
    torus('HorseTrim', 'Horse', m['trim'], 0.138, 0.012, location=(0, -0.025, bz + 0.022), squash_y=0.92, segments=16, rings=5)

    for k, (top, joint, hoof) in LEGS.items():
        rod(f'UpperLeg_{k}', f'Leg_{k}', m['pearl'], top, joint, 0.040, 0.032, segments=10)
        part(f'Knee_{k}', 'sphere', f'Shin_{k}', m['pearl'], location=joint, scale=(0.034, 0.034, 0.034), segments=10, rings=5)
        rod(f'LowerLeg_{k}', f'Shin_{k}', m['pearl'], joint, hoof, 0.030, 0.026, segments=10)
        part(f'Hoof_{k}', 'cone', f'Hoof_{k}', m['trim'], location=(hoof[0], hoof[1] + 0.004, BASE_TOP + 0.018), scale=(0.036, 0.040, 0.036), radius_top=0.76, segments=10)

    n0, n1 = NECK
    rod('HorseNeck', 'HorseNeck', m['pearl'], n0, n1, 0.080, 0.066, segments=12)
    for i in range(4):
        p = lerp(n0, n1, 0.16 + i * 0.22)
        part(f'GoldMane_{i}', 'sphere', 'HorseNeck', m['trim'], location=(0, p[1] - 0.052, p[2] + 0.038), scale=(0.032, 0.040, 0.040), segments=10, rings=6)
    # Rounded chibi horse head, rounded snout, cute ears & gold bridle!
    part('HorseHead', 'sphere', 'HorseHead', m['pearl'], location=(0.0, 0.328, 0.620), scale=(0.082, 0.095, 0.084), segments=16, rings=10)
    part('HorseSnout', 'sphere', 'HorseHead', m['pearl'], location=(0.0, 0.415, 0.568), rotation=(-26, 0, 0), scale=(0.056, 0.082, 0.050), segments=14, rings=8)
    torus('HorseBridle', 'HorseHead', m['trim'], 0.056, 0.009, location=(0.0, 0.398, 0.578), rotation=(64, 0, 0), segments=14, rings=4)
    for side, s in (('L', -1), ('R', 1)):
        part(f'HorseEar_{side}', 'cone', 'HorseHead', m['pearl'], location=(s * 0.046, 0.305, 0.708), rotation=(-10, -s * 14, 0), scale=(0.020, 0.018, 0.065), radius_top=0.18, segments=8)
        part(f'HorseEye_{side}', 'sphere', 'HorseHead', m['glow'], location=(s * 0.066, 0.365, 0.640), scale=(0.015, 0.018, 0.018), segments=8, rings=5)
    part('HorseTail', 'cone', 'Tail', m['trim'], location=(0, TAIL[1][1] + 0.03, TAIL[1][2] + 0.05), rotation=(28, 0, 0), scale=(0.040, 0.040, 0.105), radius_top=0.2, segments=8)

    # --- Chibi Thunder Hero Rider with Mirror-Chrome Winged Viking Helmet & Crimson Cape!
    seat_y = -0.03
    part('RiderPelvis', 'sphere', 'Hips', m['dark'], location=(0, seat_y, SEAT + 0.038), scale=(0.082, 0.072, 0.052), segments=12, rings=6)
    part('RiderChest', 'sphere', 'Chest', m['dark'], location=(0, seat_y, SEAT + 0.185), scale=(0.105, 0.090, 0.088), segments=14, rings=8)
    for side, s in (('L', -1), ('R', 1)):
        part(f'ChestDisc_{side}', 'cylinder', 'Chest', m['steel'], location=(s * 0.042, seat_y + 0.084, SEAT + 0.202), rotation=(90, 0, 0), scale=(0.022, 0.022, 0.010), segments=10)
    part('RiderCape', 'cone', 'Chest', m['cloth'], location=(0, seat_y - 0.088, SEAT + 0.125), rotation=(16, 0, 0), scale=(0.125, 0.045, 0.22), radius_top=0.65, segments=12, solidify=0.01, bm_edit=cc.cut(lambda co: co.y < 0.2))
    part('RiderNeck', 'cylinder', 'Neck', m['skin'], location=(0, seat_y, SEAT + 0.255), scale=(0.036, 0.036, 0.04), segments=10)
    sculpted_vinyl_head(m, SEAT + 0.355, 0.88, bone='Head', helmet='thunder', smile='hero')
    for side, s in (('L', -1), ('R', 1)):
        part(f'RiderLeg_{side}', 'cylinder', 'Hips', m['dark'], location=(s * 0.095, seat_y + 0.02, SEAT - 0.045), rotation=(25, 0, s * 15), scale=(0.032, 0.032, 0.12), segments=10)
        part(f'RiderPauldron_{side}', 'sphere', f'UpperArm_{side}', m['steel'], location=(s * 0.122, seat_y, 0.708), scale=(0.056, 0.060, 0.048), segments=12, rings=6)
        part(f'RiderUpperArm_{side}', 'cylinder', f'UpperArm_{side}', m['armor'], location=(s * 0.132, seat_y + 0.005, 0.655), scale=(0.028, 0.028, 0.09), segments=10)
        part(f'RiderForearm_{side}', 'cylinder', f'Forearm_{side}', m['steel'], location=(s * 0.155, 0.0, 0.56), scale=(0.03, 0.03, 0.092), segments=10)
        part(f'RiderGlove_{side}', 'sphere', f'Hand_{side}', m['dark'], location=(s * 0.165, 0.0, 0.49), scale=(0.036, 0.038, 0.036), segments=10, rings=6)

    # --- Crackling Storm-Hammer Polearm (Lance_R) with Cyan Lightning Ring & Round Buckler (Shield_L)
    gx, gy, gz = HAND_R
    part('HammerShaft', 'cylinder', 'Lance_R', m['trim'], location=(gx, gy, gz + 0.18), scale=(0.018, 0.018, 0.46), segments=10)
    part('HammerHead', 'sphere', 'Lance_R', m['steel'], location=(gx, gy, gz + 0.44), scale=(0.068, 0.105, 0.064), segments=14, rings=8)
    torus('HammerLightning', 'Lance_R', m['glow'], 0.125, 0.012, location=(gx, gy, gz + 0.44), rotation=(0, 90, 0), segments=18, rings=5)
    sx, sy, sz = (-0.215, 0.0, 0.55)
    part('ShieldRound', 'cylinder', 'Shield_L', m['cloth'], location=(sx, sy, sz), rotation=(0, 90, 0), scale=(0.125, 0.125, 0.020), segments=18)
    part('ShieldGlow', 'cylinder', 'Shield_L', m['glow'], location=(sx - 0.012, sy, sz), rotation=(0, 90, 0), scale=(0.055, 0.055, 0.010), segments=12)


def build():
    cc.reset_scene()
    m = hero_materials()
    rig = cc.build_armature(NAME, knight_bones())
    model(m)
    body = cc.bind_parts(NAME, rig)
    from knight_anim import clips
    all_clips = clips()
    cc.author_clips(rig, all_clips)
    bad = cc.clearance(rig, body, all_clips, floor=BASE_TOP - 0.001, exempt=('Root', 'Lance_R', 'Shield_L'))
    if bad:
        raise RuntimeError(f'hero knight parts sink into base: {bad}')
    return export_hero('knight', NAME, rig, body, all_clips)
