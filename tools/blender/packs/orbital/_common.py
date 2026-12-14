"""Shared materials and hard-surface sci-fi helpers for the Orbital Mechs pack (CC-202)."""
from __future__ import annotations

import importlib.util
import math
from mathutils import Vector

import cc_rig as cc
from cc_rig import part


def medieval_module(slug: str):
    """Loads a reference module from tools/blender/pieces/<slug>.py without colliding with pack filenames."""
    path = cc.ROOT / 'tools' / 'blender' / 'pieces' / f'{slug}.py'
    spec = importlib.util.spec_from_file_location(f'_cc_ref_{slug}', path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def orbital_materials():
    """Default GLB palette = Vanguardia Solar (titanium white, cobalt hull accent, electric cyan plasma).
    Runtime swaps to Legión Ónix (obsidian carbon, chrome, magenta plasma) via src/packs/registry.ts.
    """
    m = dict(
        armor=cc.material('CC_Armor', (0.86, 0.90, 0.95), metallic=0.68, roughness=0.24),
        trim=cc.material('CC_Trim', (0.64, 0.72, 0.84), metallic=0.92, roughness=0.2),
        cloth=cc.material('CC_Cloth', (0.14, 0.36, 0.72), metallic=0.35, roughness=0.34),
        dark=cc.material('CC_Dark', (0.09, 0.11, 0.16), metallic=0.45, roughness=0.42),
        steel=cc.material('CC_Steel', (0.52, 0.58, 0.66), metallic=0.95, roughness=0.24),
        base=cc.material('CC_Base', (0.10, 0.13, 0.19), metallic=0.55, roughness=0.38),
        glow=cc.material('CC_Glow', (0.25, 0.88, 1.0), metallic=0.05, roughness=0.18),
    )
    bsdf = next(n for n in m['glow'].node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Emission Color'].default_value = (0.25, 0.88, 1.0, 1)
    bsdf.inputs['Emission Strength'].default_value = 1.6
    return m


def torus(name, bone, mat, radius, tube, *, location, rotation=(0, 0, 0), squash_y=1.0, segments=20, rings=5, bm_edit=None):
    return part(name, 'torus', bone, mat, location=location, rotation=rotation,
                scale=(radius, radius * squash_y, radius), radius_top=tube / radius, segments=segments, rings=rings, bm_edit=bm_edit)


def rod(name, bone, mat, p0, p1, r0, r1=None, segments=8, shape='cone'):
    a, b = Vector(p0), Vector(p1)
    d = b - a
    rot = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_euler()
    r1 = r0 if r1 is None else r1
    return part(name, shape, bone, mat, location=tuple((a + b) / 2), rotation=tuple(math.degrees(r) for r in rot),
                scale=(r0, r0, d.length), radius_top=r1 / r0, segments=segments)


def tech_base(m, royal=False):
    """Identical 0.34 footprint to every Crown & Clash piece, styled as an orbital docking plinth."""
    part('Base', 'cylinder', 'Root', m['base'], location=(0, 0, 0.035), scale=(0.34, 0.34, 0.07), segments=16, bevel=0.01)
    part('BaseBand', 'cylinder', 'Root', m['cloth'], location=(0, 0, 0.048), scale=(0.346, 0.346, 0.014), segments=16)
    part('BaseTop', 'cylinder', 'Root', m['dark'], location=(0, 0, 0.073), scale=(0.312, 0.312, 0.012), segments=16)
    torus('BaseGlow', 'Root', m['glow'], 0.318, 0.0055, location=(0, 0, 0.077), segments=20, rings=4)
    if royal:
        torus('BaseRim', 'Root', m['trim'], 0.335, 0.006, location=(0, 0, 0.068), segments=16, rings=4)


def export_orbital(piece_slug: str, asset_name: str, rig, body, all_clips):
    return cc.export(
        asset_name, rig, body, all_clips,
        blend_path=cc.ROOT / 'assets' / 'blender' / 'orbital' / f'{piece_slug}.blend',
        glb_path=cc.ROOT / 'public' / 'models' / 'orbital' / f'{piece_slug}.glb',
        manifest_path=cc.ROOT / 'src' / 'scene' / 'characters' / 'orbital' / f'{piece_slug}.manifest.json',
    )
