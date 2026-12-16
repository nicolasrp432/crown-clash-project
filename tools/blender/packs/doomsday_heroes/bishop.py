"""Hechicero Supremo — v2 Sculpted Chibi Vinyl Heroic Bishop (CC-227, NO glass dome)."""
from __future__ import annotations

import cc_rig as cc
from cc_rig import part
from _common import collectible_plinth, export_hero, hero_materials, medieval_module, sculpted_vinyl_head, torus, vinyl_boot

_ref = medieval_module('bishop')
HAND_R, HEM_Z, ORB, ORB_R, PROPORTIONS, STAFF_FOOT, STAFF_TOP, away_from_top = (
    _ref.HAND_R, _ref.HEM_Z, _ref.ORB, _ref.ORB_R, _ref.PROPORTIONS, _ref.STAFF_FOOT, _ref.STAFF_TOP, _ref.away_from_top
)
NAME = 'HeroBishop'


def model(m):
    collectible_plinth(m)

    for side, s in (('L', -1), ('R', 1)):
        x = s * 0.06
        vinyl_boot(f'Foot_{side}', f'Foot_{side}', m['dark'], (x, 0.018, 0.105), sx=0.034, sy=0.052, sz=0.025)
        part(f'Shin_{side}', 'cylinder', f'Shin_{side}', m['armor'], location=(x, 0, 0.165), scale=(0.030, 0.030, 0.106), segments=12)
        part(f'Thigh_{side}', 'cylinder', f'Thigh_{side}', m['armor'], location=(x * 0.96, 0, 0.27), scale=(0.036, 0.036, 0.115), segments=12)
        part(f'Shoulder_{side}', 'sphere', f'UpperArm_{side}', m['cloth'], location=(s * 0.172, 0, 0.60), scale=(0.062, 0.066, 0.056), segments=12, rings=6)
        part(f'Arm_{side}', 'cylinder', f'UpperArm_{side}', m['armor'], location=(s * 0.18, 0, 0.545), rotation=(0, s * 16, 0), scale=(0.032, 0.032, 0.105), segments=12)
        part(f'Sleeve_{side}', 'cone', f'Forearm_{side}', m['armor'], location=(s * 0.206, 0.01, 0.445), rotation=(0, s * 5, 0), scale=(0.056, 0.054, 0.12), radius_top=0.6, segments=14)
        part(f'Hand_{side}', 'sphere', f'Hand_{side}', m['skin'], location=(s * 0.21, 0.025, 0.352), scale=(0.038, 0.04, 0.038), segments=12, rings=6)

    robe_h = 0.455 - HEM_Z
    open_hem = cc.drop_faces(lambda n: n.z < -0.9)
    part('MysticRobe', 'cone', 'Hips', m['armor'], location=(0, -0.006, HEM_Z + robe_h / 2), scale=(0.186, 0.168, robe_h), radius_top=0.56,
         segments=20, solidify=0.012, sharp=60, bm_edit=open_hem)
    torus('RobeGoldHem', 'Hips', m['trim'], 0.186, 0.008, location=(0, -0.006, HEM_Z + 0.004), squash_y=0.9, segments=20, rings=5)
    torus('SashBelt', 'Hips', m['cloth'], 0.132, 0.020, location=(0, 0.004, 0.448), squash_y=0.90, segments=18, rings=5)
    part('Torso', 'sphere', 'Chest', m['armor'], location=(0, 0.006, 0.585), scale=(0.136, 0.114, 0.108), segments=18, rings=10)
    # Golden Mystic Eye Medallion on chest
    part('EyeAmulet', 'cylinder', 'Chest', m['trim'], location=(0, 0.116, 0.608), rotation=(90, 0, 0), scale=(0.044, 0.044, 0.016), segments=16)
    part('EyeAmuletGlow', 'sphere', 'Chest', m['glow'], location=(0, 0.126, 0.608), scale=(0.020, 0.012, 0.020), segments=10, rings=6)
    # Iconic High Upturned Crimson Levitation Collar framing the head!
    part('HighCollar', 'cone', 'Chest', m['cloth'], location=(0, -0.042, 0.785), rotation=(18, 0, 0),
         scale=(0.195, 0.095, 0.245), radius_top=1.30, segments=16, solidify=0.014, bm_edit=cc.cut(lambda co: co.y < 0.15))
    part('Neck', 'cylinder', 'Neck', m['skin'], location=(0, 0, 0.695), scale=(0.048, 0.048, 0.055), segments=12)

    # v2 Sculpted chibi sorcerer head + dark hair + silver temples + goatee!
    sculpted_vinyl_head(m, 0.82, 1.03, helmet='sorcerer', smile='hero', hair_mat=m['hair'])

    # Golden Relic Staff (Staff_R) + Swirling Geometric Mandala Spell Orb (Orb)
    hx, hy, _ = HAND_R
    shaft_h = STAFF_TOP - STAFF_FOOT
    part('StaffShaft', 'cylinder', 'Staff_R', m['trim'], location=(hx, hy, STAFF_FOOT + shaft_h / 2), scale=(0.018, 0.018, shaft_h), segments=12)
    ring_c = (hx, hy, ORB[2] - 0.004)
    torus('MandalaOuter', 'Orb', m['glow'], ORB_R * 2.15, 0.010, location=ORB, rotation=(90, 0, 0), segments=20, rings=5)
    torus('MandalaInner', 'Orb', m['trim'], ORB_R * 1.45, 0.008, location=ORB, rotation=(90, 45, 0), segments=4, rings=4)
    part('OrbCore', 'sphere', 'Orb', m['glow'], location=ORB, scale=(ORB_R * 0.95, ORB_R * 0.95, ORB_R * 0.95), segments=12, rings=6)
    torus('StaffCradle', 'Staff_R', m['trim'], 0.062, 0.01, location=ring_c, rotation=(90, 0, 0), segments=14, rings=4,
          bm_edit=cc.cut(away_from_top(44)))


def build():
    cc.reset_scene()
    m = hero_materials()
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
        raise RuntimeError(f'hero bishop parts sink into base: {bad}')
    return export_hero('bishop', NAME, rig, body, all_clips)
