"""Titán Soberano — Orbital Mechs King (CC-202).

Run:  npm run blender:build -- --pack orbital king
Out:  assets/blender/orbital/king.blend, public/models/orbital/king.glb, src/scene/characters/orbital/king.manifest.json
"""
from __future__ import annotations

import math

import cc_rig as cc
from cc_rig import part
from _common import export_orbital, medieval_module, orbital_materials, tech_base, torus

_ref = medieval_module('king')
CAPE_TOP, CROWN_Z, HAND_R, PROPORTIONS, ring_points = _ref.CAPE_TOP, _ref.CROWN_Z, _ref.HAND_R, _ref.PROPORTIONS, _ref.ring_points

NAME = 'OrbitalKing'


def model(m):
    tech_base(m, royal=True)

    for side, s in (('L', -1), ('R', 1)):
        x = s * 0.075
        part(f'Boot_{side}', 'box', f'Foot_{side}', m['dark'], location=(x, 0.028, 0.104), scale=(0.072, 0.14, 0.048), bevel=0.014)
        part(f'Shin_{side}', 'box', f'Shin_{side}', m['armor'], location=(x, 0, 0.16), scale=(0.068, 0.074, 0.1), bevel=0.012)
        part(f'Thigh_{side}', 'cylinder', f'Thigh_{side}', m['dark'], location=(x * 0.95, 0, 0.26), scale=(0.048, 0.05, 0.12), segments=8)

        # Towering royal command shoulder pylons + armored arms.
        tilt = -s * 20
        part(f'Pauldron_{side}', 'box', f'UpperArm_{side}', m['armor'], location=(s * 0.194, 0, 0.605), rotation=(0, tilt, 0),
             scale=(0.122, 0.14, 0.092), bevel=0.018)
        part(f'Pylon_{side}', 'box', f'UpperArm_{side}', m['cloth'], location=(s * 0.215, 0, 0.665), rotation=(0, -s * 12, 0),
             scale=(0.052, 0.09, 0.075), bevel=0.01)
        part(f'PylonGlow_{side}', 'box', f'UpperArm_{side}', m['glow'], location=(s * 0.215, 0.048, 0.665), rotation=(0, -s * 12, 0),
             scale=(0.032, 0.01, 0.055))
        part(f'UpperArm_{side}', 'cylinder', f'UpperArm_{side}', m['dark'], location=(s * 0.208, 0, 0.53), rotation=(0, s * 17, 0), scale=(0.036, 0.036, 0.11), segments=8)
        part(f'Vambrace_{side}', 'box', f'Forearm_{side}', m['armor'], location=(s * 0.23, 0.01, 0.432), rotation=(0, s * 5, 0), scale=(0.068, 0.07, 0.104), bevel=0.012)
        part(f'Gauntlet_{side}', 'box', f'Hand_{side}', m['dark'], location=(s * 0.235, 0.025, 0.355), scale=(0.062, 0.068, 0.06), bevel=0.012)

    # --- Armored Sovereign Skirt & Command Belt (keeps exact clearance).
    part('CommandSkirt', 'cone', 'Hips', m['cloth'], location=(0, 0, 0.305), scale=(0.195, 0.185, 0.245), radius_top=0.72, segments=10, bevel=0.008)
    part('SkirtPlateFront', 'box', 'Hips', m['armor'], location=(0, 0.165, 0.305), rotation=(10, 0, 0), scale=(0.078, 0.018, 0.22), bevel=0.006)
    part('SkirtGlowStrip', 'box', 'Hips', m['glow'], location=(0, 0.178, 0.305), rotation=(10, 0, 0), scale=(0.018, 0.008, 0.19))
    part('Belt', 'box', 'Hips', m['dark'], location=(0, 0.005, 0.42), scale=(0.245, 0.225, 0.042), bevel=0.01)
    part('BeltBuckle', 'box', 'Hips', m['trim'], location=(0, 0.125, 0.42), scale=(0.066, 0.022, 0.046), bevel=0.008)
    part('BuckleGlow', 'box', 'Hips', m['glow'], location=(0, 0.138, 0.42), scale=(0.032, 0.008, 0.022))

    # --- Barrel-chested Command Titan Torso with Reactor Sun Emblem.
    part('TorsoChassis', 'box', 'Chest', m['armor'], location=(0, 0.024, 0.54), scale=(0.285, 0.245, 0.195), bevel=0.032)
    part('ChestPlastron', 'box', 'Chest', m['cloth'], location=(0, 0.145, 0.55), rotation=(-10, 0, 0), scale=(0.195, 0.034, 0.135), bevel=0.01)
    torus('ReactorRim', 'Chest', m['trim'], 0.048, 0.01, location=(0, 0.166, 0.558), rotation=(80, 0, 0), segments=12, rings=4)
    part('ReactorCore', 'cylinder', 'Chest', m['glow'], location=(0, 0.17, 0.558), rotation=(80, 0, 0), scale=(0.036, 0.036, 0.014), segments=12)
    part('CollarGuard', 'cylinder', 'Chest', m['dark'], location=(0, 0, 0.642), scale=(0.13, 0.12, 0.035), segments=10, bevel=0.008)
    part('Neck', 'cylinder', 'Neck', m['steel'], location=(0, 0, 0.675), scale=(0.044, 0.044, 0.06), segments=8)

    # --- Armored Energy Cape (Cape socket).
    back_only = cc.cut(lambda co: co.y < 0.2)
    part('EnergyCape', 'cone', 'Cape', m['cloth'], location=(0, -0.02, 0.405), scale=(0.255, 0.23, 0.44), radius_top=0.52,
         segments=12, solidify=0.012, sharp=60, bm_edit=back_only)
    torus('CapeEnergyHem', 'Cape', m['glow'], 0.256, 0.008, location=(0, -0.02, 0.186), squash_y=0.9, segments=12, rings=4,
          bm_edit=cc.cut(lambda co: co.y < 0.2))

    # --- Command Mech Head with V-Visor.
    part('HeadShell', 'box', 'Head', m['armor'], location=(0, 0.01, 0.79), scale=(0.205, 0.215, 0.18), bevel=0.038)
    part('JawPlate', 'box', 'Head', m['dark'], location=(0, 0.088, 0.728), scale=(0.145, 0.085, 0.06), bevel=0.016)
    part('VisorHousing', 'box', 'Head', m['dark'], location=(0, 0.112, 0.798), scale=(0.165, 0.026, 0.058), bevel=0.008)
    part('VisorGlow', 'box', 'Head', m['glow'], location=(0, 0.125, 0.798), scale=(0.142, 0.012, 0.026), bevel=0.004)

    # --- Holographic Sovereign Crown (Crown socket: oversized & unmistakable from strategic camera).
    torus('CrownRing', 'Crown', m['trim'], 0.132, 0.016, location=(0, 0, CROWN_Z + 0.022), squash_y=0.96, segments=12, rings=4)
    torus('CrownHoloHalo', 'Crown', m['glow'], 0.142, 0.009, location=(0, 0, CROWN_Z + 0.075), squash_y=0.96, segments=16, rings=4)
    for i, a, (x, y, _) in ring_points(5, 0.132, 0.0):
        tilt = 15.0
        part(f'CrownFin_{i}', 'cone', 'Crown', m['trim'], location=(x * 1.04, y, CROWN_Z + 0.125),
             rotation=(-tilt * math.cos(a), tilt * math.sin(a), 0), scale=(0.032, 0.02, 0.105), radius_top=0.0, segments=4, sharp=30)
        part(f'CrownNode_{i}', 'sphere', 'Crown', m['glow'], location=(x * 1.2, y * 1.16, CROWN_Z + 0.184),
             scale=(0.022 if i == 0 else 0.017, 0.022 if i == 0 else 0.017, 0.022 if i == 0 else 0.017), segments=6, rings=4)
    part('CrownCore', 'box', 'Crown', m['glow'], location=(0, 0.14, CROWN_Z + 0.045), scale=(0.036, 0.014, 0.036), rotation=(0, 45, 0))

    # --- Plasma Greatsword (Weapon_R socket).
    hx, hy, hz = HAND_R

    def point_tip(bm):
        for v in bm.verts:
            if v.co.y > 0:
                v.co.z *= 0.14
                v.co.x *= 0.5

    part('Grip', 'cylinder', 'Weapon_R', m['dark'], location=(hx, hy + 0.012, hz), rotation=(-90, 0, 0), scale=(0.017, 0.017, 0.088), segments=8)
    part('Pommel', 'box', 'Weapon_R', m['trim'], location=(hx, hy - 0.04, hz), scale=(0.036, 0.032, 0.036), bevel=0.008)
    part('EmitterGuard', 'box', 'Weapon_R', m['trim'], location=(hx, hy + 0.06, hz), scale=(0.03, 0.028, 0.155), bevel=0.008)
    part('BladeCore', 'box', 'Weapon_R', m['steel'], location=(hx, hy + 0.21, hz), scale=(0.014, 0.26, 0.026), bevel=0.003)
    part('PlasmaBlade', 'box', 'Weapon_R', m['glow'], location=(hx, hy + 0.25, hz), scale=(0.009, 0.34, 0.054), bevel=0.002, bm_edit=point_tip)


def build():
    cc.reset_scene()
    m = orbital_materials()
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
        raise RuntimeError(f'orbital king parts sink into base: {bad}')
    return export_orbital('king', NAME, rig, body, all_clips)
