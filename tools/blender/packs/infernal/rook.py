"""Coloso Óseo — Infernal Flaming Skeletons Rook (CC-212)."""
from __future__ import annotations

import math

import cc_rig as cc
from cc_rig import part
from _common import export_infernal, infernal_materials, medieval_module, skull_head, torus, volcanic_base

_ref = medieval_module('rook')
PROPORTIONS, SHOULDER_Z, TOWER_TOP, TURRET, merlons = _ref.PROPORTIONS, _ref.SHOULDER_Z, _ref.TOWER_TOP, _ref.TURRET, _ref.merlons
NAME = 'InfernalRook'


def model(m):
    p = PROPORTIONS
    volcanic_base(m)

    for side, s in (('L', -1), ('R', 1)):
        x = s * (p.hip_width + 0.005)
        part(f'Foot_{side}', 'box', f'Foot_{side}', m['dark'], location=(x, 0.03, 0.104), scale=(0.108, 0.152, 0.044), bevel=0.012)
        part(f'Shin_{side}', 'cylinder', f'Shin_{side}', m['armor'], location=(x, 0, 0.172), scale=(0.052, 0.056, 0.072), segments=8)
        part(f'Knee_{side}', 'sphere', f'Shin_{side}', m['dark'], location=(x, 0.055, p.knee + 0.005), scale=(0.045, 0.03, 0.04), segments=8, rings=4)
        part(f'Thigh_{side}', 'cylinder', f'Thigh_{side}', m['armor'], location=(x, 0, 0.235), scale=(0.05, 0.054, 0.09), segments=8)

        elbow_x = s * (p.shoulder_width + 0.04)
        part(f'UpperArm_{side}', 'cylinder', f'UpperArm_{side}', m['armor'], location=(s * (p.shoulder_width + 0.02), 0, SHOULDER_Z - 0.08),
             rotation=(0, s * 15, 0), scale=(0.048, 0.052, 0.155), segments=8)
        part(f'Elbow_{side}', 'sphere', f'Forearm_{side}', m['dark'], location=(elbow_x, 0, SHOULDER_Z - p.elbow_drop), scale=(0.054, 0.054, 0.052), segments=8, rings=4)
        part(f'Forearm_{side}', 'cone', f'Forearm_{side}', m['dark'], location=(s * (p.shoulder_width + 0.045), 0.01, SHOULDER_Z - p.elbow_drop - 0.075),
             rotation=(-9, -s * 4, 0), scale=(0.066, 0.07, 0.145), radius_top=0.82, segments=8)
        wrist = (s * (p.shoulder_width + 0.05), 0.02, SHOULDER_Z - p.elbow_drop - p.forearm)
        part(f'BoneFist_{side}', 'box', f'Hand_{side}', m['armor'], location=(wrist[0], wrist[1] + 0.01, wrist[2] - 0.045), scale=(0.102, 0.112, 0.098), bevel=0.02)
        part(f'FistFire_{side}', 'box', f'Hand_{side}', m['glow'], location=(wrist[0], wrist[1] + 0.056, wrist[2] - 0.05), scale=(0.078, 0.022, 0.05))

        # Twin Flaming Skull Braziers on shoulders (Turret_L / Turret_R).
        tx, ty, tz = s * TURRET[0], TURRET[1], TURRET[2]
        part(f'BrazierBowl_{side}', 'cone', f'Turret_{side}', m['dark'], location=(tx, ty, tz), scale=(0.082, 0.082, 0.075), radius_top=1.15, segments=8)
        part(f'BrazierFire_{side}', 'cone', f'Turret_{side}', m['glow'], location=(tx, ty, tz + 0.078), scale=(0.068, 0.068, 0.11), radius_top=0.0, segments=6)

    part('Pelvis', 'cylinder', 'Hips', m['dark'], location=(0, 0, 0.33), scale=(0.15, 0.13, 0.11), segments=10)
    part('Banner', 'box', 'Hips', m['cloth'], location=(0, 0.13, 0.26), rotation=(8, 0, 0), scale=(0.1, 0.01, 0.19))

    # --- Obsidian & Bone Cage Bastion Torso with Blazing Inferno Furnace Core!
    part('CageLow', 'cone', 'Spine', m['dark'], location=(0, 0, 0.47), scale=(0.165, 0.15, 0.2), radius_top=1.08, segments=10)
    part('CageUpper', 'cone', 'Chest', m['dark'], location=(0, 0, 0.61), scale=(0.18, 0.165, 0.11), radius_top=1.05, segments=10)
    part('FurnaceCore', 'sphere', 'Chest', m['glow'], location=(0, 0.075, 0.545), scale=(0.115, 0.105, 0.115), segments=10, rings=6)
    for i, z in enumerate((0.49, 0.55, 0.61)):
        torus(f'CageRib_{i}', 'Chest', m['armor'], 0.172, 0.014, location=(0, 0.01, z), squash_y=0.92, segments=12, rings=4)
    torus('Parapet', 'Chest', m['trim'], 0.184, 0.026, location=(0, 0, TOWER_TOP), squash_y=0.93, segments=12, rings=4)
    merlons('BoneMerlon', 'Chest', m['armor'], (0, 0), 0.178, TOWER_TOP + 0.01, 8, size=(0.068, 0.046, 0.072), skip_front=30, start=math.pi / 8)

    # --- Giant Recessed Flaming Skull Head.
    skull_head(m, 0.768, 1.05, bone='Head', flames=True, horns=False)


def build():
    cc.reset_scene()
    m = infernal_materials()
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
        raise RuntimeError(f'infernal rook parts sink into base: {bad}')
    return export_infernal('rook', NAME, rig, body, all_clips)
