"""High-craft Monopoly GO! / Loki-style 3D Chibi Vinyl Collectible Chess Showcase Renderer (v2 Polish).

Organic subdivided vinyl sculpts (zero boxy cubes), seamless crystal display dome, sculpted Loki hair
& curved horns, rounded sculpted Doom iron mask, smooth curved Iron-Titan faceplate, 3/4 Thunder
steed angle, and balanced 16:9 full 6-piece lineup rendered in Blender 5.2 Cycles on Apple Metal GPU.
"""
from __future__ import annotations

import math
import os
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

OUT_DIR = Path(os.environ.get(
    'CC_SHOWCASE_OUT',
    '/Users/nicolas/.gemini/antigravity/brain/f17c47a4-e50f-46c8-a096-4c345b1c37a3/vinyl_renders',
))
OUT_DIR.mkdir(parents=True, exist_ok=True)


# --------------------------------------------------------------------------------------
# Scene, Cycles Metal & Materials
# --------------------------------------------------------------------------------------

def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'METAL'
    prefs.refresh_devices()
    use_gpu = any(d.type == 'METAL' for d in prefs.devices)
    for d in prefs.devices:
        d.use = True
    scene.cycles.device = 'GPU' if use_gpu else 'CPU'
    scene.cycles.samples = 64
    scene.cycles.use_denoising = True
    scene.cycles.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    scene.cycles.max_bounces = 8
    scene.cycles.diffuse_bounces = 3
    scene.cycles.glossy_bounces = 4
    scene.cycles.transmission_bounces = 6
    scene.cycles.transparent_max_bounces = 8

    scene.view_settings.view_transform = 'AgX'
    try:
        scene.view_settings.look = 'AgX - Medium High Contrast'
    except Exception:
        pass
    scene.view_settings.exposure = 0.22
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'


def make_mat(
    name: str,
    color: tuple[float, float, float],
    *,
    metallic: float = 0.0,
    roughness: float = 0.36,
    coat: float = 0.0,
    coat_roughness: float = 0.12,
    sss: float = 0.0,
    sheen: float = 0.0,
    emission: tuple[float, float, float] | None = None,
    emission_strength: float = 0.0,
    transmission: float = 0.0,
    ior: float = 1.45,
    alpha: float = 1.0,
) -> bpy.types.Material:
    mat = bpy.data.materials.get(name)
    if mat:
        return mat
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Base Color'].default_value = (*color, 1.0)
    bsdf.inputs['Metallic'].default_value = metallic
    bsdf.inputs['Roughness'].default_value = roughness
    if 'Coat Weight' in bsdf.inputs:
        bsdf.inputs['Coat Weight'].default_value = coat
        bsdf.inputs['Coat Roughness'].default_value = coat_roughness
    if sss > 0 and 'Subsurface Weight' in bsdf.inputs:
        bsdf.inputs['Subsurface Weight'].default_value = sss
        bsdf.inputs['Subsurface Scale'].default_value = 0.016
    if sheen > 0 and 'Sheen Weight' in bsdf.inputs:
        bsdf.inputs['Sheen Weight'].default_value = sheen
        bsdf.inputs['Sheen Roughness'].default_value = 0.45
    if emission is not None and emission_strength > 0:
        bsdf.inputs['Emission Color'].default_value = (*emission, 1.0)
        bsdf.inputs['Emission Strength'].default_value = emission_strength
    if transmission > 0 and 'Transmission Weight' in bsdf.inputs:
        bsdf.inputs['Transmission Weight'].default_value = transmission
        bsdf.inputs['IOR'].default_value = ior
    if alpha < 1.0:
        bsdf.inputs['Alpha'].default_value = alpha
    return mat


def make_crystal_dome_mat():
    """Ultra-clean single-sheet studio acrylic bell-jar shader: crystal clear inside, glossy rim reflection outside!"""
    mat = bpy.data.materials.new('V_CrystalDome')
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    mix = nt.nodes.new('ShaderNodeMixShader')
    transp = nt.nodes.new('ShaderNodeBsdfTransparent')
    transp.inputs['Color'].default_value = (0.97, 1.0, 0.98, 1.0)
    gloss = nt.nodes.new('ShaderNodeBsdfGlossy')
    gloss.inputs['Color'].default_value = (0.86, 1.0, 0.94, 1.0)
    gloss.inputs['Roughness'].default_value = 0.04
    lw = nt.nodes.new('ShaderNodeLayerWeight')
    lw.inputs['Blend'].default_value = 0.22
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (0.04, 0.04, 0.04, 1.0)
    ramp.color_ramp.elements[1].position = 0.85
    ramp.color_ramp.elements[1].color = (0.68, 0.68, 0.68, 1.0)
    nt.links.new(lw.outputs['Fresnel'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], mix.inputs['Fac'])
    nt.links.new(transp.outputs['BSDF'], mix.inputs[1])
    nt.links.new(gloss.outputs['BSDF'], mix.inputs[2])
    nt.links.new(mix.outputs['Shader'], out.inputs['Surface'])
    return mat


def palette():
    return dict(
        skin=make_mat('V_Skin', (0.95, 0.78, 0.65), roughness=0.38, coat=0.12, sss=0.28),
        skin_pale=make_mat('V_SkinPale', (0.96, 0.83, 0.72), roughness=0.36, coat=0.14, sss=0.25),
        eye_dark=make_mat('V_EyeDark', (0.035, 0.03, 0.04), roughness=0.05, coat=1.0, coat_roughness=0.03),
        eye_white=make_mat('V_EyeWhite', (0.99, 0.99, 1.0), roughness=0.06, coat=0.9),
        mouth=make_mat('V_Mouth', (0.58, 0.26, 0.22), roughness=0.45),
        hair_dark=make_mat('V_HairDark', (0.09, 0.07, 0.06), roughness=0.32, coat=0.38, sheen=0.25),
        hair_gold=make_mat('V_HairGold', (0.88, 0.66, 0.22), roughness=0.34, coat=0.3),
        loki_green=make_mat('V_LokiGreen', (0.12, 0.39, 0.17), roughness=0.36, coat=0.22, sheen=0.45),
        loki_coat=make_mat('V_LokiCoat', (0.07, 0.25, 0.12), roughness=0.40, coat=0.18, sheen=0.5),
        loki_sage=make_mat('V_LokiSage', (0.34, 0.50, 0.30), roughness=0.42, sheen=0.4),
        doom_green=make_mat('V_DoomGreen', (0.09, 0.34, 0.14), roughness=0.44, sheen=0.55, coat=0.12),
        gold=make_mat('V_Gold', (0.90, 0.68, 0.20), metallic=0.92, roughness=0.18, coat=0.72),
        bronze=make_mat('V_Bronze', (0.68, 0.46, 0.16), metallic=0.88, roughness=0.24, coat=0.55),
        steel=make_mat('V_Steel', (0.56, 0.60, 0.65), metallic=0.94, roughness=0.22, coat=0.60),
        chrome=make_mat('V_Chrome', (0.88, 0.91, 0.95), metallic=0.96, roughness=0.11, coat=0.88),
        dark_metal=make_mat('V_DarkMetal', (0.11, 0.13, 0.16), metallic=0.75, roughness=0.30, coat=0.5),
        hero_navy=make_mat('V_HeroNavy', (0.09, 0.24, 0.58), roughness=0.26, coat=0.82, metallic=0.18),
        hero_red=make_mat('V_HeroRed', (0.76, 0.08, 0.12), roughness=0.18, coat=0.96, metallic=0.44),
        hero_crimson=make_mat('V_HeroCrimson', (0.64, 0.08, 0.14), roughness=0.38, sheen=0.5, coat=0.18),
        hero_white=make_mat('V_HeroWhite', (0.94, 0.95, 0.98), roughness=0.22, coat=0.88, metallic=0.06),
        plinth_silver=make_mat('V_PlinthSilver', (0.78, 0.81, 0.85), metallic=0.88, roughness=0.17, coat=0.82),
        plinth_top=make_mat('V_PlinthTop', (0.19, 0.22, 0.26), metallic=0.35, roughness=0.26, coat=0.62),
        glass_dome=make_crystal_dome_mat(),
        glow_emerald=make_mat('V_GlowEmerald', (0.16, 1.0, 0.44), emission=(0.14, 1.0, 0.42), emission_strength=6.8, roughness=0.1),
        glow_amber=make_mat('V_GlowAmber', (1.0, 0.52, 0.12), emission=(1.0, 0.46, 0.08), emission_strength=5.4, roughness=0.14),
        glow_cyan=make_mat('V_GlowCyan', (0.22, 0.88, 1.0), emission=(0.18, 0.86, 1.0), emission_strength=6.5, roughness=0.1),
        glow_gold=make_mat('V_GlowGold', (1.0, 0.78, 0.22), emission=(1.0, 0.72, 0.18), emission_strength=5.8, roughness=0.12),
        krackle_black=make_mat('V_KrackleBlack', (0.01, 0.01, 0.01), roughness=0.9),
    )


