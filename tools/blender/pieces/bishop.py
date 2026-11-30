"""El Arcanista — Crown & Clash bishop.

Run:  npm run blender:build -- bishop
Out:  assets/blender/bishop.blend, public/models/bishop.glb, src/scene/characters/bishop.manifest.json

Same humanoid rig and conventions as the pawn, king and queen: Z up, +Y front, +X the character's
right, units = board squares, same miniature base. Identity (docs/GAME_DESIGN.md): tall, calculating,
arcane; he hovers a hand above his base. His signature is the tall cleft mitre (the chess bishop's
notch, lined in the faction colour), over a long robe, a short capelet and a fallen cowl; a long
pointed beard; bell sleeves; a tall staff whose crescent head cradles a floating orb.

Two anchors beyond the humanoid: `Staff_R` (the staff, in the right hand) and `Orb` (the orb, child
of the staff): the orb leaves the crescent when he casts, orbits it in Victory and drops in Defeat.
Default materials are the Ivory faction (cream robe, crimson, gold, warm light); the runtime swaps
palettes by material name (Arcane: midnight robe, teal, silver, cyan light).
"""
from __future__ import annotations

import math

import bmesh
import bpy
from mathutils import Euler, Vector

import cc_rig as cc
from cc_rig import HumanoidProportions, part

NAME = 'Bishop'

PROPORTIONS = HumanoidProportions(
    base_top=0.08, ankle=0.112, knee=0.21, hip=0.33, waist=0.45, chest=0.575, neck=0.675,
    head_top=0.925, shoulder_width=0.16, hip_width=0.055, elbow_drop=0.14, forearm=0.115,
    hand=0.045, foot_length=0.07,
)

HAND_R = (0.21, 0.025, 0.36)     # staff grip (bind pose)
STAFF_FOOT = 0.09                 # staff foot height in the bind pose
STAFF_TOP = 0.925                 # top of the shaft; the crescent sits above it
ORB = (HAND_R[0], HAND_R[1], 0.975)
ORB_R = 0.034
MITRE_Z = 0.862                   # mitre seat on the head
MITRE_H = 0.19
HEM_Z = 0.15                      # robe hem in the bind pose; he hovers, so the gap to the base shows


