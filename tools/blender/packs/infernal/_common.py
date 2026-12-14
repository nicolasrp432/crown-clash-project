"""Shared bone, iron and hellfire helpers for the Infernal Skeletons pack (CC-212)."""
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


def infernal_materials():
    """Default GLB palette = Legión Brasa (bleached bone, charred iron, blazing fire orange).
    Runtime swaps Black side to Horda Espectral (ash bone, obsidian iron, spectral cyan soulfire).
    """
    m = dict(
        armor=cc.material('CC_Armor', (0.86, 0.80, 0.69), metallic=0.05, roughness=0.68),  # bone
        trim=cc.material('CC_Trim', (0.48, 0.30, 0.16), metallic=0.82, roughness=0.44),    # scorched bronze/iron
        cloth=cc.material('CC_Cloth', (0.44, 0.08, 0.06), metallic=0.0, roughness=0.86),   # tattered cloak
        dark=cc.material('CC_Dark', (0.10, 0.09, 0.11), metallic=0.55, roughness=0.52),    # charred armor
        steel=cc.material('CC_Steel', (0.46, 0.44, 0.48), metallic=0.9, roughness=0.34),   # dark iron blade
        base=cc.material('CC_Base', (0.11, 0.09, 0.10), metallic=0.15, roughness=0.82),    # volcanic stone base
        glow=cc.material('CC_Glow', (1.0, 0.42, 0.10), metallic=0.0, roughness=0.25),      # hellfire
    )
    bsdf = next(n for n in m['glow'].node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Emission Color'].default_value = (1.0, 0.42, 0.10, 1)
    bsdf.inputs['Emission Strength'].default_value = 2.0
    return m


def torus(name, bone, mat, radius, tube, *, location, rotation=(0, 0, 0), squash_y=1.0, segments=18, rings=4, bm_edit=None):
    return part(name, 'torus', bone, mat, location=location, rotation=rotation,
                scale=(radius, radius * squash_y, radius), radius_top=tube / radius, segments=segments, rings=rings, bm_edit=bm_edit)


def rod(name, bone, mat, p0, p1, r0, r1=None, segments=8, shape='cone'):
    a, b = Vector(p0), Vector(p1)
    d = b - a
    rot = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_euler()
    r1 = r0 if r1 is None else r1
    return part(name, shape, bone, mat, location=tuple((a + b) / 2), rotation=tuple(math.degrees(r) for r in rot),
                scale=(r0, r0, d.length), radius_top=r1 / r0, segments=segments)


def volcanic_base(m, royal=False):
    part('Base', 'cylinder', 'Root', m['base'], location=(0, 0, 0.035), scale=(0.34, 0.34, 0.07), segments=20, bevel=0.01)
    part('BaseBand', 'cylinder', 'Root', m['cloth'], location=(0, 0, 0.048), scale=(0.346, 0.346, 0.015), segments=20)
    part('BaseTop', 'cylinder', 'Root', m['dark'], location=(0, 0, 0.073), scale=(0.314, 0.314, 0.012), segments=20)
    torus('BaseEmber', 'Root', m['glow'], 0.318, 0.0055, location=(0, 0, 0.077), segments=20, rings=4)
    if royal:
        torus('BaseRim', 'Root', m['trim'], 0.336, 0.006, location=(0, 0, 0.068), segments=20, rings=4)


def skull_head(m, z: float, s: float = 1.0, bone: str = 'Head', flames: bool = True, horns: bool = False):
    """Sculpted stylized skull with dark eye sockets, blazing fire eyes, jawbone & blazing flame crown."""
    part('Cranium', 'sphere', bone, m['armor'], location=(0, 0.004, z + 0.015 * s), scale=(0.105 * s, 0.112 * s, 0.105 * s), segments=14, rings=8)
    part('Jaw', 'box', bone, m['armor'], location=(0, 0.048 * s, z - 0.065 * s), scale=(0.095 * s, 0.088 * s, 0.056 * s), bevel=0.014 * s)
    part('NoseSocket', 'cone', bone, m['dark'], location=(0, 0.104 * s, z - 0.018 * s), rotation=(-90, 0, 0), scale=(0.016 * s, 0.018 * s, 0.02 * s), radius_top=0.1, segments=4)
    for side, sg in (('L', -1), ('R', 1)):
        part(f'Cheek_{side}', 'sphere', bone, m['armor'], location=(sg * 0.064 * s, 0.065 * s, z - 0.02 * s), scale=(0.036 * s, 0.034 * s, 0.03 * s), segments=8, rings=5)
        part(f'EyeSocket_{side}', 'sphere', bone, m['dark'], location=(sg * 0.04 * s, 0.092 * s, z + 0.01 * s), scale=(0.028 * s, 0.018 * s, 0.026 * s), segments=8, rings=5)
        part(f'EyeFire_{side}', 'sphere', bone, m['glow'], location=(sg * 0.04 * s, 0.105 * s, z + 0.01 * s), scale=(0.015 * s, 0.01 * s, 0.014 * s), segments=8, rings=4)
        if horns:
            part(f'Horn_{side}', 'cone', bone, m['dark'], location=(sg * 0.095 * s, -0.005, z + 0.095 * s), rotation=(-15, -sg * 32, 0),
                 scale=(0.024 * s, 0.024 * s, 0.12 * s), radius_top=0.05, segments=6)
    if flames:
        # Stylized licking flame tongues blazing out of the skull crown!
        part('SkullFlameC', 'cone', bone, m['glow'], location=(0, -0.01, z + 0.145 * s), rotation=(12, 0, 0), scale=(0.068 * s, 0.064 * s, 0.13 * s), radius_top=0.0, segments=7)
        for side, sg in (('L', -1), ('R', 1)):
            part(f'SkullFlame_{side}', 'cone', bone, m['glow'], location=(sg * 0.045 * s, -0.02, z + 0.125 * s), rotation=(16, sg * 18, 0),
                 scale=(0.042 * s, 0.04 * s, 0.10 * s), radius_top=0.0, segments=6)


def ribcage(m, spine_z: float, chest_z: float, scale_x: float = 1.0):
    """Exposed bone spine + curved ribs cradling a glowing infernal core."""
    part('SpineCol', 'cylinder', 'Spine', m['armor'], location=(0, -0.015, spine_z), scale=(0.036 * scale_x, 0.036, 0.12), segments=8)
    part('SoulFire', 'sphere', 'Chest', m['glow'], location=(0, 0.02, chest_z), scale=(0.072 * scale_x, 0.066, 0.082), segments=10, rings=6)
    part('Sternum', 'box', 'Chest', m['armor'], location=(0, 0.098, chest_z + 0.005), scale=(0.036 * scale_x, 0.022, 0.125), bevel=0.006)
    for i, dz in enumerate((-0.042, 0.0, 0.044)):
        r = (0.118 - abs(dz) * 0.3) * scale_x
        torus(f'Rib_{i}', 'Chest', m['armor'], r, 0.014, location=(0, 0.01, chest_z + dz), squash_y=0.82, segments=14, rings=4)


def export_infernal(piece_slug: str, asset_name: str, rig, body, all_clips):
    return cc.export(
        asset_name, rig, body, all_clips,
        blend_path=cc.ROOT / 'assets' / 'blender' / 'infernal' / f'{piece_slug}.blend',
        glb_path=cc.ROOT / 'public' / 'models' / 'infernal' / f'{piece_slug}.glb',
        manifest_path=cc.ROOT / 'src' / 'scene' / 'characters' / 'infernal' / f'{piece_slug}.manifest.json',
    )