# --------------------------------------------------------------------------------------
# Smooth Organic Subdivided Helpers (Zero Boxy Cubes!)
# --------------------------------------------------------------------------------------

def add_to(parent, obj):
    obj.parent = parent
    return obj


def smooth(obj, subsurf: int = 2):
    if obj.type == 'MESH':
        for p in obj.data.polygons:
            p.use_smooth = True
    if subsurf > 0:
        mod = obj.modifiers.new('Subsurf', 'SUBSURF')
        mod.levels = subsurf
        mod.render_levels = subsurf
    return obj


def mesh_prim(
    parent, name, shape, mat, *,
    loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1),
    subsurf=2, segments=28, rings=18, r_top=1.0, bevel=0.0, solidify=0.0, bm_edit=None,
):
    bm = bmesh.new()
    if shape == 'sphere':
        bmesh.ops.create_uvsphere(bm, u_segments=segments, v_segments=rings, radius=1.0)
    elif shape == 'box':
        bmesh.ops.create_cube(bm, size=1.0)
    elif shape == 'cylinder':
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segments, radius1=1.0, radius2=1.0, depth=1.0)
    elif shape == 'cone':
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segments, radius1=1.0, radius2=r_top, depth=1.0)
    elif shape == 'torus':
        maj, minor = 1.0, r_top
        ring_v = []
        for i in range(segments):
            a = 2 * math.pi * i / segments
            ca, sa = math.cos(a), math.sin(a)
            row = []
            for j in range(rings):
                b = 2 * math.pi * j / rings
                r = maj + minor * math.cos(b)
                row.append(bm.verts.new((r * ca, r * sa, minor * math.sin(b))))
            ring_v.append(row)
        for i in range(segments):
            ni = (i + 1) % segments
            for j in range(rings):
                nj = (j + 1) % rings
                bm.faces.new((ring_v[i][j], ring_v[ni][j], ring_v[ni][nj], ring_v[i][nj]))
    if bm_edit:
        bm_edit(bm)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(mat)
    obj.location = loc
    obj.rotation_euler = tuple(math.radians(a) for a in rot)
    obj.scale = scale
    if bevel > 0:
        bv = obj.modifiers.new('Bevel', 'BEVEL')
        bv.width = bevel
        bv.segments = 3
    if solidify > 0:
        sf = obj.modifiers.new('Solidify', 'SOLIDIFY')
        sf.thickness = solidify
        sf.offset = 0.0
    smooth(obj, subsurf)
    return add_to(parent, obj)


def lathed_bell_dome(parent, name, mat, radius=0.41, cyl_h=0.92, top_h=0.44, z0=0.115, segments=56):
    """Single seamless continuous bell-jar crystal display dome (zero seam between cylinder and cap!)."""
    bm = bmesh.new()
    profile = []
    # Vertical side wall (smoothly rises from plinth to shoulder)
    for i in range(8):
        z = z0 + (i / 7) * cyl_h
        profile.append((radius, z))
    # Smooth elliptical dome cap curving continuously to the apex
    for i in range(1, 15):
        ang = (i / 14) * (math.pi / 2)
        r = max(0.002, radius * math.cos(ang))
        z = z0 + cyl_h + top_h * math.sin(ang)
        profile.append((r, z))

    rings = []
    for r, z in profile:
        row = []
        for s in range(segments):
            a = 2 * math.pi * s / segments
            row.append(bm.verts.new((r * math.cos(a), r * math.sin(a), z)))
        rings.append(row)
    for ri in range(len(rings) - 1):
        for s in range(segments):
            ns = (s + 1) % segments
            bm.faces.new((rings[ri][s], rings[ri][ns], rings[ri + 1][ns], rings[ri + 1][s]))
    # Cap apex cleanly
    apex = bm.verts.new((0, 0, z0 + cyl_h + top_h))
    top_ring = rings[-1]
    for s in range(segments):
        ns = (s + 1) % segments
        bm.faces.new((top_ring[s], top_ring[ns], apex))

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(mat)
    smooth(obj, subsurf=1)
    return add_to(parent, obj)


def vinyl_boot(parent, name, mat, x: float, y: float = 0.025, z: float = 0.165, scale: float = 1.0):
    """Chunky rounded Pop Mart / Monopoly GO! sculpted vinyl boot (no square cubes!)."""
    def boot_shape(bm):
        for v in bm.verts:
            if v.co.z < -0.55:
                v.co.z = -0.55  # flat sole sitting solidly on the plinth!
            if v.co.y > 0:
                v.co.y *= 1.35  # rounded toe box
    mesh_prim(parent, name, 'sphere', mat, loc=(x, y, z), scale=(0.056 * scale, 0.072 * scale, 0.058 * scale),
              segments=20, rings=14, subsurf=2, bm_edit=boot_shape)


def curved_tube(parent, name, points, radii, mat, bevel_res=6):
    cdata = bpy.data.curves.new(name, type='CURVE')
    cdata.dimensions = '3D'
    cdata.resolution_u = 18
    cdata.bevel_depth = 1.0
    cdata.bevel_resolution = bevel_res
    cdata.use_fill_caps = True
    spline = cdata.splines.new('NURBS')
    spline.points.add(len(points) - 1)
    for i, (pt, rad) in enumerate(zip(points, radii)):
        spline.points[i].co = (pt[0], pt[1], pt[2], 1.0)
        spline.points[i].radius = rad
    spline.use_endpoint_u = True
    spline.order_u = min(4, len(points))
    obj = bpy.data.objects.new(name, cdata)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(mat)
    return add_to(parent, obj)


def cut_faces(keep_fn):
    def _edit(bm):
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if not keep_fn(f.calc_center_median())], context='FACES')
    return _edit


