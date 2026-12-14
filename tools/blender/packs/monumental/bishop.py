"""Arcano de Piedra — Monumental Stone Chess Bishop (CC-212)."""
from __future__ import annotations

import cc_rig as cc
from cc_rig import part
from _common import export_monumental, medieval_module, monumental_materials, statue_helm, stone_plinth, torus

_ref = medieval_module('bishop')
HAND_R, HEM_Z, MITRE_H, MITRE_Z, ORB, ORB_R, PROPORTIONS, STAFF_FOOT, STAFF_TOP, away_from_top = (
    _ref.HAND_R, _ref.HEM_Z, _ref.MITRE_H, _ref.MITRE_Z, _ref.ORB, _ref.ORB_R, _ref.PROPORTIONS, _ref.STAFF_FOOT, _ref.STAFF_TOP, _ref.away_from_top
)
NAME = 'MonumentalBishop'


def model(m):
    stone_plinth(m)

    for side, s in (('L', -1), ('R', 1)):
        x = s * 0.06
        part(f'Foot_{side}', 'box', f'Foot_{side}', m['dark'], location=(x, 0.02, 0.098), scale=(0.044, 0.092, 0.03), bevel=0.008)
        part(f'Shin_{side}', 'cylinder', f'Shin_{side}', m['armor'], location=(x, 0, 0.165), scale=(0.032, 0.032, 0.11), segments=8)
        part(f'Thigh_{side}', 'cylinder', f'Thigh_{side}', m['cloth'], location=(x * 0.96, 0, 0.27), scale=(0.038, 0.038, 0.12), segments=8)
        part(f'Shoulder_{side}', 'box', f'UpperArm_{side}', m['armor'], location=(s * 0.17, 0, 0.60), rotation=(0, -s * 22, 0), scale=(0.075, 0.085, 0.065), bevel=0.014)
        part(f'Arm_{side}', 'cylinder', f'UpperArm_{side}', m['cloth'], location=(s * 0.18, 0, 0.545), rotation=(0, s * 16, 0), scale=(0.032, 0.032, 0.105), segments=8)
        part(f'Sleeve_{side}', 'cone', f'Forearm_{side}', m['armor'], location=(s * 0.206, 0.01, 0.445), rotation=(0, s * 5, 0), scale=(0.062, 0.058, 0.125), radius_top=0.55, segments=8)
        part(f'Hand_{side}', 'box', f'Hand_{side}', m['dark'], location=(s * 0.21, 0.025, 0.352), scale=(0.042, 0.048, 0.044), bevel=0.008)

    robe_h = 0.455 - HEM_Z
    open_hem = cc.drop_faces(lambda n: n.z < -0.9)
    part('StoneVestment', 'cone', 'Hips', m['cloth'], location=(0, -0.006, HEM_Z + robe_h / 2), scale=(0.184, 0.165, robe_h), radius_top=0.56,
         segments=10, solidify=0.012, sharp=60, bm_edit=open_hem)
    torus('VestmentTrim', 'Hips', m['trim'], 0.184, 0.008, location=(0, -0.006, HEM_Z + 0.004), squash_y=0.9, segments=10, rings=4)
    part('Stole', 'box', 'Hips', m['trim'], location=(0, 0.122, HEM_Z + robe_h * 0.48), rotation=(12, 0, 0), scale=(0.062, 0.012, robe_h * 0.85))
    part('Torso', 'cone', 'Spine', m['armor'], location=(0, 0, 0.515), scale=(0.118, 0.108, 0.12), radius_top=1.08, segments=10)
    part('Chest', 'box', 'Chest', m['armor'], location=(0, 0.006, 0.602), scale=(0.225, 0.175, 0.13), bevel=0.024)
    part('ChestRune', 'box', 'Chest', m['glow'], location=(0, 0.095, 0.602), scale=(0.026, 0.012, 0.085))
    part('Neck', 'cylinder', 'Neck', m['dark'], location=(0, 0, 0.695), scale=(0.056, 0.056, 0.055), segments=8)

    statue_helm(m, 0.805, 0.88, beard=False)

    # Tall carved cleft Gothic stone mitre with bronze edge and rune core.
    for side, s in (('L', -1), ('R', 1)):
        part(f'MitreHalf_{side}', 'cone', 'Head', m['armor'], location=(s * 0.036, 0, MITRE_Z + MITRE_H * 0.48),
             rotation=(0, -s * 8, 0), scale=(0.062, 0.092, MITRE_H), radius_top=0.12, segments=6)
    part('MitreBand', 'cylinder', 'Head', m['trim'], location=(0, 0, MITRE_Z + 0.022), scale=(0.104, 0.108, 0.026), segments=8)
    part('MitreRune', 'box', 'Head', m['glow'], location=(0, 0.062, MITRE_Z + MITRE_H * 0.52), scale=(0.018, 0.036, MITRE_H * 0.68))

    # --- Carved Obelisk Staff (Staff_R) + Floating Enchanted Crystal (Orb).
    hx, hy, _ = HAND_R
    shaft_h = STAFF_TOP - STAFF_FOOT
    part('StaffShaft', 'cylinder', 'Staff_R', m['dark'], location=(hx, hy, STAFF_FOOT + shaft_h / 2), scale=(0.018, 0.018, shaft_h), segments=6)
    crescent_r = 0.064
    ring_c = (hx, hy, ORB[2] - 0.004)
    torus('BronzeCradle', 'Staff_R', m['trim'], crescent_r, 0.011, location=ring_c, rotation=(90, 0, 0), segments=10, rings=4,
          bm_edit=cc.cut(away_from_top(44)))
    part('OrbCrystal', 'cone', 'Orb', m['glow'], location=(ORB[0], ORB[1], ORB[2] + 0.014), scale=(ORB_R * 1.1, ORB_R * 1.1, 0.055), radius_top=0.0, segments=6)
    part('OrbCrystalBot', 'cone', 'Orb', m['glow'], location=(ORB[0], ORB[1], ORB[2] - 0.014), rotation=(180, 0, 0), scale=(ORB_R * 1.1, ORB_R * 1.1, 0.042), radius_top=0.0, segments=6)


def build():
    cc.reset_scene()
    m = monumental_materials()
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
        raise RuntimeError(f'monumental bishop parts sink into base: {bad}')
    return export_monumental('bishop', NAME, rig, body, all_clips)
