"""El Recluta — Crown & Clash chunky_toy_3d_game_art pawn (ADR-0010).

Run:  npm run blender:build -- pawn
Out:  assets/blender/pawn.blend, public/models/pawn.glb, src/scene/characters/pawn.manifest.json
"""
from __future__ import annotations

import math

import cc_rig as cc
from cc_rig import HumanoidProportions, part
from chunky_toy import chunky_base, chunky_face, chunky_fist, chunky_legs, chunky_materials, chunky_sword, torus

NAME = 'Pawn'

PROPORTIONS = HumanoidProportions(
    base_top=0.08, ankle=0.115, knee=0.21, hip=0.32, waist=0.41, chest=0.52, neck=0.615,
    head_top=0.98, shoulder_width=0.17, hip_width=0.075, elbow_drop=0.13, forearm=0.105,
    hand=0.05, foot_length=0.085,
)

HAND_R = (0.22, 0.025, 0.32)
SHIELD_C = (-0.255, 0.09, 0.40)
SHIELD_YAW = 20.0


def materials():
    return chunky_materials(hair_rgb=(0.48, 0.26, 0.14))


def along(normal_yaw_deg: float, distance: float, origin):
    a = math.radians(normal_yaw_deg)
    nx, ny = -math.sin(a), math.cos(a)
    return (origin[0] + nx * distance, origin[1] + ny * distance, origin[2])


