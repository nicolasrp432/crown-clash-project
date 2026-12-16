"""Capitán Estelar — v2 Sculpted Chibi Vinyl Heroic King (CC-227, NO glass dome)."""
from __future__ import annotations

import cc_rig as cc
from cc_rig import part
from _common import collectible_plinth, export_hero, hero_materials, medieval_module, sculpted_vinyl_head, torus, vinyl_boot

_ref = medieval_module('king')
CAPE_TOP, CROWN_Z, HAND_R, PROPORTIONS = _ref.CAPE_TOP, _ref.CROWN_Z, _ref.HAND_R, _ref.PROPORTIONS
NAME = 'HeroKing'


def model(m):
    collectible_plinth(m, royal=True)

    for side, s in (('L', -1), ('R', 1)):
        x = s * 0.075
        vinyl_boot(f'Boot_{side}', f'Foot_{side}', m['cloth'], (x, 0.022, 0.106), sx=0.048, sy=0.072, sz=0.042)
        part(f'Shin_{side}', 'cylinder', f'Shin_{side}', m['cloth'], location=(x, 0, 0.168), scale=(0.036, 0.038, 0.092), segments=12)
        part(f'Thigh_{side}', 'sphere', f'Thigh_{side}', m['armor'], location=(x * 0.95, 0, 0.268), scale=(0.052, 0.054, 0.068), segments=12, rings=8)

        tilt = -s * 20
        part(f'Pauldron_{side}', 'sphere', f'UpperArm_{side}', m['armor'], location=(s * 0.194, 0, 0.602), rotation=(0, tilt, 0),
             scale=(0.088, 0.092, 0.076), segments=14, rings=8)
        part(f'PauldronTrim_{side}', 'torus', f'UpperArm_{side}', m['steel'], location=(s * 0.194, 0, 0.59), rotation=(0, tilt, 0),
             scale=(0.086, 0.086, 0.086), radius_top=0.14, segments=14, rings=5)
        part(f'UpperArm_{side}', 'cylinder', f'UpperArm_{side}', m['armor'], location=(s * 0.208, 0, 0.53), rotation=(0, s * 17, 0), scale=(0.042, 0.042, 0.11), segments=12)
        part(f'Vambrace_{side}', 'cylinder', f'Forearm_{side}', m['cloth'], location=(s * 0.23, 0.01, 0.432), rotation=(0, s * 5, 0), scale=(0.048, 0.05, 0.105), segments=12)
        part(f'Glove_{side}', 'sphere', f'Hand_{side}', m['cloth'], location=(s * 0.235, 0.025, 0.355), scale=(0.048, 0.052, 0.048), segments=12, rings=8)

    # Concentric Tri-Ring Hero Shield strapped on Left Forearm
    part('CapShieldOuter', 'cylinder', 'Forearm_L', m['cloth'], location=(-0.275, 0.03, 0.43), rotation=(0, 90, 0), scale=(0.175, 0.175, 0.024), segments=22, bevel=0.008)
    torus('CapShieldWhite', 'Forearm_L', m['pearl'], 0.132, 0.019, location=(-0.286, 0.03, 0.43), rotation=(0, 90, 0), segments=22, rings=5)
    part('CapShieldBlue', 'cylinder', 'Forearm_L', m['armor'], location=(-0.290, 0.03, 0.43), rotation=(0, 90, 0), scale=(0.086, 0.086, 0.014), segments=18)
    part('CapShieldStar', 'cylinder', 'Forearm_L', m['steel'], location=(-0.298, 0.03, 0.43), rotation=(0, 90, 0), scale=(0.048, 0.048, 0.010), segments=5)

    # Smooth Rounded Chibi Hero Torso (Zero Boxy Cubes)
    part('Hips', 'sphere', 'Hips', m['armor'], location=(0, 0, 0.355), scale=(0.162, 0.142, 0.092), segments=16, rings=10)
    torus('Belt', 'Hips', m['trim'], 0.156, 0.020, location=(0, 0.004, 0.422), squash_y=0.90, segments=18, rings=6)
    part('BeltBuckle', 'sphere', 'Hips', m['glow'], location=(0, 0.154, 0.422), scale=(0.036, 0.016, 0.028), segments=10, rings=6)
    part('Waist', 'cylinder', 'Spine', m['cloth'], location=(0, 0, 0.488), scale=(0.142, 0.128, 0.098), segments=16)
    part('Chest', 'sphere', 'Chest', m['armor'], location=(0, 0.008, 0.585), scale=(0.168, 0.136, 0.118), segments=18, rings=10)
    part('ChestStar', 'cylinder', 'Chest', m['steel'], location=(0, 0.142, 0.592), rotation=(90, 0, 0), scale=(0.056, 0.056, 0.016), segments=5)
    part('ChestStarGlow', 'sphere', 'Chest', m['glow'], location=(0, 0.152, 0.592), scale=(0.022, 0.012, 0.022), segments=10, rings=6)
    part('Collar', 'cylinder', 'Neck', m['steel'], location=(0, 0, 0.672), scale=(0.068, 0.068, 0.055), segments=14)

    # Flowing crimson vinyl cape (Cape bone)
    back_only = cc.cut(lambda co: co.y < 0.2)
    part('Cape', 'cone', 'Cape', m['cloth'], location=(0, -0.02, 0.405), scale=(0.252, 0.226, 0.44), radius_top=0.52,
         segments=18, solidify=0.012, sharp=60, bm_edit=back_only)
    torus('CapeTrim', 'Cape', m['trim'], 0.254, 0.009, location=(0, -0.02, 0.186), squash_y=0.9, segments=18, rings=4,
          bm_edit=cc.cut(lambda co: co.y < 0.2))

    # v2 Sculpted Monopoly GO! Chibi Winged-Helmet Head
    sculpted_vinyl_head(m, 0.79, 1.12, helmet='cap', smile='hero')

    # Royal Gold Star-Crest Halo (Crown socket)
    torus('CrownRing', 'Crown', m['trim'], 0.112, 0.014, location=(0, 0, CROWN_Z + 0.044), squash_y=0.95, segments=18, rings=5)
    part('CrownStar', 'cylinder', 'Crown', m['glow'], location=(0, 0.112, CROWN_Z + 0.068), rotation=(90, 0, 0), scale=(0.036, 0.036, 0.014), segments=5)

    # Radiant Vibranium Hero Greatsword (Weapon_R)
    hx, hy, hz = HAND_R

    def tip(bm):
        for v in bm.verts:
            if v.co.y > 0:
                v.co.z *= 0.15
                v.co.x *= 0.45

    part('Grip', 'cylinder', 'Weapon_R', m['dark'], location=(hx, hy + 0.012, hz), rotation=(-90, 0, 0), scale=(0.018, 0.018, 0.092), segments=12)
    part('Guard', 'sphere', 'Weapon_R', m['trim'], location=(hx, hy + 0.062, hz), scale=(0.024, 0.022, 0.090), segments=12, rings=6)
    part('BladeSteel', 'box', 'Weapon_R', m['steel'], location=(hx, hy + 0.23, hz), scale=(0.016, 0.30, 0.044), bevel=0.005, bm_edit=tip)
    part('BladeEnergy', 'box', 'Weapon_R', m['glow'], location=(hx, hy + 0.25, hz), scale=(0.011, 0.34, 0.058), bevel=0.003, bm_edit=tip)


def build():
    cc.reset_scene()
    m = hero_materials()
    bones = cc.humanoid_bones(PROPORTIONS)
    cc.add_anchor(bones, 'Weapon_R', 'Hand_R', HAND_R, (HAND_R[0], HAND_R[1] + 0.1, HAND_R[2]))
    cc.add_anchor(bones, 'Cape', 'Chest', CAPE_TOP, (0, -0.16, 0.2))
    cc.add_anchor(bones, 'Crown', 'Head', (0, 0, CROWN_Z), (0, 0, CROWN_Z + 0.15))
    rig = cc.build_armature(NAME, bones)
    model(m)
    body = cc.bind_parts(NAME, rig)
    from king_anim import clips
    all_clips = clips()
    cc.author_clips(rig, all_clips)
    bad = cc.clearance(rig, body, all_clips, floor=PROPORTIONS.base_top - 0.001, exempt=('Root', 'Weapon_R'))
    if bad:
        raise RuntimeError(f'hero king parts sink into base: {bad}')
    return export_hero('king', NAME, rig, body, all_clips)
