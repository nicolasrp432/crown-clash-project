"""Shared carved-stone, bronze and rune-glow helpers for the Monumental Stone pack (CC-212)."""
from __future__ import annotations

import importlib.util
import math
from mathutils import Vector

import cc_rig as cc
from cc_rig import part


def medieval_module(slug: str):
    path = cc.ROOT / 'tools' / 'blender' / 'pieces' / f'{slug}.py'
    spec = importlib.util.spec_from_file_location(f'_cc_ref_{slug}', path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def monumental_materials():
    """Default GLB palette = Mármol Blanco (chiseled warm alabaster stone, antique bronze trim, golden rune seams).
    Runtime swaps Black side to Basalto Negro (carved dark basalt, pewter/silver trim, emerald rune magic).
    """
    m = dict(
        armor=cc.material('CC_Armor', (0.88, 0.85, 0.79), metallic=0.02, roughness=0.62),  # carved marble
        trim=cc.material('CC_Trim', (0.76, 0.60, 0.32), metallic=0.78, roughness=0.38),    # antique bronze
        cloth=cc.material('CC_Cloth', (0.78, 0.74, 0.67), metallic=0.0, roughness=0.74),   # sculpted stone drapery
        dark=cc.material('CC_Dark', (0.46, 0.43, 0.39), metallic=0.08, roughness=0.72),    # recessed chiseled shadow stone
        steel=cc.material('CC_Steel', (0.72, 0.70, 0.66), metallic=0.22, roughness=0.48),  # polished granite/marble blade
        base=cc.material('CC_Base', (0.30, 0.28, 0.25), metallic=0.05, roughness=0.78),    # octagonal stone plinth
        glow=cc.material('CC_Glow', (0.98, 0.82, 0.40), metallic=0.0, roughness=0.28),     # enchanted rune seams
    )
    bsdf = next(n for n in m['glow'].node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Emission Color'].default_value = (0.98, 0.82, 0.40, 1)
    bsdf.inputs['Emission Strength'].default_value = 1.35
    return m


def torus(name, bone, mat, radius, tube, *, location, rotation=(0, 0, 0), squash_y=1.0, segments=16, rings=4, bm_edit=None):
    return part(name, 'torus', bone, mat, location=location, rotation=rotation,
                scale=(radius, radius * squash_y, radius), radius_top=tube / radius, segments=segments, rings=rings, bm_edit=bm_edit)


def rod(name, bone, mat, p0, p1, r0, r1=None, segments=8, shape='cone'):
    a, b = Vector(p0), Vector(p1)
    d = b - a
    rot = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_euler()
    r1 = r0 if r1 is None else r1
    return part(name, shape, bone, mat, location=tuple((a + b) / 2), rotation=tuple(math.degrees(r) for r in rot),
                scale=(r0, r0, d.length), radius_top=r1 / r0, segments=segments)


def stone_plinth(m, royal=False):
    """Stepped octagonal carved stone plinth with bronze molding and rune band."""
    part('Base', 'cylinder', 'Root', m['base'], location=(0, 0, 0.032), scale=(0.345, 0.345, 0.064), segments=8, bevel=0.009)
    part('BaseStep', 'cylinder', 'Root', m['dark'], location=(0, 0, 0.066), scale=(0.312, 0.312, 0.022), segments=8, bevel=0.005)
    torus('BaseRune', 'Root', m['glow'], 0.316, 0.0045, location=(0, 0, 0.077), segments=8, rings=4)
    if royal:
        torus('BaseBronze', 'Root', m['trim'], 0.338, 0.006, location=(0, 0, 0.058), segments=8, rings=4)


def statue_helm(m, z: float, s: float = 1.0, bone: str = 'Head', beard: bool = False):
    """Chiseled gothic stone helmet/visage with recessed dark visor slit and faint enchanted eye glow."""
    part('HelmDome', 'cylinder', bone, m['armor'], location=(0, 0, z + 0.015 * s), scale=(0.108 * s, 0.114 * s, 0.195 * s), segments=8, bevel=0.018 * s)
    part('HelmCrest', 'box', bone, m['trim'], location=(0, -0.005, z + 0.105 * s), scale=(0.026 * s, 0.16 * s, 0.048 * s), bevel=0.006 * s)
    part('VisorSlit', 'box', bone, m['dark'], location=(0, 0.098 * s, z + 0.012 * s), scale=(0.125 * s, 0.028 * s, 0.034 * s))
    part('RuneEyes', 'box', bone, m['glow'], location=(0, 0.108 * s, z + 0.012 * s), scale=(0.09 * s, 0.012 * s, 0.012 * s))
    part('NoseGuard', 'box', bone, m['trim'], location=(0, 0.114 * s, z - 0.012 * s), scale=(0.018 * s, 0.014 * s, 0.072 * s))
    if beard:
        part('StoneBeard', 'cone', bone, m['cloth'], location=(0, 0.088 * s, z - 0.09 * s), rotation=(180, 0, 0),
             scale=(0.072 * s, 0.055 * s, 0.105 * s), radius_top=0.25, segments=6)


def export_monumental(piece_slug: str, asset_name: str, rig, body, all_clips):
    return cc.export(
        asset_name, rig, body, all_clips,
        blend_path=cc.ROOT / 'assets' / 'blender' / 'monumental' / f'{piece_slug}.blend',
        glb_path=cc.ROOT / 'public' / 'models' / 'monumental' / f'{piece_slug}.glb',
        manifest_path=cc.ROOT / 'src' / 'scene' / 'characters' / 'monumental' / f'{piece_slug}.manifest.json',
    )
