"""Shared v2 sculpted Chibi Vinyl collectible helpers for Doomsday Heroes (White army, CC-227).

Organic smooth-shaded vinyl-toy geometry (NO crystal dome, zero boxy cubes):
  - curved_tube() NURBS-to-mesh helper bound rigidly to any rig bone (hair locks, brows, smiles, wings)
  - vinyl_boot() rounded chibi vinyl boot with flat sole clearing the collector plinth
  - sculpted_vinyl_head() pear-shaped chibi head with glossy double-catchlight eyes, nose, ears & smile
  - iron_head_sculpt() seamless egg red helmet + conforming curved gold faceplate + glowing cyan eyes
  - collectible_plinth() bright chrome & glowing LED collector display plinth
"""
from __future__ import annotations

import importlib.util
import math

import bmesh
import bpy
from mathutils import Vector

import cc_rig as cc
from cc_rig import part


def medieval_module(slug: str):
    path = cc.ROOT / 'tools' / 'blender' / 'pieces' / f'{slug}.py'
    spec = importlib.util.spec_from_file_location(f'_cc_ref_{slug}', path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def hero_materials():
    """Monopoly GO! v2 glossy designer vinyl-toy heroic palette (clearcoat vinyl, chrome, pearl & cyan glow)."""
    m = dict(
        armor=cc.material('CC_Armor', (0.11, 0.28, 0.64), metallic=0.20, roughness=0.24),   # glossy heroic cobalt vinyl
        trim=cc.material('CC_Trim', (0.92, 0.72, 0.22), metallic=0.90, roughness=0.18),     # bright royal gold
        cloth=cc.material('CC_Cloth', (0.76, 0.10, 0.14), metallic=0.26, roughness=0.22),   # candy crimson / cape
        dark=cc.material('CC_Dark', (0.04, 0.04, 0.06), metallic=0.15, roughness=0.08),     # ultra-glossy dark vinyl / eyes
        steel=cc.material('CC_Steel', (0.86, 0.90, 0.95), metallic=0.95, roughness=0.14),   # bright chrome / vibranium
        skin=cc.material('CC_Skin', (0.96, 0.80, 0.67), metallic=0.0, roughness=0.38),      # warm satin vinyl skin
        pearl=cc.material('CC_Pearl', (0.96, 0.97, 0.99), metallic=0.04, roughness=0.18),   # glossy white (eye glints, steed, shield)
        hair=cc.material('CC_Hair', (0.14, 0.10, 0.08), metallic=0.0, roughness=0.34),      # sculpted dark chestnut hair/brows
        base=cc.material('CC_Base', (0.72, 0.76, 0.82), metallic=0.84, roughness=0.20),     # silver collector plinth
        glow=cc.material('CC_Glow', (0.20, 0.88, 1.0), metallic=0.0, roughness=0.14),       # electric cyan energy glow
    )
    bsdf = next(n for n in m['glow'].node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Emission Color'].default_value = (0.20, 0.88, 1.0, 1)
    bsdf.inputs['Emission Strength'].default_value = 2.4
    return m


def torus(name, bone, mat, radius, tube, *, location, rotation=(0, 0, 0), squash_y=1.0, segments=20, rings=6, bm_edit=None):
    return part(name, 'torus', bone, mat, location=location, rotation=rotation,
                scale=(radius, radius * squash_y, radius), radius_top=tube / radius, segments=segments, rings=rings, bm_edit=bm_edit)


def rod(name, bone, mat, p0, p1, r0, r1=None, segments=10, shape='cone'):
    a, b = Vector(p0), Vector(p1)
    d = b - a
    rot = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_euler()
    r1 = r0 if r1 is None else r1
    return part(name, shape, bone, mat, location=tuple((a + b) / 2), rotation=tuple(math.degrees(r) for r in rot),
                scale=(r0, r0, d.length), radius_top=r1 / r0, segments=segments)


def curved_tube(name: str, bone: str, mat, points, radii, *, res_u: int = 5, bevel_res: int = 1):
    """Smooth tapered NURBS tube converted to mesh and rigidly bound to `bone` (low-poly game-ready)."""
    cdata = bpy.data.curves.new(name + '_curve', type='CURVE')
    cdata.dimensions = '3D'
    cdata.resolution_u = min(res_u, 6)
    cdata.bevel_depth = 1.0
    cdata.bevel_resolution = min(bevel_res, 1)
    cdata.use_fill_caps = True
    spline = cdata.splines.new('NURBS')
    spline.points.add(len(points) - 1)
    for i, (pt, rad) in enumerate(zip(points, radii)):
        spline.points[i].co = (pt[0], pt[1], pt[2], 1.0)
        spline.points[i].radius = rad
    spline.use_endpoint_u = True
    spline.order_u = min(4, len(points))

    cobj = bpy.data.objects.new(name + '_tmp', cdata)
    bpy.context.scene.collection.objects.link(cobj)
    dg = bpy.context.evaluated_depsgraph_get()
    eval_obj = cobj.evaluated_get(dg)
    mesh = bpy.data.meshes.new_from_object(eval_obj, preserve_all_data_layers=False, depsgraph=dg)
    bpy.data.objects.remove(cobj, do_unlink=True)
    bpy.data.curves.remove(cdata)

    mesh.materials.clear()
    mesh.materials.append(mat)
    for poly in mesh.polygons:
        poly.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    cc.PARTS.append(cc.Part(obj, bone))
    return obj


def vinyl_boot(name: str, bone: str, mat, location, *, sx=0.044, sy=0.068, sz=0.036):
    """Rounded sculpted chibi vinyl boot with flat sole (no square cubes, always clears plinth)."""
    def boot_shape(bm):
        for v in bm.verts:
            if v.co.z < -0.58:
                v.co.z = -0.58
            if v.co.y > 0:
                v.co.y *= 1.25
    return part(name, 'sphere', bone, mat, location=location, scale=(sx, sy, sz), segments=14, rings=8, bm_edit=boot_shape)


def collectible_plinth(m, royal=False):
    """Sleek silver-chrome circular collector display pedestal with glowing cyan LED ring (no glass dome)."""
    part('Base', 'cylinder', 'Root', m['base'], location=(0, 0, 0.032), scale=(0.345, 0.345, 0.064), segments=22, bevel=0.012)
    torus('BaseChromeRim', 'Root', m['steel'], 0.34, 0.008, location=(0, 0, 0.062), segments=22, rings=4)
    part('BaseTop', 'cylinder', 'Root', m['dark'], location=(0, 0, 0.070), scale=(0.312, 0.312, 0.014), segments=22)
    torus('BaseEnergyRing', 'Root', m['glow'], 0.315, 0.007, location=(0, 0, 0.077), segments=22, rings=4)
    if royal:
        torus('BaseGoldTrim', 'Root', m['trim'], 0.346, 0.007, location=(0, 0, 0.032), segments=22, rings=4)


def _pear_head(bm):
    """Subtle rounded-cheek pear silhouette matching Monopoly GO! vinyl heads."""
    for v in bm.verts:
        if v.co.z < 0:
            t = -v.co.z
            v.co.x *= 1.0 + 0.07 * math.sin(t * math.pi) - 0.10 * (t ** 2)
            v.co.y *= 1.0 + 0.05 * math.sin(t * math.pi) - 0.08 * (t ** 2)
        else:
            v.co.x *= 0.96
            v.co.y *= 0.98


def sculpted_vinyl_head(m, z: float, s: float = 1.0, bone: str = 'Head', *, helmet: str = 'cap', smile: str = 'hero', hair_mat=None):
    """v2 sculpted chibi vinyl-toy head: pear cheeks, ears, button nose, glossy double-catchlight eyes, brows & smile."""
    r = 0.132 * s
    cz = z + 0.020 * s
    part('HeadSphere', 'sphere', bone, m['skin'], location=(0, 0.002, cz), scale=(r, r * 0.98, r * 0.98), segments=18, rings=10, bm_edit=_pear_head)
    # Cute rounded ears & button nose
    for side, sg in (('L', -1), ('R', 1)):
        part(f'Ear_{side}', 'sphere', bone, m['skin'], location=(sg * r * 0.97, -0.006 * s, cz - 0.012 * s),
             scale=(0.022 * s, 0.018 * s, 0.028 * s), segments=8, rings=5)
    part('Nose', 'sphere', bone, m['skin'], location=(0, r * 0.98, cz - 0.014 * s), scale=(0.016 * s, 0.017 * s, 0.013 * s), segments=8, rings=5)

    # Expressive big glossy eyes with dual catchlights + sculpted brows
    bm_m = m['trim'] if helmet in ('cap', 'thunder') else (hair_mat or m['hair'])
    for side, sg in (('L', -1), ('R', 1)):
        ex, ey, ez = sg * 0.046 * s, r * 0.89, cz + 0.005 * s
        part(f'Eye_{side}', 'sphere', bone, m['dark'], location=(ex, ey, ez), rotation=(0, 0, -sg * 8),
             scale=(0.018 * s, 0.012 * s, 0.024 * s), segments=10, rings=6)
        part(f'EyeGlint1_{side}', 'sphere', bone, m['pearl'], location=(ex - 0.005 * s, ey + 0.010 * s, ez + 0.009 * s),
             scale=(0.0065 * s, 0.0045 * s, 0.007 * s), segments=6, rings=4)
        part(f'EyeGlint2_{side}', 'sphere', bone, m['pearl'], location=(ex + 0.005 * s, ey + 0.009 * s, ez - 0.007 * s),
             scale=(0.0035 * s, 0.003 * s, 0.0035 * s), segments=6, rings=4)
        curved_tube(f'Brow_{side}', bone, bm_m, [
            (sg * 0.022 * s, r * 0.94, cz + 0.038 * s),
            (sg * 0.048 * s, r * 0.92, cz + 0.044 * s),
            (sg * 0.072 * s, r * 0.84, cz + 0.037 * s),
        ], [0.006 * s, 0.0075 * s, 0.004 * s], res_u=5, bevel_res=2)

    # Confident sculpted smile
    if smile == 'hero':
        curved_tube('Smile', bone, m['cloth'], [
            (-0.028 * s, r * 0.90, cz - 0.044 * s),
            (0.0, r * 0.97, cz - 0.052 * s),
            (0.028 * s, r * 0.90, cz - 0.044 * s),
        ], [0.003 * s, 0.0048 * s, 0.003 * s], res_u=6, bevel_res=2)
    elif smile == 'smirk':
        curved_tube('Smirk', bone, m['cloth'], [
            (-0.028 * s, r * 0.90, cz - 0.048 * s),
            (0.003 * s, r * 0.97, cz - 0.050 * s),
            (0.032 * s, r * 0.89, cz - 0.038 * s),
        ], [0.003 * s, 0.0048 * s, 0.003 * s], res_u=6, bevel_res=2)

    if helmet == 'cap':
        # Glossy cobalt rounded helmet cap + forehead star + curved chrome side wings!
        part('HelmetCap', 'sphere', bone, m['armor'], location=(0, -0.004 * s, cz + 0.022 * s),
             scale=(r * 1.07, r * 1.08, r * 1.02), hemisphere=True, solidify=0.01 * s, segments=20, rings=10)
        part('HelmetBack', 'sphere', bone, m['armor'], location=(0, -0.022 * s, cz + 0.005 * s),
             scale=(r * 1.04, r * 0.96, r * 0.94), segments=16, rings=8)
        part('ForeheadStar', 'cylinder', bone, m['steel'], location=(0, r * 1.05, cz + 0.062 * s),
             rotation=(90, 0, 0), scale=(0.024 * s, 0.024 * s, 0.010 * s), segments=5)
        for side, sg in (('L', -1), ('R', 1)):
            curved_tube(f'CapWing_{side}', bone, m['steel'], [
                (sg * (r + 0.004 * s), 0.0, cz + 0.034 * s),
                (sg * (r + 0.028 * s), -0.014 * s, cz + 0.066 * s),
                (sg * (r + 0.048 * s), -0.032 * s, cz + 0.112 * s),
            ], [0.015 * s, 0.012 * s, 0.004 * s], res_u=6, bevel_res=2)
    elif helmet == 'thunder':
        # Mirror-chrome Viking helmet + tall sweeping curved silver wings + blonde back hair!
        part('ThunderHelm', 'sphere', bone, m['steel'], location=(0, -0.004 * s, cz + 0.022 * s),
             scale=(r * 1.08, r * 1.09, r * 1.02), hemisphere=True, solidify=0.010 * s, segments=20, rings=10)
        part('ThunderHair', 'sphere', bone, m['trim'], location=(0, -0.042 * s, cz - 0.015 * s),
             scale=(r * 0.96, r * 0.85, r * 0.86), segments=14, rings=8)
        for side, sg in (('L', -1), ('R', 1)):
            curved_tube(f'HelmWing_{side}', bone, m['steel'], [
                (sg * (r + 0.004 * s), 0.0, cz + 0.038 * s),
                (sg * (r + 0.035 * s), -0.012 * s, cz + 0.088 * s),
                (sg * (r + 0.056 * s), -0.030 * s, cz + 0.155 * s),
            ], [0.018 * s, 0.014 * s, 0.004 * s], res_u=6, bevel_res=2)
    elif helmet == 'hair':
        hm = hair_mat or m['hair']
        part('HairCap', 'sphere', bone, hm, location=(0, -0.018 * s, cz + 0.022 * s),
             scale=(r * 1.08, r * 1.06, r * 1.02), segments=18, rings=10)
        # Swept front bang + flowing side locks (Loki/Scarlet sculpted vinyl hair!)
        curved_tube('HairBang', bone, hm, [
            (-0.075 * s, r * 0.72, cz + 0.095 * s),
            (-0.01 * s, r * 0.98, cz + 0.072 * s),
            (0.068 * s, r * 0.84, cz + 0.048 * s),
        ], [0.026 * s, 0.030 * s, 0.016 * s], res_u=6, bevel_res=2)
        for side, sg in (('L', -1), ('R', 1)):
            curved_tube(f'HairLock_{side}', bone, hm, [
                (sg * 0.052 * s, r * 0.74, cz + 0.092 * s),
                (sg * 0.112 * s, r * 0.45, cz + 0.018 * s),
                (sg * 0.125 * s, -0.01 * s, cz - 0.085 * s),
            ], [0.032 * s, 0.034 * s, 0.016 * s], res_u=6, bevel_res=2)
    elif helmet == 'sorcerer':
        hm = hair_mat or m['hair']
        part('HairCap', 'sphere', bone, hm, location=(0, -0.014 * s, cz + 0.022 * s),
             scale=(r * 1.07, r * 1.06, r * 1.02), hemisphere=True, solidify=0.008 * s, segments=18, rings=10)
        part('HairBack', 'sphere', bone, hm, location=(0, -0.025 * s, cz - 0.006 * s),
             scale=(r * 1.02, r * 0.92, r * 0.90), segments=16, rings=8)
        for side, sg in (('L', -1), ('R', 1)):
            part(f'SilverTemple_{side}', 'sphere', bone, m['steel'], location=(sg * r * 0.96, 0.024 * s, cz + 0.018 * s),
                 scale=(0.020 * s, 0.032 * s, 0.034 * s), segments=10, rings=6)
        curved_tube('Goatee', bone, hm, [
            (-0.022 * s, r * 0.89, cz - 0.066 * s),
            (0.0, r * 0.94, cz - 0.080 * s),
            (0.022 * s, r * 0.89, cz - 0.066 * s),
        ], [0.005 * s, 0.009 * s, 0.005 * s], res_u=5, bevel_res=2)


def iron_head_sculpt(m, z: float, s: float = 1.0, bone: str = 'Head'):
    """v2 Seamless egg-shaped candy-red Iron helmet + conforming curved gold faceplate + glowing cyan eyes."""
    r = 0.136 * s
    cz = z + 0.022 * s

    def egg_helm(bm):
        for v in bm.verts:
            if v.co.z < 0:
                v.co.x *= 0.94
                v.co.y *= 0.96

    part('IronHelm', 'sphere', bone, m['cloth'], location=(0, 0.0, cz), scale=(r * 1.06, r * 1.08, r * 1.06),
         segments=22, rings=14, bm_edit=egg_helm)

    def gold_plate(bm):
        bmesh.ops.delete(
            bm,
            geom=[f for f in bm.faces if not (f.calc_center_median().y > 0.34 and abs(f.calc_center_median().x) < 0.78 and -0.78 < f.calc_center_median().z < 0.72)],
            context='FACES',
        )
        for v in bm.verts:
            v.co.y += 0.035

    part('GoldFaceplate', 'sphere', bone, m['trim'], location=(0, 0.0, cz), scale=(r * 1.08, r * 1.11, r * 1.07),
         segments=22, rings=14, solidify=0.008 * s, bm_edit=gold_plate)
    # Red center forehead crest tab
    part('HelmForeheadTab', 'sphere', bone, m['cloth'], location=(0, r * 1.04, cz + 0.068 * s),
         scale=(0.024 * s, 0.018 * s, 0.044 * s), segments=10, rings=6)
    # Angled glowing cyan eyes
    for side, sg in (('L', -1), ('R', 1)):
        curved_tube(f'IronEye_{side}', bone, m['glow'], [
            (sg * 0.022 * s, r * 1.13, cz + 0.004 * s),
            (sg * 0.056 * s, r * 1.07, cz + 0.011 * s),
            (sg * 0.074 * s, r * 1.00, cz + 0.014 * s),
        ], [0.009 * s, 0.010 * s, 0.007 * s], res_u=5, bevel_res=2)
    # Sleek mouth slit
    curved_tube('IronMouth', bone, m['dark'], [
        (-0.032 * s, r * 1.03, cz - 0.056 * s),
        (0.0, r * 1.08, cz - 0.058 * s),
        (0.032 * s, r * 1.03, cz - 0.056 * s),
    ], [0.0045 * s, 0.005 * s, 0.0045 * s], res_u=5, bevel_res=2)


def export_hero(piece_slug: str, asset_name: str, rig, body, all_clips):
    return cc.export(
        asset_name, rig, body, all_clips,
        blend_path=cc.ROOT / 'assets' / 'blender' / 'doomsday-heroes' / f'{piece_slug}.blend',
        glb_path=cc.ROOT / 'public' / 'models' / 'doomsday-heroes' / f'{piece_slug}.glb',
        manifest_path=cc.ROOT / 'src' / 'scene' / 'characters' / 'doomsday-heroes' / f'{piece_slug}.manifest.json',
    )
