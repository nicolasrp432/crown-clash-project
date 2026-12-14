"""Cyber-Strider — Orbital Mechs Knight (CC-202).

Run:  npm run blender:build -- --pack orbital knight
Out:  assets/blender/orbital/knight.blend, public/models/orbital/knight.glb, src/scene/characters/orbital/knight.manifest.json
"""
from __future__ import annotations

import cc_rig as cc
from cc_rig import part
from _common import export_orbital, medieval_module, orbital_materials, rod, tech_base

_ref = medieval_module('knight')
BARREL, BASE_TOP, FETLOCK, HAND_L, HAND_R, LANCE_BUTT, LANCE_TIP, LEGS, NECK, SEAT, TAIL, knight_bones, lerp = (
    _ref.BARREL, _ref.BASE_TOP, _ref.FETLOCK, _ref.HAND_L, _ref.HAND_R, _ref.LANCE_BUTT, _ref.LANCE_TIP, _ref.LEGS, _ref.NECK, _ref.SEAT, _ref.TAIL, _ref.knight_bones, _ref.lerp
)

NAME = 'OrbitalKnight'


def model(m):
    tech_base(m)

    # --- Cyber-Steed Chassis (faceted armored quadruped mech with glowing side power conduits).
    bx, by, bz = BARREL
    part('SteedChassis', 'box', 'Horse', m['armor'], location=(0, by, bz + 0.008), scale=(0.25, 0.49, 0.21), bevel=0.042)
    part('SteedAccent', 'box', 'Horse', m['cloth'], location=(0, by, bz + 0.02), scale=(0.268, 0.42, 0.14), bevel=0.028)
    for side, s in (('L', -1), ('R', 1)):
        part(f'FlankGlow_{side}', 'box', 'Horse', m['glow'], location=(s * 0.138, by, bz + 0.02), scale=(0.012, 0.28, 0.028))
        part(f'FlankPod_{side}', 'cylinder', 'Horse', m['trim'], location=(s * 0.136, -0.04, 0.37), rotation=(0, s * 90, 0), scale=(0.046, 0.046, 0.016), segments=8)
    part('SaddleCore', 'box', 'Horse', m['dark'], location=(0, -0.035, 0.495), scale=(0.13, 0.16, 0.036), bevel=0.01)
    part('FrontBumper', 'box', 'Horse', m['trim'], location=(0, 0.245, 0.415), rotation=(18, 0, 0), scale=(0.17, 0.04, 0.10), bevel=0.01)

    # --- Articulated Hydraulic Mech Legs + Shock Hooves.
    for k, (top, joint, hoof) in LEGS.items():
        front = k[0] == 'F'
        rod(f'UpperLeg_{k}', f'Leg_{k}', m['dark'], top, joint, 0.042 if front else 0.048, 0.03)
        part(f'KneeJoint_{k}', 'sphere', f'Shin_{k}', m['trim'], location=joint, scale=(0.034, 0.034, 0.034), segments=8, rings=4)
        rod(f'LowerLeg_{k}', f'Shin_{k}', m['armor'], joint, hoof, 0.03, 0.026)
        part(f'ShockHoof_{k}', 'box', f'Hoof_{k}', m['dark'], location=(hoof[0], hoof[1] + 0.004, BASE_TOP + 0.018), scale=(0.068, 0.076, 0.034), bevel=0.008)
        part(f'HoofGlow_{k}', 'box', f'Hoof_{k}', m['glow'], location=(hoof[0], hoof[1] + 0.04, BASE_TOP + 0.02), scale=(0.038, 0.008, 0.012))

    # --- Armored Mechanical Horse Neck & Angular Cyber-Steed Head (iconic Knight silhouette).
    n0, n1 = NECK
    rod('MechNeck', 'HorseNeck', m['armor'], n0, n1, 0.088, 0.062, segments=8)
    for i in range(4):
        p = lerp(n0, n1, 0.14 + i * 0.24)
        part(f'NeckFin_{i}', 'box', 'HorseNeck', m['glow'] if i % 2 == 0 else m['cloth'],
             location=(0, p[1] - 0.055, p[2] + 0.04), rotation=(28, 0, 0), scale=(0.026, 0.048, 0.052), bevel=0.006)
    part('SteedSkull', 'box', 'HorseHead', m['armor'], location=(0.0, 0.32, 0.625), scale=(0.13, 0.16, 0.135), bevel=0.028)
    part('SteedMuzzle', 'box', 'HorseHead', m['armor'], location=(0.0, 0.41, 0.565), rotation=(-32, 0, 0), scale=(0.105, 0.16, 0.095), bevel=0.022)
    part('SteedVisor', 'box', 'HorseHead', m['glow'], location=(0.0, 0.398, 0.622), rotation=(-30, 0, 0), scale=(0.118, 0.018, 0.028))
    part('SteedCrest', 'box', 'HorseHead', m['cloth'], location=(0.0, 0.355, 0.688), rotation=(-15, 0, 0), scale=(0.028, 0.08, 0.06), bevel=0.006)
    for side, s in (('L', -1), ('R', 1)):
        part(f'SensorEar_{side}', 'box', 'HorseHead', m['trim'], location=(s * 0.044, 0.285, 0.708), rotation=(-12, s * 10, 0), scale=(0.02, 0.026, 0.068), bevel=0.004)

    # Thruster Tail.
    rod('TailBeam', 'Tail', m['dark'], TAIL[0], TAIL[1], 0.026, 0.018, segments=6)
    part('TailThruster', 'cone', 'Tail', m['glow'], location=TAIL[1], rotation=(25, 0, 0), scale=(0.03, 0.03, 0.05), radius_top=0.2, segments=8)

    # --- Seated Exo-Rider (Hips -> Head + Arms).
    seat_y = -0.03
    part('RiderHips', 'box', 'Hips', m['dark'], location=(0, seat_y, SEAT + 0.035), scale=(0.13, 0.11, 0.07), bevel=0.014)
    part('RiderSpine', 'box', 'Spine', m['cloth'], location=(0, seat_y, SEAT + 0.115), scale=(0.12, 0.10, 0.08), bevel=0.014)
    part('RiderChest', 'box', 'Chest', m['armor'], location=(0, seat_y, SEAT + 0.195), scale=(0.175, 0.145, 0.115), bevel=0.022)
    part('RiderCore', 'box', 'Chest', m['glow'], location=(0, seat_y + 0.075, SEAT + 0.20), scale=(0.042, 0.01, 0.028))
    part('RiderNeck', 'cylinder', 'Neck', m['steel'], location=(0, seat_y, SEAT + 0.255), scale=(0.028, 0.028, 0.04), segments=8)
    part('RiderHelm', 'box', 'Head', m['armor'], location=(0, seat_y + 0.006, SEAT + 0.345), scale=(0.135, 0.155, 0.135), bevel=0.032)
    part('RiderVisor', 'box', 'Head', m['glow'], location=(0, seat_y + 0.084, SEAT + 0.35), scale=(0.108, 0.014, 0.026))
    part('RiderFin', 'box', 'Head', m['cloth'], location=(0, seat_y - 0.01, SEAT + 0.425), scale=(0.024, 0.13, 0.042), bevel=0.005)
    for side, s in (('L', -1), ('R', 1)):
        part(f'RiderThigh_{side}', 'box', 'Hips', m['dark'], location=(s * 0.095, seat_y + 0.02, SEAT - 0.045), rotation=(25, 0, s * 15), scale=(0.048, 0.065, 0.13), bevel=0.012)
        part(f'RiderPauldron_{side}', 'box', f'UpperArm_{side}', m['armor'], location=(s * 0.122, seat_y, 0.708), rotation=(0, -s * 22, 0), scale=(0.076, 0.088, 0.056), bevel=0.012)
        part(f'RiderUpperArm_{side}', 'cylinder', f'UpperArm_{side}', m['dark'], location=(s * 0.132, seat_y + 0.005, 0.655), scale=(0.026, 0.026, 0.09), segments=8)
        part(f'RiderForearm_{side}', 'box', f'Forearm_{side}', m['armor'], location=(s * 0.155, 0.0, 0.56), scale=(0.048, 0.052, 0.092), bevel=0.01)
        part(f'RiderHand_{side}', 'box', f'Hand_{side}', m['dark'], location=(s * 0.165, 0.0, 0.49), scale=(0.044, 0.048, 0.044), bevel=0.01)

    # --- Plasma Rail-Lance (Lance_R socket).
    gx, gy, gz = HAND_R
    part('LanceButt', 'cylinder', 'Lance_R', m['dark'], location=(gx, gy, gz - LANCE_BUTT / 2), scale=(0.022, 0.022, LANCE_BUTT), segments=8)
    part('LanceGuard', 'cone', 'Lance_R', m['trim'], location=(gx, gy, gz + 0.05), scale=(0.052, 0.052, 0.09), radius_top=0.42, segments=8)
    part('LanceBarrel', 'cone', 'Lance_R', m['steel'], location=(gx, gy, gz + 0.09 + 0.20), scale=(0.022, 0.022, 0.40), radius_top=0.45, segments=8)
    part('LancePlasmaTip', 'cone', 'Lance_R', m['glow'], location=(gx, gy, gz + LANCE_TIP - 0.09), scale=(0.018, 0.018, 0.22), radius_top=0.0, segments=6)
    part('HoloPennant', 'box', 'Lance_R', m['glow'], location=(gx, gy - 0.048, gz + LANCE_TIP - 0.16), scale=(0.006, 0.088, 0.048))

    # --- Angular Energy Kite Shield (Shield_L socket).
    sx, sy, sz = (-0.215, 0.0, 0.55)
    part('ShieldFrame', 'box', 'Shield_L', m['dark'], location=(sx, sy, sz), scale=(0.016, 0.135, 0.165), bevel=0.006)
    part('ShieldGlow', 'box', 'Shield_L', m['glow'], location=(sx - 0.008, sy, sz), scale=(0.008, 0.105, 0.132), bevel=0.004)


def build():
    cc.reset_scene()
    m = orbital_materials()
    rig = cc.build_armature(NAME, knight_bones())
    model(m)
    body = cc.bind_parts(NAME, rig)
    from knight_anim import clips
    all_clips = clips()
    cc.author_clips(rig, all_clips)
    bad = cc.clearance(rig, body, all_clips, floor=BASE_TOP - 0.001, exempt=('Root', 'Lance_R', 'Shield_L'))
    if bad:
        raise RuntimeError(f'orbital knight parts sink into base: {bad}')
    return export_orbital('knight', NAME, rig, body, all_clips)
