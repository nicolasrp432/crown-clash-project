"""Tecnopsión — Orbital Mechs Bishop (CC-202).

Run:  npm run blender:build -- --pack orbital bishop
Out:  assets/blender/orbital/bishop.blend, public/models/orbital/bishop.glb, src/scene/characters/orbital/bishop.manifest.json
"""
from __future__ import annotations

import math

import cc_rig as cc
from cc_rig import part
from _common import export_orbital, medieval_module, orbital_materials, tech_base, torus

_ref = medieval_module('bishop')
HAND_R, HEM_Z, MITRE_H, MITRE_Z, ORB, ORB_R, PROPORTIONS, STAFF_FOOT, STAFF_TOP, away_from_top = (
    _ref.HAND_R, _ref.HEM_Z, _ref.MITRE_H, _ref.MITRE_Z, _ref.ORB, _ref.ORB_R, _ref.PROPORTIONS, _ref.STAFF_FOOT, _ref.STAFF_TOP, _ref.away_from_top
)

NAME = 'OrbitalBishop'


def model(m):
    tech_base(m)

    for side, s in (('L', -1), ('R', 1)):
        x = s * 0.06
        part(f'HoverFoot_{side}', 'box', f'Foot_{side}', m['dark'], location=(x, 0.02, 0.098), scale=(0.046, 0.095, 0.032), bevel=0.01)
        part(f'Shin_{side}', 'cylinder', f'Shin_{side}', m['steel'], location=(x, 0, 0.165), scale=(0.026, 0.026, 0.11), segments=8)
        part(f'Thigh_{side}', 'cylinder', f'Thigh_{side}', m['dark'], location=(x * 0.96, 0, 0.27), scale=(0.032, 0.032, 0.12), segments=8)

        part(f'ShoulderPod_{side}', 'box', f'UpperArm_{side}', m['armor'], location=(s * 0.17, 0, 0.60), rotation=(0, -s * 22, 0), scale=(0.082, 0.095, 0.068), bevel=0.014)
        part(f'UpperArm_{side}', 'cylinder', f'UpperArm_{side}', m['dark'], location=(s * 0.18, 0, 0.545), rotation=(0, s * 16, 0), scale=(0.03, 0.03, 0.105), segments=8)
        part(f'Forearm_{side}', 'cone', f'Forearm_{side}', m['armor'], location=(s * 0.206, 0.01, 0.445), rotation=(0, s * 5, 0), scale=(0.056, 0.054, 0.125), radius_top=0.65, segments=8)
        torus(f'CuffGlow_{side}', f'Forearm_{side}', m['glow'], 0.056, 0.006, location=(s * 0.209, 0.01, 0.386), rotation=(0, s * 5, 0), segments=10, rings=4)
        part(f'Hand_{side}', 'box', f'Hand_{side}', m['dark'], location=(s * 0.21, 0.025, 0.352), scale=(0.044, 0.048, 0.046), bevel=0.01)

    # --- Hovering Tech-Shroud & Anti-Grav Thruster Ring.
    robe_h = 0.455 - HEM_Z
    open_hem = cc.drop_faces(lambda n: n.z < -0.9)
    part('HoverShroud', 'cone', 'Hips', m['dark'], location=(0, -0.006, HEM_Z + robe_h / 2), scale=(0.175, 0.16, robe_h), radius_top=0.56,
         segments=12, solidify=0.01, sharp=60, bm_edit=open_hem)
    part('ShroudArmorFront', 'box', 'Hips', m['cloth'], location=(0, 0.118, HEM_Z + robe_h * 0.48), rotation=(12, 0, 0), scale=(0.068, 0.014, robe_h * 0.85), bevel=0.004)
    torus('AntiGravRing', 'Hips', m['glow'], 0.178, 0.009, location=(0, -0.006, HEM_Z + 0.006), squash_y=0.91, segments=16, rings=4)
    for i, z in enumerate((0.24, 0.31, 0.38)):
        part(f'DataNode_{i}', 'box', 'Hips', m['glow'], location=(0, 0.145 - i * 0.018, z), rotation=(12, 45, 0), scale=(0.018, 0.008, 0.018))
    torus('WaistRing', 'Hips', m['trim'], 0.105, 0.011, location=(0, 0, 0.452), squash_y=0.9, segments=12, rings=4)

    # --- Torso: sleek tech-psion chest with energy conduits.
    part('TorsoCore', 'cone', 'Spine', m['armor'], location=(0, 0.004, 0.51), scale=(0.105, 0.095, 0.12), radius_top=1.18, segments=10)
    part('ChestCowl', 'box', 'Chest', m['cloth'], location=(0, 0.006, 0.605), scale=(0.225, 0.195, 0.12), bevel=0.026)
    part('ChestEmitter', 'cylinder', 'Chest', m['glow'], location=(0, 0.106, 0.595), rotation=(90, 0, 0), scale=(0.032, 0.032, 0.012), segments=8)
    part('Neck', 'cylinder', 'Neck', m['steel'], location=(0, 0, 0.695), scale=(0.034, 0.034, 0.055), segments=8)

    # --- Head + Signature Split Sensor-Mitre (clear Bishop chess silhouette!).
    part('HeadPod', 'box', 'Head', m['dark'], location=(0, 0.01, 0.805), scale=(0.15, 0.165, 0.155), bevel=0.036)
    part('VisorEye', 'box', 'Head', m['glow'], location=(0, 0.095, 0.81), scale=(0.115, 0.012, 0.022), bevel=0.004)
    # Tall split mitre fins (left & right armored shells with glowing vertical sensor notch in between).
    for side, s in (('L', -1), ('R', 1)):
        part(f'MitreShell_{side}', 'cone', 'Head', m['armor'], location=(s * 0.042, 0.0, MITRE_Z + MITRE_H * 0.48),
             rotation=(0, -s * 10, 0), scale=(0.068, 0.095, MITRE_H), radius_top=0.18, segments=6, bevel=0.006)
    part('MitreGlowSlit', 'box', 'Head', m['glow'], location=(0, 0.025, MITRE_Z + MITRE_H * 0.52), scale=(0.018, 0.12, MITRE_H * 0.72), bevel=0.004)
    torus('MitreCollar', 'Head', m['trim'], 0.096, 0.01, location=(0, 0, MITRE_Z + 0.01), squash_y=0.95, segments=12, rings=4)

    # --- Plasma Rail-Staff (Staff_R) + Floating Singularity Orb (Orb socket).
    hx, hy, _ = HAND_R
    shaft_h = STAFF_TOP - STAFF_FOOT
    part('StaffShaft', 'cylinder', 'Staff_R', m['steel'], location=(hx, hy, STAFF_FOOT + shaft_h / 2), scale=(0.015, 0.015, shaft_h), segments=8)
    part('StaffFoot', 'cone', 'Staff_R', m['trim'], location=(hx, hy, STAFF_FOOT + 0.025), scale=(0.024, 0.024, 0.05), radius_top=0.55, segments=8)
    part('StaffCoilBase', 'cylinder', 'Staff_R', m['dark'], location=(hx, hy, STAFF_TOP - 0.01), scale=(0.034, 0.034, 0.04), segments=8)
    crescent_r = 0.062
    ring_c = (hx, hy, ORB[2] - 0.004)
    torus('RailCradle', 'Staff_R', m['trim'], crescent_r, 0.01, location=ring_c, rotation=(90, 0, 0), segments=16, rings=4,
          bm_edit=cc.cut(away_from_top(44)))
    for s in (-1, 1):
        a = math.radians(50)
        tip = (hx + s * math.sin(a) * crescent_r, hy, ring_c[2] + math.cos(a) * crescent_r)
        part(f'CoilTip_{"R" if s > 0 else "L"}', 'cone', 'Staff_R', m['glow'], location=(tip[0] + s * 0.004, hy, tip[2] + 0.012),
             rotation=(0, s * 28, 0), scale=(0.011, 0.011, 0.034), radius_top=0.0, segments=6)
    # Floating Plasma Singularity Orb (Orb bone).
    part('Orb', 'sphere', 'Orb', m['glow'], location=ORB, scale=(ORB_R, ORB_R, ORB_R), segments=12, rings=6)
    torus('OrbRing', 'Orb', m['trim'], ORB_R * 1.32, 0.005, location=ORB, rotation=(65, 25, 0), segments=12, rings=4)


def build():
    cc.reset_scene()
    m = orbital_materials()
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
        raise RuntimeError(f'orbital bishop parts sink into base: {bad}')
    return export_orbital('bishop', NAME, rig, body, all_clips)