def collector_pedestal(parent, m, ring_mat, *, with_dome=False, dome_glow=None):
    mesh_prim(parent, 'PlinthRim', 'cylinder', m['plinth_silver'], loc=(0, 0, 0.045), scale=(0.45, 0.45, 0.09), segments=56, bevel=0.018, subsurf=1)
    mesh_prim(parent, 'PlinthLip', 'torus', m['chrome'], loc=(0, 0, 0.088), scale=(0.44, 0.44, 0.44), r_top=0.032, segments=56, rings=16, subsurf=1)
    mesh_prim(parent, 'PlinthDeck', 'cylinder', m['plinth_top'], loc=(0, 0, 0.095), scale=(0.39, 0.39, 0.028), segments=56, bevel=0.008, subsurf=1)
    mesh_prim(parent, 'PlinthGlow', 'torus', ring_mat, loc=(0, 0, 0.112), scale=(0.36, 0.36, 0.36), r_top=0.034, segments=56, rings=14, subsurf=1)
    mesh_prim(parent, 'PlinthStep', 'cylinder', m['plinth_silver'], loc=(0, 0, 0.118), scale=(0.33, 0.33, 0.022), segments=56, bevel=0.006, subsurf=1)

    if with_dome:
        lathed_bell_dome(parent, 'CrystalDome', m['glass_dome'], radius=0.41, cyl_h=0.95, top_h=0.46, z0=0.112)
        if dome_glow:
            mesh_prim(parent, 'DomeAura', 'torus', dome_glow, loc=(0, 0, 0.114), scale=(0.415, 0.415, 0.415), r_top=0.018, segments=56, rings=12, subsurf=1)


def sculpted_vinyl_head(parent, m, z: float, *, skin_mat=None, smile: str = 'smirk', brow_mat=None):
    sk = skin_mat or m['skin_pale']
    bm_m = brow_mat or m['hair_dark']

    def pear_head(bm):
        for v in bm.verts:
            if v.co.z < 0:
                t = -v.co.z
                v.co.x *= 1.0 + 0.08 * math.sin(t * math.pi) - 0.12 * (t ** 2)
                v.co.y *= 1.0 + 0.06 * math.sin(t * math.pi) - 0.10 * (t ** 2)
            else:
                v.co.x *= 0.96
                v.co.y *= 0.98

    mesh_prim(parent, 'Head', 'sphere', sk, loc=(0, 0, z), scale=(0.205, 0.195, 0.205), segments=32, rings=20, subsurf=2, bm_edit=pear_head)
    for sg in (-1, 1):
        mesh_prim(parent, f'Ear_{sg}', 'sphere', sk, loc=(sg * 0.20, -0.01, z - 0.015), scale=(0.036, 0.028, 0.046), segments=14, rings=10, subsurf=1)
    mesh_prim(parent, 'Nose', 'sphere', sk, loc=(0, 0.196, z - 0.022), scale=(0.024, 0.026, 0.020), segments=14, rings=10, subsurf=1)

    for sg in (-1, 1):
        ex, ey, ez = sg * 0.072, 0.175, z + 0.008
        mesh_prim(parent, f'Eye_{sg}', 'sphere', m['eye_dark'], loc=(ex, ey, ez), rot=(0, 0, -sg * 10), scale=(0.026, 0.018, 0.036), segments=18, rings=12, subsurf=1)
        mesh_prim(parent, f'EyeGlint_{sg}', 'sphere', m['eye_white'], loc=(ex - 0.007, ey + 0.015, ez + 0.013), scale=(0.009, 0.006, 0.010), segments=10, rings=8, subsurf=1)
        mesh_prim(parent, f'EyeGlint2_{sg}', 'sphere', m['eye_white'], loc=(ex + 0.008, ey + 0.014, ez - 0.010), scale=(0.0045, 0.004, 0.0045), segments=8, rings=6, subsurf=1)
        tilt = 0.012 if (smile == 'smirk' and sg == 1) else -0.006
        curved_tube(parent, f'Brow_{sg}', [
            (sg * 0.035, 0.186, z + 0.056 + (0.004 if smile == 'smirk' else 0.0)),
            (sg * 0.074, 0.184, z + 0.068 + tilt),
            (sg * 0.112, 0.168, z + 0.058 + tilt * 0.5),
        ], [0.009, 0.011, 0.006], bm_m)

    if smile == 'smirk':
        curved_tube(parent, 'Smirk', [
            (-0.042, 0.182, z - 0.072),
            (0.004, 0.192, z - 0.075),
            (0.048, 0.178, z - 0.058),
        ], [0.004, 0.0065, 0.004], m['mouth'])
    elif smile == 'hero':
        curved_tube(parent, 'Smile', [
            (-0.042, 0.182, z - 0.066),
            (0.0, 0.193, z - 0.078),
            (0.042, 0.182, z - 0.066),
        ], [0.004, 0.0065, 0.004], m['mouth'])


# --------------------------------------------------------------------------------------
# 1. LA DAMA — EXACT LOKI FIGURINE IN SEAMLESS CRYSTAL DOME
# --------------------------------------------------------------------------------------

