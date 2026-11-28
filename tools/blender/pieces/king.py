"""El Monarca — Crown & Clash king.

Run:  npm run blender:build -- king
Out:  assets/blender/king.blend, public/models/king.glb, src/scene/characters/king.manifest.json

Same humanoid rig and conventions as El Recluta (pawn.py): Z up, +Y front, +X the character's
right, units = board squares, same miniature base so every piece shares one scale on the board.
Identity (docs/GAME_DESIGN.md): oversized crown, ermine mantle, cape and an ornate sword; a stout,
pompous warrior monarch (plate, not robes alone: he must never read as a festive figure). Default materials are the Ivory faction; the runtime swaps palettes by name.
"""
from __future__ import annotations

import math

import cc_rig as cc
from cc_rig import HumanoidProportions, part

NAME = 'King'

PROPORTIONS = HumanoidProportions(
    base_top=0.08, ankle=0.112, knee=0.2, hip=0.315, waist=0.42, chest=0.54, neck=0.65,
    head_top=0.95, shoulder_width=0.185, hip_width=0.07, elbow_drop=0.13, forearm=0.105,
    hand=0.05, foot_length=0.085,
)

HAND_R = (0.235, 0.025, 0.355)
CROWN_Z = 0.872   # crown seat (top of the fur rim) on the head
CAPE_TOP = (0, -0.06, 0.63)


def materials():
    return dict(
        armor=cc.material('CC_Armor', (0.84, 0.78, 0.66), metallic=0.5, roughness=0.32),
        trim=cc.material('CC_Trim', (0.78, 0.53, 0.18), metallic=0.95, roughness=0.26),
        cloth=cc.material('CC_Cloth', (0.38, 0.045, 0.07), roughness=0.78),
        leather=cc.material('CC_Leather', (0.20, 0.12, 0.07), roughness=0.6),
        skin=cc.material('CC_Skin', (0.86, 0.60, 0.46), roughness=0.56),
        base=cc.material('CC_Base', (0.12, 0.115, 0.11), roughness=0.78),
        dark=cc.material('CC_Dark', (0.02, 0.02, 0.025), roughness=0.4),
        steel=cc.material('CC_Steel', (0.74, 0.76, 0.80), metallic=1.0, roughness=0.2),
        fur=cc.material('CC_Fur', (0.90, 0.88, 0.83), roughness=0.92),
        hair=cc.material('CC_Hair', (0.34, 0.19, 0.10), roughness=0.85),
        gem=cc.material('CC_Gem', (0.62, 0.04, 0.08), metallic=0.1, roughness=0.12),
    )


def torus(name, bone, mat, radius, tube, *, location, rotation=(0, 0, 0), squash_y=1.0, segments=24, rings=5, bm_edit=None):
    return part(name, 'torus', bone, mat, location=location, rotation=rotation, scale=(radius, radius * squash_y, radius),
                radius_top=tube / radius, segments=segments, rings=rings, bm_edit=bm_edit)


def ring_points(count, radius, z, *, start=0.0, squash_y=1.0):
    for i in range(count):
        a = start + 2 * math.pi * i / count
        yield i, a, (math.sin(a) * radius, math.cos(a) * radius * squash_y, z)  # a=0 is the front (+Y)


def sun_rays(bm):
    """Turn a 16-sided disc into an 8-pointed sun: every other rim vertex is pushed out."""
    for v in bm.verts:
        r = math.hypot(v.co.x, v.co.y)
        if r > 0.9 and round(math.atan2(v.co.y, v.co.x) / (2 * math.pi / 16)) % 2 == 0:
            v.co.x *= 1.7
            v.co.y *= 1.7


