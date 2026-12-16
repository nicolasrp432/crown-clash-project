"""Shared v2 sculpted Chibi Vinyl collectible helpers for Doomsday Legion (Black army — Doom & Loki, CC-227).

Organic smooth-shaded vinyl-toy geometry (NO crystal dome, zero boxy cubes):
  - curved_tube() NURBS-to-mesh helper bound rigidly to any rig bone (Loki horns, swept hair locks, Doom brows)
  - vinyl_boot() rounded chibi vinyl boot with flat sole clearing the collector plinth
  - doom_mask_head() sculpted organic brushed-steel oval mask, curved brows & vents, draped emerald hood
  - loki_chibi_head() pear chibi face, expressive smirk, glossy double-catchlight eyes & sculpted dark locks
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


def legion_materials():
    """Monopoly GO! v2 Doom & Loki palette: brushed steel, emerald vinyl, royal gold, dark hair & emerald cosmic glow."""
    m = dict(
        armor=cc.material('CC_Armor', (0.56, 0.60, 0.65), metallic=0.90, roughness=0.22),   # sculpted Latverian steel
        trim=cc.material('CC_Trim', (0.90, 0.68, 0.20), metallic=0.92, roughness=0.18),     # royal gold horns & clasps
        cloth=cc.material('CC_Cloth', (0.10, 0.40, 0.16), metallic=0.06, roughness=0.38),   # satin emerald cloak & hood
        dark=cc.material('CC_Dark', (0.04, 0.04, 0.05), metallic=0.25, roughness=0.10),     # glossy obsidian / eyes
        steel=cc.material('CC_Steel', (0.78, 0.82, 0.88), metallic=0.95, roughness=0.16),   # bright iron faceplate & chrome
        skin=cc.material('CC_Skin', (0.96, 0.84, 0.73), metallic=0.0, roughness=0.36),      # smooth satin vinyl skin (Loki)
        pearl=cc.material('CC_Pearl', (0.98, 0.99, 1.0), metallic=0.02, roughness=0.12),    # bright glossy eye catchlights
        hair=cc.material('CC_Hair', (0.11, 0.08, 0.07), metallic=0.0, roughness=0.32),      # sculpted dark chestnut Loki hair
        lip=cc.material('CC_Fur', (0.62, 0.28, 0.24), metallic=0.0, roughness=0.42),        # warm subtle smirk lip
        base=cc.material('CC_Base', (0.70, 0.74, 0.80), metallic=0.84, roughness=0.20),     # silver collector display plinth
        glow=cc.material('CC_Glow', (0.14, 1.0, 0.44), metallic=0.0, roughness=0.14),       # blazing emerald cosmic energy
    )
    bsdf = next(n for n in m['glow'].node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Emission Color'].default_value = (0.14, 1.0, 0.44, 1)
    bsdf.inputs['Emission Strength'].default_value = 2.5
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
    """Sleek silver-chrome circular collector display pedestal with blazing emerald LED ring (no glass dome)."""
    part('Base', 'cylinder', 'Root', m['base'], location=(0, 0, 0.032), scale=(0.345, 0.345, 0.064), segments=22, bevel=0.012)
    torus('BaseSteelRim', 'Root', m['steel'], 0.34, 0.008, location=(0, 0, 0.062), segments=22, rings=4)
    part('BaseTop', 'cylinder', 'Root', m['dark'], location=(0, 0, 0.070), scale=(0.312, 0.312, 0.014), segments=22)
    torus('BaseEmeraldRing', 'Root', m['glow'], 0.315, 0.007, location=(0, 0, 0.077), segments=22, rings=4)
    if royal:
        torus('BaseGoldTrim', 'Root', m['trim'], 0.346, 0.007, location=(0, 0, 0.032), segments=22, rings=4)


def doom_mask_head(m, z: float, s: float = 1.0, bone: str = 'Head', hooded: bool = True, glowing_eyes: bool = True):
    """v2 sculpted organic chibi Doctor Doom head: smooth curved steel mask, furrowed brows, emerald eyes & draped hood."""
    r = 0.132 * s
    cz = z + 0.020 * s

    def mask_shape(bm):
        for v in bm.verts:
            if v.co.y > 0.15:
                v.co.y = 0.15 + (v.co.y - 0.15) * 0.72
            if v.co.z < 0:
                v.co.x *= 1.0 - 0.18 * (-v.co.z)

    part('MaskCore', 'sphere', bone, m['steel'], location=(0, 0.012 * s, cz),
         scale=(r * 1.05, r * 1.02, r * 1.08), segments=18, rings=10, bm_edit=mask_shape)
    # Sculpted curved furrowed steel brows + glowing emerald eyes in recessed sockets
    for side, sg in (('L', -1), ('R', 1)):
        curved_tube(f'DoomBrow_{side}', bone, m['armor'], [
            (sg * 0.012 * s, r * 0.88, cz + 0.034 * s),
            (sg * 0.052 * s, r * 0.84, cz + 0.050 * s),
            (sg * 0.095 * s, r * 0.66, cz + 0.036 * s),
        ], [0.011 * s, 0.013 * s, 0.009 * s], res_u=5, bevel_res=2)
        part(f'EyeRecess_{side}', 'sphere', bone, m['dark'], location=(sg * 0.048 * s, r * 0.78, cz + 0.014 * s),
             scale=(0.028 * s, 0.014 * s, 0.021 * s), segments=12, rings=6)
        part(f'EyeGlow_{side}', 'sphere', bone, m['glow'] if glowing_eyes else m['pearl'],
             location=(sg * 0.048 * s, r * 0.86, cz + 0.014 * s), scale=(0.016 * s, 0.010 * s, 0.015 * s), segments=10, rings=6)
    # Curved metallic mouth vents
    for i, dz in enumerate((-0.034, -0.058)):
        curved_tube(f'MouthVent_{i}', bone, m['dark'], [
            (-0.038 * s, r * 0.80, cz + dz * s),
            (0.0, r * 0.87, cz + dz * s),
            (0.038 * s, r * 0.80, cz + dz * s),
        ], [0.0055 * s, 0.0065 * s, 0.0055 * s], res_u=5, bevel_res=2)
    if hooded:
        def hood_shape(bm):
            bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().y > 0.24], context='FACES')
            for v in bm.verts:
                if v.co.z > 0.35:
                    v.co.z *= 1.14
                    v.co.y -= 0.06 * v.co.z
        part('EmeraldHood', 'sphere', bone, m['cloth'], location=(0, -0.010 * s, cz + 0.020 * s),
             scale=(r * 1.32, r * 1.36, r * 1.30), segments=18, rings=10, solidify=0.020 * s, bm_edit=hood_shape)


def loki_chibi_head(m, z: float, s: float = 1.0, bone: str = 'Head'):
    """v2 exact Monopoly GO! Loki chibi figurine head: pear face, confident smirk, glossy eyes & sculpted dark locks."""
    r = 0.130 * s
    cz = z + 0.018 * s

    def pear_head(bm):
        for v in bm.verts:
            if v.co.z < 0:
                t = -v.co.z
                v.co.x *= 1.0 + 0.07 * math.sin(t * math.pi) - 0.10 * (t ** 2)
                v.co.y *= 1.0 + 0.05 * math.sin(t * math.pi) - 0.08 * (t ** 2)
            else:
                v.co.x *= 0.96
                v.co.y *= 0.98

    part('HeadSphere', 'sphere', bone, m['skin'], location=(0, 0.002, cz), scale=(r, r * 0.98, r * 0.98), segments=18, rings=10, bm_edit=pear_head)
    for side, sg in (('L', -1), ('R', 1)):
        part(f'Ear_{side}', 'sphere', bone, m['skin'], location=(sg * r * 0.97, -0.006 * s, cz - 0.012 * s),
             scale=(0.022 * s, 0.018 * s, 0.028 * s), segments=8, rings=5)
    part('Nose', 'sphere', bone, m['skin'], location=(0, r * 0.98, cz - 0.014 * s), scale=(0.016 * s, 0.017 * s, 0.013 * s), segments=8, rings=5)

    for side, sg in (('L', -1), ('R', 1)):
        ex, ey, ez = sg * 0.046 * s, r * 0.89, cz + 0.005 * s
        part(f'Eye_{side}', 'sphere', bone, m['dark'], location=(ex, ey, ez), rotation=(0, 0, -sg * 8),
             scale=(0.018 * s, 0.012 * s, 0.024 * s), segments=10, rings=6)
        part(f'EyeGlint1_{side}', 'sphere', bone, m['pearl'], location=(ex - 0.005 * s, ey + 0.010 * s, ez + 0.009 * s),
             scale=(0.0065 * s, 0.0045 * s, 0.007 * s), segments=6, rings=4)
        part(f'EyeGlint2_{side}', 'sphere', bone, m['pearl'], location=(ex + 0.005 * s, ey + 0.009 * s, ez - 0.007 * s),
             scale=(0.0035 * s, 0.003 * s, 0.0035 * s), segments=6, rings=4)
        tilt = 0.008 * s if sg == 1 else -0.003 * s
        curved_tube(f'Brow_{side}', bone, m['hair'], [
            (sg * 0.022 * s, r * 0.94, cz + 0.038 * s),
            (sg * 0.048 * s, r * 0.92, cz + 0.044 * s + tilt),
            (sg * 0.072 * s, r * 0.84, cz + 0.038 * s + tilt * 0.5),
        ], [0.006 * s, 0.0075 * s, 0.004 * s], res_u=4, bevel_res=1)

    # Signature Loki confident smirk
    curved_tube('Smirk', bone, m['lip'], [
        (-0.028 * s, r * 0.90, cz - 0.048 * s),
        (0.003 * s, r * 0.97, cz - 0.050 * s),
        (0.032 * s, r * 0.89, cz - 0.038 * s),
    ], [0.003 * s, 0.0048 * s, 0.003 * s], res_u=4, bevel_res=1)

    # Sculpted dark chestnut hair cap + swept front bang + flowing side & back locks
    part('HairCap', 'sphere', bone, m['hair'], location=(0, -0.018 * s, cz + 0.022 * s),
         scale=(r * 1.09, r * 1.08, r * 1.04), segments=16, rings=9)
    curved_tube('LokiBang', bone, m['hair'], [
        (-0.078 * s, r * 0.72, cz + 0.102 * s),
        (-0.010 * s, r * 0.99, cz + 0.076 * s),
        (0.068 * s, r * 0.84, cz + 0.048 * s),
    ], [0.026 * s, 0.032 * s, 0.016 * s], res_u=5, bevel_res=1)
    for side, sg in (('L', -1), ('R', 1)):
        curved_tube(f'LokiSideLock_{side}', bone, m['hair'], [
            (sg * 0.052 * s, r * 0.74, cz + 0.098 * s),
            (sg * 0.114 * s, r * 0.48, cz + 0.022 * s),
            (sg * 0.132 * s, 0.005 * s, cz - 0.088 * s),
            (sg * 0.114 * s, -0.024 * s, cz - 0.155 * s),
        ], [0.034 * s, 0.036 * s, 0.030 * s, 0.014 * s], res_u=5, bevel_res=1)
    part('LokiBackHair', 'cone', bone, m['hair'], location=(0, -r * 0.72, cz - 0.072 * s), rotation=(12, 0, 0),
         scale=(r * 0.96, r * 0.46, 0.21 * s), radius_top=0.82, segments=14)


def export_legion(piece_slug: str, asset_name: str, rig, body, all_clips):
    return cc.export(
        asset_name, rig, body, all_clips,
        blend_path=cc.ROOT / 'assets' / 'blender' / 'doomsday-legion' / f'{piece_slug}.blend',
        glb_path=cc.ROOT / 'public' / 'models' / 'doomsday-legion' / f'{piece_slug}.glb',
        manifest_path=cc.ROOT / 'src' / 'scene' / 'characters' / 'doomsday-legion' / f'{piece_slug}.manifest.json',
    )
