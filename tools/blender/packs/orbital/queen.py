"""Valquiria Exo-Frame — Orbital Mechs Queen (CC-202).

Run:  npm run blender:build -- --pack orbital queen
Out:  assets/blender/orbital/queen.blend, public/models/orbital/queen.glb, src/scene/characters/orbital/queen.manifest.json
"""
from __future__ import annotations

import math

from mathutils import Vector

import cc_rig as cc
from cc_rig import part
from _common import export_orbital, medieval_module, orbital_materials, tech_base, torus

_ref = medieval_module('queen')
CAPE_HEM_FROM, CAPE_HEM_Z, CAPE_TOP, CROWN_Z, HAND_R, HEM_Z, PROPORTIONS = _ref.CAPE_HEM_FROM, _ref.CAPE_HEM_Z, _ref.CAPE_TOP, _ref.CROWN_Z, _ref.HAND_R, _ref.HEM_Z, _ref.PROPORTIONS
away_from_front, ring_points, v_slit = _ref.away_from_front, _ref.ring_points, _ref.v_slit

NAME = 'OrbitalQueen'


def model(m):
    tech_base(m, royal=True)

    for side, s in (('L', -1), ('R', 1)):
        x = s * 0.065
        part(f'Sabaton_{side}', 'box', f'Foot_{side}', m['steel'], location=(x, 0.028, 0.1), scale=(0.056, 0.125, 0.04), bevel=0.012)
        part(f'Greave_{side}', 'cone', f'Shin_{side}', m['armor'], location=(x, 0.004, 0.162), scale=(0.032, 0.035, 0.1), radius_top=1.18, segments=8)
        part(f'Knee_{side}', 'box', f'Shin_{side}', m['glow'], location=(x, 0.025, 0.212), scale=(0.026, 0.018, 0.026), bevel=0.005)
        part(f'Thigh_{side}', 'cylinder', f'Thigh_{side}', m['dark'], location=(x * 0.97, 0, 0.27), scale=(0.036, 0.038, 0.12), segments=8)

        # Sleek swept exo-pauldrons + agile forearms.
        tilt = -s * 24
        part(f'Pauldron_{side}', 'box', f'UpperArm_{side}', m['armor'], location=(s * 0.172, 0, 0.625), rotation=(0, tilt, 0),
             scale=(0.095, 0.105, 0.065), bevel=0.014)
        part(f'PauldronWing_{side}', 'box', f'UpperArm_{side}', m['cloth'], location=(s * 0.195, -0.01, 0.655), rotation=(0, -s * 35, 0),
             scale=(0.065, 0.05, 0.016), bevel=0.004)
        part(f'UpperArm_{side}', 'cylinder', f'UpperArm_{side}', m['dark'], location=(s * 0.186, 0, 0.552), rotation=(0, s * 16, 0), scale=(0.028, 0.028, 0.1), segments=8)
        part(f'Vambrace_{side}', 'box', f'Forearm_{side}', m['armor'], location=(s * 0.21, 0.01, 0.437), rotation=(0, s * 5, 0), scale=(0.048, 0.052, 0.1), bevel=0.01)
        part(f'Gauntlet_{side}', 'box', f'Hand_{side}', m['dark'], location=(s * 0.215, 0.025, 0.358), scale=(0.048, 0.054, 0.05), bevel=0.01)

    # --- Split Exo-Tassets (open front V so agile legs show).
    open_front = v_slit(45, 20)
    skirt_h = 0.445 - HEM_Z
    part('ExoSkirt', 'cone', 'Hips', m['cloth'], location=(0, -0.004, (0.445 + HEM_Z) / 2), scale=(0.205, 0.195, skirt_h), radius_top=0.102 / 0.205,
         segments=14, solidify=0.01, sharp=60, bm_edit=open_front)
    torus('SkirtGlowHem', 'Hips', m['glow'], 0.206, 0.007, location=(0, -0.004, HEM_Z), squash_y=0.95, segments=14, rings=4, bm_edit=cc.cut(away_from_front(36)))
    part('HipChassis', 'cone', 'Hips', m['armor'], location=(0, 0.002, 0.405), scale=(0.118, 0.108, 0.08), radius_top=0.84, segments=10)
    part('BeltCore', 'box', 'Hips', m['glow'], location=(0, 0.098, 0.445), scale=(0.032, 0.012, 0.024), rotation=(0, 45, 0))

    # --- Sleek Valkyrie Exo-Bodice + Swept Aero Wing-Collar (signature Queen silhouette).
    part('WaistCore', 'cone', 'Spine', m['dark'], location=(0, 0.004, 0.505), scale=(0.092, 0.082, 0.12), radius_top=1.2, segments=10)
    part('ChestFrame', 'box', 'Chest', m['armor'], location=(0, 0.016, 0.592), scale=(0.205, 0.175, 0.145), bevel=0.028)
    part('ChestChevron', 'box', 'Chest', m['glow'], location=(0, 0.108, 0.585), rotation=(-8, 45, 0), scale=(0.042, 0.012, 0.042))
    torus('NeckRing', 'Chest', m['trim'], 0.058, 0.008, location=(0, 0.006, 0.665), squash_y=0.95, segments=12, rings=4)
    part('Neck', 'cylinder', 'Neck', m['steel'], location=(0, 0, 0.69), scale=(0.032, 0.032, 0.06), segments=8)

    # Twin sweeping holographic aero wing-fins behind the shoulders (the Sci-Fi Queen collar).
    for side, s in (('L', -1), ('R', 1)):
        part(f'AeroWing_{side}', 'box', 'Chest', m['armor'], location=(s * 0.145, -0.08, 0.77), rotation=(18, -s * 24, s * 14),
             scale=(0.15, 0.016, 0.24), bevel=0.005)
        part(f'AeroWingGlow_{side}', 'box', 'Chest', m['glow'], location=(s * 0.165, -0.078, 0.79), rotation=(18, -s * 24, s * 14),
             scale=(0.024, 0.022, 0.22))

    # --- Cape (Cape socket): sleek wing-shroud.
    def cape_shape(bm):
        cc.cut(lambda co: co.y < 0.15)(bm)
        for v in bm.verts:
            if v.co.z < 0:
                a = abs(math.atan2(v.co.x, v.co.y))
                b = math.radians(CAPE_HEM_FROM) + (a - math.pi / 2) * (math.pi - math.radians(CAPE_HEM_FROM)) / (math.pi / 2)
                r = math.hypot(v.co.x, v.co.y)
                v.co.x, v.co.y = math.copysign(math.sin(b) * r, v.co.x), math.cos(b) * r

    cape_h = CAPE_TOP[2] - CAPE_HEM_Z
    part('HoloCape', 'cone', 'Cape', m['cloth'], location=(0, -0.02, CAPE_HEM_Z + cape_h / 2), scale=(0.24, 0.22, cape_h),
         radius_top=0.11 / 0.24, segments=14, solidify=0.01, sharp=60, bm_edit=cape_shape)

    # --- Sleek Valkyrie Helmet with wrap-around Visor.
    part('HeadHelm', 'box', 'Head', m['armor'], location=(0, 0.008, 0.818), scale=(0.165, 0.185, 0.168), bevel=0.044)
    part('VisorHousing', 'box', 'Head', m['dark'], location=(0, 0.095, 0.822), scale=(0.138, 0.024, 0.046), bevel=0.008)
    part('VisorGlow', 'box', 'Head', m['glow'], location=(0, 0.106, 0.822), scale=(0.122, 0.012, 0.02), bevel=0.004)
    part('HairPlume', 'cone', 'Head', m['cloth'], location=(0, -0.095, 0.805), rotation=(42, 0, 0), scale=(0.048, 0.042, 0.14), radius_top=0.25, segments=8)

    # --- Valkyrie Diadem Crown (Crown socket).
    torus('DiademBand', 'Crown', m['trim'], 0.098, 0.012, location=(0, 0, CROWN_Z + 0.014), squash_y=0.95, segments=12, rings=4)
    for i, a, (x, y, _) in ring_points(5, 0.098, 0.0):
        tall = 0.155 if i == 0 else 0.115
        part(f'DiademSpire_{i}', 'cone', 'Crown', m['trim'], location=(x * 1.02, y, CROWN_Z + tall * 0.55),
             rotation=(-10 * math.cos(a), 10 * math.sin(a), 0), scale=(0.02, 0.014, tall), radius_top=0.0, segments=4, sharp=30)
        part(f'DiademGem_{i}', 'sphere', 'Crown', m['glow'], location=(x * 1.08, y * 1.05, CROWN_Z + tall + 0.01),
             scale=(0.016 if i == 0 else 0.012, 0.016 if i == 0 else 0.012, 0.016 if i == 0 else 0.012), segments=6, rings=4)

    # --- Slender Plasma Rapier (Weapon_R socket).
    hx, hy, hz = HAND_R

    def point_tip(bm):
        for v in bm.verts:
            if v.co.y > 0:
                v.co.z *= 0.12
                v.co.x *= 0.5

    part('Grip', 'cylinder', 'Weapon_R', m['dark'], location=(hx, hy + 0.01, hz), rotation=(-90, 0, 0), scale=(0.013, 0.013, 0.08), segments=8)
    part('Guard', 'box', 'Weapon_R', m['trim'], location=(hx, hy + 0.052, hz), scale=(0.022, 0.02, 0.125), bevel=0.006)
    part('BladeCore', 'box', 'Weapon_R', m['steel'], location=(hx, hy + 0.22, hz), scale=(0.01, 0.30, 0.016), bevel=0.002)
    part('PlasmaRapier', 'box', 'Weapon_R', m['glow'], location=(hx, hy + 0.26, hz), scale=(0.007, 0.40, 0.034), bevel=0.002, bm_edit=point_tip)


def build():
    cc.reset_scene()
    m = orbital_materials()
    bones = cc.humanoid_bones(PROPORTIONS)
    cc.add_anchor(bones, 'Weapon_R', 'Hand_R', HAND_R, (HAND_R[0], HAND_R[1] + 0.1, HAND_R[2]))
    cc.add_anchor(bones, 'Cape', 'Chest', CAPE_TOP, (0, -0.15, 0.16))
    cc.add_anchor(bones, 'Crown', 'Head', (0, 0, CROWN_Z), (0, 0, CROWN_Z + 0.15))
    rig = cc.build_armature(NAME, bones)
    model(m)
    body = cc.bind_parts(NAME, rig)
    from queen_anim import clips
    all_clips = clips()
    cc.author_clips(rig, all_clips)
    bad = cc.clearance(rig, body, all_clips, floor=PROPORTIONS.base_top - 0.001, exempt=('Root', 'Weapon_R'))
    if bad:
        raise RuntimeError(f'orbital queen parts sink into base: {bad}')
    return export_orbital('queen', NAME, rig, body, all_clips)
