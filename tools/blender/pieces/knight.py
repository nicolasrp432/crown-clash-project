"""El Jinete — Crown & Clash knight.

Run:  npm run blender:build -- knight
Out:  assets/blender/knight.blend, public/models/knight.glb, src/scene/characters/knight.manifest.json

Same conventions as the other pieces (Z up, +Y front, +X the character's right, units = board squares,
same miniature base), but its own skeleton (docs/ASSET_CONTRACT.md): a barded warhorse and its rider.
Identity (docs/GAME_DESIGN.md): impetuous; the chess knight's horse head, a lance and a great helm.
The horse's armoured head and arched maned neck carry the silhouette from the strategic camera; the
caparison in the faction colour carries the side.

Skeleton:
  Root ─ Horse (barrel, points forward) ─┬─ HorseNeck ─ HorseHead
                                          ├─ Tail
                                          ├─ Leg_FL ─ Shin_FL ─ Hoof_FL   (and FR, HL, HR; the hoof is kept flat)
                                          └─ Hips (rider, seated) ─ Spine ─ Chest ─┬─ Neck ─ Head
                                                                                  ├─ Shoulder_L ─ UpperArm_L ─ Forearm_L ─ Hand_L ─ Shield_L
                                                                                  └─ Shoulder_R ─ UpperArm_R ─ Forearm_R ─ Hand_R ─ Lance_R
The rider's legs are rigid parts of his Hips (they grip the horse; they never step).
"""
from __future__ import annotations

import math

from mathutils import Vector

import cc_rig as cc
from cc_rig import BoneSpec, part

NAME = 'Knight'

BASE_TOP = 0.08
FETLOCK = 0.125         # shin tail / hoof bone head; the hoof (its own bone, kept flat) sits under it
BARREL = (0.0, -0.02, 0.37)
LEGS = {                 # leg top, joint, hoof (bind pose); L/R are the horse's (= rider's) sides, left = -X
    'FL': ((-0.062, 0.14, 0.33), (-0.064, 0.155, 0.205), (-0.064, 0.14, FETLOCK)),
    'FR': ((0.062, 0.14, 0.33), (0.064, 0.155, 0.205), (0.064, 0.14, FETLOCK)),
    'HL': ((-0.064, -0.17, 0.34), (-0.066, -0.205, 0.215), (-0.066, -0.17, FETLOCK)),
    'HR': ((0.064, -0.17, 0.34), (0.066, -0.205, 0.215), (0.066, -0.17, FETLOCK)),
}
NECK = ((0.0, 0.17, 0.43), (0.0, 0.28, 0.62))
HEAD = ((0.0, 0.28, 0.62), (0.0, 0.44, 0.53))
TAIL = ((0.0, -0.25, 0.44), (0.0, -0.33, 0.27))

SEAT = 0.5              # rider hips
SHOULDER_Z = 0.705
SHOULDER_X = 0.115
ELBOW_DROP = 0.1
FOREARM = 0.09
HAND = 0.04
HAND_R = (0.165, 0.0, 0.49)     # lance grip (bind pose)
HAND_L = (-0.165, 0.0, 0.49)
LANCE_BUTT = 0.17               # below the grip
LANCE_TIP = 0.62                # above the grip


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
    cc.add_anchor(bones, 'Shield_L', 'Forearm_L', (-0.2, 0.0, 0.55), (-0.2, 0.1, 0.55))
    return bones


def materials():
    return dict(
        armor=cc.material('CC_Armor', (0.86, 0.81, 0.70), metallic=0.5, roughness=0.3),
        trim=cc.material('CC_Trim', (0.78, 0.53, 0.18), metallic=0.95, roughness=0.26),
        cloth=cc.material('CC_Cloth', (0.40, 0.04, 0.08), roughness=0.74),
        leather=cc.material('CC_Leather', (0.20, 0.12, 0.08), roughness=0.6),
        wood=cc.material('CC_Wood', (0.36, 0.22, 0.12), roughness=0.7),
        steel=cc.material('CC_Steel', (0.76, 0.78, 0.82), metallic=1.0, roughness=0.2),
        base=cc.material('CC_Base', (0.12, 0.115, 0.11), roughness=0.78),
        dark=cc.material('CC_Dark', (0.02, 0.02, 0.025), roughness=0.4),
        coat=cc.material('CC_Coat', (0.80, 0.77, 0.72), roughness=0.62),
        hair=cc.material('CC_Hair', (0.93, 0.90, 0.84), roughness=0.8),
        gem=cc.material('CC_Gem', (0.62, 0.04, 0.08), metallic=0.1, roughness=0.12),
    )


