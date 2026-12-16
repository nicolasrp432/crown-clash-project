"""El Jinete — Crown & Clash chunky_toy_3d_game_art knight (ADR-0010).

Run:  npm run blender:build -- knight
Out:  assets/blender/knight.blend, public/models/knight.glb, src/scene/characters/knight.manifest.json
"""
from __future__ import annotations

import math

import cc_rig as cc
from cc_rig import BoneSpec, part
from chunky_toy import chunky_base, chunky_fist, chunky_materials, torus

NAME = 'Knight'

BASE_TOP = 0.08
FETLOCK = 0.125
BARREL = (0.0, -0.02, 0.37)
LEGS = {
    'FL': ((-0.068, 0.14, 0.33), (-0.070, 0.155, 0.205), (-0.070, 0.14, FETLOCK)),
    'FR': ((0.068, 0.14, 0.33), (0.070, 0.155, 0.205), (0.070, 0.14, FETLOCK)),
    'HL': ((-0.070, -0.17, 0.34), (-0.072, -0.205, 0.215), (-0.072, -0.17, FETLOCK)),
    'HR': ((0.070, -0.17, 0.34), (0.072, -0.205, 0.215), (0.072, -0.17, FETLOCK)),
}
NECK = ((0.0, 0.17, 0.43), (0.0, 0.28, 0.62))
HEAD = ((0.0, 0.28, 0.62), (0.0, 0.44, 0.53))
TAIL = ((0.0, -0.25, 0.44), (0.0, -0.33, 0.27))

SEAT = 0.5
SHOULDER_Z = 0.705
SHOULDER_X = 0.115
ELBOW_DROP = 0.1
FOREARM = 0.09
HAND = 0.04
HAND_R = (0.165, 0.0, 0.49)
HAND_L = (-0.165, 0.0, 0.49)
LANCE_BUTT = 0.17
LANCE_TIP = 0.62


def knight_bones() -> list[BoneSpec]:
    bones = [BoneSpec('Root', (0, 0, 0), (0, 0.18, 0)),
             BoneSpec('Horse', BARREL, (BARREL[0], BARREL[1] + 0.2, BARREL[2]), 'Root'),
             BoneSpec('HorseNeck', *NECK, 'Horse'),
             BoneSpec('HorseHead', *HEAD, 'HorseNeck'),
             BoneSpec('Tail', *TAIL, 'Horse')]
    for k, (top, joint, hoof) in LEGS.items():
        bones += [BoneSpec(f'Leg_{k}', top, joint, 'Horse'), BoneSpec(f'Shin_{k}', joint, hoof, f'Leg_{k}'),
                  BoneSpec(f'Hoof_{k}', hoof, (hoof[0], hoof[1] + 0.04, hoof[2]), f'Shin_{k}')]
    seat_y = -0.03
    bones += [BoneSpec('Hips', (0, seat_y, SEAT), (0, seat_y, SEAT + 0.08), 'Horse'),
              BoneSpec('Spine', (0, seat_y, SEAT + 0.08), (0, seat_y, SEAT + 0.15), 'Hips'),
              BoneSpec('Chest', (0, seat_y, SEAT + 0.15), (0, seat_y, SEAT + 0.235), 'Spine'),
              BoneSpec('Neck', (0, seat_y, SEAT + 0.235), (0, seat_y, SEAT + 0.27), 'Chest'),
              BoneSpec('Head', (0, seat_y, SEAT + 0.27), (0, seat_y, SEAT + 0.43), 'Neck')]
    elbow_z = SHOULDER_Z - ELBOW_DROP
    wrist_z = elbow_z - FOREARM
    for side, s in (('L', -1), ('R', 1)):
        sw = s * SHOULDER_X
        bones += [
            BoneSpec(f'Shoulder_{side}', (s * 0.04, seat_y, SHOULDER_Z), (sw, seat_y, SHOULDER_Z), 'Chest'),
            BoneSpec(f'UpperArm_{side}', (sw, seat_y, SHOULDER_Z), (sw + s * 0.035, seat_y + 0.01, elbow_z), f'Shoulder_{side}'),
            BoneSpec(f'Forearm_{side}', (sw + s * 0.035, seat_y + 0.01, elbow_z), (s * 0.165, 0.0, wrist_z), f'UpperArm_{side}'),
            BoneSpec(f'Hand_{side}', (s * 0.165, 0.0, wrist_z), (s * 0.165, 0.01, wrist_z - HAND), f'Forearm_{side}'),
        ]
    cc.add_anchor(bones, 'Lance_R', 'Hand_R', HAND_R, (HAND_R[0], HAND_R[1], HAND_R[2] + 0.1))
    cc.add_anchor(bones, 'Shield_L', 'Forearm_L', (-0.21, 0.02, 0.56), (-0.21, 0.12, 0.56))
    return bones