def model(m):
    # --- Miniature base, identical footprint to every piece; a gold lip marks royalty.
    part('Base', 'cylinder', 'Root', m['base'], location=(0, 0, 0.035), scale=(0.34, 0.34, 0.07), segments=32, bevel=0.012)
    part('BaseBand', 'cylinder', 'Root', m['cloth'], location=(0, 0, 0.05), scale=(0.346, 0.346, 0.016), segments=32)
    part('BaseTop', 'cylinder', 'Root', m['base'], location=(0, 0, 0.073), scale=(0.315, 0.315, 0.012), segments=32)
    torus('BaseLip', 'Root', m['trim'], 0.318, 0.006, location=(0, 0, 0.079), segments=24, rings=4)

    for side, s in (('L', -1), ('R', 1)):
        x = s * 0.075
        # Legs: pointed royal shoes with gold buckles, hose; thighs only show when kneeling.
        part(f'Shoe_{side}', 'box', f'Foot_{side}', m['leather'], location=(x, 0.03, 0.104), scale=(0.07, 0.14, 0.05), bevel=0.02, taper=0.9)
        part(f'Buckle_{side}', 'box', f'Foot_{side}', m['trim'], location=(x, 0.055, 0.131), scale=(0.04, 0.02, 0.01), bevel=0.003)
        part(f'Hose_{side}', 'cylinder', f'Shin_{side}', m['leather'], location=(x, 0, 0.16), scale=(0.036, 0.038, 0.1), segments=10)
        part(f'Thigh_{side}', 'cylinder', f'Thigh_{side}', m['cloth'], location=(x * 0.95, 0, 0.26), scale=(0.048, 0.05, 0.12), segments=10)

        # Arms: layered plate pauldrons with gold rims, crimson sleeves, vambraces, gloves, signet ring.
        tilt = -s * 25
        part(f'Pauldron_{side}', 'sphere', f'UpperArm_{side}', m['armor'], location=(s * 0.19, 0, 0.6), rotation=(0, tilt, 0),
             scale=(0.084, 0.09, 0.07), hemisphere=True, solidify=0.012, segments=16, rings=7)
        torus(f'PauldronRim_{side}', f'UpperArm_{side}', m['trim'], 0.085, 0.009, location=(s * 0.19, 0, 0.6), rotation=(0, tilt, 0), squash_y=1.06, segments=16, rings=4)
        part(f'Sleeve_{side}', 'cylinder', f'UpperArm_{side}', m['cloth'], location=(s * 0.208, 0, 0.53), rotation=(0, s * 17, 0), scale=(0.04, 0.04, 0.11), segments=10)
        part(f'Vambrace_{side}', 'cone', f'Forearm_{side}', m['armor'], location=(s * 0.23, 0.01, 0.432), rotation=(0, s * 5, 0), scale=(0.037, 0.037, 0.1), radius_top=1.15, segments=10)
        torus(f'Cuff_{side}', f'Forearm_{side}', m['trim'], 0.041, 0.008, location=(s * 0.234, 0.016, 0.39), segments=12, rings=4)
        part(f'Glove_{side}', 'sphere', f'Hand_{side}', m['leather'], location=(s * 0.235, 0.025, 0.355), scale=(0.039, 0.043, 0.041), segments=10, rings=6)
        part(f'Signet_{side}', 'sphere', f'Hand_{side}', m['trim'], location=(s * 0.262, 0.04, 0.35), scale=(0.011, 0.011, 0.011), segments=6, rings=4)

        # Face: bushy raised brows, eyes, ears, curled moustache.
        part(f'Ear_{side}', 'sphere', 'Head', m['skin'], location=(s * 0.118, 0.0, 0.78), scale=(0.02, 0.03, 0.036), segments=8, rings=5)
        part(f'Eye_{side}', 'sphere', 'Head', m['dark'], location=(s * 0.044, 0.104, 0.8), scale=(0.016, 0.012, 0.02), segments=8, rings=5)
        part(f'Brow_{side}', 'box', 'Head', m['hair'], location=(s * 0.048, 0.106, 0.832), rotation=(0, s * 16, 0), scale=(0.05, 0.02, 0.018), bevel=0.007, bevel_segments=1)
        part(f'Moustache_{side}', 'sphere', 'Head', m['hair'], location=(s * 0.043, 0.118, 0.748), rotation=(0, -s * 22, s * 18), scale=(0.052, 0.024, 0.02), segments=8, rings=5)

    # --- Hips: long robe with an embroidered front panel and an ermine hem; belt and buckle.
    part('Robe', 'cone', 'Hips', m['cloth'], location=(0, 0, 0.3), scale=(0.2, 0.19, 0.26), radius_top=0.72, segments=24)
    part('RobePanel', 'box', 'Hips', m['trim'], location=(0, 0.17, 0.3), rotation=(10, 0, 0), scale=(0.05, 0.012, 0.25), bevel=0.004)
    torus('RobeHem', 'Hips', m['trim'], 0.198, 0.011, location=(0, 0, 0.176), squash_y=0.95, segments=24, rings=4)
    part('Belt', 'cylinder', 'Hips', m['leather'], location=(0, 0.005, 0.42), scale=(0.152, 0.145, 0.036), segments=20)
    part('BeltBuckle', 'box', 'Hips', m['trim'], location=(0, 0.15, 0.42), scale=(0.06, 0.02, 0.046), bevel=0.008)
    part('BuckleGem', 'sphere', 'Hips', m['gem'], location=(0, 0.162, 0.42), scale=(0.016, 0.01, 0.016), segments=8, rings=5)

    # --- Torso: barrel-chested royal breastplate (pompous, not a belly), ridge, sun emblem, chain of office.
    part('Breastplate', 'sphere', 'Chest', m['armor'], location=(0, 0.03, 0.53), scale=(0.162, 0.15, 0.135), segments=18, rings=9)
    part('PlateRidge', 'box', 'Chest', m['armor'], location=(0, 0.172, 0.5), rotation=(14, 0, 0), scale=(0.016, 0.02, 0.15), bevel=0.006)
    torus('PlateRim', 'Chest', m['trim'], 0.15, 0.007, location=(0, 0.03, 0.43), squash_y=0.93, segments=18, rings=4)
    part('Sun', 'cylinder', 'Chest', m['trim'], location=(0, 0.176, 0.555), rotation=(-76, 0, 0), scale=(0.04, 0.04, 0.01),
         segments=16, bm_edit=sun_rays, sharp=30)
    part('SunGem', 'sphere', 'Chest', m['gem'], location=(0, 0.184, 0.556), scale=(0.018, 0.01, 0.018), segments=8, rings=5)
    torus('Chain', 'Chest', m['trim'], 0.105, 0.008, location=(0, 0.07, 0.62), rotation=(-38, 0, 0), squash_y=1.0, segments=16, rings=4)

    # Ermine mantle over the shoulders, with the classic black tail spots and gold cape clasps.
    torus('Mantle', 'Chest', m['fur'], 0.112, 0.048, location=(0, -0.004, 0.632), squash_y=0.94, segments=18, rings=6)
    for i, a, (x, y, _) in ring_points(7, 0.145, 0.0, start=math.radians(-150)):
        if abs(math.degrees(a)) < 50:
            continue  # keep the chest front clear of spots so the chain reads
        part(f'ErmineSpot_{i}', 'sphere', 'Chest', m['dark'], location=(x, y * 0.94, 0.66), scale=(0.011, 0.011, 0.016), segments=6, rings=3)
    for side, s in (('L', -1), ('R', 1)):
        part(f'Clasp_{side}', 'cylinder', 'Chest', m['trim'], location=(s * 0.1, 0.105, 0.615), rotation=(-70, 0, 0), scale=(0.022, 0.022, 0.01), segments=10)
    part('Neck', 'cylinder', 'Neck', m['skin'], location=(0, 0, 0.675), scale=(0.042, 0.042, 0.06), segments=10)

    # --- Cape (Cape socket): an open crimson shell from the mantle to mid-shin, gold hem.
    back_only = cc.cut(lambda co: co.y < 0.2)
    part('Cape', 'cone', 'Cape', m['cloth'], location=(0, -0.02, 0.4), scale=(0.265, 0.24, 0.46), radius_top=0.5,
         segments=24, solidify=0.012, sharp=80, bm_edit=back_only)
    torus('CapeHem', 'Cape', m['trim'], 0.266, 0.008, location=(0, -0.02, 0.172), squash_y=0.906, segments=24, rings=4,
          bm_edit=cc.cut(lambda co: co.y < 0.2 * 1.0))

    # --- Head: big round head, bulbous nose, full beard, side hair under the crown.
    part('Head', 'sphere', 'Head', m['skin'], location=(0, 0.01, 0.785), scale=(0.12, 0.112, 0.12), segments=16, rings=10)
    part('Nose', 'sphere', 'Head', m['skin'], location=(0, 0.122, 0.776), scale=(0.03, 0.034, 0.032), segments=8, rings=6)
    part('Hair', 'sphere', 'Head', m['hair'], location=(0, -0.03, 0.792), scale=(0.126, 0.102, 0.1), segments=14, rings=7)
    part('Beard', 'sphere', 'Head', m['hair'], location=(0, 0.075, 0.69), scale=(0.104, 0.07, 0.112), segments=16, rings=8)
    part('BeardTip', 'cone', 'Head', m['hair'], location=(0, 0.1, 0.6), rotation=(-12, 0, 0), scale=(0.06, 0.04, 0.07), radius_top=0.0, segments=10)
    part('Mouth', 'box', 'Head', m['dark'], location=(0, 0.112, 0.726), scale=(0.03, 0.006, 0.007), bevel=0.002)

    # --- Crown (Crown socket): extra large, readable from the strategic camera.
    open_top = cc.drop_faces(lambda n: n.z > 0.9)
    part('CrownCap', 'sphere', 'Crown', m['cloth'], location=(0, 0, CROWN_Z + 0.02), scale=(0.104, 0.104, 0.12), hemisphere=True, segments=10, rings=4)
    torus('CrownFur', 'Crown', m['fur'], 0.123, 0.022, location=(0, 0, CROWN_Z), squash_y=0.96, segments=20, rings=5)
    part('CrownBand', 'cone', 'Crown', m['trim'], location=(0, 0, CROWN_Z + 0.05), scale=(0.124, 0.12, 0.075), radius_top=1.12,
         segments=20, solidify=0.008, sharp=60, bm_edit=open_top)
    torus('CrownLip', 'Crown', m['trim'], 0.139, 0.007, location=(0, 0, CROWN_Z + 0.087), squash_y=0.965, segments=20, rings=4)
    for i, a, (x, y, _) in ring_points(5, 0.128, 0.0):
        tilt = 14.0
        part(f'Spike_{i}', 'cone', 'Crown', m['trim'], location=(x * 1.04, y * 1.0, CROWN_Z + 0.13), rotation=(-tilt * math.cos(a), tilt * math.sin(a), 0),
             scale=(0.032, 0.022, 0.1), radius_top=0.0, segments=4, sharp=40)
        part(f'SpikeOrb_{i}', 'sphere', 'Crown', m['gem'] if i == 0 else m['trim'], location=(x * 1.2, y * 1.16, CROWN_Z + 0.185),
             scale=(0.019, 0.019, 0.019), segments=6, rings=4)
    for i, a, (x, y, _) in ring_points(5, 0.134, 0.0, start=math.pi / 5):
        part(f'CrownGem_{i}', 'sphere', 'Crown', m['gem'], location=(x, y * 0.965, CROWN_Z + 0.048), rotation=(0, 0, -math.degrees(a)),
             scale=(0.018, 0.009, 0.022), segments=6, rings=4)
    part('CrownGemFront', 'sphere', 'Crown', m['gem'], location=(0, 0.137, CROWN_Z + 0.05), scale=(0.026, 0.012, 0.03), segments=8, rings=5)

    # --- Royal sword (Weapon_R): longer blade, curled gold quillons, jewelled pommel.
    hx, hy, hz = HAND_R

    def point_tip(bm):
        for v in bm.verts:
            if v.co.y > 0:
                v.co.z *= 0.1
                v.co.x *= 0.55

    part('Grip', 'cylinder', 'Weapon_R', m['leather'], location=(hx, hy + 0.012, hz), rotation=(-90, 0, 0), scale=(0.015, 0.015, 0.085), segments=8)
    part('Pommel', 'sphere', 'Weapon_R', m['trim'], location=(hx, hy - 0.04, hz), scale=(0.025, 0.025, 0.025), segments=8, rings=5)
    part('PommelGem', 'sphere', 'Weapon_R', m['gem'], location=(hx, hy - 0.062, hz), scale=(0.012, 0.01, 0.012), segments=6, rings=4)
    part('Guard', 'box', 'Weapon_R', m['trim'], location=(hx, hy + 0.06, hz), scale=(0.024, 0.024, 0.15), bevel=0.008)
    for s in (-1, 1):
        part(f'Quillon_{"T" if s > 0 else "B"}', 'sphere', 'Weapon_R', m['trim'], location=(hx, hy + 0.072, hz + s * 0.078), scale=(0.018, 0.024, 0.018), segments=8, rings=5)
    part('GuardGem', 'sphere', 'Weapon_R', m['gem'], location=(hx + 0.013, hy + 0.06, hz), scale=(0.008, 0.014, 0.014), segments=6, rings=4)
    part('Blade', 'box', 'Weapon_R', m['steel'], location=(hx, hy + 0.245, hz), scale=(0.012, 0.33, 0.05), bevel=0.003, bevel_segments=2, sharp=30, bm_edit=point_tip)


def build():
    cc.reset_scene()
    m = materials()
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
        raise RuntimeError(f'parts sink into the base: {bad}')
    return cc.export(
        NAME, rig, body, all_clips,
        blend_path=cc.ROOT / 'assets' / 'blender' / 'king.blend',
        glb_path=cc.ROOT / 'public' / 'models' / 'king.glb',
        manifest_path=cc.ROOT / 'src' / 'scene' / 'characters' / 'king.manifest.json',
    )