def build_loki_queen(m, loc=(0, 0, 0), with_dome=True):
    root = bpy.data.objects.new('LokiQueen', None)
    bpy.context.scene.collection.objects.link(root)
    root.location = loc

    collector_pedestal(root, m, m['glow_amber'], with_dome=with_dome, dome_glow=m['glow_emerald'])

    for sg in (-1, 1):
        vinyl_boot(root, f'Boot_{sg}', m['dark_metal'], sg * 0.072, 0.02, 0.162, 0.95)
        mesh_prim(root, f'Leg_{sg}', 'cylinder', m['loki_coat'], loc=(sg * 0.068, 0, 0.28), scale=(0.042, 0.042, 0.17), subsurf=2)

    def split_coat(bm):
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().z < -0.45], context='FACES')
        for v in bm.verts:
            if v.co.z < 0:
                a = math.atan2(v.co.x, v.co.y)
                v.co.x *= 1.0 + 0.08 * math.cos(a * 4)
                v.co.y *= 1.0 + 0.06 * math.cos(a * 4)
            if v.co.y > 0.35 and abs(v.co.x) < (0.45 - v.co.z * 0.45):
                v.co.x += math.copysign(0.16, v.co.x or 1.0)

    mesh_prim(root, 'InnerTunic', 'cone', m['loki_coat'], loc=(0, 0, 0.44), scale=(0.155, 0.135, 0.34), r_top=0.58, subsurf=2)
    mesh_prim(root, 'OuterCoat', 'cone', m['loki_green'], loc=(0, -0.008, 0.425), scale=(0.245, 0.20, 0.44), r_top=0.45,
              solidify=0.016, subsurf=2, bm_edit=split_coat)
    mesh_prim(root, 'FlaredCape', 'cone', m['loki_sage'], loc=(0, -0.04, 0.43), scale=(0.28, 0.22, 0.46), r_top=0.40,
              solidify=0.014, subsurf=2, bm_edit=cut_faces(lambda c: c.y < 0.08 and c.z > -0.46))

    mesh_prim(root, 'Chest', 'sphere', m['loki_green'], loc=(0, 0.005, 0.57), scale=(0.125, 0.105, 0.12), subsurf=2)
    curved_tube(root, 'ChestGoldV', [(-0.075, 0.085, 0.64), (0.0, 0.11, 0.51), (0.075, 0.085, 0.64)], [0.011, 0.014, 0.011], m['gold'])
    mesh_prim(root, 'Belt', 'torus', m['gold'], loc=(0, 0.005, 0.475), scale=(0.118, 0.105, 0.118), r_top=0.14, subsurf=2)

    for sg in (-1, 1):
        curved_tube(root, f'Arm_{sg}', [(sg * 0.11, 0.0, 0.61), (sg * 0.21, 0.03, 0.53), (sg * 0.275, 0.075, 0.47)], [0.044, 0.038, 0.032], m['loki_green'])
        mesh_prim(root, f'Cuff_{sg}', 'torus', m['gold'], loc=(sg * 0.262, 0.068, 0.48), rot=(15, sg * 48, 0), scale=(0.036, 0.036, 0.036), r_top=0.22, subsurf=1)
        mesh_prim(root, f'Hand_{sg}', 'sphere', m['skin_pale'], loc=(sg * 0.298, 0.092, 0.455), scale=(0.038, 0.042, 0.034), subsurf=2)
        for f_i, dy in enumerate((-0.014, 0.0, 0.014)):
            mesh_prim(root, f'Finger_{sg}_{f_i}', 'sphere', m['skin_pale'], loc=(sg * 0.326, 0.102 + dy, 0.448 + f_i * 0.005), scale=(0.016, 0.010, 0.010), subsurf=1)

    mesh_prim(root, 'Neck', 'cylinder', m['skin_pale'], loc=(0, 0, 0.675), scale=(0.052, 0.052, 0.075), subsurf=2)
    sculpted_vinyl_head(root, m, 0.855, skin_mat=m['skin_pale'], smile='smirk', brow_mat=m['hair_dark'])

    mesh_prim(root, 'HairCap', 'sphere', m['hair_dark'], loc=(0, -0.024, 0.885), scale=(0.218, 0.208, 0.205), subsurf=2)
    locks = [
        ([(-0.08, 0.15, 1.02), (-0.17, 0.11, 0.90), (-0.21, 0.02, 0.72), (-0.18, -0.04, 0.58)], [0.055, 0.058, 0.048, 0.022]),
        ([(0.08, 0.15, 1.02), (0.17, 0.11, 0.90), (0.21, 0.02, 0.72), (0.18, -0.04, 0.58)], [0.055, 0.058, 0.048, 0.022]),
        ([(-0.12, 0.14, 1.03), (-0.02, 0.195, 0.99), (0.10, 0.17, 0.94)], [0.042, 0.048, 0.026]),
        ([(-0.10, -0.14, 0.94), (-0.13, -0.18, 0.74), (-0.11, -0.16, 0.56)], [0.068, 0.065, 0.032]),
        ([(0.0, -0.16, 0.96), (0.0, -0.20, 0.74), (0.0, -0.18, 0.54)], [0.074, 0.072, 0.036]),
        ([(0.10, -0.14, 0.94), (0.13, -0.18, 0.74), (0.11, -0.16, 0.56)], [0.068, 0.065, 0.032]),
    ]
    for idx, (pts, rads) in enumerate(locks):
        curved_tube(root, f'HairLock_{idx}', pts, rads, m['hair_dark'])

    curved_tube(root, 'CrownTiara', [
        (-0.175, 0.055, 0.96), (-0.095, 0.165, 0.98), (0.0, 0.198, 1.015),
        (0.095, 0.165, 0.98), (0.175, 0.055, 0.96),
    ], [0.015, 0.022, 0.028, 0.022, 0.015], m['gold'])
    for sg in (-1, 1):
        curved_tube(root, f'LokiHorn_{sg}', [
            (sg * 0.082, 0.148, 0.985), (sg * 0.152, 0.155, 1.085),
            (sg * 0.185, 0.105, 1.225), (sg * 0.138, 0.042, 1.325), (sg * 0.068, -0.005, 1.355),
        ], [0.032, 0.028, 0.023, 0.015, 0.005], m['bronze'])

    return root


# --------------------------------------------------------------------------------------
# 2. EL REY — SCULPTED ORGANIC DOOM SOVEREIGN (Zero Boxy Mask!)
# --------------------------------------------------------------------------------------