def materials():
    return chunky_materials(
        hair_rgb=(0.56, 0.34, 0.18),
        extra=dict(
            coat=cc.material('CC_Coat', (0.97, 0.94, 0.88), roughness=0.34),
            gem=cc.material('CC_Gem', (0.18, 0.54, 1.0), metallic=0.1, roughness=0.12),
        ),
    )


def model(m):
    chunky_base(m, royal=False)

    # --- CHUNKY TOY WARHORSE (plump rounded barrel, glossy caparison, expressive big cartoon head!)
    part('HorseBarrel', 'sphere', 'Horse', m['coat'], location=(0, -0.01, 0.39), scale=(0.152, 0.255, 0.138), segments=14, rings=6)
    # Thick knitted barding caparison with beveled gold border
    part('Caparison', 'box', 'Horse', m['cloth'], location=(0, -0.015, 0.345), scale=(0.315, 0.455, 0.195), bevel=0.062, bevel_segments=1)
    part('CaparisonTrim', 'box', 'Horse', m['trim'], location=(0, -0.015, 0.258), scale=(0.322, 0.462, 0.032), bevel=0.014, bevel_segments=1)
    # Chest rosette & chunky saddle
    part('ChestRosette', 'sphere', 'Horse', m['trim'], location=(0, 0.218, 0.388), scale=(0.056, 0.030, 0.056), segments=12, rings=6)
    part('Saddle', 'box', 'Horse', m['leather'], location=(0, -0.03, 0.505), scale=(0.21, 0.21, 0.075), bevel=0.028, bevel_segments=1)

    # Chunky rounded horse legs & sturdy flat toy hooves (clear z=0.08)
    for k, (top, joint, hoof) in LEGS.items():
        mid_u = tuple((a + b) / 2 for a, b in zip(top, joint))
        mid_l = tuple((a + b) / 2 for a, b in zip(joint, hoof))
        part(f'UpperLeg_{k}', 'sphere', f'Leg_{k}', m['coat'], location=mid_u, scale=(0.044, 0.048, 0.072), segments=10, rings=6)
        part(f'Knee_{k}', 'sphere', f'Shin_{k}', m['coat'], location=joint, scale=(0.026, 0.026, 0.026), segments=8, rings=5)
        part(f'LowerLeg_{k}', 'cylinder', f'Shin_{k}', m['coat'], location=mid_l, scale=(0.024, 0.024, 0.072), segments=10)
        part(f'Hoof_{k}', 'cylinder', f'Hoof_{k}', m['leather'], location=(hoof[0], hoof[1] + 0.004, hoof[2] - 0.006),
             scale=(0.034, 0.038, 0.024), segments=10, bevel=0.005)

    # Chunky sculpted wood-grain horse tail
    part('TailTop', 'sphere', 'Tail', m['hair'], location=(0, -0.275, 0.425), scale=(0.058, 0.068, 0.078), segments=10, rings=6)
    part('TailBody', 'sphere', 'Tail', m['hair'], location=(0, -0.325, 0.325), scale=(0.064, 0.068, 0.118), segments=12, rings=6)

    # Arched chunky horse neck & carved mane clumps
    part('HorseNeckMesh', 'sphere', 'HorseNeck', m['coat'], location=(0, 0.225, 0.535), rotation=(-28, 0, 0),
         scale=(0.105, 0.112, 0.155), segments=14, rings=6)
    for i in range(4):
        t = i / 3
        part(f'Mane_{i}', 'sphere', 'HorseNeck', m['hair'],
             location=(0, 0.145 + t * 0.088, 0.485 + t * 0.175),
             scale=(0.054, 0.064, 0.056), segments=10, rings=6)

    # Big expressive chunky toy horse head (instant Knight silhouette!)
    part('HorseSkull', 'sphere', 'HorseHead', m['coat'], location=(0, 0.305, 0.635), scale=(0.105, 0.118, 0.106), segments=16, rings=6)
    part('HorseMuzzle', 'box', 'HorseHead', m['blush'], location=(0, 0.415, 0.562), rotation=(32, 0, 0),
         scale=(0.132, 0.135, 0.108), bevel=0.044, bevel_segments=1)
    # Glossy beveled golden horse chanfron armor & gem
    part('Chanfron', 'box', 'HorseHead', m['armor'], location=(0, 0.375, 0.645), rotation=(34, 0, 0),
         scale=(0.088, 0.145, 0.044), bevel=0.018, bevel_segments=1)
    part('ChanfronGem', 'sphere', 'HorseHead', m['gem'], location=(0, 0.372, 0.688), scale=(0.024, 0.022, 0.028), segments=10, rings=6)
    # Cute glossy cartoon horse eyes & perked ears
    for side, s in (('L', -1), ('R', 1)):
        part(f'HorseEar_{side}', 'cone', 'HorseHead', m['coat'],
             location=(s * 0.064, 0.285, 0.755), rotation=(-10, s * 16, 0),
             scale=(0.036, 0.036, 0.095), radius_top=0.35, segments=10)
        part(f'HorseEye_{side}', 'sphere', 'HorseHead', m['dark'],
             location=(s * 0.088, 0.345, 0.645), scale=(0.024, 0.026, 0.030), segments=10, rings=6)
        part(f'HorseEyeGlint_{side}', 'sphere', 'HorseHead', m['pearl'],
             location=(s * 0.098, 0.356, 0.656), scale=(0.010, 0.010, 0.010), segments=8, rings=6)

    # --- CHUNKY TOY RIDER (wide armored barrel chest, oversized plumed knight helm, huge gauntlets)
    sy = -0.03
    for side, s in (('L', -1), ('R', 1)):
        part(f'RiderBoot_{side}', 'box', 'Hips', m['leather'], location=(s * 0.148, sy + 0.01, 0.405),
             scale=(0.068, 0.115, 0.072), bevel=0.024, bevel_segments=1)
        part(f'RiderThigh_{side}', 'sphere', 'Hips', m['cloth'], location=(s * 0.132, sy, 0.488),
             scale=(0.056, 0.064, 0.074), segments=10, rings=6)

    part('RiderTorso', 'sphere', 'Spine', m['cloth'], location=(0, sy, 0.595), scale=(0.138, 0.128, 0.112), segments=16, rings=6)
    part('RiderChest', 'sphere', 'Chest', m['armor'], location=(0, sy + 0.012, 0.675), scale=(0.145, 0.132, 0.106), segments=16, rings=6)
    part('RiderBelt', 'cylinder', 'Hips', m['trim'], location=(0, sy, 0.545), scale=(0.140, 0.130, 0.038), segments=14, bevel=0.01)

    for side, s in (('L', -1), ('R', 1)):
        part(f'RiderPauldron_{side}', 'sphere', f'UpperArm_{side}', m['trim'],
             location=(s * 0.145, sy, 0.708), scale=(0.076, 0.078, 0.070), segments=12, rings=6)
        part(f'RiderArm_{side}', 'cylinder', f'UpperArm_{side}', m['cloth'],
             location=(s * 0.152, sy, 0.642), rotation=(0, s * 12, 0), scale=(0.042, 0.042, 0.095), segments=10)
        part(f'RiderForearm_{side}', 'cylinder', f'Forearm_{side}', m['armor'],
             location=(s * 0.162, 0.0, 0.558), scale=(0.040, 0.040, 0.088), segments=10, bevel=0.01)
        chunky_fist(side, s, (s * 0.165, 0.0, 0.49), m['armor'], m['trim'], scale=0.86)

    # Oversized rounded chunky great-helm with rosy peek-a-boo face slit, thick gold crown band & big puffy plume
    part('RiderHelm', 'sphere', 'Head', m['armor'], location=(0, sy + 0.008, 0.858),
         scale=(0.136, 0.132, 0.136), segments=14, rings=6)
    part('RiderVisor', 'box', 'Head', m['dark'], location=(0, sy + 0.125, 0.852),
         scale=(0.126, 0.032, 0.046), bevel=0.012, bevel_segments=1)
    for side, s in (('L', -1), ('R', 1)):
        part(f'RiderEye_{side}', 'sphere', 'Head', m['pearl'], location=(s * 0.036, sy + 0.138, 0.854),
             scale=(0.016, 0.012, 0.020), segments=8, rings=6)
    torus('RiderHelmBand', 'Head', m['trim'], 0.134, 0.016, location=(0, sy + 0.008, 0.892), segments=16, rings=6)
    # Big puffy candy plume crest on top of the helmet
    part('PlumeBase', 'sphere', 'Head', m['trim'], location=(0, sy + 0.008, 0.992), scale=(0.038, 0.038, 0.036), segments=10, rings=6)
    part('PlumeMain', 'sphere', 'Head', m['cloth'], location=(0, sy - 0.038, 1.032), scale=(0.056, 0.118, 0.072), segments=12, rings=6)
    part('PlumeTail', 'sphere', 'Head', m['cloth'], location=(0, sy - 0.128, 0.975), scale=(0.048, 0.068, 0.072), segments=10, rings=6)

    # --- Oversized chunky kite shield (Shield_L)
    sc = (-0.21, 0.02, 0.56)
    part('ShieldBody', 'box', 'Shield_L', m['cloth'], location=sc, rotation=(0, 0, 12),
         scale=(0.042, 0.185, 0.225), bevel=0.018, bevel_segments=1)
    part('ShieldTrim', 'box', 'Shield_L', m['trim'], location=(sc[0] - 0.012, sc[1], sc[2]), rotation=(0, 0, 12),
         scale=(0.024, 0.145, 0.185), bevel=0.012, bevel_segments=1)
    part('ShieldBoss', 'sphere', 'Shield_L', m['trim'], location=(sc[0] - 0.026, sc[1], sc[2]),
         scale=(0.036, 0.042, 0.042), segments=12, rings=6)

    # --- Oversized chunky striped candy jousting lance (Lance_R)
    lx, ly, lz = HAND_R
    part('LanceButt', 'cylinder', 'Lance_R', m['wood'], location=(lx, ly, lz - 0.08), scale=(0.026, 0.026, 0.18), segments=12, bevel=0.006)
    part('LanceVamplate', 'cone', 'Lance_R', m['trim'], location=(lx, ly, lz + 0.09), scale=(0.074, 0.074, 0.12), radius_top=0.38, segments=16)
    part('LanceShaft', 'cone', 'Lance_R', m['armor'], location=(lx, ly, lz + 0.36), scale=(0.044, 0.044, 0.48), radius_top=0.18, segments=14)
    part('LanceTip', 'sphere', 'Lance_R', m['trim'], location=(lx, ly, lz + 0.60), scale=(0.022, 0.022, 0.026), segments=10, rings=6)
    part('Pennant', 'box', 'Lance_R', m['cloth'], location=(lx, ly - 0.09, lz + 0.44), scale=(0.018, 0.165, 0.092), bevel=0.008, bevel_segments=1)


def build():
    cc.reset_scene()
    m = materials()
    rig = cc.build_armature(NAME, knight_bones())
    model(m)
    body = cc.bind_parts(NAME, rig)
    from knight_anim import clips
    all_clips = clips()
    cc.author_clips(rig, all_clips)
    bad = cc.clearance(rig, body, all_clips, floor=BASE_TOP - 0.001, exempt=('Root', 'Lance_R', 'Shield_L'))
    if bad:
        raise RuntimeError(f'parts sink into the base: {bad}')
    return cc.export(
        NAME, rig, body, all_clips,
        blend_path=cc.ROOT / 'assets' / 'blender' / 'chunky-kingdom' / 'knight.blend',
        glb_path=cc.ROOT / 'public' / 'models' / 'chunky-kingdom' / 'knight.glb',
        manifest_path=cc.ROOT / 'src' / 'scene' / 'characters' / 'chunky-kingdom' / 'knight.manifest.json',
    )
