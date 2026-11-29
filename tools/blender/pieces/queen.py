"""La Soberana — Crown & Clash queen.

Run:  npm run blender:build -- queen
Out:  assets/blender/queen.blend, public/models/queen.glb, src/scene/characters/queen.manifest.json

Same humanoid rig and conventions as El Recluta and El Monarca: Z up, +Y front, +X the character's
right, units = board squares, same miniature base. Identity (docs/GAME_DESIGN.md): imposing and
precise; a delicate tall crown, a standing fan collar, a long cape and a slender long sword.
She is a warrior queen: an enamel bodice and plate greaves under a split overskirt, so lunges,
the dash and the pirouette never fight a rigid gown. Default materials are the Ivory faction.
"""
from __future__ import annotations

import math

from mathutils import Vector

import cc_rig as cc
from cc_rig import HumanoidProportions, part

NAME = 'Queen'

PROPORTIONS = HumanoidProportions(
    base_top=0.08, ankle=0.112, knee=0.21, hip=0.33, waist=0.45, chest=0.57, neck=0.67,
    head_top=0.975, shoulder_width=0.165, hip_width=0.06, elbow_drop=0.14, forearm=0.115,
    hand=0.045, foot_length=0.08,
)

HAND_R = (0.215, 0.025, 0.358)
CROWN_Z = 0.9     # coronet seat, high on the hair
CAPE_TOP = (0, -0.05, 0.64)
CAPE_HEM_Z = 0.125   # long cape, but its hem must clear the base when she kneels
CAPE_HEM_FROM = 120  # degrees from the front where the hem starts (it only spans the back)
HEM_Z = 0.19      # overskirt hem: high enough that a kneel never pushes it into the base


def materials():
    return dict(
        armor=cc.material('CC_Armor', (0.86, 0.81, 0.70), metallic=0.45, roughness=0.3),
        trim=cc.material('CC_Trim', (0.78, 0.53, 0.18), metallic=0.95, roughness=0.26),
        cloth=cc.material('CC_Cloth', (0.40, 0.04, 0.08), roughness=0.74),
        leather=cc.material('CC_Leather', (0.20, 0.12, 0.08), roughness=0.6),
        skin=cc.material('CC_Skin', (0.90, 0.68, 0.56), roughness=0.55),
        base=cc.material('CC_Base', (0.12, 0.115, 0.11), roughness=0.78),
        dark=cc.material('CC_Dark', (0.02, 0.02, 0.025), roughness=0.4),
        steel=cc.material('CC_Steel', (0.76, 0.78, 0.82), metallic=1.0, roughness=0.18),
        hair=cc.material('CC_Hair', (0.60, 0.44, 0.22), roughness=0.8),
        gem=cc.material('CC_Gem', (0.62, 0.04, 0.08), metallic=0.1, roughness=0.12),
        pearl=cc.material('CC_Pearl', (0.93, 0.91, 0.86), metallic=0.0, roughness=0.22),
    )


def torus(name, bone, mat, radius, tube, *, location, rotation=(0, 0, 0), squash_y=1.0, segments=24, rings=5, bm_edit=None):
    return part(name, 'torus', bone, mat, location=location, rotation=rotation, scale=(radius, radius * squash_y, radius),
                radius_top=tube / radius, segments=segments, rings=rings, bm_edit=bm_edit)


def rod(name, bone, mat, p0, p1, radius, segments=6):
    """A thin cylinder between two points (trim piping along an edge)."""
    a, b = Vector(p0), Vector(p1)
    d = b - a
    rot = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_euler()
    return part(name, 'cylinder', bone, mat, location=tuple((a + b) / 2), rotation=tuple(math.degrees(r) for r in rot),
                scale=(radius, radius, d.length), segments=segments)


def ring_points(count, radius, z, *, start=0.0, squash_y=1.0):
    for i in range(count):
        a = start + 2 * math.pi * i / count
        yield i, a, (math.sin(a) * radius, math.cos(a) * radius * squash_y, z)  # a=0 is the front (+Y)