def build_doom_king(m, loc=(0, 0, 0), with_dome=False):
    root = bpy.data.objects.new('DoomKing', None)
    bpy.context.scene.collection.objects.link(root)
    root.location = loc

    collector_pedestal(root, m, m['glow_emerald'], with_dome=with_dome, dome_glow=m['glow_emerald'])

    for sg in (-1, 1):
        vinyl_boot(root, f'Boot_{sg}', m['steel'], sg * 0.082, 0.022, 0.168, 1.12)
        mesh_prim(root, f'Leg_{sg}', 'cylinder', m['steel'], loc=(sg * 0.078, 0, 0.29), scale=(0.052, 0.052, 0.17), subsurf=2)

    mesh_prim(root, 'Tunic', 'cone', m['doom_green'], loc=(0, 0, 0.43), scale=(0.24, 0.21, 0.42), r_top=0.58, solidify=0.016, subsurf=2,
              bm_edit=cut_faces(lambda c: c.z > -0.45))
    mesh_prim(root, 'Belt', 'torus', m['dark_metal'], loc=(0, 0.008, 0.48), scale=(0.148, 0.132, 0.148), r_top=0.18, subsurf=2)
    mesh_prim(root, 'Buckle', 'sphere', m['gold'], loc=(0, 0.154, 0.48), scale=(0.044, 0.020, 0.036), subsurf=2)
    mesh_prim(root, 'ChestArmor', 'sphere', m['steel'], loc=(0, 0.01, 0.59), scale=(0.158, 0.132, 0.135), subsurf=2)
    mesh_prim(root, 'CapeBack', 'cone', m['doom_green'], loc=(0, -0.04, 0.46), scale=(0.30, 0.24, 0.52), r_top=0.46,
              solidify=0.018, subsurf=2, bm_edit=cut_faces(lambda c: c.y < 0.06 and c.z > -0.46))

    for sg in (-1, 1):
        mesh_prim(root, f'Clasp_{sg}', 'cylinder', m['chrome'], loc=(sg * 0.115, 0.115, 0.655), rot=(85, 0, sg * 15), scale=(0.044, 0.044, 0.018), bevel=0.006, subsurf=1)
    curved_tube(root, 'CloakChain', [
        (-0.105, 0.125, 0.65), (-0.045, 0.145, 0.625), (0.045, 0.145, 0.625), (0.105, 0.125, 0.65),
    ], [0.011, 0.012, 0.012, 0.011], m['chrome'])

    for sg in (-1, 1):
        mesh_prim(root, f'Pauldron_{sg}', 'sphere', m['steel'], loc=(sg * 0.175, 0.0, 0.64), scale=(0.088, 0.092, 0.075), subsurf=2)
    curved_tube(root, 'Arm_R', [(0.165, 0.0, 0.62), (0.23, 0.02, 0.51), (0.24, 0.06, 0.43)], [0.052, 0.046, 0.044], m['steel'])
    mesh_prim(root, 'Fist_R', 'sphere', m['steel'], loc=(0.245, 0.08, 0.41), scale=(0.052, 0.056, 0.052), subsurf=2)
    curved_tube(root, 'Arm_L', [(-0.165, 0.0, 0.62), (-0.23, 0.08, 0.57), (-0.235, 0.19, 0.635)], [0.052, 0.046, 0.044], m['steel'])
    mesh_prim(root, 'Fist_L', 'sphere', m['steel'], loc=(-0.235, 0.225, 0.65), scale=(0.054, 0.058, 0.054), subsurf=2)
    orb_c = (-0.235, 0.25, 0.74)
    mesh_prim(root, 'DoomOrb', 'sphere', m['glow_emerald'], loc=orb_c, scale=(0.072, 0.072, 0.072), subsurf=2)
    for k in range(10):
        ang = k * (math.pi * 2 / 10)
        elev = ((k % 3) - 1) * 0.055
        rad = 0.105 + (k % 2) * 0.022
        mesh_prim(root, f'Krackle_{k}', 'sphere', m['krackle_black'],
                  loc=(orb_c[0] + math.cos(ang) * rad, orb_c[1] + math.sin(ang) * rad * 0.5, orb_c[2] + elev),
                  scale=(0.014 + (k % 3) * 0.005,) * 3, subsurf=1)

    # Smooth Sculpted Organic Brushed-Steel Doom Mask (rounded oval chibi faceplate — ZERO cube corners!)
    hz = 0.885
    def doom_face_sculpt(bm):
        for v in bm.verts:
            # Slightly flattened heroic iron face with tapered jawline & sculpted cheekbones!
            if v.co.z < 0:
                t = -v.co.z
                v.co.x *= 1.0 - 0.18 * (t ** 1.6)
            if v.co.y > 0.2:
                v.co.y = 0.2 + (v.co.y - 0.2) * 0.82

    mesh_prim(root, 'MaskSculpt', 'sphere', m['steel'], loc=(0, 0.015, hz), scale=(0.195, 0.19, 0.215), segments=32, rings=22, subsurf=2, bm_edit=doom_face_sculpt)
    # Sculpted curved metallic brow ridges + menacing furrowed crease
    for sg in (-1, 1):
        curved_tube(root, f'MaskBrow_{sg}', [
            (sg * 0.015, 0.168, hz + 0.036),
            (sg * 0.072, 0.165, hz + 0.062),
            (sg * 0.135, 0.125, hz + 0.052),
        ], [0.018, 0.022, 0.014], m['chrome'])
        mesh_prim(root, f'EyeSocket_{sg}', 'sphere', m['dark_metal'], loc=(sg * 0.068, 0.156, hz + 0.015), rot=(0, -sg * 10, 0), scale=(0.044, 0.022, 0.028), subsurf=2)
        mesh_prim(root, f'EyeWhite_{sg}', 'sphere', m['eye_white'], loc=(sg * 0.068, 0.172, hz + 0.015), scale=(0.026, 0.014, 0.020), subsurf=1)
        mesh_prim(root, f'EyeIris_{sg}', 'sphere', m['glow_emerald'], loc=(sg * 0.068, 0.182, hz + 0.015), scale=(0.014, 0.010, 0.015), subsurf=1)
        # Cheekbone plates + side rivets
        mesh_prim(root, f'Rivet_{sg}', 'sphere', m['chrome'], loc=(sg * 0.145, 0.10, hz - 0.02), scale=(0.012, 0.012, 0.012), subsurf=1)
    # Sculpted curved metallic mouth grille vents following the mask contour
    for dz, w in ((-0.055, 0.062), (-0.088, 0.048)):
        curved_tube(root, f'Vent_{dz}', [(-w, 0.158, hz + dz), (0.0, 0.174, hz + dz), (w, 0.158, hz + dz)], [0.010, 0.012, 0.010], m['dark_metal'])
    # Plush draped emerald vinyl hood hugging the sculpted iron mask (matching Monopoly GO! Doom!)
    def hood_drape(bm):
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().y > 0.24], context='FACES')
        for v in bm.verts:
            if v.co.z > 0.4:
                v.co.z *= 1.08  # soft peak at top of hood
            if v.co.z < -0.2:
                v.co.x *= 1.06  # drapes gently over shoulders

    mesh_prim(root, 'DoomHood', 'sphere', m['doom_green'], loc=(0, -0.012, hz + 0.022), scale=(0.255, 0.25, 0.275),
              solidify=0.036, subsurf=2, bm_edit=hood_drape)
    return root


# --------------------------------------------------------------------------------------
# 3. EL CABALLO — ORGANIC CHIBI VINYL THUNDER KNIGHT ON STYLIZED STEED
# --------------------------------------------------------------------------------------

def build_thunder_knight(m, loc=(0, 0, 0)):
    root = bpy.data.objects.new('ThunderKnight', None)
    bpy.context.scene.collection.objects.link(root)
    root.location = loc

    collector_pedestal(root, m, m['glow_cyan'])

    # Smooth rounded organic chibi white-and-gold armored vinyl warhorse (ZERO cubes!)
    mesh_prim(root, 'HorseBody', 'sphere', m['hero_white'], loc=(0, -0.02, 0.41), scale=(0.145, 0.265, 0.135), subsurf=2)
    mesh_prim(root, 'HorseSaddle', 'sphere', m['hero_crimson'], loc=(0, -0.03, 0.43), scale=(0.158, 0.145, 0.115), subsurf=2)
    for sx, sy in ((-0.085, 0.13), (0.085, 0.13), (-0.085, -0.15), (0.085, -0.15)):
        curved_tube(root, f'HLeg_{sx}_{sy}', [(sx, sy, 0.36), (sx, sy + 0.02, 0.24), (sx, sy, 0.145)], [0.048, 0.038, 0.042], m['hero_white'])
        mesh_prim(root, f'Hoof_{sx}_{sy}', 'cylinder', m['gold'], loc=(sx, sy, 0.14), scale=(0.044, 0.046, 0.042), bevel=0.01, subsurf=1)
    curved_tube(root, 'HorseNeck', [(0, 0.13, 0.44), (0, 0.21, 0.57), (0, 0.24, 0.67)], [0.095, 0.080, 0.068], m['hero_white'])
    # Cute rounded chibi horse head + muzzle + ears!
    mesh_prim(root, 'HorseCranium', 'sphere', m['hero_white'], loc=(0, 0.26, 0.69), scale=(0.092, 0.105, 0.088), subsurf=2)
    mesh_prim(root, 'HorseMuzzle', 'sphere', m['hero_white'], loc=(0, 0.34, 0.645), rot=(-22, 0, 0), scale=(0.066, 0.092, 0.062), subsurf=2)
    mesh_prim(root, 'HorseBridle', 'torus', m['gold'], loc=(0, 0.345, 0.648), rot=(68, 0, 0), scale=(0.068, 0.065, 0.068), r_top=0.14, subsurf=2)
    for sg in (-1, 1):
        mesh_prim(root, f'HEye_{sg}', 'sphere', m['glow_cyan'], loc=(sg * 0.072, 0.30, 0.71), scale=(0.02, 0.022, 0.022), subsurf=1)
        curved_tube(root, f'HEar_{sg}', [(sg * 0.05, 0.22, 0.76), (sg * 0.065, 0.21, 0.83)], [0.024, 0.008], m['hero_white'])
    curved_tube(root, 'HorseMane', [(0, 0.09, 0.55), (0, 0.16, 0.68), (0, 0.21, 0.79)], [0.046, 0.052, 0.026], m['gold'])
    curved_tube(root, 'HorseTail', [(0, -0.24, 0.44), (0, -0.34, 0.38), (0, -0.36, 0.26)], [0.032, 0.048, 0.018], m['gold'])

    # Chibi Thunder Hero Rider
    mesh_prim(root, 'RiderChest', 'sphere', m['dark_metal'], loc=(0, -0.04, 0.63), scale=(0.128, 0.11, 0.125), subsurf=2)
    for sg in (-1, 1):
        mesh_prim(root, f'Disc_{sg}', 'cylinder', m['chrome'], loc=(sg * 0.048, 0.062, 0.66), rot=(90, 0, 0), scale=(0.028, 0.028, 0.012), subsurf=1)
    mesh_prim(root, 'RiderCape', 'cone', m['hero_crimson'], loc=(0, -0.10, 0.58), rot=(18, 0, 0), scale=(0.20, 0.14, 0.34), r_top=0.45,
              solidify=0.014, subsurf=2, bm_edit=cut_faces(lambda c: c.y < 0.05 and c.z > -0.45))

    hz = 0.895
    sculpted_vinyl_head(root, m, hz, skin_mat=m['skin'], smile='hero', brow_mat=m['hair_gold'])
    mesh_prim(root, 'HelmDome', 'sphere', m['chrome'], loc=(0, -0.01, hz + 0.04), scale=(0.218, 0.212, 0.195), subsurf=2,
              bm_edit=cut_faces(lambda c: c.z > -0.02))
    for sg in (-1, 1):
        curved_tube(root, f'HelmWing_{sg}', [
            (sg * 0.195, 0.0, hz + 0.05), (sg * 0.29, -0.04, hz + 0.14), (sg * 0.32, -0.09, hz + 0.25),
        ], [0.024, 0.036, 0.012], m['chrome'])
        curved_tube(root, f'GoldHair_{sg}', [
            (sg * 0.15, -0.05, hz + 0.01), (sg * 0.18, -0.08, hz - 0.12), (sg * 0.15, -0.09, hz - 0.22),
        ], [0.042, 0.046, 0.024], m['hair_gold'])

    curved_tube(root, 'Arm_R', [(0.11, -0.04, 0.67), (0.21, 0.04, 0.72), (0.26, 0.14, 0.82)], [0.042, 0.038, 0.034], m['hero_navy'])
    mesh_prim(root, 'HammerHandle', 'cylinder', m['bronze'], loc=(0.27, 0.15, 0.85), rot=(-12, 18, 0), scale=(0.022, 0.022, 0.24), subsurf=1)
    mesh_prim(root, 'HammerHead', 'sphere', m['chrome'], loc=(0.305, 0.17, 0.99), rot=(-12, 18, 0), scale=(0.095, 0.068, 0.068), subsurf=2)
    mesh_prim(root, 'HammerGlow', 'torus', m['glow_cyan'], loc=(0.305, 0.17, 0.99), rot=(78, 18, 0), scale=(0.105, 0.105, 0.105), r_top=0.08, subsurf=1)
    return root