def model(m):
    chunky_base(m, royal=False)
    chunky_legs(m, x_off=0.086, boot_z=0.116, knee_z=0.21, thigh_z=0.27, armor_greave=True, scale=0.96)

    # --- Wide barrel torso & thick knitted tunic with chunky gold belt & buckle
    part('Skirt', 'cone', 'Hips', m['cloth'], location=(0, 0, 0.315), scale=(0.195, 0.175, 0.135), radius_top=0.84, segments=16)
    torus('SkirtHem', 'Hips', m['trim'], 0.192, 0.015, location=(0, 0, 0.255), squash_y=0.90)
    part('Belt', 'cylinder', 'Hips', m['leather'], location=(0, 0, 0.392), scale=(0.184, 0.168, 0.048), segments=16, bevel=0.012)
    part('Buckle', 'box', 'Hips', m['trim'], location=(0, 0.168, 0.392), scale=(0.076, 0.036, 0.062), bevel=0.014, bevel_segments=1)

    part('BarrelTorso', 'sphere', 'Spine', m['cloth'], location=(0, 0, 0.475), scale=(0.192, 0.172, 0.148), segments=14, rings=6)
    part('Breastplate', 'sphere', 'Chest', m['armor'], location=(0, 0.022, 0.542), scale=(0.184, 0.162, 0.132), segments=14, rings=6)
    part('ChestEmblem', 'cylinder', 'Chest', m['trim'], location=(0, 0.182, 0.556), rotation=(-90, 0, 0), scale=(0.056, 0.056, 0.018), segments=16, bevel=0.006)
    torus('Collar', 'Chest', m['cloth'], 0.105, 0.032, location=(0, 0, 0.618), segments=14)

    # --- Oversized rounded pauldrons, thick knit sleeves & HUGE cartoon fists
    for side, s in (('L', -1), ('R', 1)):
        tilt = -s * 22
        part(f'Pauldron_{side}', 'sphere', f'UpperArm_{side}', m['armor'],
             location=(s * 0.192, 0, 0.582), rotation=(0, tilt, 0),
             scale=(0.098, 0.102, 0.088), segments=14, rings=6)
        torus(f'PauldronRim_{side}', f'UpperArm_{side}', m['trim'], 0.092, 0.014,
              location=(s * 0.195, 0, 0.556), rotation=(0, tilt, 0), segments=14, rings=5)
        part(f'Sleeve_{side}', 'cylinder', f'UpperArm_{side}', m['cloth'],
             location=(s * 0.202, 0, 0.502), rotation=(0, s * 15, 0), scale=(0.052, 0.052, 0.115), segments=12)
        part(f'Bracer_{side}', 'cylinder', f'Forearm_{side}', m['leather'],
             location=(s * 0.218, 0.014, 0.398), rotation=(0, s * 6, 0), scale=(0.048, 0.048, 0.098), segments=12, bevel=0.01)
        chunky_fist(side, s, (s * 0.222, 0.026, 0.32), m['leather'], m['trim'], scale=1.02)

    # --- Oversized head (~1/3 body height) with rosy nose, chunky mustache & iconic wide kettle helmet
    chunky_face(m, 0.768, rx=0.148, ry=0.138, rz=0.144, nose_scale=1.15, brow_angle=16.0, mustache='big', beard='none')

    # Softly beveled oversized kettle helmet with candy plume crest
    part('Helmet', 'sphere', 'Head', m['armor'], location=(0, 0.002, 0.808),
         scale=(0.166, 0.158, 0.142), hemisphere=True, solidify=0.016, segments=16, rings=6)
    part('Brim', 'cylinder', 'Head', m['armor'], location=(0, 0.004, 0.812),
         scale=(0.224, 0.212, 0.036), segments=14, bevel=0.016, bevel_segments=1)
    torus('BrimRim', 'Head', m['trim'], 0.224, 0.016, location=(0, 0.004, 0.804), squash_y=0.946, segments=14, rings=6)
    torus('HelmBand', 'Head', m['trim'], 0.164, 0.015, location=(0, 0.002, 0.826), squash_y=0.952, segments=16, rings=6)
    # Chunky rounded helmet finial + red/blue candy crest
    part('HelmFinial', 'sphere', 'Head', m['trim'], location=(0, 0.002, 0.955), scale=(0.042, 0.042, 0.042), segments=12, rings=6)
    part('HelmPlume', 'sphere', 'Head', m['cloth'], location=(0, -0.02, 0.992), scale=(0.036, 0.072, 0.048), segments=12, rings=6)

    # --- Oversized chunky round toy shield (Shield_L)
    c = SHIELD_C
    face_rot = (-90, 0, SHIELD_YAW)
    part('ShieldBody', 'cylinder', 'Shield_L', m['wood'], location=c, rotation=face_rot,
         scale=(0.175, 0.175, 0.042), segments=14, bevel=0.016, bevel_segments=1)
    part('ShieldPaint', 'cylinder', 'Shield_L', m['cloth'], location=along(SHIELD_YAW, 0.022, c), rotation=face_rot,
         scale=(0.142, 0.142, 0.012), segments=14, bevel=0.005)
    torus('ShieldRim', 'Shield_L', m['trim'], 0.174, 0.020, location=c, rotation=face_rot, segments=14, rings=6)
    part('ShieldBoss', 'sphere', 'Shield_L', m['trim'], location=along(SHIELD_YAW, 0.030, c), scale=(0.056, 0.056, 0.056), segments=14, rings=6)

    # --- Oversized chunky broadsword (Weapon_R)
    chunky_sword('Weapon_R', m, HAND_R, length=0.33, width=0.072, ornate=False)


def build():
    cc.reset_scene()
    m = materials()
    bones = cc.humanoid_bones(PROPORTIONS)
    cc.add_anchor(bones, 'Weapon_R', 'Hand_R', HAND_R, (HAND_R[0], HAND_R[1] + 0.1, HAND_R[2]))
    cc.add_anchor(bones, 'Shield_L', 'Forearm_L', (-0.214, 0.01, 0.40), SHIELD_C)
    rig = cc.build_armature(NAME, bones)
    model(m)
    body = cc.bind_parts(NAME, rig)
    from pawn_anim import clips
    all_clips = clips()
    cc.author_clips(rig, all_clips)
    return cc.export(
        NAME, rig, body, all_clips,
        blend_path=cc.ROOT / 'assets' / 'blender' / 'chunky-kingdom' / 'pawn.blend',
        glb_path=cc.ROOT / 'public' / 'models' / 'chunky-kingdom' / 'pawn.glb',
        manifest_path=cc.ROOT / 'src' / 'scene' / 'characters' / 'chunky-kingdom' / 'pawn.manifest.json',
    )
