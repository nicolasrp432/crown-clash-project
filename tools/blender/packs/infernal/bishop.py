"""Nigromante — Infernal Flaming Skeletons Bishop (CC-212)."""
from __future__ import annotations

import math

import cc_rig as cc
from cc_rig import part
from _common import export_infernal, infernal_materials, medieval_module, ribcage, skull_head, torus, volcanic_base

_ref = medieval_module('bishop')
HAND_R, HEM_Z, MITRE_H, MITRE_Z, ORB, ORB_R, PROPORTIONS, STAFF_FOOT, STAFF_TOP, away_from_top = (
    _ref.HAND_R, _ref.HEM_Z, _ref.MITRE_H, _ref.MITRE_Z, _ref.ORB, _ref.ORB_R, _ref.PROPORTIONS, _ref.STAFF_FOOT, _ref.STAFF_TOP, _ref.away_from_top
)
NAME = 'InfernalBishop'


def model(m):
    volcanic_base(m)

    for side, s in (('L', -1), ('R', 1)):
        x = s * 0.06
        part(f'Foot_{side}', 'box', f'Foot_{side}', m['armor'], location=(x, 0.02, 0.098), scale=(0.04, 0.09, 0.03), bevel=0.008)
        part(f'Shin_{side}', 'cylinder', f'Shin_{side}', m['armor'], location=(x, 0, 0.165), scale=(0.02, 0.02, 0.11), segments=6)
        part(f'Thigh_{side}', 'cylinder', f'Thigh_{side}', m['armor'], location=(x * 0.96, 0, 0.27), scale=(0.022, 0.022, 0.12), segments=6)
        part(f'Shoulder_{side}', 'cone', f'UpperArm_{side}', m['dark'], location=(s * 0.17, 0, 0.60), rotation=(0, -s * 24, 0), scale=(0.058, 0.062, 0.08), radius_top=0.15, segments=6)
        part(f'Arm_{side}', 'cylinder', f'UpperArm_{side}', m['armor'], location=(s * 0.18, 0, 0.545), rotation=(0, s * 16, 0), scale=(0.02, 0.02, 0.105), segments=6)
        part(f'Sleeve_{side}', 'cone', f'Forearm_{side}', m['cloth'], location=(s * 0.206, 0.01, 0.445), rotation=(0, s * 5, 0), scale=(0.06, 0.056, 0.125), radius_top=0.55, segments=10)
        part(f'Hand_{side}', 'box', f'Hand_{side}', m['armor'], location=(s * 0.21, 0.025, 0.352), scale=(0.038, 0.044, 0.042), bevel=0.008)

    robe_h = 0.455 - HEM_Z
    open_hem = cc.drop_faces(lambda n: n.z < -0.9)
    part('NecroRobe', 'cone', 'Hips', m['dark'], location=(0, -0.006, HEM_Z + robe_h / 2), scale=(0.178, 0.16, robe_h), radius_top=0.55,
         segments=14, solidify=0.01, sharp=60, bm_edit=open_hem)
    torus('RobeFlameHem', 'Hips', m['glow'], 0.18, 0.008, location=(0, -0.006, HEM_Z + 0.004), squash_y=0.9, segments=14, rings=4)
    part('RobeFront', 'box', 'Hips', m['cloth'], location=(0, 0.118, HEM_Z + robe_h * 0.48), rotation=(12, 0, 0), scale=(0.065, 0.012, robe_h * 0.85))
    ribcage(m, 0.51, 0.59, 0.9)
    part('NeckBone', 'cylinder', 'Neck', m['armor'], location=(0, 0, 0.695), scale=(0.024, 0.024, 0.055), segments=6)
    skull_head(m, 0.805, 0.9, flames=False, horns=False)

    # Tall split horned bone mitre with blazing inner flame.
    for side, s in (('L', -1), ('R', 1)):
        part(f'MitreHorn_{side}', 'cone', 'Head', m['dark'], location=(s * 0.044, 0, MITRE_Z + MITRE_H * 0.48),
             rotation=(0, -s * 12, 0), scale=(0.062, 0.088, MITRE_H), radius_top=0.12, segments=6)
    part('MitreFire', 'cone', 'Head', m['glow'], location=(0, 0.01, MITRE_Z + MITRE_H * 0.58), scale=(0.042, 0.052, MITRE_H * 0.9), radius_top=0.0, segments=6)

    # --- Bone Necro Staff (Staff_R) + Blazing Fireball Orb (Orb).
    hx, hy, _ = HAND_R
    shaft_h = STAFF_TOP - STAFF_FOOT
    part('StaffShaft', 'cylinder', 'Staff_R', m['armor'], location=(hx, hy, STAFF_FOOT + shaft_h / 2), scale=(0.015, 0.015, shaft_h), segments=8)
    crescent_r = 0.062
    ring_c = (hx, hy, ORB[2] - 0.004)
    torus('BoneCradle', 'Staff_R', m['trim'], crescent_r, 0.01, location=ring_c, rotation=(90, 0, 0), segments=14, rings=4,
          bm_edit=cc.cut(away_from_top(44)))
    part('Orb', 'sphere', 'Orb', m['glow'], location=ORB, scale=(ORB_R * 1.15, ORB_R * 1.15, ORB_R * 1.15), segments=12, rings=6)
    part('OrbFlameTip', 'cone', 'Orb', m['glow'], location=(ORB[0], ORB[1], ORB[2] + 0.045), scale=(0.028, 0.028, 0.06), radius_top=0.0, segments=6)


def build():
    cc.reset_scene()
    m = infernal_materials()
    bones = cc.humanoid_bones(PROPORTIONS)
    cc.add_anchor(bones, 'Staff_R', 'Hand_R', HAND_R, (HAND_R[0], HAND_R[1], HAND_R[2] + 0.1))
    cc.add_anchor(bones, 'Orb', 'Staff_R', ORB, (ORB[0], ORB[1], ORB[2] + 0.05))
    rig = cc.build_armature(NAME, bones)
    model(m)
    body = cc.bind_parts(NAME, rig)
    from bishop_anim import clips
    all_clips = clips()
    cc.author_clips(rig, all_clips)
    bad = cc.clearance(rig, body, all_clips, floor=PROPORTIONS.base_top - 0.001, exempt=('Root', 'Staff_R', 'Orb'))
    if bad:
        raise RuntimeError(f'infernal bishop parts sink into base: {bad}')
    return export_infernal('bishop', NAME, rig, body, all_clips)