# --------------------------------------------------------------------------------------
# 4. LA TORRE — SLEEK CURVED RED & GOLD VINYL EXO-TITAN (Zero Boxy Face!)
# --------------------------------------------------------------------------------------

def build_iron_rook(m, loc=(0, 0, 0)):
    root = bpy.data.objects.new('IronRook', None)
    bpy.context.scene.collection.objects.link(root)
    root.location = loc

    collector_pedestal(root, m, m['glow_cyan'])

    for sg in (-1, 1):
        vinyl_boot(root, f'Boot_{sg}', m['hero_red'], sg * 0.095, 0.022, 0.172, 1.2)
        mesh_prim(root, f'Shin_{sg}', 'cylinder', m['hero_red'], loc=(sg * 0.095, 0, 0.29), scale=(0.062, 0.066, 0.15), subsurf=2)
        mesh_prim(root, f'Thigh_{sg}', 'cylinder', m['gold'], loc=(sg * 0.092, 0, 0.39), scale=(0.060, 0.064, 0.11), subsurf=2)

    # Smooth sculpted pill-armored red & gold exo-chassis (ZERO square corners!)
    mesh_prim(root, 'Pelvis', 'sphere', m['hero_red'], loc=(0, 0, 0.45), scale=(0.145, 0.12, 0.08), subsurf=2)
    mesh_prim(root, 'Torso', 'sphere', m['hero_red'], loc=(0, 0.008, 0.59), scale=(0.195, 0.155, 0.155), subsurf=2)
    mesh_prim(root, 'GoldRibs', 'torus', m['gold'], loc=(0, 0.008, 0.505), scale=(0.155, 0.128, 0.155), r_top=0.14, subsurf=2)
    mesh_prim(root, 'ArcBezel', 'torus', m['chrome'], loc=(0, 0.158, 0.605), rot=(90, 0, 0), scale=(0.062, 0.062, 0.062), r_top=0.18, subsurf=2)
    mesh_prim(root, 'ArcCore', 'cylinder', m['glow_cyan'], loc=(0, 0.160, 0.605), rot=(90, 0, 0), scale=(0.054, 0.054, 0.018), subsurf=1)

    for sg in (-1, 1):
        mesh_prim(root, f'Pauldron_{sg}', 'sphere', m['hero_red'], loc=(sg * 0.205, 0, 0.665), scale=(0.095, 0.098, 0.085), subsurf=2)
        mesh_prim(root, f'PauldronRing_{sg}', 'torus', m['gold'], loc=(sg * 0.205, 0, 0.665), rot=(0, sg * 65, 0), scale=(0.09, 0.09, 0.09), r_top=0.12, subsurf=2)
        curved_tube(root, f'Arm_{sg}', [(sg * 0.20, 0, 0.63), (sg * 0.26, 0.04, 0.53), (sg * 0.24, 0.14, 0.48)], [0.054, 0.050, 0.055], m['gold'])
        mesh_prim(root, f'Gauntlet_{sg}', 'sphere', m['hero_red'], loc=(sg * 0.24, 0.165, 0.475), scale=(0.066, 0.072, 0.064), subsurf=2)
        mesh_prim(root, f'Repulsor_{sg}', 'cylinder', m['glow_cyan'], loc=(sg * 0.24, 0.232, 0.475), rot=(90, 0, 0), scale=(0.038, 0.038, 0.012), subsurf=1)

    # Seamless Glossy Egg-Shaped Red Helmet + Curved Gold Faceplate (Pop Mart Iron Man look!)
    hz = 0.885
    def iron_helm(bm):
        for v in bm.verts:
            if v.co.z < 0:
                v.co.x *= 1.0 - 0.14 * ((-v.co.z) ** 1.5)

    mesh_prim(root, 'HelmShell', 'sphere', m['hero_red'], loc=(0, -0.008, hz), scale=(0.222, 0.215, 0.225), segments=36, rings=24, subsurf=2, bm_edit=iron_helm)
    # Curved gold faceplate shell conforming cleanly to the front of the helmet!
    def gold_plate(bm):
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if not (f.calc_center_median().y > 0.34 and abs(f.calc_center_median().x) < 0.72 and -0.82 < f.calc_center_median().z < 0.72)], context='FACES')
        for v in bm.verts:
            if v.co.z < 0:
                v.co.x *= 1.0 - 0.14 * ((-v.co.z) ** 1.5)

    mesh_prim(root, 'GoldFaceplate', 'sphere', m['gold'], loc=(0, 0.002, hz), scale=(0.228, 0.222, 0.228), segments=36, rings=24,
              solidify=0.014, subsurf=2, bm_edit=gold_plate)
    # Red forehead notch strip
    curved_tube(root, 'ForeheadNotch', [(0, 0.195, hz + 0.145), (0, 0.224, hz + 0.095), (0, 0.226, hz + 0.055)], [0.036, 0.038, 0.032], m['hero_red'])
    for sg in (-1, 1):
        curved_tube(root, f'IronEye_{sg}', [
            (sg * 0.032, 0.225, hz + 0.012),
            (sg * 0.072, 0.218, hz + 0.018),
            (sg * 0.105, 0.200, hz + 0.024),
        ], [0.013, 0.016, 0.011], m['glow_cyan'])
    curved_tube(root, 'JawSlit', [(-0.052, 0.205, hz - 0.088), (0.0, 0.218, hz - 0.092), (0.052, 0.205, hz - 0.088)], [0.007, 0.009, 0.007], m['dark_metal'])
    return root


