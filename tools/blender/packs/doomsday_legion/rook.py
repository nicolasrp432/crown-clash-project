"""Coloso de Latveria — v2 Sculpted Chibi Vinyl Legion Rook (Heavy Doombot Colossus, CC-227, NO glass dome)."""
from __future__ import annotations

import cc_rig as cc
from cc_rig import part
from _common import collectible_plinth, doom_mask_head, export_legion, legion_materials, medieval_module, torus, vinyl_boot

_ref = medieval_module('rook')
PROPORTIONS, SHOULDER_Z, TOWER_TOP, TURRET = _ref.PROPORTIONS, _ref.SHOULDER_Z, _ref.TOWER_TOP, _ref.TURRET
NAME = 'LegionRook'


def model(m):
    p = PROPORTIONS
    collectible_plinth(m)

    for side, s in (('L', -1), ('R', 1)):
        x = s * (p.hip_width + 0.005)
        vinyl_boot(f'Boot_{side}', f'Foot_{side}', m['steel'], (x, 0.022, 0.106), sx=0.062, sy=0.082, sz=0.044)
        part(f'Shin_{side}', 'sphere', f'Shin_{side}', m['armor'], location=(x, 0, 0.175), scale=(0.054, 0.056, 0.044), segments=14, rings=8)
        part(f'Knee_{side}', 'sphere', f'Shin_{side}', m['trim'], location=(x, 0.048, p.knee + 0.012), scale=(0.032, 0.024, 0.030), segments=10, rings=6)
        part(f'Thigh_{side}', 'sphere', f'Thigh_{side}', m['dark'], location=(x, 0, 0.242), scale=(0.062, 0.066, 0.056), segments=14, rings=8)

        elbow_x = s * (p.shoulder_width + 0.04)
        part(f'UpperArm_{side}', 'cylinder', f'UpperArm_{side}', m['armor'], location=(s * (p.shoulder_width + 0.02), 0, SHOULDER_Z - 0.08),
             rotation=(0, s * 15, 0), scale=(0.058, 0.062, 0.145), segments=14)
        part(f'Elbow_{side}', 'sphere', f'Forearm_{side}', m['dark'], location=(elbow_x, 0, SHOULDER_Z - p.elbow_drop), scale=(0.052, 0.052, 0.052), segments=12, rings=6)
        part(f'Forearm_{side}', 'cylinder', f'Forearm_{side}', m['steel'], location=(s * (p.shoulder_width + 0.045), 0.01, SHOULDER_Z - p.elbow_drop - 0.075),
             rotation=(-9, -s * 4, 0), scale=(0.068, 0.072, 0.135), segments=14)
        wrist = (s * (p.shoulder_width + 0.05), 0.02, SHOULDER_Z - p.elbow_drop - p.forearm)
        part(f'SteelFist_{side}', 'sphere', f'Hand_{side}', m['steel'], location=(wrist[0], wrist[1] + 0.01, wrist[2] - 0.045), scale=(0.072, 0.076, 0.068), segments=14, rings=8)
        part(f'FistGlow_{side}', 'cylinder', f'Hand_{side}', m['glow'], location=(wrist[0], wrist[1] + 0.072, wrist[2] - 0.048), rotation=(90, 0, 0), scale=(0.042, 0.042, 0.014), segments=14)

        # Heavy Latverian Armored Shoulder Mantle Pods (Turret_L / Turret_R)
        tx, ty, tz = s * TURRET[0], TURRET[1], TURRET[2]
        part(f'MantlePod_{side}', 'sphere', f'Turret_{side}', m['cloth'], location=(tx, ty, tz + 0.004), scale=(0.078, 0.078, 0.068), segments=16, rings=8)
        torus(f'MantleRim_{side}', f'Turret_{side}', m['trim'], 0.076, 0.011, location=(tx, ty, tz + 0.008), segments=16, rings=5)

    # Smooth Rounded Armored Doombot Bastion Torso with Blazing Emerald Reactor (Zero Boxy Cubes!)
    part('Pelvis', 'sphere', 'Hips', m['cloth'], location=(0, 0, 0.335), scale=(0.156, 0.138, 0.082), segments=16, rings=10)
    torus('Belt', 'Hips', m['trim'], 0.162, 0.022, location=(0, 0, 0.398), squash_y=0.88, segments=18, rings=6)
    part('Waist', 'cylinder', 'Spine', m['armor'], location=(0, 0, 0.455), scale=(0.148, 0.136, 0.11), segments=16)
    part('Chest', 'sphere', 'Chest', m['steel'], location=(0, 0.01, 0.585), scale=(0.215, 0.186, 0.145), segments=20, rings=12)
    torus('CoreRim', 'Chest', m['trim'], 0.070, 0.014, location=(0, 0.194, 0.590), rotation=(90, 0, 0), segments=18, rings=6)
    part('EmeraldCore', 'cylinder', 'Chest', m['glow'], location=(0, 0.198, 0.590), rotation=(90, 0, 0), scale=(0.062, 0.062, 0.018), segments=18)
    torus('CollarRing', 'Chest', m['cloth'], 0.162, 0.024, location=(0, 0, TOWER_TOP - 0.012), squash_y=0.92, segments=18, rings=5)

    # v2 Sculpted Organic Hooded Iron Doombot Colossus Head!
    doom_mask_head(m, 0.775, 1.08, bone='Head', hooded=True, glowing_eyes=True)


def build():
    cc.reset_scene()
    m = legion_materials()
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
        raise RuntimeError(f'legion rook parts sink into base: {bad}')
    return export_legion('rook', NAME, rig, body, all_clips)