def materials():
    m = dict(
        armor=cc.material('CC_Armor', (0.86, 0.81, 0.70), metallic=0.45, roughness=0.3),
        trim=cc.material('CC_Trim', (0.78, 0.53, 0.18), metallic=0.95, roughness=0.26),
        cloth=cc.material('CC_Cloth', (0.40, 0.04, 0.08), roughness=0.74),
        linen=cc.material('CC_Linen', (0.80, 0.75, 0.64), roughness=0.86),
        leather=cc.material('CC_Leather', (0.20, 0.12, 0.08), roughness=0.6),
        wood=cc.material('CC_Wood', (0.20, 0.12, 0.07), roughness=0.7),
        skin=cc.material('CC_Skin', (0.86, 0.64, 0.52), roughness=0.56),
        base=cc.material('CC_Base', (0.12, 0.115, 0.11), roughness=0.78),
        dark=cc.material('CC_Dark', (0.02, 0.02, 0.025), roughness=0.4),
        hair=cc.material('CC_Hair', (0.80, 0.78, 0.74), roughness=0.85),
        gem=cc.material('CC_Gem', (0.62, 0.04, 0.08), metallic=0.1, roughness=0.12),
        glow=cc.material('CC_Glow', (1.0, 0.80, 0.46), roughness=0.3),
    )
    # The arcane light: emissive in the GLB too (the runtime re-tints it per faction).
    bsdf = next(n for n in m['glow'].node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Emission Color'].default_value = (1.0, 0.80, 0.46, 1)
    bsdf.inputs['Emission Strength'].default_value = 1.0
    return m


def torus(name, bone, mat, radius, tube, *, location, rotation=(0, 0, 0), squash_y=1.0, segments=24, rings=5, bm_edit=None):
    return part(name, 'torus', bone, mat, location=location, rotation=rotation, scale=(radius, radius * squash_y, radius),
                radius_top=tube / radius, segments=segments, rings=rings, bm_edit=bm_edit)


def rod(name, bone, mat, p0, p1, radius, segments=6):
    """A thin cylinder between two points."""
    a, b = Vector(p0), Vector(p1)
    d = b - a
    rot = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_euler()
    return part(name, 'cylinder', bone, mat, location=tuple((a + b) / 2), rotation=tuple(math.degrees(r) for r in rot),
                scale=(radius, radius, d.length), segments=segments)


def away_from_top(degrees):
    """keep() for cut() on a torus drawn in its XY plane: drop the arc within `degrees` of +Y."""
    limit = math.radians(degrees)
    return lambda co: abs(math.atan2(co.x, co.y)) > limit


def ogive(bm):
    """bm_edit for a hemisphere: pointed-arch profile r(z) = 1 - z^2 (straight sides, sharp tip),
    closed at the bottom so a boolean can carve it."""
    for v in bm.verts:
        r = math.hypot(v.co.x, v.co.y)
        if r > 1e-6:
            k = (1 - v.co.z * v.co.z) / r
            v.co.x *= k
            v.co.y *= k
    bmesh.ops.holes_fill(bm, edges=bm.edges[:], sides=0)


def carve(obj, cutter_mat, *, location, rotation, scale):
    """Boolean-difference a box out of a part (before binding); the cut faces get `cutter_mat`."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    mesh = bpy.data.meshes.new(f'{obj.name}_Cutter')
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(cutter_mat)
    cutter = bpy.data.objects.new(mesh.name, mesh)
    bpy.context.scene.collection.objects.link(cutter)
    cutter.location, cutter.rotation_euler, cutter.scale = location, Euler([math.radians(a) for a in rotation]), scale
    bpy.context.view_layer.update()
    mod = obj.modifiers.new('Notch', 'BOOLEAN')
    mod.operation = 'DIFFERENCE'
    mod.solver = 'EXACT'
    mod.material_mode = 'TRANSFER'
    mod.object = cutter
    cc._apply_modifiers(obj)
    bpy.data.objects.remove(cutter)
    bpy.data.meshes.remove(mesh)
    cc._shade(obj, 40)


def model(m):
    # --- Miniature base, identical footprint to every piece.
    part('Base', 'cylinder', 'Root', m['base'], location=(0, 0, 0.035), scale=(0.34, 0.34, 0.07), segments=32, bevel=0.012)
    part('BaseBand', 'cylinder', 'Root', m['cloth'], location=(0, 0, 0.05), scale=(0.346, 0.346, 0.016), segments=32)
    part('BaseTop', 'cylinder', 'Root', m['base'], location=(0, 0, 0.073), scale=(0.315, 0.315, 0.012), segments=32)

    for side, s in (('L', -1), ('R', 1)):
        x = s * 0.06
        # Legs: only seen from the low duel camera, under the hovering hem. Pointed slippers, hose.
        part(f'Slipper_{side}', 'box', f'Foot_{side}', m['cloth'], location=(x, 0.022, 0.097), scale=(0.046, 0.1, 0.034), bevel=0.014, taper=0.7)
        part(f'Hose_{side}', 'cylinder', f'Shin_{side}', m['linen'], location=(x, 0.0, 0.165), scale=(0.027, 0.027, 0.11), segments=8)
        part(f'Thigh_{side}', 'cylinder', f'Thigh_{side}', m['linen'], location=(x * 0.96, 0.0, 0.27), scale=(0.034, 0.034, 0.12), segments=8)

        # Arms: fitted upper sleeve, wide bell sleeve with a gold cuff and crimson lining, bare hands.
        part(f'Sleeve_{side}', 'cylinder', f'UpperArm_{side}', m['linen'], location=(s * 0.18, 0, 0.56), rotation=(0, s * 16, 0), scale=(0.035, 0.035, 0.11), segments=10)
        part(f'Bell_{side}', 'cone', f'Forearm_{side}', m['linen'], location=(s * 0.206, 0.01, 0.447), rotation=(0, s * 5, 0), scale=(0.07, 0.066, 0.13),
             radius_top=0.55, segments=14, solidify=0.008, sharp=80, bm_edit=cc.drop_faces(lambda n: n.z < -0.9))
        part(f'Lining_{side}', 'cone', f'Forearm_{side}', m['cloth'], location=(s * 0.207, 0.01, 0.405), rotation=(0, s * 5, 0), scale=(0.058, 0.054, 0.05),
             radius_top=0.8, segments=14, bm_edit=cc.drop_faces(lambda n: abs(n.z) > 0.9))
        torus(f'Cuff_{side}', f'Forearm_{side}', m['trim'], 0.07, 0.007, location=(s * 0.209, 0.01, 0.383), rotation=(0, s * 5, 0),
              squash_y=0.94, segments=14, rings=4)
        part(f'Hand_{side}', 'sphere', f'Hand_{side}', m['skin'], location=(s * 0.21, 0.025, 0.352), scale=(0.027, 0.032, 0.038), segments=10, rings=6)
        part(f'Thumb_{side}', 'sphere', f'Hand_{side}', m['skin'], location=(s * 0.196, 0.05, 0.362), scale=(0.011, 0.016, 0.011), segments=6, rings=4)

        # Face: deep-set eyes under heavy slanted brows (calculating), moustache sweeping into the beard.
        part(f'Eye_{side}', 'sphere', 'Head', m['dark'], location=(s * 0.033, 0.088, 0.815), scale=(0.013, 0.008, 0.01), segments=8, rings=5)
        part(f'Brow_{side}', 'box', 'Head', m['hair'], location=(s * 0.038, 0.092, 0.834), rotation=(0, -s * 14, 0), scale=(0.04, 0.016, 0.012), bevel=0.004, bevel_segments=1)
        part(f'Moustache_{side}', 'sphere', 'Head', m['hair'], location=(s * 0.026, 0.097, 0.768), rotation=(0, -s * 32, 0), scale=(0.032, 0.014, 0.012), segments=8, rings=5)

    # --- Hips: floor-length robe (open hem, so it reads as cloth with legs inside), wide crimson hem
    # band, a crimson front panel embroidered with glowing runes, a gold cord belt and a grimoire.
    robe_h = 0.455 - HEM_Z
    open_hem = cc.drop_faces(lambda n: n.z < -0.9)
    part('Robe', 'cone', 'Hips', m['linen'], location=(0, -0.006, HEM_Z + robe_h / 2), scale=(0.185, 0.165, robe_h), radius_top=0.54,
         segments=24, solidify=0.01, sharp=80, bm_edit=open_hem)
    part('RobeShadow', 'cylinder', 'Hips', m['dark'], location=(0, -0.006, 0.34), scale=(0.11, 0.1, 0.004), segments=12)
    band_h = 0.045
    part('HemBand', 'cone', 'Hips', m['cloth'], location=(0, -0.006, HEM_Z + band_h / 2 - 0.001), scale=(0.189, 0.169, band_h), radius_top=0.986,
         segments=24, solidify=0.006, sharp=80, bm_edit=open_hem)
    torus('Hem', 'Hips', m['trim'], 0.189, 0.007, location=(0, -0.006, HEM_Z), squash_y=0.894, segments=24, rings=4)
    torus('HemTop', 'Hips', m['trim'], 0.184, 0.005, location=(0, -0.006, HEM_Z + band_h), squash_y=0.894, segments=24, rings=4)
    # Front panel: a flat crimson strip following the robe's slope, gold edges, three runes.
    top, bottom = (0.0, 0.084, 0.44), (0.0, 0.156, HEM_Z + band_h)
    slope = math.degrees(math.atan2(bottom[1] - top[1], top[2] - bottom[2]))
    length = math.hypot(bottom[1] - top[1], top[2] - bottom[2])
    mid = ((top[1] + bottom[1]) / 2, (top[2] + bottom[2]) / 2)
    part('Panel', 'box', 'Hips', m['cloth'], location=(0, mid[0] + 0.004, mid[1]), rotation=(slope, 0, 0), scale=(0.052, 0.008, length), taper=0.7)
    for side, s in (('L', -1), ('R', 1)):
        rod(f'PanelEdge_{side}', 'Hips', m['trim'], (s * 0.019, top[1] + 0.007, top[2]), (s * 0.027, bottom[1] + 0.007, bottom[2]), 0.004)
    for i, t in enumerate((0.25, 0.5, 0.75)):
        y = top[1] + (bottom[1] - top[1]) * t + 0.011
        z = top[2] + (bottom[2] - top[2]) * t
        part(f'Rune_{i}', 'box', 'Hips', m['glow'], location=(0, y, z), rotation=(slope, 45, 0), scale=(0.014, 0.004, 0.014))
    torus('Belt', 'Hips', m['trim'], 0.103, 0.011, location=(0, 0.0, 0.452), squash_y=0.9, segments=18, rings=5)
    for i, (x, z) in enumerate(((0.035, 0.4), (0.05, 0.36))):
        part(f'Cord_{i}', 'cylinder', 'Hips', m['trim'], location=(x, 0.098 + 0.006 * i, z + 0.02), rotation=(-8, 0, 6), scale=(0.006, 0.006, 0.08), segments=6)
        part(f'Tassel_{i}', 'cone', 'Hips', m['trim'], location=(x + 0.004, 0.101 + 0.006 * i, z - 0.03), scale=(0.013, 0.013, 0.03), radius_top=0.3, segments=8)
    # Grimoire on the left hip: leather boards, gold corners and clasp, a rune on the cover.
    book = (-0.135, 0.012, 0.38)
    part('Book', 'box', 'Hips', m['leather'], location=book, rotation=(0, 0, 8), scale=(0.028, 0.062, 0.078), bevel=0.004, bevel_segments=1)
    part('Pages', 'box', 'Hips', m['linen'], location=(book[0] + 0.001, book[1] + 0.003, book[2]), rotation=(0, 0, 8), scale=(0.022, 0.06, 0.07))
    part('BookClasp', 'box', 'Hips', m['trim'], location=(book[0] - 0.004, book[1] + 0.032, book[2]), rotation=(0, 0, 8), scale=(0.03, 0.006, 0.016))
    part('BookRune', 'box', 'Hips', m['glow'], location=(book[0] - 0.015, book[1] - 0.002, book[2]), rotation=(45, 0, 8), scale=(0.004, 0.018, 0.018))
    rod('BookChain', 'Hips', m['trim'], (-0.1, 0.03, 0.448), (book[0], book[1] + 0.02, book[2] + 0.04), 0.004)

    # --- Torso: robe bodice under a rounded capelet with a gold hem and a jewelled clasp; the fallen
    # cowl rolled round the neck and bunched behind it.
    part('Tunic', 'cone', 'Spine', m['linen'], location=(0, -0.004, 0.515), scale=(0.104, 0.09, 0.14), radius_top=1.12, segments=16)
    part('Chest', 'sphere', 'Chest', m['linen'], location=(0, 0.0, 0.6), scale=(0.115, 0.095, 0.085), segments=16, rings=8)
    capelet_z = 0.53
    part('Capelet', 'sphere', 'Chest', m['cloth'], location=(0, -0.012, capelet_z), scale=(0.235, 0.16, 0.17), hemisphere=True,
         solidify=0.01, segments=24, rings=10, sharp=80, bm_edit=cc.cut(lambda co: co.z < 0.9))
    torus('CapeletHem', 'Chest', m['trim'], 0.236, 0.007, location=(0, -0.012, capelet_z), squash_y=0.68, segments=24, rings=4)
    part('Clasp', 'cylinder', 'Chest', m['trim'], location=(0, 0.13, 0.6), rotation=(-70, 0, 0), scale=(0.024, 0.024, 0.01), segments=12)
    part('ClaspGem', 'sphere', 'Chest', m['gem'], location=(0, 0.135, 0.603), scale=(0.013, 0.008, 0.013), segments=8, rings=5)
    torus('Cowl', 'Chest', m['cloth'], 0.072, 0.026, location=(0, -0.006, 0.665), squash_y=0.92, segments=16, rings=6)
    part('Hood', 'sphere', 'Chest', m['cloth'], location=(0, -0.085, 0.64), rotation=(-20, 0, 0), scale=(0.085, 0.05, 0.075), segments=12, rings=6)
    part('Neck', 'cylinder', 'Neck', m['skin'], location=(0, 0.0, 0.7), scale=(0.03, 0.03, 0.06), segments=10)

    # --- Head: lean old face, aquiline nose, long pointed beard, white hair under the mitre.
    part('Head', 'sphere', 'Head', m['skin'], location=(0, 0.012, 0.8), scale=(0.086, 0.088, 0.1), segments=16, rings=10)
    part('Nose', 'sphere', 'Head', m['skin'], location=(0, 0.098, 0.798), rotation=(-12, 0, 0), scale=(0.014, 0.026, 0.028), segments=8, rings=5)
    part('Hair', 'sphere', 'Head', m['hair'], location=(0, -0.022, 0.818), scale=(0.093, 0.088, 0.075), segments=14, rings=7)
    part('Beard', 'cone', 'Head', m['hair'], location=(0, 0.086, 0.695), rotation=(158, 0, 0), scale=(0.062, 0.038, 0.15), radius_top=0.06,
         segments=12, sharp=70)

    # --- Mitre: tall pointed arch in enamel with the chess bishop's diagonal notch (lined in the
    # faction colour), a gold band, a gold front stripe with a jewel, and two lappets down the back.
    mitre = part('Mitre', 'sphere', 'Head', m['armor'], location=(0, 0.0, MITRE_Z), scale=(0.078, 0.066, MITRE_H), hemisphere=True,
                 segments=20, rings=10, sharp=50, bm_edit=ogive)
    carve(mitre, m['cloth'], location=(0.026, 0.0, MITRE_Z + 0.118), rotation=(0, -36, 0), scale=(0.12, 0.2, 0.024))
    torus('MitreBand', 'Head', m['trim'], 0.079, 0.008, location=(0, 0.0, MITRE_Z + 0.006), squash_y=0.85, segments=20, rings=4)
    part('MitreStripe', 'box', 'Head', m['trim'], location=(0, 0.06, MITRE_Z + 0.06), rotation=(-22, 0, 0), scale=(0.016, 0.006, 0.1), taper=0.6)
    part('MitreGem', 'sphere', 'Head', m['gem'], location=(0, 0.07, MITRE_Z + 0.04), scale=(0.013, 0.008, 0.016), segments=8, rings=5)
    for side, s in (('L', -1), ('R', 1)):
        part(f'Lappet_{side}', 'box', 'Head', m['armor'], location=(s * 0.03, -0.074, MITRE_Z - 0.06), rotation=(10, 0, 0), scale=(0.022, 0.006, 0.12))
        part(f'LappetTip_{side}', 'box', 'Head', m['trim'], location=(s * 0.03, -0.085, MITRE_Z - 0.118), rotation=(10, 0, 0), scale=(0.024, 0.008, 0.012))

    # --- Staff (Staff_R): dark shaft, leather grip, gold ferrule and collar, a gold crescent open at
    # the top that cradles the orb (Orb anchor), with two small horns.
    hx, hy, hz = HAND_R
    shaft = STAFF_TOP - STAFF_FOOT
    part('Shaft', 'cylinder', 'Staff_R', m['wood'], location=(hx, hy, STAFF_FOOT + shaft / 2), scale=(0.012, 0.012, shaft), segments=8)
    part('Grip', 'cylinder', 'Staff_R', m['leather'], location=(hx, hy, hz), scale=(0.0145, 0.0145, 0.1), segments=8)
    part('Ferrule', 'cone', 'Staff_R', m['trim'], location=(hx, hy, STAFF_FOOT + 0.012), scale=(0.011, 0.011, 0.024), radius_top=1.4, segments=8)
    part('Collar', 'cylinder', 'Staff_R', m['trim'], location=(hx, hy, STAFF_TOP - 0.02), scale=(0.019, 0.019, 0.03), segments=10, bevel=0.004)
    crescent_r = 0.055
    ring_c = (hx, hy, ORB[2] - 0.004)
    torus('Crescent', 'Staff_R', m['trim'], crescent_r, 0.009, location=ring_c, rotation=(90, 0, 0), segments=24, rings=5,
          bm_edit=cc.cut(away_from_top(42)))
    for s in (-1, 1):
        a = math.radians(42 + 8)
        tip = (hx + s * math.sin(a) * crescent_r, hy, ring_c[2] + math.cos(a) * crescent_r)
        part(f'Horn_{"R" if s > 0 else "L"}', 'cone', 'Staff_R', m['trim'], location=(tip[0] + s * 0.004, hy, tip[2] + 0.012), rotation=(0, s * 30, 0),
             scale=(0.009, 0.009, 0.03), radius_top=0.0, segments=6)
    part('Orb', 'sphere', 'Orb', m['glow'], location=ORB, scale=(ORB_R, ORB_R, ORB_R), segments=14, rings=8)


def build():
    cc.reset_scene()
    m = materials()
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
        raise RuntimeError(f'parts sink into the base: {bad}')
    return cc.export(
        NAME, rig, body, all_clips,
        blend_path=cc.ROOT / 'assets' / 'blender' / 'bishop.blend',
        glb_path=cc.ROOT / 'public' / 'models' / 'bishop.glb',
        manifest_path=cc.ROOT / 'src' / 'scene' / 'characters' / 'bishop.manifest.json',
    )