# --------------------------------------------------------------------------------------
# 5. EL ALFIL — MYSTIC SORCERER WITH FLOATING GOLDEN MANDALA
# --------------------------------------------------------------------------------------

def build_mystic_bishop(m, loc=(0, 0, 0)):
    root = bpy.data.objects.new('MysticBishop', None)
    bpy.context.scene.collection.objects.link(root)
    root.location = loc

    collector_pedestal(root, m, m['glow_gold'])

    mesh_prim(root, 'RobeBase', 'cone', m['hero_navy'], loc=(0, 0, 0.39), scale=(0.225, 0.20, 0.48), r_top=0.52, solidify=0.015, subsurf=2,
              bm_edit=cut_faces(lambda c: c.z > -0.46))
    mesh_prim(root, 'Sash', 'torus', m['hero_crimson'], loc=(0, 0.006, 0.49), scale=(0.132, 0.118, 0.132), r_top=0.16, subsurf=2)
    mesh_prim(root, 'Chest', 'sphere', m['hero_navy'], loc=(0, 0.005, 0.59), scale=(0.132, 0.11, 0.125), subsurf=2)
    mesh_prim(root, 'Amulet', 'cylinder', m['gold'], loc=(0, 0.115, 0.61), rot=(90, 0, 0), scale=(0.044, 0.044, 0.016), subsurf=1)
    mesh_prim(root, 'AmuletEye', 'sphere', m['glow_emerald'], loc=(0, 0.126, 0.61), scale=(0.018, 0.012, 0.018), subsurf=1)
    mesh_prim(root, 'Cape', 'cone', m['hero_crimson'], loc=(0, -0.045, 0.45), scale=(0.28, 0.22, 0.50), r_top=0.45,
              solidify=0.016, subsurf=2, bm_edit=cut_faces(lambda c: c.y < 0.08 and c.z > -0.46))
    mesh_prim(root, 'HighCollar', 'cone', m['hero_crimson'], loc=(0, -0.06, 0.85), rot=(18, 0, 0), scale=(0.23, 0.14, 0.30), r_top=1.28,
              solidify=0.018, subsurf=2, bm_edit=cut_faces(lambda c: c.y < 0.12))

    curved_tube(root, 'Arm_L', [(-0.12, 0.0, 0.62), (-0.21, 0.08, 0.58), (-0.18, 0.21, 0.63)], [0.042, 0.036, 0.032], m['hero_navy'])
    mesh_prim(root, 'Hand_L', 'sphere', m['skin'], loc=(-0.17, 0.23, 0.64), scale=(0.036, 0.038, 0.034), subsurf=2)
    curved_tube(root, 'Arm_R', [(0.12, 0.0, 0.62), (0.21, 0.08, 0.58), (0.22, 0.20, 0.66)], [0.042, 0.036, 0.032], m['hero_navy'])
    mesh_prim(root, 'Hand_R', 'sphere', m['skin'], loc=(0.22, 0.225, 0.67), scale=(0.036, 0.038, 0.034), subsurf=2)
    mc = (0.24, 0.32, 0.68)
    mesh_prim(root, 'MandalaOuter', 'torus', m['glow_gold'], loc=mc, rot=(82, 0, -22), scale=(0.155, 0.155, 0.155), r_top=0.065, segments=36, rings=10, subsurf=1)
    mesh_prim(root, 'MandalaInner', 'torus', m['glow_amber'], loc=mc, rot=(82, 45, -22), scale=(0.105, 0.105, 0.105), r_top=0.07, segments=4, rings=8, subsurf=0)
    mesh_prim(root, 'MandalaCore', 'sphere', m['glow_gold'], loc=mc, scale=(0.032, 0.032, 0.032), subsurf=1)

    hz = 0.875
    sculpted_vinyl_head(root, m, hz, skin_mat=m['skin'], smile='smirk', brow_mat=m['hair_dark'])
    mesh_prim(root, 'HairCap', 'sphere', m['hair_dark'], loc=(0, -0.02, hz + 0.035), scale=(0.216, 0.208, 0.20), subsurf=2)
    for sg in (-1, 1):
        mesh_prim(root, f'SilverTemple_{sg}', 'sphere', m['chrome'], loc=(sg * 0.185, 0.045, hz + 0.015), scale=(0.042, 0.068, 0.065), subsurf=2)
    curved_tube(root, 'Goatee', [(-0.032, 0.182, hz - 0.10), (0.0, 0.192, hz - 0.135), (0.032, 0.182, hz - 0.10)], [0.010, 0.014, 0.010], m['hair_dark'])
    return root


# --------------------------------------------------------------------------------------
# 6. EL PEÓN — ROUNDED CHIBI CAPTAIN VANGUARD PAWN (Zero Cubes!)
# --------------------------------------------------------------------------------------