def away_from_front(degrees):
    """keep() for cut(): vertices more than `degrees` from the front (+Y) survive (unit-shape coords)."""
    limit = math.radians(degrees)
    return lambda co: abs(math.atan2(co.x, co.y)) > limit


def v_slit(bottom_deg, top_deg):
    """bm_edit: open the front of a cone (unit coords) as a V, `bottom_deg` wide at the hem and
    `top_deg` at the waist (both half-angles from the front)."""
    cut = cc.cut(away_from_front(bottom_deg - 10))

    def edit(bm):
        cut(bm)
        for v in bm.verts:
            a = math.atan2(v.co.x, v.co.y)
            if v.co.z > 0 and abs(math.degrees(abs(a)) - bottom_deg) < 1:
                r = math.hypot(v.co.x, v.co.y)
                b = math.copysign(math.radians(top_deg), a)
                v.co.x, v.co.y = math.sin(b) * r, math.cos(b) * r
    return edit


def model(m):
    # --- Miniature base, identical footprint to every piece; the gold lip marks royalty.
    part('Base', 'cylinder', 'Root', m['base'], location=(0, 0, 0.035), scale=(0.34, 0.34, 0.07), segments=32, bevel=0.012)
    part('BaseBand', 'cylinder', 'Root', m['cloth'], location=(0, 0, 0.05), scale=(0.346, 0.346, 0.016), segments=32)
    part('BaseTop', 'cylinder', 'Root', m['base'], location=(0, 0, 0.073), scale=(0.315, 0.315, 0.012), segments=32)
    torus('BaseLip', 'Root', m['trim'], 0.318, 0.006, location=(0, 0, 0.079), segments=24, rings=4)

    for side, s in (('L', -1), ('R', 1)):
        x = s * 0.065
        # Legs (seen through the split overskirt): pointed sabatons, greaves, knee cops, hose.
        part(f'Sabaton_{side}', 'box', f'Foot_{side}', m['steel'], location=(x, 0.028, 0.1), scale=(0.056, 0.125, 0.04), bevel=0.016, taper=0.8)
        part(f'Greave_{side}', 'cone', f'Shin_{side}', m['steel'], location=(x, 0.004, 0.162), scale=(0.031, 0.034, 0.1), radius_top=1.22, segments=10)
        part(f'KneeCop_{side}', 'sphere', f'Shin_{side}', m['trim'], location=(x, 0.022, 0.212), scale=(0.03, 0.026, 0.03), segments=8, rings=5)
        part(f'Cuisse_{side}', 'cylinder', f'Thigh_{side}', m['leather'], location=(x * 0.97, 0, 0.27), scale=(0.037, 0.039, 0.12), segments=10)

        # Arms: puffed crimson shoulders under small enamel pauldrons, fitted sleeves, vambraces, gloves.
        tilt = -s * 25
        part(f'Puff_{side}', 'sphere', f'UpperArm_{side}', m['cloth'], location=(s * 0.17, 0, 0.612), scale=(0.058, 0.06, 0.052), segments=12, rings=6)
        part(f'Pauldron_{side}', 'sphere', f'UpperArm_{side}', m['armor'], location=(s * 0.168, 0, 0.632), rotation=(0, tilt, 0),
             scale=(0.062, 0.066, 0.05), hemisphere=True, solidify=0.01, segments=14, rings=6)
        torus(f'PauldronRim_{side}', f'UpperArm_{side}', m['trim'], 0.063, 0.007, location=(s * 0.168, 0, 0.632), rotation=(0, tilt, 0),
              squash_y=1.06, segments=14, rings=4)
        part(f'Sleeve_{side}', 'cylinder', f'UpperArm_{side}', m['cloth'], location=(s * 0.186, 0, 0.552), rotation=(0, s * 16, 0), scale=(0.031, 0.031, 0.1), segments=10)
        part(f'Vambrace_{side}', 'cone', f'Forearm_{side}', m['armor'], location=(s * 0.21, 0.01, 0.437), rotation=(0, s * 5, 0), scale=(0.029, 0.029, 0.1), radius_top=1.2, segments=10)
        torus(f'Cuff_{side}', f'Forearm_{side}', m['trim'], 0.033, 0.006, location=(s * 0.214, 0.016, 0.393), segments=12, rings=4)
        part(f'Glove_{side}', 'sphere', f'Hand_{side}', m['leather'], location=(s * 0.215, 0.025, 0.358), scale=(0.031, 0.035, 0.035), segments=10, rings=6)

        # Face: almond eyes, fine arched brows, side locks falling past the jaw.
        part(f'Eye_{side}', 'sphere', 'Head', m['dark'], location=(s * 0.036, 0.09, 0.83), rotation=(0, 0, -s * 8), scale=(0.015, 0.01, 0.014), segments=8, rings=5)
        part(f'Brow_{side}', 'box', 'Head', m['hair'], location=(s * 0.04, 0.094, 0.855), rotation=(0, s * 12, 0), scale=(0.036, 0.012, 0.008), bevel=0.003, bevel_segments=1)
        part(f'Lock_{side}', 'sphere', 'Head', m['hair'], location=(s * 0.084, -0.012, 0.77), rotation=(0, s * 8, 0), scale=(0.036, 0.06, 0.1), segments=10, rings=6)
    part('Ring', 'sphere', 'Hand_L', m['gem'], location=(-0.24, 0.035, 0.352), scale=(0.008, 0.008, 0.008), segments=6, rings=4)

    # --- Hips: split overskirt (open at the front, gold piping on the edges and hem), jewelled girdle.
    open_front = v_slit(45, 20)
    skirt_h = 0.445 - HEM_Z
    part('Overskirt', 'cone', 'Hips', m['cloth'], location=(0, -0.004, (0.445 + HEM_Z) / 2), scale=(0.215, 0.205, skirt_h), radius_top=0.105 / 0.215,
         segments=24, solidify=0.01, sharp=80, bm_edit=open_front)
    torus('SkirtHem', 'Hips', m['trim'], 0.216, 0.008, location=(0, -0.004, HEM_Z), squash_y=0.953, segments=24, rings=4, bm_edit=cc.cut(away_from_front(35)))
    for side, s in (('L', -1), ('R', 1)):
        a, b = math.radians(20), math.radians(45)
        top = (s * 0.108 * math.sin(a), -0.004 + 0.103 * math.cos(a), 0.445)
        bottom = (s * 0.219 * math.sin(b), -0.004 + 0.209 * math.cos(b), HEM_Z)
        rod(f'SkirtEdge_{side}', 'Hips', m['trim'], top, bottom, 0.007)
    # Short enamel fauld over the hips, so the split shows armoured legs, not a doll's.
    part('Fauld', 'cone', 'Hips', m['armor'], location=(0, 0.002, 0.405), scale=(0.122, 0.112, 0.08), radius_top=0.84, segments=16)
    torus('FauldRim', 'Hips', m['trim'], 0.122, 0.006, location=(0, 0.002, 0.366), squash_y=0.92, segments=16, rings=4)
    torus('Girdle', 'Hips', m['trim'], 0.1, 0.011, location=(0, 0.004, 0.447), squash_y=0.92, segments=18, rings=4)
    part('GirdleGem', 'sphere', 'Hips', m['gem'], location=(0, 0.1, 0.447), scale=(0.016, 0.01, 0.018), segments=8, rings=5)

    # --- Torso: enamel bodice, a gold stomacher (V) with a gem, a gorget ring at the neck.
    part('Corset', 'cone', 'Spine', m['armor'], location=(0, 0.006, 0.505), scale=(0.098, 0.088, 0.12), radius_top=1.22, segments=16)
    part('Bodice', 'sphere', 'Chest', m['armor'], location=(0, 0.014, 0.592), scale=(0.12, 0.1, 0.088), segments=16, rings=8)
    part('Stomacher', 'box', 'Spine', m['trim'], location=(0, 0.097, 0.52), rotation=(-6, 0, 0), scale=(0.028, 0.01, 0.13), bevel=0.003, taper=3.0)
    part('StomacherGem', 'sphere', 'Chest', m['gem'], location=(0, 0.118, 0.585), scale=(0.019, 0.01, 0.022), segments=8, rings=5)
    torus('Gorget', 'Chest', m['trim'], 0.058, 0.009, location=(0, 0.008, 0.665), squash_y=0.95, segments=16, rings=4)
    part('Neck', 'cylinder', 'Neck', m['skin'], location=(0, 0, 0.69), scale=(0.033, 0.033, 0.06), segments=10)
    for side, s in (('L', -1), ('R', 1)):
        part(f'Clasp_{side}', 'cylinder', 'Chest', m['trim'], location=(s * 0.088, 0.075, 0.635), rotation=(-62, 0, 0), scale=(0.018, 0.018, 0.008), segments=10)
        part(f'ClaspPearl_{side}', 'sphere', 'Chest', m['pearl'], location=(s * 0.088, 0.081, 0.638), scale=(0.009, 0.009, 0.009), segments=6, rings=4)

    # Standing fan collar (the silhouette's signature): an open enamel shell behind the head, gold rim.
    # Wide but shallow (an elliptical fan, not a funnel) and leaning back, so it frames the head from the
    # front and stays a thin crest in profile.
    collar_tilt, collar_h = 16.0, 0.27
    collar_c = Vector((0, -0.035, 0.66 + collar_h / 2))
    part('Collar', 'cone', 'Chest', m['armor'], location=tuple(collar_c), rotation=(collar_tilt, 0, 0), scale=(0.08, 0.05, collar_h),
         radius_top=2.5, segments=20, solidify=0.007, sharp=80, bm_edit=cc.cut(away_from_front(56)))
    t = math.radians(collar_tilt)
    rim_c = collar_c + Vector((0, -collar_h / 2 * math.sin(t), collar_h / 2 * math.cos(t)))
    torus('CollarRim', 'Chest', m['trim'], 0.2, 0.006, location=tuple(rim_c), rotation=(collar_tilt, 0, 0), squash_y=0.625,
          segments=20, rings=4, bm_edit=cc.cut(away_from_front(56)))

    # --- Cape (Cape socket): long open crimson shell from the shoulders to just above the base, gold hem.
    # The shell wraps to the shoulders at the top but its hem only spans the back (a trapezoid): side
    # edges that hang behind the body rise when the cape swings back, so a kneel never sinks them.
    def cape_shape(bm):
        cc.cut(lambda co: co.y < 0.15)(bm)
        for v in bm.verts:
            if v.co.z < 0:
                a = abs(math.atan2(v.co.x, v.co.y))
                b = math.radians(CAPE_HEM_FROM) + (a - math.pi / 2) * (math.pi - math.radians(CAPE_HEM_FROM)) / (math.pi / 2)
                r = math.hypot(v.co.x, v.co.y)
                v.co.x, v.co.y = math.copysign(math.sin(b) * r, v.co.x), math.cos(b) * r

    cape_h = CAPE_TOP[2] - CAPE_HEM_Z
    part('Cape', 'cone', 'Cape', m['cloth'], location=(0, -0.03, CAPE_HEM_Z + cape_h / 2), scale=(0.27, 0.245, cape_h), radius_top=0.45,
         segments=24, solidify=0.011, sharp=80, bm_edit=cape_shape)
    hem_keep = math.radians(CAPE_HEM_FROM)
    torus('CapeHem', 'Cape', m['trim'], 0.271, 0.007, location=(0, -0.03, CAPE_HEM_Z), squash_y=0.907, segments=24, rings=4,
          bm_edit=cc.cut(lambda co: abs(math.atan2(co.x, co.y)) > hem_keep - 0.01))

    # --- Head: oval face, small nose, crimson lips; hair swept up into a chignon under the coronet.
    part('Head', 'sphere', 'Head', m['skin'], location=(0, 0.01, 0.815), scale=(0.098, 0.094, 0.108), segments=16, rings=10)
    part('Nose', 'sphere', 'Head', m['skin'], location=(0, 0.101, 0.806), scale=(0.015, 0.022, 0.022), segments=8, rings=5)
    part('Lips', 'sphere', 'Head', m['cloth'], location=(0, 0.094, 0.772), scale=(0.02, 0.008, 0.008), segments=8, rings=4)
    part('Hair', 'sphere', 'Head', m['hair'], location=(0, -0.02, 0.85), rotation=(18, 0, 0), scale=(0.105, 0.1, 0.098), segments=16, rings=8)
    part('Chignon', 'sphere', 'Head', m['hair'], location=(0, -0.088, 0.8), scale=(0.05, 0.045, 0.05), segments=10, rings=6)

    # --- Coronet (Crown socket): a slim band with tall slender points, pearls, one tall jewelled front point.
    open_band = cc.drop_faces(lambda n: abs(n.z) > 0.9)
    part('CrownBand', 'cone', 'Crown', m['trim'], location=(0, 0, CROWN_Z + 0.015), scale=(0.088, 0.085, 0.03), radius_top=1.07,
         segments=18, solidify=0.006, sharp=60, bm_edit=open_band)
    torus('CrownLip', 'Crown', m['trim'], 0.095, 0.005, location=(0, 0, CROWN_Z + 0.03), squash_y=0.96, segments=18, rings=4)
    for i, a, (x, y, _) in ring_points(7, 0.092, 0.0):
        h = 0.15 if i == 0 else (0.1 if i % 2 else 0.07)
        lean = 10.0
        part(f'Point_{i}', 'cone', 'Crown', m['trim'], location=(x * 1.03, y * 1.0, CROWN_Z + 0.03 + h / 2),
             rotation=(-lean * math.cos(a), lean * math.sin(a), 0), scale=(0.016, 0.011, h), radius_top=0.0, segments=4, sharp=40)
        tip = 0.03 + h + 0.006
        push = 1.0 + math.sin(math.radians(lean)) * h / 0.092
        part(f'Pearl_{i}', 'sphere', 'Crown', m['gem'] if i == 0 else m['pearl'], location=(x * push, y * push, CROWN_Z + tip),
             scale=(0.012, 0.012, 0.012) if i else (0.016, 0.016, 0.018), segments=6, rings=4)
    part('CrownGem', 'sphere', 'Crown', m['gem'], location=(0, 0.095, CROWN_Z + 0.017), scale=(0.018, 0.009, 0.02), segments=8, rings=5)

    # --- Long sword (Weapon_R): slender blade, straight guard with pearl terminals, jewelled pommel.
    hx, hy, hz = HAND_R

    def point_tip(bm):
        for v in bm.verts:
            if v.co.y > 0:
                v.co.z *= 0.08
                v.co.x *= 0.5

    part('Grip', 'cylinder', 'Weapon_R', m['leather'], location=(hx, hy + 0.008, hz), rotation=(-90, 0, 0), scale=(0.012, 0.012, 0.075), segments=8)
    part('Pommel', 'sphere', 'Weapon_R', m['trim'], location=(hx, hy - 0.035, hz), scale=(0.019, 0.019, 0.019), segments=8, rings=5)
    part('PommelGem', 'sphere', 'Weapon_R', m['gem'], location=(hx, hy - 0.052, hz), scale=(0.009, 0.008, 0.009), segments=6, rings=4)
    part('Guard', 'box', 'Weapon_R', m['trim'], location=(hx, hy + 0.05, hz), scale=(0.016, 0.016, 0.12), bevel=0.006)
    for s in (-1, 1):
        part(f'Terminal_{"T" if s > 0 else "B"}', 'sphere', 'Weapon_R', m['pearl'], location=(hx, hy + 0.05, hz + s * 0.064), scale=(0.012, 0.012, 0.012), segments=6, rings=4)
    part('Blade', 'box', 'Weapon_R', m['steel'], location=(hx, hy + 0.058 + 0.2, hz), scale=(0.009, 0.4, 0.032), bevel=0.0025, bevel_segments=2, sharp=30, bm_edit=point_tip)


def build():
    cc.reset_scene()
    m = materials()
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
        raise RuntimeError(f'parts sink into the base: {bad}')
    return cc.export(
        NAME, rig, body, all_clips,
        blend_path=cc.ROOT / 'assets' / 'blender' / 'queen.blend',
        glb_path=cc.ROOT / 'public' / 'models' / 'queen.glb',
        manifest_path=cc.ROOT / 'src' / 'scene' / 'characters' / 'queen.manifest.json',
    )
