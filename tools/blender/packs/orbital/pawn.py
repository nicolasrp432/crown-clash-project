"""Unidad Vanguardia — Orbital Mechs Pawn (CC-202).

Run:  npm run blender:build -- --pack orbital pawn
Out:  assets/blender/orbital/pawn.blend, public/models/orbital/pawn.glb, src/scene/characters/orbital/pawn.manifest.json
"""
from __future__ import annotations

import math

import cc_rig as cc
from cc_rig import part
from _common import export_orbital, medieval_module, orbital_materials, tech_base, torus

_ref = medieval_module('pawn')
HAND_R, PROPORTIONS, SHIELD_C, SHIELD_YAW, along = _ref.HAND_R, _ref.PROPORTIONS, _ref.SHIELD_C, _ref.SHIELD_YAW, _ref.along

NAME = 'OrbitalPawn'


def model(m):
    tech_base(m)

    for side, s in (('L', -1), ('R', 1)):
        x = s * 0.08
        # Mechanical armored legs with shock boots & knee guards.
        part(f'Boot_{side}', 'box', f'Foot_{side}', m['dark'], location=(x, 0.022, 0.106), scale=(0.074, 0.135, 0.052), bevel=0.014)
        part(f'ToePlate_{side}', 'box', f'Foot_{side}', m['armor'], location=(x, 0.078, 0.105), scale=(0.068, 0.044, 0.036), bevel=0.008)
        part(f'Greave_{side}', 'box', f'Shin_{side}', m['armor'], location=(x, 0.004, 0.165), scale=(0.066, 0.072, 0.088), bevel=0.012)
        part(f'Knee_{side}', 'box', f'Shin_{side}', m['cloth'], location=(x, 0.038, 0.212), scale=(0.048, 0.026, 0.04), bevel=0.008)
        part(f'Thigh_{side}', 'cylinder', f'Thigh_{side}', m['dark'], location=(x * 0.96, 0, 0.268), scale=(0.044, 0.046, 0.1), segments=8)

        # Angular mech pauldrons, piston arms & manipulator fists.
        tilt = -s * 24
        part(f'Pauldron_{side}', 'box', f'UpperArm_{side}', m['armor'], location=(s * 0.176, 0, 0.585), rotation=(0, tilt, 0),
             scale=(0.105, 0.12, 0.078), bevel=0.016)
        part(f'PauldronStripe_{side}', 'box', f'UpperArm_{side}', m['cloth'], location=(s * 0.184, 0, 0.62), rotation=(0, tilt, 0),
             scale=(0.072, 0.086, 0.018), bevel=0.005)
        part(f'UpperArm_{side}', 'cylinder', f'UpperArm_{side}', m['dark'], location=(s * 0.19, 0, 0.515), rotation=(0, s * 17, 0), scale=(0.032, 0.032, 0.108), segments=8)
        part(f'Forearm_{side}', 'box', f'Forearm_{side}', m['armor'], location=(s * 0.214, 0.01, 0.398), rotation=(0, s * 5, 0), scale=(0.062, 0.066, 0.102), bevel=0.012)
        part(f'Gauntlet_{side}', 'box', f'Hand_{side}', m['dark'], location=(s * 0.22, 0.025, 0.32), scale=(0.056, 0.062, 0.056), bevel=0.012)

    # --- Pelvis & armored hip skirts.
    part('Pelvis', 'box', 'Hips', m['dark'], location=(0, 0, 0.34), scale=(0.19, 0.15, 0.10), bevel=0.018)
    part('FrontTasset', 'box', 'Hips', m['armor'], location=(0, 0.088, 0.32), rotation=(8, 0, 0), scale=(0.11, 0.026, 0.11), bevel=0.008)
    part('Belt', 'box', 'Hips', m['cloth'], location=(0, 0, 0.395), scale=(0.21, 0.165, 0.034), bevel=0.008)
    part('BuckleCore', 'box', 'Hips', m['glow'], location=(0, 0.088, 0.395), scale=(0.044, 0.012, 0.024), bevel=0.004)

    # --- Torso: faceted armored chest chassis, glowing arc reactor core, dual thruster pack.
    part('Abdomen', 'cylinder', 'Spine', m['dark'], location=(0, 0, 0.465), scale=(0.115, 0.105, 0.105), segments=8)
    part('Chassis', 'box', 'Chest', m['armor'], location=(0, 0.012, 0.542), scale=(0.245, 0.21, 0.155), bevel=0.028)
    part('ChestSlope', 'box', 'Chest', m['cloth'], location=(0, 0.118, 0.555), rotation=(-12, 0, 0), scale=(0.15, 0.03, 0.10), bevel=0.008)
    torus('CoreRing', 'Chest', m['trim'], 0.04, 0.008, location=(0, 0.135, 0.555), rotation=(78, 0, 0), segments=12, rings=4)
    part('CoreGlow', 'cylinder', 'Chest', m['glow'], location=(0, 0.138, 0.555), rotation=(78, 0, 0), scale=(0.03, 0.03, 0.012), segments=12)
    # Compact orbital jetpack on back.
    part('Pack', 'box', 'Chest', m['dark'], location=(0, -0.13, 0.545), scale=(0.165, 0.07, 0.145), bevel=0.014)
    for side, s in (('L', -1), ('R', 1)):
        part(f'Thruster_{side}', 'cone', 'Chest', m['steel'], location=(s * 0.048, -0.145, 0.465), rotation=(15, 0, 0), scale=(0.03, 0.03, 0.055), radius_top=0.65, segments=8)
        part(f'ThrusterGlow_{side}', 'cylinder', 'Chest', m['glow'], location=(s * 0.048, -0.152, 0.44), rotation=(15, 0, 0), scale=(0.02, 0.02, 0.01), segments=8)
    part('Neck', 'cylinder', 'Neck', m['dark'], location=(0, 0, 0.642), scale=(0.042, 0.042, 0.055), segments=8)

    # --- Head: sleek sci-fi tactical visor helmet + glowing optic bar + comms fin.
    part('HeadShell', 'box', 'Head', m['armor'], location=(0, 0.006, 0.772), scale=(0.19, 0.21, 0.185), bevel=0.042)
    part('VisorHousing', 'box', 'Head', m['dark'], location=(0, 0.104, 0.775), scale=(0.148, 0.026, 0.056), bevel=0.008)
    part('VisorGlow', 'box', 'Head', m['glow'], location=(0, 0.116, 0.776), scale=(0.128, 0.012, 0.028), bevel=0.004)
    part('HeadCrest', 'box', 'Head', m['cloth'], location=(0, -0.01, 0.875), scale=(0.032, 0.175, 0.048), bevel=0.008)
    part('Antenna', 'cylinder', 'Head', m['trim'], location=(0.095, -0.02, 0.885), scale=(0.008, 0.008, 0.14), segments=6)
    part('AntennaTip', 'sphere', 'Head', m['glow'], location=(0.095, -0.02, 0.958), scale=(0.014, 0.014, 0.014), segments=6, rings=4)

    # --- Energy Hex Shield (Shield_L socket).
    c = SHIELD_C
    face_rot = (-90, 0, SHIELD_YAW)
    part('ShieldCore', 'cylinder', 'Shield_L', m['dark'], location=c, rotation=face_rot, scale=(0.148, 0.148, 0.022), segments=6, bevel=0.006)
    part('ShieldPlate', 'cylinder', 'Shield_L', m['cloth'], location=along(SHIELD_YAW, 0.012, c), rotation=face_rot, scale=(0.116, 0.116, 0.006), segments=6)
    torus('ShieldEnergyRim', 'Shield_L', m['glow'], 0.146, 0.011, location=c, rotation=face_rot, segments=6, rings=4)
    part('ShieldEmitter', 'cylinder', 'Shield_L', m['glow'], location=along(SHIELD_YAW, 0.018, c), rotation=face_rot, scale=(0.036, 0.036, 0.012), segments=6)

    # --- Plasma Short-Blade (Weapon_R socket).
    hx, hy, hz = HAND_R

    def blade_tip(bm):
        for v in bm.verts:
            if v.co.y > 0:
                v.co.z *= 0.18
                v.co.x *= 0.55

    part('Hilt', 'cylinder', 'Weapon_R', m['dark'], location=(hx, hy + 0.01, hz), rotation=(-90, 0, 0), scale=(0.016, 0.016, 0.085), segments=8)
    part('EmitterGuard', 'box', 'Weapon_R', m['trim'], location=(hx, hy + 0.058, hz), scale=(0.03, 0.026, 0.088), bevel=0.006)
    part('BladeSpine', 'box', 'Weapon_R', m['steel'], location=(hx, hy + 0.165, hz), scale=(0.012, 0.19, 0.022), bevel=0.003)
    part('PlasmaEdge', 'box', 'Weapon_R', m['glow'], location=(hx, hy + 0.205, hz), scale=(0.008, 0.265, 0.044), bevel=0.002, bm_edit=blade_tip)


def build():
    cc.reset_scene()
    m = orbital_materials()
    bones = cc.humanoid_bones(PROPORTIONS)
    cc.add_anchor(bones, 'Weapon_R', 'Hand_R', HAND_R, (HAND_R[0], HAND_R[1] + 0.1, HAND_R[2]))
    cc.add_anchor(bones, 'Shield_L', 'Forearm_L', (-0.214, 0.01, 0.40), SHIELD_C)
    rig = cc.build_armature(NAME, bones)
    model(m)
    body = cc.bind_parts(NAME, rig)
    from pawn_anim import clips
    all_clips = clips()
    cc.author_clips(rig, all_clips)
    return export_orbital('pawn', NAME, rig, body, all_clips)