def build_captain_pawn(m, loc=(0, 0, 0)):
    root = bpy.data.objects.new('CaptainPawn', None)
    bpy.context.scene.collection.objects.link(root)
    root.location = loc

    collector_pedestal(root, m, m['glow_cyan'])

    for sg in (-1, 1):
        vinyl_boot(root, f'Boot_{sg}', m['hero_red'], sg * 0.072, 0.02, 0.165, 1.0)
        mesh_prim(root, f'Leg_{sg}', 'cylinder', m['hero_navy'], loc=(sg * 0.070, 0, 0.28), scale=(0.048, 0.048, 0.145), subsurf=2)

    mesh_prim(root, 'Hips', 'sphere', m['hero_navy'], loc=(0, 0, 0.40), scale=(0.135, 0.118, 0.095), subsurf=2)
    mesh_prim(root, 'Belt', 'torus', m['bronze'], loc=(0, 0.006, 0.448), scale=(0.128, 0.112, 0.128), r_top=0.16, subsurf=2)
    mesh_prim(root, 'Torso', 'sphere', m['hero_navy'], loc=(0, 0.006, 0.548), scale=(0.142, 0.118, 0.115), subsurf=2)
    mesh_prim(root, 'ChestStar', 'cylinder', m['chrome'], loc=(0, 0.122, 0.558), rot=(90, 0, 0), scale=(0.048, 0.048, 0.014), segments=5, subsurf=0)

    curved_tube(root, 'Arm_L', [(-0.12, 0, 0.57), (-0.19, 0.05, 0.51), (-0.21, 0.12, 0.48)], [0.044, 0.038, 0.036], m['hero_navy'])
    sc = (-0.245, 0.16, 0.50)
    srot = (82, 0, 28)
    mesh_prim(root, 'ShieldRed', 'cylinder', m['hero_red'], loc=sc, rot=srot, scale=(0.185, 0.185, 0.026), segments=40, bevel=0.008, subsurf=1)
    mesh_prim(root, 'ShieldWhite', 'torus', m['hero_white'], loc=(-0.252, 0.172, 0.50), rot=srot, scale=(0.138, 0.138, 0.138), r_top=0.14, segments=40, rings=12, subsurf=1)
    mesh_prim(root, 'ShieldBlue', 'cylinder', m['hero_navy'], loc=(-0.254, 0.174, 0.50), rot=srot, scale=(0.092, 0.092, 0.018), segments=32, subsurf=1)
    mesh_prim(root, 'ShieldStar', 'cylinder', m['chrome'], loc=(-0.262, 0.184, 0.50), rot=srot, scale=(0.052, 0.052, 0.012), segments=5, subsurf=0)

    curved_tube(root, 'Arm_R', [(0.12, 0, 0.57), (0.19, 0.04, 0.52), (0.21, 0.12, 0.56)], [0.044, 0.038, 0.036], m['hero_navy'])
    mesh_prim(root, 'Glove_R', 'sphere', m['hero_red'], loc=(0.215, 0.135, 0.57), scale=(0.044, 0.048, 0.044), subsurf=2)
    mesh_prim(root, 'Baton', 'cylinder', m['glow_cyan'], loc=(0.22, 0.16, 0.72), rot=(-12, 8, 0), scale=(0.02, 0.02, 0.28), subsurf=1)

    hz = 0.815
    sculpted_vinyl_head(root, m, hz, skin_mat=m['skin'], smile='hero', brow_mat=m['hair_gold'])
    mesh_prim(root, 'CapCowl', 'sphere', m['hero_navy'], loc=(0, -0.008, hz + 0.032), scale=(0.218, 0.212, 0.205), subsurf=2,
              bm_edit=cut_faces(lambda c: c.z > -0.02 or c.y < 0.04))
    mesh_prim(root, 'ForeheadA', 'cylinder', m['chrome'], loc=(0, 0.202, hz + 0.095), rot=(78, 0, 0), scale=(0.036, 0.036, 0.014), segments=5, subsurf=0)
    for sg in (-1, 1):
        curved_tube(root, f'CapWing_{sg}', [
            (sg * 0.20, 0.0, hz + 0.05), (sg * 0.255, -0.03, hz + 0.09), (sg * 0.275, -0.06, hz + 0.145),
        ], [0.018, 0.024, 0.008], m['chrome'])
    return root


# --------------------------------------------------------------------------------------
# Studio Photography Backdrop & Rendering
# --------------------------------------------------------------------------------------

def setup_studio(bg_rgb, rim_rgb, key_rgb=(1.0, 0.96, 0.90)):
    world = bpy.data.worlds.new('StudioWorld')
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (*bg_rgb, 1.0)
    bg.inputs['Strength'].default_value = 0.58

    floor_mat = make_mat('StudioFloor', (bg_rgb[0] * 0.72, bg_rgb[1] * 0.72, bg_rgb[2] * 0.72), metallic=0.25, roughness=0.22, coat=0.5)
    bpy.ops.mesh.primitive_plane_add(size=22, location=(0, 0, 0))
    floor = bpy.context.active_object
    floor.data.materials.append(floor_mat)

    def area_light(name, loc, target, energy, size, color):
        ldata = bpy.data.lights.new(name, type='AREA')
        ldata.energy = energy
        ldata.size = size
        ldata.color = color
        lobj = bpy.data.objects.new(name, ldata)
        bpy.context.scene.collection.objects.link(lobj)
        lobj.location = loc
        lobj.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        return lobj

    area_light('KeyLight', (-2.6, 3.2, 3.0), (0, 0, 0.65), 175, 2.2, key_rgb)
    area_light('FillLight', (2.8, 2.4, 1.8), (0, 0, 0.6), 62, 2.8, (0.85, 0.92, 1.0))
    area_light('TopLight', (0.0, 0.4, 3.8), (0, 0, 0.7), 70, 2.0, (1.0, 1.0, 1.0))
    area_light('RimLight', (1.9, -2.5, 2.2), (0, 0, 0.75), 210, 1.8, rim_rgb)
    area_light('RimLightL', (-2.1, -2.2, 1.6), (0, 0, 0.65), 120, 1.6, rim_rgb)


def setup_camera(loc, target, lens=78, fstop=3.2):
    cdata = bpy.data.cameras.new('StudioCam')
    cdata.lens = lens
    cdata.dof.use_dof = True
    cdata.dof.focus_distance = (Vector(target) - Vector(loc)).length
    cdata.dof.aperture_fstop = fstop
    cam = bpy.data.objects.new('StudioCam', cdata)
    bpy.context.scene.collection.objects.link(cam)
    cam.location = loc
    cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = cam
    return cam


def render_shot(filename: str, width: int, height: int):
    scene = bpy.context.scene
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.filepath = str(OUT_DIR / filename)
    bpy.ops.render.render(write_still=True)
    print(f'[showcase] rendered {OUT_DIR / filename}')


def main():
    singles = [
        ('01_loki_queen.png', lambda m: build_loki_queen(m, with_dome=True), (0.02, 0.08, 0.04), (0.20, 1.0, 0.45), (0.40, 3.45, 1.18), (0, 0, 0.72)),
        ('02_doom_king.png', lambda m: build_doom_king(m, with_dome=False), (0.02, 0.07, 0.04), (0.18, 1.0, 0.42), (-0.42, 3.15, 1.08), (0, 0, 0.64)),
        ('03_thunder_knight.png', lambda m: build_thunder_knight(m), (0.025, 0.05, 0.11), (0.28, 0.88, 1.0), (1.35, 2.95, 1.12), (0, 0, 0.62)),
        ('04_iron_rook.png', lambda m: build_iron_rook(m), (0.09, 0.025, 0.035), (1.0, 0.68, 0.22), (-0.45, 3.10, 1.05), (0, 0, 0.62)),
        ('05_mystic_bishop.png', lambda m: build_mystic_bishop(m), (0.04, 0.03, 0.10), (1.0, 0.72, 0.20), (-0.48, 3.15, 1.08), (0, 0, 0.64)),
        ('06_captain_pawn.png', lambda m: build_captain_pawn(m), (0.02, 0.055, 0.12), (0.25, 0.85, 1.0), (0.50, 3.00, 1.02), (0, 0, 0.58)),
    ]

    for fname, builder, bg, rim, cam_loc, cam_tgt in singles:
        reset_scene()
        m = palette()
        setup_studio(bg, rim)
        builder(m)
        setup_camera(cam_loc, cam_tgt, lens=76, fstop=3.4)
        render_shot(fname, 896, 896)

    # Full 6-piece 16:9 Studio Lineup (all 6 framed cleanly with breathing room!)
    reset_scene()
    m = palette()
    setup_studio((0.02, 0.06, 0.05), (0.22, 1.0, 0.48))
    build_captain_pawn(m, loc=(-2.45, 0.18, 0))
    build_mystic_bishop(m, loc=(-1.48, 0.04, 0))
    build_iron_rook(m, loc=(-0.50, -0.04, 0))
    build_doom_king(m, loc=(0.50, -0.04, 0), with_dome=False)
    build_loki_queen(m, loc=(1.48, 0.04, 0), with_dome=True)
    build_thunder_knight(m, loc=(2.45, 0.18, 0))
    setup_camera((0.0, 8.6, 2.05), (0.0, 0.0, 0.66), lens=48, fstop=4.5)
    render_shot('07_full_lineup.png', 1600, 900)


if __name__ == '__main__':
    main()
