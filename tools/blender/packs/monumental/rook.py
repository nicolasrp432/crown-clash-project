"""Coloso de la Torre — Monumental Stone Chess Rook (CC-212)."""
from __future__ import annotations

import math

import cc_rig as cc
from cc_rig import part
from _common import export_monumental, medieval_module, monumental_materials, statue_helm, stone_plinth, torus

_ref = medieval_module('rook')
PROPORTIONS, SHOULDER_Z, TOWER_TOP, TURRET, merlons = _ref.PROPORTIONS, _ref.SHOULDER_Z, _ref.TOWER_TOP, _ref.TURRET, _ref.merlons
NAME = 'MonumentalRook'


def model(m):
    p = PROPORTIONS
    stone_plinth(m)

    for side, s in (('L', -1), ('R', 1)):
        x = s * (p.hip_width + 0.005)
        part(f'Foot_{side}', 'box', f'Foot_{side}', m['dark'], location=(x, 0.03, 0.104), scale=(0.114, 0.156, 0.044), bevel=0.01)
        part(f'Shin_{side}', 'cylinder', f'Shin_{side}', m['armor'], location=(x, 0, 0.172), scale=(0.068, 0.072, 0.076), segments=8)
        part(f'Knee_{side}', 'box', f'Shin_{side}', m['trim'], location=(x, 0.058, p.knee + 0.005), scale=(0.065, 0.035, 0.05), bevel=0.008)
        part(f'Thigh_{side}', 'cylinder', f'Thigh_{side}', m['cloth'], location=(x, 0, 0.235), scale=(0.068, 0.072, 0.092), segments=8)

        elbow_x = s * (p.shoulder_width + 0.04)
        part(f'UpperArm_{side}', 'cylinder', f'UpperArm_{side}', m['armor'], location=(s * (p.shoulder_width + 0.02), 0, SHOULDER_Z - 0.08),
             rotation=(0, s * 15, 0), scale=(0.064, 0.068, 0.155), segments=8)
        part(f'Elbow_{side}', 'box', f'Forearm_{side}', m['trim'], location=(elbow_x, 0, SHOULDER_Z - p.elbow_drop), scale=(0.085, 0.085, 0.075), bevel=0.012)
        part(f'Forearm_{side}', 'cylinder', f'Forearm_{side}', m['armor'], location=(s * (p.shoulder_width + 0.045), 0.01, SHOULDER_Z - p.elbow_drop - 0.075),
             rotation=(-9, -s * 4, 0), scale=(0.074, 0.078, 0.145), segments=8)
        wrist = (s * (p.shoulder_width + 0.05), 0.02, SHOULDER_Z - p.elbow_drop - p.forearm)
        part(f'StoneFist_{side}', 'box', f'Hand_{side}', m['dark'], location=(wrist[0], wrist[1] + 0.01, wrist[2] - 0.045), scale=(0.112, 0.12, 0.104), bevel=0.016)
        part(f'FistRune_{side}', 'box', f'Hand_{side}', m['glow'], location=(wrist[0], wrist[1] + 0.062, wrist[2] - 0.05), scale=(0.074, 0.018, 0.042))

        # Twin Fluted Gothic Shoulder Battlement Towers (Turret_L / Turret_R).
        tx, ty, tz = s * TURRET[0], TURRET[1], TURRET[2]
        part(f'TowerPod_{side}', 'cylinder', f'Turret_{side}', m['armor'], location=(tx, ty, tz + 0.008), scale=(0.08, 0.08, 0.092), segments=8)
        torus(f'TowerRim_{side}', f'Turret_{side}', m['trim'], 0.082, 0.012, location=(tx, ty, tz + 0.052), segments=8, rings=4)
        part(f'TowerSpire_{side}', 'cone', f'Turret_{side}', m['dark'], location=(tx, ty, tz + 0.088), scale=(0.056, 0.056, 0.06), radius_top=0.0, segments=6)

    part('Pelvis', 'cylinder', 'Hips', m['dark'], location=(0, 0, 0.33), scale=(0.158, 0.138, 0.11), segments=8)
    part('Tabard', 'box', 'Hips', m['trim'], location=(0, 0.136, 0.265), rotation=(8, 0, 0), scale=(0.095, 0.014, 0.185))

    # --- Monumental Fluted Stone Fortress Torso with Crenellated Battlements!
    part('TowerLow', 'cylinder', 'Spine', m['armor'], location=(0, 0, 0.47), scale=(0.172, 0.156, 0.205), segments=10)
    part('TowerUpper', 'cylinder', 'Chest', m['armor'], location=(0, 0, 0.61), scale=(0.186, 0.17, 0.115), segments=10)
    part('GateRune', 'box', 'Chest', m['glow'], location=(0, 0.172, 0.545), scale=(0.058, 0.016, 0.11))
    torus('ParapetBronze', 'Chest', m['trim'], 0.19, 0.024, location=(0, 0, TOWER_TOP), squash_y=0.93, segments=10, rings=4)
    merlons('StoneMerlon', 'Chest', m['armor'], (0, 0), 0.182, TOWER_TOP + 0.01, 8, size=(0.072, 0.048, 0.076), skip_front=30, start=math.pi / 8)

    # --- Recessed Monolithic Sentinel Helm.
    statue_helm(m, 0.768, 1.04, bone='Head', beard=False)


def build():
    cc.reset_scene()
    m = monumental_materials()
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
        raise RuntimeError(f'monumental rook parts sink into base: {bad}')
    return export_monumental('rook', NAME, rig, body, all_clips)
