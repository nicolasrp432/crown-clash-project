"""Acorazado Asedio — Orbital Mechs Rook (CC-202).

Run:  npm run blender:build -- --pack orbital rook
Out:  assets/blender/orbital/rook.blend, public/models/orbital/rook.glb, src/scene/characters/orbital/rook.manifest.json
"""
from __future__ import annotations

import math

import cc_rig as cc
from cc_rig import part
from _common import export_orbital, medieval_module, orbital_materials, tech_base, torus

_ref = medieval_module('rook')
PROPORTIONS, SHOULDER_Z, TOWER_TOP, TURRET, merlons = _ref.PROPORTIONS, _ref.SHOULDER_Z, _ref.TOWER_TOP, _ref.TURRET, _ref.merlons

NAME = 'OrbitalRook'


def model(m):
    p = PROPORTIONS
    tech_base(m)

    for side, s in (('L', -1), ('R', 1)):
        x = s * (p.hip_width + 0.005)
        # Heavy dreadnought walker legs.
        part(f'Foot_{side}', 'box', f'Foot_{side}', m['dark'], location=(x, 0.03, 0.104), scale=(0.112, 0.155, 0.044), bevel=0.012)
        part(f'ToeGuard_{side}', 'box', f'Foot_{side}', m['armor'], location=(x, 0.10, 0.102), scale=(0.098, 0.042, 0.034), bevel=0.008)
        part(f'Shin_{side}', 'box', f'Shin_{side}', m['armor'], location=(x, 0, 0.172), scale=(0.108, 0.116, 0.072), bevel=0.012)
        part(f'KneeGuard_{side}', 'box', f'Shin_{side}', m['cloth'], location=(x, 0.062, p.knee + 0.005), rotation=(-10, 0, 0), scale=(0.074, 0.022, 0.058), bevel=0.006)
        part(f'Thigh_{side}', 'cylinder', f'Thigh_{side}', m['dark'], location=(x, 0, 0.235), scale=(0.054, 0.058, 0.09), segments=8)

        # Colossal hydraulic power arms & seismic gauntlets.
        elbow_x = s * (p.shoulder_width + 0.04)
        part(f'UpperArm_{side}', 'box', f'UpperArm_{side}', m['dark'], location=(s * (p.shoulder_width + 0.02), 0, SHOULDER_Z - 0.08),
             rotation=(0, s * 15, 0), scale=(0.095, 0.10, 0.155), bevel=0.014)
        part(f'Elbow_{side}', 'cylinder', f'Forearm_{side}', m['steel'], location=(elbow_x, 0, SHOULDER_Z - p.elbow_drop),
             rotation=(0, 90, 0), scale=(0.054, 0.054, 0.09), segments=8)
        part(f'Forearm_{side}', 'box', f'Forearm_{side}', m['armor'], location=(s * (p.shoulder_width + 0.045), 0.01, SHOULDER_Z - p.elbow_drop - 0.075),
             rotation=(-9, -s * 4, 0), scale=(0.118, 0.125, 0.142), bevel=0.016)
        part(f'ForearmGlow_{side}', 'box', f'Forearm_{side}', m['glow'], location=(s * (p.shoulder_width + 0.048), 0.075, SHOULDER_Z - p.elbow_drop - 0.08),
             rotation=(-9, 0, 0), scale=(0.05, 0.01, 0.08))
        wrist = (s * (p.shoulder_width + 0.05), 0.02, SHOULDER_Z - p.elbow_drop - p.forearm)
        part(f'PowerFist_{side}', 'box', f'Hand_{side}', m['dark'], location=(wrist[0], wrist[1] + 0.01, wrist[2] - 0.045), scale=(0.105, 0.115, 0.10), bevel=0.016)
        part(f'KnucklePlate_{side}', 'box', f'Hand_{side}', m['trim'], location=(wrist[0], wrist[1] + 0.062, wrist[2] - 0.052), scale=(0.094, 0.028, 0.064), bevel=0.008)

        # Twin Shoulder Rail-Turrets (Turret_L / Turret_R — detach on Defeat!).
        tx, ty, tz = s * TURRET[0], TURRET[1], TURRET[2]
        part(f'TurretPod_{side}', 'box', f'Turret_{side}', m['armor'], location=(tx, ty, tz + 0.005), scale=(0.14, 0.145, 0.095), bevel=0.014)
        part(f'TurretStripe_{side}', 'box', f'Turret_{side}', m['cloth'], location=(tx, ty, tz + 0.052), scale=(0.12, 0.125, 0.022), bevel=0.005)
        for dy in (-0.028, 0.028):
            part(f'Barrel_{side}_{"T" if dy > 0 else "B"}', 'cylinder', f'Turret_{side}', m['steel'],
                 location=(tx + dy, ty + 0.09, tz + 0.015), rotation=(90, 0, 0), scale=(0.016, 0.016, 0.085), segments=8)
        part(f'TurretCore_{side}', 'box', f'Turret_{side}', m['glow'], location=(tx, ty + 0.074, tz + 0.015), scale=(0.03, 0.01, 0.024))

    # --- Pelvis & armored tactical groin plate.
    part('Pelvis', 'box', 'Hips', m['dark'], location=(0, 0, 0.33), scale=(0.26, 0.22, 0.11), bevel=0.016)
    part('HipPlate', 'box', 'Hips', m['cloth'], location=(0, 0.125, 0.275), rotation=(8, 0, 0), scale=(0.11, 0.02, 0.16), bevel=0.008)
    part('HipGlow', 'box', 'Hips', m['glow'], location=(0, 0.138, 0.295), rotation=(8, 0, 0), scale=(0.036, 0.008, 0.07))

    # --- Octagonal Dreadnought Bastion Torso + Armored Battlement Parapet (unmistakable Rook!).
    part('BastionLow', 'cylinder', 'Spine', m['dark'], location=(0, 0, 0.47), scale=(0.168, 0.152, 0.2), segments=8, bevel=0.012)
    part('BastionUpper', 'cylinder', 'Chest', m['armor'], location=(0, 0, 0.61), scale=(0.186, 0.17, 0.115), segments=8, bevel=0.012)
    part('ChestShield', 'box', 'Chest', m['cloth'], location=(0, 0.162, 0.558), rotation=(-6, 0, 0), scale=(0.165, 0.028, 0.135), bevel=0.012)
    torus('FusionRing', 'Chest', m['trim'], 0.042, 0.009, location=(0, 0.178, 0.558), rotation=(84, 0, 0), segments=10, rings=4)
    part('FusionCore', 'cylinder', 'Chest', m['glow'], location=(0, 0.182, 0.558), rotation=(84, 0, 0), scale=(0.032, 0.032, 0.012), segments=10)
    torus('ParapetRing', 'Chest', m['trim'], 0.186, 0.024, location=(0, 0, TOWER_TOP), squash_y=0.92, segments=8, rings=4)
    merlons('ArmorMerlon', 'Chest', m['armor'], (0, 0), 0.178, TOWER_TOP + 0.012, 8, size=(0.072, 0.048, 0.068), skip_front=30, start=math.pi / 8)

    # --- Recessed Cyclops Dreadnought Sensor Head.
    part('HeadBlock', 'box', 'Head', m['dark'], location=(0, 0.018, 0.762), scale=(0.155, 0.135, 0.11), bevel=0.018)
    part('VisorSlit', 'box', 'Head', m['glow'], location=(0, 0.088, 0.772), scale=(0.115, 0.014, 0.026), bevel=0.004)
    part('HeadCap', 'box', 'Head', m['armor'], location=(0, 0.015, 0.818), scale=(0.16, 0.14, 0.028), bevel=0.008)


def build():
    cc.reset_scene()
    m = orbital_materials()
    bones = cc.humanoid_bones(PROPORTIONS)
    for side, s in (('L', -1), ('R', 1)):
        head = (s * TURRET[0], TURRET[1], TURRET[2])
        cc.add_anchor(bones, f'Turret_{side}', f'UpperArm_{side}', head, (head[0], head[1], head[2] + 0.1))
    rig = cc.build_armature(NAME, bones)
    model(m)
    body = cc.bind_parts(NAME, rig)
    from rook_anim import clips
    all_clips = clips()
    cc.author_clips(rig, all_clips)
    bad = cc.clearance(rig, body, all_clips, floor=PROPORTIONS.base_top - 0.001, exempt=('Root',))
    if bad:
        raise RuntimeError(f'orbital rook parts sink into base: {bad}')
    return export_orbital('rook', NAME, rig, body, all_clips)
