"""Soberano del Destino — v2 Sculpted Chibi Vinyl Legion King (Doctor Doom homage, CC-227, NO glass dome)."""
from __future__ import annotations

import cc_rig as cc
from cc_rig import part
from _common import collectible_plinth, curved_tube, doom_mask_head, export_legion, legion_materials, medieval_module, torus, vinyl_boot

_ref = medieval_module('king')
CAPE_TOP, CROWN_Z, HAND_R, PROPORTIONS = _ref.CAPE_TOP, _ref.CROWN_Z, _ref.HAND_R, _ref.PROPORTIONS
NAME = 'LegionKing'


def model(m):
    collectible_plinth(m, royal=True)

    for side, s in (('L', -1), ('R', 1)):
        x = s * 0.075
        vinyl_boot(f'Boot_{side}', f'Foot_{side}', m['steel'], (x, 0.022, 0.106), sx=0.048, sy=0.072, sz=0.042)
        part(f'Shin_{side}', 'cylinder', f'Shin_{side}', m['steel'], location=(x, 0, 0.168), scale=(0.036, 0.038, 0.092), segments=12)
        part(f'Thigh_{side}', 'sphere', f'Thigh_{side}', m['cloth'], location=(x * 0.95, 0, 0.268), scale=(0.052, 0.054, 0.068), segments=12, rings=8)

        tilt = -s * 20
        part(f'Pauldron_{side}', 'sphere', f'UpperArm_{side}', m['steel'], location=(s * 0.196, 0, 0.602), rotation=(0, tilt, 0),
             scale=(0.090, 0.096, 0.076), segments=14, rings=8)
        part(f'PauldronTrim_{side}', 'torus', f'UpperArm_{side}', m['trim'], location=(s * 0.196, 0, 0.59), rotation=(0, tilt, 0),
             scale=(0.088, 0.088, 0.088), radius_top=0.12, segments=14, rings=5)
        part(f'UpperArm_{side}', 'cylinder', f'UpperArm_{side}', m['armor'], location=(s * 0.208, 0, 0.53), rotation=(0, s * 17, 0), scale=(0.044, 0.044, 0.11), segments=12)
        part(f'Vambrace_{side}', 'cylinder', f'Forearm_{side}', m['steel'], location=(s * 0.23, 0.01, 0.432), rotation=(0, s * 5, 0), scale=(0.050, 0.052, 0.105), segments=12)
        part(f'Gauntlet_{side}', 'sphere', f'Hand_{side}', m['steel'], location=(s * 0.235, 0.025, 0.355), scale=(0.050, 0.054, 0.050), segments=12, rings=8)

    # Glowing emerald cosmic orb + Kirby-Krackle dark energy spheres around Left Gauntlet!
    part('DoomMagicFist', 'sphere', 'Hand_L', m['glow'], location=(-0.242, 0.062, 0.362), scale=(0.062, 0.062, 0.062), segments=14, rings=8)
    for idx, (dx, dy, dz, kr) in enumerate(((-0.042, 0.032, 0.045, 0.014), (0.040, 0.025, 0.038, 0.012), (-0.015, 0.052, -0.040, 0.013), (0.038, 0.018, -0.034, 0.010))):
        part(f'Krackle_{idx}', 'sphere', 'Hand_L', m['dark'], location=(-0.242 + dx, 0.062 + dy, 0.362 + dz), scale=(kr, kr, kr), segments=8, rings=5)

    # Smooth Layered Emerald Sovereign Tunic, Rounded Steel Chest & Cloak Clasps + Chain (Zero Boxy Cubes!)
    part('EmeraldTunic', 'cone', 'Hips', m['cloth'], location=(0, 0, 0.305), scale=(0.205, 0.192, 0.245), radius_top=0.72, segments=20)
    torus('Belt', 'Hips', m['dark'], 0.156, 0.020, location=(0, 0.005, 0.422), squash_y=0.90, segments=18, rings=5)
    part('BeltBuckle', 'sphere', 'Hips', m['trim'], location=(0, 0.156, 0.422), scale=(0.038, 0.018, 0.030), segments=10, rings=6)
    part('Waist', 'cylinder', 'Spine', m['cloth'], location=(0, 0, 0.49), scale=(0.146, 0.134, 0.11), segments=16)
    part('ChestArmor', 'sphere', 'Chest', m['steel'], location=(0, 0.008, 0.585), scale=(0.168, 0.138, 0.120), segments=18, rings=10)
    # Dual Round Silver/Gold Cloak Clasps + Curved Chain
    for side, s in (('L', -1), ('R', 1)):
        part(f'DoomClasp_{side}', 'cylinder', 'Chest', m['steel'], location=(s * 0.095, 0.126, 0.628), rotation=(90, 0, 0), scale=(0.032, 0.032, 0.016), segments=14)
        torus(f'ClaspRim_{side}', 'Chest', m['trim'], 0.032, 0.006, location=(s * 0.095, 0.132, 0.628), rotation=(90, 0, 0), segments=14, rings=4)
    curved_tube('CloakChain', 'Chest', m['steel'], [(-0.090, 0.136, 0.626), (0.0, 0.154, 0.592), (0.090, 0.136, 0.626)], [0.009, 0.010, 0.009], res_u=6, bevel_res=2)
    part('Collar', 'cylinder', 'Neck', m['dark'], location=(0, 0, 0.672), scale=(0.072, 0.072, 0.055), segments=14)

    # Billowing Emerald Sovereign Cloak (Cape bone)
    back_only = cc.cut(lambda co: co.y < 0.2)
    part('Cape', 'cone', 'Cape', m['cloth'], location=(0, -0.02, 0.405), scale=(0.264, 0.238, 0.44), radius_top=0.52,
         segments=20, solidify=0.014, sharp=60, bm_edit=back_only)
    torus('CapeTrim', 'Cape', m['trim'], 0.264, 0.009, location=(0, -0.02, 0.186), squash_y=0.9, segments=20, rings=4,
          bm_edit=cc.cut(lambda co: co.y < 0.2))

    # v2 Sculpted Organic Brushed-Steel Iron Mask + Draped Emerald Hood!
    doom_mask_head(m, 0.79, 1.12, hooded=True, glowing_eyes=True)

    # Royal Emerald-Gold Sovereign Crest (Crown socket)
    torus('CrownRing', 'Crown', m['trim'], 0.118, 0.014, location=(0, 0, CROWN_Z + 0.068), squash_y=0.95, segments=18, rings=5)
    part('CrownGem', 'sphere', 'Crown', m['glow'], location=(0, 0.116, CROWN_Z + 0.072), scale=(0.028, 0.018, 0.036), segments=10, rings=6)

    # Blazing Emerald Cosmic Greatsword (Weapon_R)
    hx, hy, hz = HAND_R

    def tip(bm):
        for v in bm.verts:
            if v.co.y > 0:
                v.co.z *= 0.12
                v.co.x *= 0.45

    part('Grip', 'cylinder', 'Weapon_R', m['dark'], location=(hx, hy + 0.012, hz), rotation=(-90, 0, 0), scale=(0.018, 0.018, 0.092), segments=12)
    part('Guard', 'sphere', 'Weapon_R', m['trim'], location=(hx, hy + 0.062, hz), scale=(0.024, 0.022, 0.092), segments=12, rings=6)
    part('BladeSteel', 'box', 'Weapon_R', m['steel'], location=(hx, hy + 0.23, hz), scale=(0.016, 0.30, 0.044), bevel=0.005, bm_edit=tip)
    part('BladeEmerald', 'box', 'Weapon_R', m['glow'], location=(hx, hy + 0.26, hz), scale=(0.011, 0.36, 0.062), bevel=0.003, bm_edit=tip)


def build():
    cc.reset_scene()
    m = legion_materials()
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
        raise RuntimeError(f'legion king parts sink into base: {bad}')
    return export_legion('king', NAME, rig, body, all_clips)