def torus(name, bone, mat, radius, tube, *, location, rotation=(0, 0, 0), squash_y=1.0, segments=24, rings=5, bm_edit=None):
    return part(name, 'torus', bone, mat, location=location, rotation=rotation, scale=(radius, radius * squash_y, radius),
                radius_top=tube / radius, segments=segments, rings=rings, bm_edit=bm_edit)


def rod(name, bone, mat, p0, p1, r0, r1=None, segments=8, shape='cone'):
    """A tapered cylinder from p0 (radius r0) to p1 (radius r1)."""
    a, b = Vector(p0), Vector(p1)
    d = b - a
    rot = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_euler()
    r1 = r0 if r1 is None else r1
    return part(name, shape, bone, mat, location=tuple((a + b) / 2), rotation=tuple(math.degrees(r) for r in rot),
                scale=(r0, r0, d.length), radius_top=r1 / r0, segments=segments)


def lerp(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def model(m):
    # --- Miniature base, identical footprint to every piece.
    part('Base', 'cylinder', 'Root', m['base'], location=(0, 0, 0.035), scale=(0.34, 0.34, 0.07), segments=32, bevel=0.012)
    part('BaseBand', 'cylinder', 'Root', m['cloth'], location=(0, 0, 0.05), scale=(0.346, 0.346, 0.016), segments=32)
    part('BaseTop', 'cylinder', 'Root', m['base'], location=(0, 0, 0.073), scale=(0.315, 0.315, 0.012), segments=32)

    # --- Horse body under a full caparison (faction cloth to below the belly, gold hem, flank rosettes).
    bx, by, bz = BARREL
    part('Barrel', 'sphere', 'Horse', m['coat'], location=(0, by, bz), scale=(0.122, 0.245, 0.122), segments=16, rings=8)
    part('Breast', 'sphere', 'Horse', m['coat'], location=(0, 0.16, 0.4), scale=(0.115, 0.1, 0.115), segments=12, rings=6)
    part('Rump', 'sphere', 'Horse', m['coat'], location=(0, -0.19, 0.41), scale=(0.125, 0.115, 0.115), segments=12, rings=6)
    hem = -0.8
    part('Caparison', 'sphere', 'Horse', m['cloth'], location=(0, by, bz + 0.01), scale=(0.148, 0.295, 0.148), segments=24, rings=10,
         solidify=0.008, sharp=80, bm_edit=cc.cut(lambda co: co.z > hem))
    hem_r = math.sqrt(1 - hem * hem)
    torus('CaparisonHem', 'Horse', m['trim'], 0.148 * hem_r, 0.008, location=(0, by, bz + 0.01 + 0.148 * hem), squash_y=0.295 / 0.148, segments=28, rings=4)
    for side, s in (('L', -1), ('R', 1)):
        part(f'Rosette_{side}', 'cylinder', 'Horse', m['trim'], location=(s * 0.146, -0.03, 0.37), rotation=(0, s * 90, 0), scale=(0.05, 0.05, 0.008), segments=12)
        part(f'RosetteGem_{side}', 'sphere', 'Horse', m['gem'], location=(s * 0.152, -0.03, 0.37), scale=(0.009, 0.017, 0.017), segments=8, rings=5)
    # Saddle, high cantle and pommel, stirrup leathers.
    part('Saddle', 'box', 'Horse', m['leather'], location=(0, -0.035, 0.5), scale=(0.12, 0.15, 0.03), bevel=0.012)
    part('Cantle', 'box', 'Horse', m['leather'], location=(0, -0.105, 0.525), rotation=(-15, 0, 0), scale=(0.1, 0.02, 0.06), bevel=0.008)
    part('Pommel', 'box', 'Horse', m['trim'], location=(0, 0.04, 0.52), rotation=(12, 0, 0), scale=(0.05, 0.02, 0.04), bevel=0.008)
    part('Peytral', 'cylinder', 'Horse', m['trim'], location=(0, 0.25, 0.44), rotation=(70, 0, 0), scale=(0.095, 0.095, 0.012), segments=12, bm_edit=cc.cut(lambda co: co.y > -0.2))

    # --- Legs: coat to the fetlock, feathered fetlocks, dark hooves.
    for k, (top, joint, hoof) in LEGS.items():
        front = k[0] == 'F'
        rod(f'Upper_{k}', f'Leg_{k}', m['coat'], top, joint, 0.044 if front else 0.05, 0.032)
        rod(f'Lower_{k}', f'Shin_{k}', m['coat'], joint, hoof, 0.028, 0.025)
        part(f'Feather_{k}', 'sphere', f'Hoof_{k}', m['hair'], location=(hoof[0], hoof[1] - 0.005, FETLOCK - 0.004), scale=(0.036, 0.04, 0.028), segments=8, rings=5)
        part(f'Hoof_{k}', 'cone', f'Hoof_{k}', m['dark'], location=(hoof[0], hoof[1] + 0.004, BASE_TOP + 0.016), scale=(0.036, 0.04, 0.032), radius_top=0.78, segments=10)

    # --- Neck (arched, maned) and the armoured head: chanfron with a spike-crest, plume, bridle.
    (n0, n1) = NECK
    rod('Neck', 'HorseNeck', m['coat'], n0, n1, 0.088, 0.062, segments=12)
    for i in range(5):                                       # mane: a ridge of tufts along the crest
        t = 0.08 + i * 0.21
        p = lerp(n0, n1, t)
        part(f'Mane_{i}', 'sphere', 'HorseNeck', m['hair'], location=(0, p[1] - 0.052 + 0.006 * i, p[2] + 0.045 - 0.005 * i), rotation=(30, 0, 0),
             scale=(0.026, 0.045, 0.062 - 0.005 * i), segments=8, rings=5)
    part('Crinet', 'box', 'HorseNeck', m['armor'], location=lerp(n0, n1, 0.55), rotation=(-30, 0, 0), scale=(0.135, 0.075, 0.13), bevel=0.02,
         bm_edit=cc.cut(lambda co: co.y > -0.1))
    part('Skull', 'sphere', 'HorseHead', m['coat'], location=(0.0, 0.319, 0.6265), scale=(0.0715, 0.0845, 0.0754), segments=12, rings=6)
    rod('Muzzle', 'HorseHead', m['coat'], (0, 0.343, 0.6135), (0, 0.45, 0.535), 0.062, 0.054, segments=12)
    part('Nose', 'sphere', 'HorseHead', m['coat'], location=(0.0, 0.455, 0.525), scale=(0.056, 0.043, 0.05), segments=12, rings=6)
    part('Chanfron', 'box', 'HorseHead', m['armor'], location=(0.0, 0.397, 0.6135), rotation=(-30, 0, 0), scale=(0.091, 0.0208, 0.195), bevel=0.012, taper=0.6)
    part('ChanfronSpike', 'cone', 'HorseHead', m['trim'], location=(0.0, 0.358, 0.685), rotation=(-15, 0, 0), scale=(0.0156, 0.0156, 0.078), radius_top=0.0, segments=6)
    part('ChanfronGem', 'sphere', 'HorseHead', m['gem'], location=(0.0, 0.4165, 0.6174), scale=(0.0156, 0.0104, 0.0182), segments=8, rings=5)
    part('HeadPlume', 'sphere', 'HorseHead', m['cloth'], location=(0.0, 0.28, 0.724), rotation=(-25, 0, 0), scale=(0.0234, 0.052, 0.065), segments=8, rings=5)
    for side, s in (('L', -1), ('R', 1)):
        part(f'Ear_{side}', 'cone', 'HorseHead', m['coat'], location=(s * 0.039, 0.2865, 0.7046), rotation=(-10, s * 12, 0), scale=(0.0208, 0.0156, 0.0585), radius_top=0.0, segments=6)
        part(f'HorseEye_{side}', 'sphere', 'HorseHead', m['dark'], location=(s * 0.064, 0.35, 0.64), scale=(0.013, 0.0156, 0.0156), segments=8, rings=5)
        part(f'Nostril_{side}', 'sphere', 'HorseHead', m['dark'], location=(s * 0.026, 0.49, 0.515), scale=(0.0104, 0.0078, 0.0078), segments=6, rings=4)
    torus('Noseband', 'HorseHead', m['leather'], 0.06, 0.007, location=(0.0, 0.425, 0.555), rotation=(55, 0, 0), squash_y=0.9, segments=14, rings=4)
    rod('Reins', 'HorseNeck', m['leather'], (0, 0.4, 0.56), (0, 0.06, 0.53), 0.005)

    rod('Tail', 'Tail', m['hair'], TAIL[0], TAIL[1], 0.024, 0.042, segments=10)
    part('TailTip', 'sphere', 'Tail', m['hair'], location=TAIL[1], scale=(0.04, 0.03, 0.04), segments=8, rings=5)

    # --- Rider: tabard over plate, great helm with a visor slit and a sweeping plume.
    y = -0.03
    part('RiderSeat', 'sphere', 'Hips', m['cloth'], location=(0, y, SEAT + 0.03), scale=(0.085, 0.075, 0.06), segments=12, rings=6)
    for side, s in (('L', -1), ('R', 1)):
        knee = (s * 0.128, 0.06, 0.45)
        ankle = (s * 0.132, 0.03, 0.315)
        rod(f'Cuisse_{side}', 'Hips', m['armor'], (s * 0.06, y, SEAT + 0.02), knee, 0.034, 0.03)
        part(f'Poleyn_{side}', 'sphere', 'Hips', m['trim'], location=(knee[0] + s * 0.004, knee[1] + 0.012, knee[2]), scale=(0.026, 0.024, 0.026), segments=8, rings=5)
        rod(f'Greave_{side}', 'Hips', m['armor'], knee, ankle, 0.026, 0.022)
        part(f'Sabaton_{side}', 'box', 'Hips', m['steel'], location=(ankle[0], ankle[1] + 0.025, ankle[2] - 0.01), scale=(0.036, 0.075, 0.03), bevel=0.012, taper=0.8)
        torus(f'Stirrup_{side}', 'Hips', m['trim'], 0.022, 0.004, location=(ankle[0], ankle[1] + 0.02, ankle[2] - 0.022), rotation=(0, 90, 0), segments=10, rings=4)

    part('Cuirass', 'cone', 'Spine', m['armor'], location=(0, y, SEAT + 0.12), scale=(0.08, 0.07, 0.1), radius_top=1.25, segments=14)
    part('Breastplate', 'sphere', 'Chest', m['armor'], location=(0, y + 0.01, SEAT + 0.19), scale=(0.1, 0.085, 0.075), segments=14, rings=7)
    part('Tabard', 'box', 'Spine', m['cloth'], location=(0, y + 0.07, SEAT + 0.1), rotation=(-4, 0, 0), scale=(0.08, 0.012, 0.18), taper=1.25)
    part('TabardCross', 'box', 'Chest', m['trim'], location=(0, y + 0.092, SEAT + 0.19), scale=(0.016, 0.008, 0.07))
    part('TabardCrossBar', 'box', 'Chest', m['trim'], location=(0, y + 0.092, SEAT + 0.2), scale=(0.055, 0.008, 0.016))
    torus('Belt', 'Spine', m['leather'], 0.075, 0.009, location=(0, y, SEAT + 0.075), squash_y=0.88, segments=16, rings=4)
    for side, s in (('L', -1), ('R', 1)):
        sw = s * SHOULDER_X
        part(f'Pauldron_{side}', 'sphere', f'UpperArm_{side}', m['armor'], location=(sw, y, SHOULDER_Z + 0.01), rotation=(0, -s * 25, 0),
             scale=(0.052, 0.056, 0.045), hemisphere=True, solidify=0.008, segments=12, rings=5)
        torus(f'PauldronRim_{side}', f'UpperArm_{side}', m['trim'], 0.053, 0.006, location=(sw, y, SHOULDER_Z + 0.01), rotation=(0, -s * 25, 0),
              squash_y=1.06, segments=12, rings=4)
        rod(f'Rerebrace_{side}', f'UpperArm_{side}', m['armor'], (sw, y, SHOULDER_Z - 0.01), (sw + s * 0.035, y + 0.01, SHOULDER_Z - ELBOW_DROP), 0.028, 0.024)
        rod(f'Vambrace_{side}', f'Forearm_{side}', m['armor'], (sw + s * 0.035, y + 0.01, SHOULDER_Z - ELBOW_DROP), (s * 0.165, 0.0, SHOULDER_Z - ELBOW_DROP - FOREARM + 0.01), 0.024, 0.026)
        part(f'Gauntlet_{side}', 'sphere', f'Hand_{side}', m['steel'], location=(s * 0.165, 0.005, 0.49), scale=(0.028, 0.032, 0.03), segments=10, rings=6)

    hz = SEAT + 0.34
    part('Helm', 'cylinder', 'Head', m['armor'], location=(0, y + 0.005, hz), scale=(0.078, 0.08, 0.15), segments=16, bevel=0.012)
    part('HelmTop', 'sphere', 'Head', m['armor'], location=(0, y + 0.005, hz + 0.075), scale=(0.078, 0.08, 0.035), hemisphere=True, segments=16, rings=5)
    part('Visor', 'box', 'Head', m['dark'], location=(0, y + 0.08, hz + 0.02), scale=(0.11, 0.012, 0.014))
    part('Breaths', 'box', 'Head', m['dark'], location=(0.03, y + 0.082, hz - 0.035), scale=(0.022, 0.008, 0.03))
    part('HelmRidge', 'box', 'Head', m['trim'], location=(0, y + 0.083, hz - 0.01), scale=(0.012, 0.008, 0.13))
    torus('HelmBand', 'Head', m['trim'], 0.08, 0.006, location=(0, y + 0.005, hz - 0.06), squash_y=1.02, segments=16, rings=4)
    part('Crest', 'cylinder', 'Head', m['trim'], location=(0, y + 0.005, hz + 0.1), scale=(0.016, 0.016, 0.03), segments=8)
    part('Plume', 'sphere', 'Head', m['cloth'], location=(0, y - 0.06, hz + 0.115), rotation=(-55, 0, 0), scale=(0.035, 0.05, 0.11), segments=10, rings=6)

    # --- Lance (Lance_R): couched under the arm in the charge; upright at rest. Vamplate, steel head, pennant.
    gx, gy, gz = HAND_R
    rod('LanceShaft', 'Lance_R', m['wood'], (gx, gy, gz - LANCE_BUTT), (gx, gy, gz + LANCE_TIP - 0.05), 0.016, 0.01)
    part('Vamplate', 'cone', 'Lance_R', m['trim'], location=(gx, gy, gz + 0.06), scale=(0.04, 0.04, 0.05), radius_top=0.3, segments=12)
    part('LanceHead', 'cone', 'Lance_R', m['steel'], location=(gx, gy, gz + LANCE_TIP - 0.015), scale=(0.016, 0.016, 0.07), radius_top=0.0, segments=8)
    part('Pennant', 'box', 'Lance_R', m['cloth'], location=(gx, gy - 0.05, gz + LANCE_TIP - 0.12), scale=(0.004, 0.09, 0.05), taper=1.0,
         bm_edit=lambda bm: [setattr(v.co, 'z', v.co.z * (1 - (v.co.y + 0.5) * 0.85)) for v in bm.verts])

    # --- Heater shield (Shield_L) on the left forearm: faction field, gold rim, gold chevron.
    sx, sy, sz = (-0.215, 0.0, 0.55)

    def heater(bm):
        for v in bm.verts:
            if v.co.z < 0:
                v.co.y *= 1 + v.co.z * 1.6    # narrows to a point at the bottom
    part('Shield', 'box', 'Shield_L', m['cloth'], location=(sx, sy, sz), scale=(0.014, 0.13, 0.16), bevel=0.006, bm_edit=heater)
    part('ShieldRim', 'box', 'Shield_L', m['trim'], location=(sx + 0.002, sy, sz), scale=(0.012, 0.142, 0.172), bevel=0.006, bm_edit=heater)
    part('Chevron_A', 'box', 'Shield_L', m['trim'], location=(sx - 0.01, sy - 0.025, sz + 0.005), rotation=(40, 0, 0), scale=(0.006, 0.018, 0.08))
    part('Chevron_B', 'box', 'Shield_L', m['trim'], location=(sx - 0.01, sy + 0.025, sz + 0.005), rotation=(-40, 0, 0), scale=(0.006, 0.018, 0.08))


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
        blend_path=cc.ROOT / 'assets' / 'blender' / 'knight.blend',
        glb_path=cc.ROOT / 'public' / 'models' / 'knight.glb',
        manifest_path=cc.ROOT / 'src' / 'scene' / 'characters' / 'knight.manifest.json',
    )
