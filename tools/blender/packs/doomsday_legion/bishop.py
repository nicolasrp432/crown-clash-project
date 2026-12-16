"""Oráculo del Nexo — v2 Sculpted Chibi Vinyl Legion Bishop (CC-227, NO glass dome)."""
from __future__ import annotations

import cc_rig as cc
from cc_rig import part
from _common import collectible_plinth, doom_mask_head, export_legion, legion_materials, medieval_module, torus, vinyl_boot

_ref = medieval_module('bishop')
HAND_R, HEM_Z, ORB, ORB_R, PROPORTIONS, STAFF_FOOT, STAFF_TOP, away_from_top = (
    _ref.HAND_R, _ref.HEM_Z, _ref.ORB, _ref.ORB_R, _ref.PROPORTIONS, _ref.STAFF_FOOT, _ref.STAFF_TOP, _ref.away_from_top
)
NAME = 'LegionBishop'


def model(m):
    collectible_plinth(m)

    for side, s in (('L', -1), ('R', 1)):
        x = s * 0.06
        vinyl_boot(f'Foot_{side}', f'Foot_{side}', m['steel'], (x, 0.018, 0.105), sx=0.034, sy=0.052, sz=0.025)
        part(f'Shin_{side}', 'cylinder', f'Shin_{side}', m['armor'], location=(x, 0, 0.165), scale=(0.030, 0.030, 0.106), segments=12)
        part(f'Thigh_{side}', 'cylinder', f'Thigh_{side}', m['dark'], location=(x * 0.96, 0, 0.27), scale=(0.036, 0.036, 0.115), segments=12)
        part(f'Shoulder_{side}', 'sphere', f'UpperArm_{side}', m['trim'], location=(s * 0.172, 0, 0.60), scale=(0.064, 0.068, 0.056), segments=12, rings=6)
        part(f'Arm_{side}', 'cylinder', f'UpperArm_{side}', m['cloth'], location=(s * 0.18, 0, 0.545), rotation=(0, s * 16, 0), scale=(0.032, 0.032, 0.105), segments=12)
        part(f'Sleeve_{side}', 'cone', f'Forearm_{side}', m['cloth'], location=(s * 0.206, 0.01, 0.445), rotation=(0, s * 5, 0), scale=(0.058, 0.054, 0.12), radius_top=0.6, segments=14)
        part(f'Hand_{side}', 'sphere', f'Hand_{side}', m['steel'], location=(s * 0.21, 0.025, 0.352), scale=(0.038, 0.04, 0.038), segments=12, rings=6)

    robe_h = 0.455 - HEM_Z
    open_hem = cc.drop_faces(lambda n: n.z < -0.9)
    part('RiftRobe', 'cone', 'Hips', m['cloth'], location=(0, -0.006, HEM_Z + robe_h / 2), scale=(0.186, 0.168, robe_h), radius_top=0.56,
         segments=20, solidify=0.012, sharp=60, bm_edit=open_hem)
    torus('RobeEmeraldHem', 'Hips', m['glow'], 0.186, 0.008, location=(0, -0.006, HEM_Z + 0.004), squash_y=0.9, segments=20, rings=5)
    torus('GoldBelt', 'Hips', m['trim'], 0.132, 0.018, location=(0, 0.004, 0.448), squash_y=0.90, segments=18, rings=5)
    part('Torso', 'sphere', 'Chest', m['cloth'], location=(0, 0.006, 0.585), scale=(0.136, 0.114, 0.108), segments=18, rings=10)
    part('RiftRune', 'cylinder', 'Chest', m['glow'], location=(0, 0.118, 0.605), rotation=(90, 0, 0), scale=(0.036, 0.036, 0.014), segments=12)
    part('Neck', 'cylinder', 'Neck', m['dark'], location=(0, 0, 0.695), scale=(0.048, 0.048, 0.055), segments=12)

    doom_mask_head(m, 0.815, 1.02, hooded=True, glowing_eyes=True)

    # Tall Golden Rift Staff (Staff_R) + Swirling Emerald Kirby-Krackle Orb (Orb)
    hx, hy, _ = HAND_R
    shaft_h = STAFF_TOP - STAFF_FOOT
    part('StaffShaft', 'cylinder', 'Staff_R', m['trim'], location=(hx, hy, STAFF_FOOT + shaft_h / 2), scale=(0.018, 0.018, shaft_h), segments=12)
    ring_c = (hx, hy, ORB[2] - 0.004)
    torus('StaffCradle', 'Staff_R', m['trim'], 0.064, 0.010, location=ring_c, rotation=(90, 0, 0), segments=16, rings=4,
          bm_edit=cc.cut(away_from_top(44)))
    part('OrbCore', 'sphere', 'Orb', m['glow'], location=ORB, scale=(ORB_R * 1.15, ORB_R * 1.15, ORB_R * 1.15), segments=14, rings=8)
    torus('OrbRiftRing', 'Orb', m['dark'], ORB_R * 1.85, 0.010, location=ORB, rotation=(65, 35, 0), segments=16, rings=4)


def build():
    cc.reset_scene()
    m = legion_materials()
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
        raise RuntimeError(f'legion bishop parts sink into base: {bad}')
    return export_legion('bishop', NAME, rig, body, all_clips)
