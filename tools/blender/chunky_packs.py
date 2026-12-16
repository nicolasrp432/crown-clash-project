"""Shared chunky_toy_3d_game_art (ADR-0010) pack builders for Orbital, Infernal, and Monumental armies.

Each theme builds 6 distinct chunky toy chess pieces (pawn, king, queen, bishop, knight, rook) with
oversized rounded heads (~1/3 height), huge fists, short stubby legs, wide barrel torsos, and
softly beveled candy-toy silhouettes, reusing the verified humanoid/mount rigs and full clip sets.
"""
from __future__ import annotations

import importlib.util
import math
from pathlib import Path

import bpy
from mathutils import Euler

import cc_rig as cc
from cc_rig import part
from chunky_toy import chunky_base, chunky_fist, chunky_legs, chunky_materials, chunky_sword, torus

PIECES_DIR = Path(__file__).resolve().parent / 'pieces'


def _ref_piece(name: str):
    """Load the reference medieval piece module for exact PROPORTIONS and anchor constants."""
    spec = importlib.util.spec_from_file_location(f'_cc_ref_{name}', PIECES_DIR / f'{name}.py')
    mod = importlib.util.module_from_spec(spec)
    assert spec and spec.loader
    spec.loader.exec_module(mod)
    return mod


def export_ref_attrs(name: str, ns: dict):
    """Re-export reference piece constants (PROPORTIONS, LEGS, etc.) so *_anim.py finds them."""
    ref = _ref_piece(name)
    for k, v in vars(ref).items():
        if k.isupper() or k in ('along', 'knight_bones'):
            ns[k] = v


def _glow_mat(rgb):
    g = cc.material('CC_Glow', rgb, roughness=0.18)
    bsdf = next(n for n in g.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Emission Color'].default_value = (*rgb, 1.0)
    bsdf.inputs['Emission Strength'].default_value = 1.4
    return g


def theme_materials(theme: str) -> dict:
    if theme == 'chunky-orbital':
        return chunky_materials(
            hair_rgb=(0.18, 0.24, 0.42),
            extra=dict(
                armor=cc.material('CC_Armor', (0.95, 0.97, 1.0), metallic=0.18, roughness=0.20),
                cloth=cc.material('CC_Cloth', (0.18, 0.54, 1.0), roughness=0.35),
                base=cc.material('CC_Base', (0.88, 0.92, 0.98), roughness=0.22),
                linen=cc.material('CC_Linen', (0.92, 0.95, 1.0), roughness=0.28),
                coat=cc.material('CC_Coat', (0.95, 0.97, 1.0), roughness=0.22),
                stone=cc.material('CC_Stone', (0.92, 0.95, 1.0), roughness=0.22),
                fur=cc.material('CC_Fur', (0.78, 0.88, 1.0), roughness=0.32),
                gem=cc.material('CC_Gem', (0.18, 0.58, 1.0), metallic=0.1, roughness=0.10),
                glow=_glow_mat((0.20, 0.72, 1.0)),
            ),
        )
    if theme == 'chunky-infernal':
        return chunky_materials(
            hair_rgb=(0.98, 0.46, 0.14),
            extra=dict(
                armor=cc.material('CC_Armor', (0.98, 0.94, 0.86), metallic=0.06, roughness=0.34),
                cloth=cc.material('CC_Cloth', (0.85, 0.30, 0.28), roughness=0.72),
                base=cc.material('CC_Base', (0.30, 0.22, 0.36), roughness=0.28),
                linen=cc.material('CC_Linen', (0.28, 0.18, 0.32), roughness=0.72),
                coat=cc.material('CC_Coat', (0.96, 0.91, 0.82), roughness=0.36),
                stone=cc.material('CC_Stone', (0.32, 0.26, 0.38), roughness=0.36),
                fur=cc.material('CC_Fur', (0.98, 0.56, 0.18), roughness=0.42),
                gem=cc.material('CC_Gem', (1.0, 0.52, 0.16), metallic=0.1, roughness=0.12),
                glow=_glow_mat((1.0, 0.56, 0.16)),
            ),
        )
    # chunky-monumental: carved glossy marble & crystal sanctuary guardians
    return chunky_materials(
        hair_rgb=(0.92, 0.88, 0.80),
        extra=dict(
            armor=cc.material('CC_Armor', (0.97, 0.95, 0.90), metallic=0.08, roughness=0.28),
            cloth=cc.material('CC_Cloth', (0.26, 0.64, 0.96), roughness=0.58),
            base=cc.material('CC_Base', (0.90, 0.94, 0.99), roughness=0.24),
            linen=cc.material('CC_Linen', (0.96, 0.94, 0.88), roughness=0.40),
            coat=cc.material('CC_Coat', (0.96, 0.94, 0.89), roughness=0.28),
            stone=cc.material('CC_Stone', (0.95, 0.93, 0.88), roughness=0.30),
            fur=cc.material('CC_Fur', (0.96, 0.98, 1.0), roughness=0.45),
            gem=cc.material('CC_Gem', (0.22, 0.78, 1.0), metallic=0.1, roughness=0.10),
            glow=_glow_mat((0.30, 0.82, 1.0)),
        ),
    )


def _ring_points(count, radius, z, *, start=0.0, squash_y=1.0):
    for i in range(count):
        a = start + 2 * math.pi * i / count
        yield i, a, (math.sin(a) * radius, math.cos(a) * radius * squash_y, z)


def _themed_head(theme: str, m: dict, head_z: float, *, rx=0.150, ry=0.142, rz=0.148, role='pawn'):
    """Build the iconic chunky oversized head (~1/3 body height) tailored to each of the 3 themes."""
    if theme == 'chunky-orbital':
        # Glossy cartoon bubble astronaut helmet with big dark visor & cute glowing robot/pilot eyes!
        part('BubbleHelm', 'sphere', 'Head', m['armor'], location=(0, 0.008, head_z), scale=(rx * 1.06, ry * 1.04, rz * 1.04), segments=16, rings=10)
        torus('HelmNeckRing', 'Head', m['trim'], rx * 0.82, 0.024, location=(0, 0.006, head_z - rz * 0.78), segments=16, rings=5)
        part('VisorGlass', 'sphere', 'Head', m['dark'], location=(0, 0.012 + ry * 0.56, head_z + 0.004),
             scale=(rx * 0.86, ry * 0.62, rz * 0.74), segments=14, rings=8)
        torus('VisorRim', 'Head', m['trim'], rx * 0.84, 0.015, location=(0, 0.012 + ry * 0.68, head_z + 0.004), rotation=(90, 0, 0), segments=16, rings=5)
        # Glowing friendly cartoon digital eyes inside the bubble visor
        for side, s in (('L', -1), ('R', 1)):
            part(f'HoloEye_{side}', 'sphere', 'Head', m['glow'],
                 location=(s * 0.048, 0.012 + ry * 1.12, head_z + 0.012),
                 scale=(0.026, 0.016, 0.032), segments=10, rings=6)
            part(f'EarPod_{side}', 'cylinder', 'Head', m['cloth'],
                 location=(s * (rx * 1.06), 0.004, head_z), rotation=(0, 90, 0),
                 scale=(0.048, 0.048, 0.042), segments=12, bevel=0.010)
        if role == 'pawn':
            part('AntennaStem', 'cylinder', 'Head', m['trim'], location=(0, -0.01, head_z + rz * 1.18), scale=(0.016, 0.016, 0.088), segments=8)
            part('AntennaOrb', 'sphere', 'Head', m['glow'], location=(0, -0.01, head_z + rz * 1.54), scale=(0.036, 0.036, 0.036), segments=10, rings=6)
        return

    if theme == 'chunky-infernal':
        # Cute-fierce oversized chunky cartoon skull with rosy/glowing flame eyes, button nose cavity & cheeky grin!
        part('SkullDome', 'sphere', 'Head', m['armor'], location=(0, 0.010, head_z + 0.012), scale=(rx * 1.04, ry * 0.98, rz * 0.96), segments=16, rings=10)
        part('SkullJaw', 'box', 'Head', m['armor'], location=(0, 0.042, head_z - rz * 0.52),
             scale=(rx * 1.16, ry * 0.92, rz * 0.62), bevel=0.032, bevel_segments=1)
        part('SkullNose', 'sphere', 'Head', m['dark'], location=(0, 0.012 + ry * 0.95, head_z - 0.018),
             scale=(0.024, 0.020, 0.028), segments=8, rings=5)
        for side, s in (('L', -1), ('R', 1)):
            part(f'Socket_{side}', 'sphere', 'Head', m['dark'],
                 location=(s * 0.056, 0.012 + ry * 0.86, head_z + 0.022),
                 scale=(0.042, 0.024, 0.044), segments=10, rings=6)
            part(f'FlameEye_{side}', 'sphere', 'Head', m['glow'],
                 location=(s * 0.056, 0.012 + ry * 1.02, head_z + 0.022),
                 scale=(0.022, 0.016, 0.024), segments=8, rings=5)
            # Chunky carved cartoon skull brow
            part(f'SkullBrow_{side}', 'box', 'Head', m['armor'],
                 location=(s * 0.058, 0.012 + ry * 0.90, head_z + 0.068), rotation=(0, -s * 16, 0),
                 scale=(0.066, 0.026, 0.022), bevel=0.008, bevel_segments=1)
            # Cute curved cartoon horns on pawn & queen
            if role in ('pawn', 'queen'):
                part(f'Horn_{side}', 'cone', 'Head', m['trim'],
                     location=(s * (rx * 0.86), 0.01, head_z + rz * 0.84), rotation=(-12, s * 32, 0),
                     scale=(0.038, 0.038, 0.115), radius_top=0.25, segments=10)
        # Cute blocky teeth smile
        for i in (-1, 0, 1):
            part(f'Tooth_{i+1}', 'box', 'Head', m['dark'],
                 location=(i * 0.032, 0.012 + ry * 0.94, head_z - 0.072),
                 scale=(0.014, 0.018, 0.034), bevel=0.004)
        # Blazing flame tuft on top of skull
        if role in ('pawn', 'king', 'queen'):
            part('FlameTuft', 'sphere', 'Head', m['glow'], location=(0, -0.01, head_z + rz * 1.02),
                 scale=(0.088, 0.082, 0.095), segments=10, rings=6)
        return

    # chunky-monumental: carved glossy classical marble toy head with glowing crystal eyes & sculpted stone beard/brows!
    part('StatueHead', 'sphere', 'Head', m['stone'], location=(0, 0.012, head_z), scale=(rx, ry, rz), segments=16, rings=10)
    part('StatueNose', 'box', 'Head', m['stone'], location=(0, 0.012 + ry * 0.96, head_z - 0.004),
         scale=(0.034, 0.044, 0.056), bevel=0.014, bevel_segments=1)
    for side, s in (('L', -1), ('R', 1)):
        part(f'StatueEar_{side}', 'sphere', 'Head', m['stone'],
             location=(s * (rx * 0.95), 0.005, head_z - 0.004), scale=(0.030, 0.034, 0.042), segments=8, rings=5)
        part(f'CrystalEye_{side}', 'sphere', 'Head', m['glow'],
             location=(s * 0.052, 0.012 + ry * 0.92, head_z + 0.022), scale=(0.024, 0.018, 0.026), segments=10, rings=6)
        part(f'StoneBrow_{side}', 'box', 'Head', m['trim'],
             location=(s * 0.056, 0.012 + ry * 0.94, head_z + 0.062), rotation=(0, -s * 12, 0),
             scale=(0.068, 0.026, 0.024), bevel=0.009, bevel_segments=1)
    if role in ('king', 'bishop'):
        part('StoneBeard', 'box', 'Head', m['stone'], location=(0, 0.012 + ry * 0.72, head_z - 0.112), rotation=(-10, 0, 0),
             scale=(0.148, 0.086, 0.125), bevel=0.032, bevel_segments=1)
    if role == 'pawn':
        # Rounded classical Corinthian toy helmet + golden crest plume
        part('CorinthHelm', 'sphere', 'Head', m['armor'], location=(0, 0.002, head_z + 0.038),
             scale=(rx * 1.12, ry * 1.08, rz * 0.98), hemisphere=True, solidify=0.016, segments=16, rings=8)
        part('HelmCrest', 'box', 'Head', m['cloth'], location=(0, -0.012, head_z + rz * 1.18),
             scale=(0.046, 0.195, 0.082), bevel=0.020, bevel_segments=1)
        torus('HelmRim', 'Head', m['trim'], rx * 1.10, 0.016, location=(0, 0.002, head_z + 0.042), segments=16, rings=5)


def _themed_weapon(theme: str, bone: str, m: dict, grip, *, length=0.33, width=0.066, ornate=False):
    """Chunky beveled weapon along +Y (plasma blade / flame blade / crystal gladius)."""
    if theme == 'chunky-orbital':
        gx, gy, gz = grip
        part('Grip', 'cylinder', bone, m['dark'], location=(gx, gy + 0.01, gz), rotation=(-90, 0, 0), scale=(0.024, 0.024, 0.095), segments=10)
        part('Emitter', 'cylinder', bone, m['trim'], location=(gx, gy + 0.064, gz), rotation=(-90, 0, 0), scale=(0.042, 0.042, 0.042), segments=12, bevel=0.010)
        part('PlasmaBlade', 'box', bone, m['glow'], location=(gx, gy + 0.082 + length * 0.5, gz),
             scale=(0.024, length, width * 0.78), bevel=0.010, bevel_segments=1)
    elif theme == 'chunky-infernal':
        chunky_sword(bone, m, grip, length=length, width=width * 1.1, ornate=ornate)
        gx, gy, gz = grip
        part('FireCore', 'box', bone, m['glow'], location=(gx, gy + 0.075 + length * 0.48, gz),
             scale=(0.024, length * 0.76, width * 0.36), bevel=0.008, bevel_segments=1)
    else:
        chunky_sword(bone, m, grip, length=length, width=width, ornate=ornate)
        gx, gy, gz = grip
        part('CrystalFuller', 'box', bone, m['glow'], location=(gx, gy + 0.075 + length * 0.45, gz),
             scale=(0.024, length * 0.65, width * 0.28), bevel=0.007, bevel_segments=1)


def _export_pack(theme: str, piece: str, name: str, rig, body, all_clips, *, floor: float | None, exempt: tuple[str, ...]):
    if floor is not None:
        bad = cc.clearance(rig, body, all_clips, floor=floor, exempt=exempt)
        if bad:
            raise RuntimeError(f'{name} parts sink into the base: {bad}')
    return cc.export(
        name, rig, body, all_clips,
        blend_path=cc.ROOT / 'assets' / 'blender' / theme / f'{piece}.blend',
        glb_path=cc.ROOT / 'public' / 'models' / theme / f'{piece}.glb',
        manifest_path=cc.ROOT / 'src' / 'scene' / 'characters' / theme / f'{piece}.manifest.json',
    )


def build_pawn(theme: str, asset_name: str):
    ref = _ref_piece('pawn')
    cc.reset_scene()
    m = theme_materials(theme)
    bones = cc.humanoid_bones(ref.PROPORTIONS)
    cc.add_anchor(bones, 'Weapon_R', 'Hand_R', ref.HAND_R, (ref.HAND_R[0], ref.HAND_R[1] + 0.1, ref.HAND_R[2]))
    cc.add_anchor(bones, 'Shield_L', 'Forearm_L', (-0.214, 0.01, 0.40), ref.SHIELD_C)
    rig = cc.build_armature(asset_name, bones)

    chunky_base(m, royal=False)
    chunky_legs(m, x_off=0.086, boot_z=0.116, knee_z=0.21, thigh_z=0.27, armor_greave=True, scale=0.96)

    # Wide barrel torso + themed chest badge/pack
    part('Skirt', 'cone', 'Hips', m['cloth'], location=(0, 0, 0.315), scale=(0.190, 0.172, 0.132), radius_top=0.84, segments=16)
    torus('SkirtHem', 'Hips', m['trim'], 0.188, 0.015, location=(0, 0, 0.256), squash_y=0.90)
    part('Belt', 'cylinder', 'Hips', m['leather'], location=(0, 0, 0.392), scale=(0.182, 0.166, 0.046), segments=16)
    part('Buckle', 'box', 'Hips', m['trim'], location=(0, 0.168, 0.392), scale=(0.072, 0.034, 0.058), bevel=0.012, bevel_segments=1)
    part('Torso', 'sphere', 'Spine', m['cloth'], location=(0, 0, 0.475), scale=(0.190, 0.170, 0.145), segments=14, rings=8)
    part('Chest', 'sphere', 'Chest', m['armor'], location=(0, 0.022, 0.542), scale=(0.182, 0.162, 0.130), segments=14, rings=8)
    part('ChestCore', 'sphere', 'Chest', m['glow'], location=(0, 0.182, 0.556), scale=(0.046, 0.024, 0.046), segments=10, rings=6)
    if theme == 'chunky-orbital':
        part('Jetpack', 'box', 'Chest', m['armor'], location=(0, -0.175, 0.535), scale=(0.175, 0.088, 0.165), bevel=0.024, bevel_segments=1)
        for s in (-1, 1):
            part(f'Thruster_{s}', 'cylinder', 'Chest', m['glow'], location=(s * 0.052, -0.185, 0.445), scale=(0.028, 0.028, 0.042), segments=8)

    for side, s in (('L', -1), ('R', 1)):
        tilt = -s * 22
        part(f'Pauldron_{side}', 'sphere', f'UpperArm_{side}', m['armor'], location=(s * 0.192, 0, 0.582), rotation=(0, tilt, 0), scale=(0.096, 0.100, 0.086), segments=12, rings=6)
        torus(f'PauldronRim_{side}', f'UpperArm_{side}', m['trim'], 0.090, 0.014, location=(s * 0.195, 0, 0.556), rotation=(0, tilt, 0), segments=12, rings=4)
        part(f'Sleeve_{side}', 'cylinder', f'UpperArm_{side}', m['cloth'], location=(s * 0.202, 0, 0.502), rotation=(0, s * 15, 0), scale=(0.050, 0.050, 0.112), segments=10)
        part(f'Bracer_{side}', 'cylinder', f'Forearm_{side}', m['armor'], location=(s * 0.218, 0.014, 0.398), rotation=(0, s * 6, 0), scale=(0.046, 0.046, 0.094), segments=10)
        chunky_fist(side, s, (s * 0.222, 0.026, 0.32), m['armor'], m['trim'], scale=1.0)

    _themed_head(theme, m, 0.768, rx=0.148, ry=0.138, rz=0.144, role='pawn')

    # Chunky round shield (Shield_L)
    c = ref.SHIELD_C
    face_rot = (-90, 0, ref.SHIELD_YAW)
    part('ShieldBody', 'cylinder', 'Shield_L', m['armor'], location=c, rotation=face_rot, scale=(0.172, 0.172, 0.040), segments=18, bevel=0.014, bevel_segments=1)
    part('ShieldPaint', 'cylinder', 'Shield_L', m['cloth'], location=ref.along(ref.SHIELD_YAW, 0.022, c), rotation=face_rot, scale=(0.138, 0.138, 0.012), segments=18)
    torus('ShieldRim', 'Shield_L', m['trim'], 0.170, 0.019, location=c, rotation=face_rot, segments=18, rings=5)
    part('ShieldBoss', 'sphere', 'Shield_L', m['glow'], location=ref.along(ref.SHIELD_YAW, 0.030, c), scale=(0.052, 0.052, 0.052), segments=10, rings=6)

    _themed_weapon(theme, 'Weapon_R', m, ref.HAND_R, length=0.33, width=0.068, ornate=False)

    body = cc.bind_parts(asset_name, rig)
    from pawn_anim import clips
    all_clips = clips()
    cc.author_clips(rig, all_clips)
    return _export_pack(theme, 'pawn', asset_name, rig, body, all_clips, floor=None, exempt=('Root', 'Weapon_R'))


def build_king(theme: str, asset_name: str):
    ref = _ref_piece('king')
    cc.reset_scene()
    m = theme_materials(theme)
    cz = 0.892
    bones = cc.humanoid_bones(ref.PROPORTIONS)
    cc.add_anchor(bones, 'Weapon_R', 'Hand_R', ref.HAND_R, (ref.HAND_R[0], ref.HAND_R[1] + 0.1, ref.HAND_R[2]))
    cc.add_anchor(bones, 'Cape', 'Chest', ref.CAPE_TOP, (0, -0.16, 0.2))
    cc.add_anchor(bones, 'Crown', 'Head', (0, 0, cz), (0, 0, cz + 0.15))
    rig = cc.build_armature(asset_name, bones)

    chunky_base(m, royal=True)
    chunky_legs(m, x_off=0.082, boot_z=0.115, knee_z=0.20, thigh_z=0.265, armor_greave=True, scale=1.0)

    part('TunicSkirt', 'cone', 'Hips', m['cloth'], location=(0, 0, 0.305), scale=(0.212, 0.192, 0.142), radius_top=0.84, segments=16)
    torus('SkirtTrim', 'Hips', m['trim'], 0.210, 0.015, location=(0, 0, 0.242), squash_y=0.90)
    part('Belt', 'cylinder', 'Hips', m['leather'], location=(0, 0, 0.398), scale=(0.202, 0.186, 0.050), segments=16)
    part('Buckle', 'box', 'Hips', m['trim'], location=(0, 0.188, 0.398), scale=(0.088, 0.040, 0.068), bevel=0.014, bevel_segments=1)
    part('BarrelBelly', 'sphere', 'Spine', m['armor'], location=(0, 0.01, 0.482), scale=(0.210, 0.190, 0.155), segments=16, rings=8)
    part('ChestPlate', 'sphere', 'Chest', m['armor'], location=(0, 0.022, 0.562), scale=(0.202, 0.180, 0.136), segments=16, rings=8)
    part('ChestCrest', 'cylinder', 'Chest', m['trim'], location=(0, 0.202, 0.568), rotation=(-90, 0, 0), scale=(0.072, 0.072, 0.022), segments=14)
    part('ChestGlow', 'sphere', 'Chest', m['glow'], location=(0, 0.216, 0.568), scale=(0.036, 0.022, 0.036), segments=10, rings=6)
    torus('MantleCollar', 'Chest', m['fur'], 0.166, 0.048, location=(0, -0.01, 0.635), squash_y=0.88, segments=16, rings=6)

    part('CapeBack', 'cone', 'Cape', m['cloth'], location=(0, -0.155, 0.395), rotation=(12, 0, 0), scale=(0.202, 0.088, 0.44), radius_top=0.68, segments=14)
    part('CapeHem', 'box', 'Cape', m['trim'], location=(0, -0.205, 0.205), rotation=(12, 0, 0), scale=(0.35, 0.046, 0.050), bevel=0.018, bevel_segments=1)

    for side, s in (('L', -1), ('R', 1)):
        tilt = -s * 20
        part(f'Pauldron_{side}', 'sphere', f'UpperArm_{side}', m['trim'], location=(s * 0.214, 0, 0.602), rotation=(0, tilt, 0), scale=(0.110, 0.112, 0.096), segments=12, rings=6)
        part(f'Sleeve_{side}', 'cylinder', f'UpperArm_{side}', m['cloth'], location=(s * 0.220, 0, 0.515), rotation=(0, s * 14, 0), scale=(0.054, 0.054, 0.112), segments=10)
        part(f'Bracer_{side}', 'cylinder', f'Forearm_{side}', m['armor'], location=(s * 0.232, 0.015, 0.418), rotation=(0, s * 5, 0), scale=(0.050, 0.050, 0.094), segments=10)
        chunky_fist(side, s, (s * 0.235, 0.025, 0.355), m['armor'], m['trim'], scale=1.06)

    _themed_head(theme, m, 0.785, rx=0.154, ry=0.144, rz=0.150, role='king')

    # Oversized signature chunky crown (Crown anchor)
    torus('CrownRim', 'Crown', m['fur'], 0.156, 0.028, location=(0, 0.008, cz), squash_y=0.95, segments=16, rings=5)
    part('CrownBand', 'cylinder', 'Crown', m['trim'], location=(0, 0.008, cz + 0.050), scale=(0.170, 0.162, 0.072), segments=16, bevel=0.015, bevel_segments=1)
    for i, a, (px, py, pz) in _ring_points(6, 0.164, cz + 0.110, squash_y=0.95):
        part(f'CrownProng_{i}', 'box', 'Crown', m['trim'], location=(px, py + 0.008, pz), rotation=(0, 0, -math.degrees(a)), scale=(0.056, 0.034, 0.088), bevel=0.012, bevel_segments=1)
        part(f'CrownOrb_{i}', 'sphere', 'Crown', m['glow'], location=(px, py + 0.008, pz + 0.048), scale=(0.024, 0.024, 0.024), segments=8, rings=5)
    part('CrossV', 'box', 'Crown', m['trim'], location=(0, 0.008, cz + 0.192), scale=(0.040, 0.036, 0.132), bevel=0.012, bevel_segments=1)
    part('CrossH', 'box', 'Crown', m['trim'], location=(0, 0.008, cz + 0.210), scale=(0.110, 0.036, 0.038), bevel=0.012, bevel_segments=1)

    _themed_weapon(theme, 'Weapon_R', m, ref.HAND_R, length=0.39, width=0.078, ornate=True)

    body = cc.bind_parts(asset_name, rig)
    from king_anim import clips
    all_clips = clips()
    cc.author_clips(rig, all_clips)
    return _export_pack(theme, 'king', asset_name, rig, body, all_clips, floor=ref.PROPORTIONS.base_top - 0.001, exempt=('Root', 'Weapon_R'))


def build_queen(theme: str, asset_name: str):
    ref = _ref_piece('queen')
    cc.reset_scene()
    m = theme_materials(theme)
    cz = 0.915
    bones = cc.humanoid_bones(ref.PROPORTIONS)
    cc.add_anchor(bones, 'Weapon_R', 'Hand_R', ref.HAND_R, (ref.HAND_R[0], ref.HAND_R[1] + 0.1, ref.HAND_R[2]))
    cc.add_anchor(bones, 'Cape', 'Chest', ref.CAPE_TOP, (0, -0.15, 0.16))
    cc.add_anchor(bones, 'Crown', 'Head', (0, 0, cz), (0, 0, cz + 0.15))
    rig = cc.build_armature(asset_name, bones)

    chunky_base(m, royal=True)
    chunky_legs(m, x_off=0.068, boot_z=0.116, knee_z=0.21, thigh_z=0.278, armor_greave=True, scale=0.88)

    part('DressSkirt', 'cone', 'Hips', m['cloth'], location=(0, 0, 0.315), scale=(0.202, 0.184, 0.192), radius_top=0.66, segments=16)
    torus('DressHem', 'Hips', m['trim'], 0.200, 0.015, location=(0, 0, 0.222), squash_y=0.92)
    part('WaistBelt', 'cylinder', 'Hips', m['trim'], location=(0, 0, 0.425), scale=(0.142, 0.132, 0.044), segments=16)
    part('Bodice', 'sphere', 'Spine', m['armor'], location=(0, 0.008, 0.505), scale=(0.156, 0.142, 0.134), segments=14, rings=8)
    part('ChestPlate', 'sphere', 'Chest', m['cloth'], location=(0, 0.018, 0.578), scale=(0.160, 0.144, 0.116), segments=14, rings=8)
    part('ChestGem', 'sphere', 'Chest', m['glow'], location=(0, 0.168, 0.592), scale=(0.036, 0.022, 0.036), segments=10, rings=6)
    part('FanCollar', 'cylinder', 'Chest', m['trim'], location=(0, -0.075, 0.725), rotation=(68, 0, 0), scale=(0.202, 0.146, 0.026), segments=16)
    part('CapeBack', 'cone', 'Cape', m['cloth'], location=(0, -0.148, 0.425), rotation=(13, 0, 0), scale=(0.184, 0.076, 0.42), radius_top=0.62, segments=14)

    for side, s in (('L', -1), ('R', 1)):
        part(f'PuffShoulder_{side}', 'sphere', f'UpperArm_{side}', m['cloth'], location=(s * 0.184, 0, 0.618), scale=(0.086, 0.086, 0.080), segments=12, rings=6)
        part(f'Sleeve_{side}', 'cylinder', f'UpperArm_{side}', m['armor'], location=(s * 0.196, 0, 0.518), rotation=(0, s * 14, 0), scale=(0.044, 0.044, 0.112), segments=10)
        part(f'Forearm_{side}', 'cylinder', f'Forearm_{side}', m['armor'], location=(s * 0.212, 0.015, 0.422), rotation=(0, s * 5, 0), scale=(0.042, 0.042, 0.095), segments=10)
        chunky_fist(side, s, (s * 0.215, 0.025, 0.358), m['armor'], m['trim'], scale=0.94)

    _themed_head(theme, m, 0.802, rx=0.146, ry=0.138, rz=0.144, role='queen')

    # Tall glossy chunky queen coronet (Crown anchor)
    part('CrownBase', 'cylinder', 'Crown', m['trim'], location=(0, 0.006, cz + 0.034), scale=(0.144, 0.138, 0.058), segments=16, bevel=0.014, bevel_segments=1)
    for i, _, (px, py, _) in _ring_points(5, 0.134, cz + 0.104, squash_y=0.95):
        h = 0.125 if i == 0 else 0.090
        part(f'Spire_{i}', 'cone', 'Crown', m['trim'], location=(px, py + 0.006, cz + 0.060 + h * 0.45), scale=(0.034, 0.026, h), radius_top=0.35, segments=8)
        part(f'Orb_{i}', 'sphere', 'Crown', m['glow'] if i == 0 else m['pearl'], location=(px, py + 0.006, cz + 0.066 + h), scale=(0.028 if i == 0 else 0.022,) * 3, segments=8, rings=5)

    _themed_weapon(theme, 'Weapon_R', m, ref.HAND_R, length=0.39, width=0.062, ornate=True)

    body = cc.bind_parts(asset_name, rig)
    from queen_anim import clips
    all_clips = clips()
    cc.author_clips(rig, all_clips)
    return _export_pack(theme, 'queen', asset_name, rig, body, all_clips, floor=ref.PROPORTIONS.base_top - 0.001, exempt=('Root', 'Weapon_R'))


def build_bishop(theme: str, asset_name: str):
    ref = _ref_piece('bishop')
    cc.reset_scene()
    m = theme_materials(theme)
    orb = (ref.HAND_R[0], ref.HAND_R[1], 0.985)
    mitre_z = 0.885
    bones = cc.humanoid_bones(ref.PROPORTIONS)
    cc.add_anchor(bones, 'Staff_R', 'Hand_R', ref.HAND_R, (ref.HAND_R[0], ref.HAND_R[1], ref.HAND_R[2] + 0.1))
    cc.add_anchor(bones, 'Orb', 'Staff_R', orb, (orb[0], orb[1], orb[2] + 0.05))
    rig = cc.build_armature(asset_name, bones)

    chunky_base(m, royal=False)
    chunky_legs(m, x_off=0.062, boot_z=0.118, knee_z=0.205, thigh_z=0.275, armor_greave=True, scale=0.82)

    part('RobeLower', 'cone', 'Hips', m['linen'], location=(0, 0, 0.295), scale=(0.192, 0.178, 0.248), radius_top=0.72, segments=16)
    torus('RobeHem', 'Hips', m['trim'], 0.190, 0.015, location=(0, 0, 0.175), squash_y=0.92)
    part('Sash', 'cylinder', 'Hips', m['cloth'], location=(0, 0, 0.422), scale=(0.162, 0.150, 0.054), segments=16)
    part('Stole', 'box', 'Hips', m['cloth'], location=(0, 0.164, 0.298), rotation=(-12, 0, 0), scale=(0.084, 0.024, 0.195), bevel=0.008, bevel_segments=1)
    for i, rz in enumerate((0.245, 0.305, 0.365)):
        part(f'Rune_{i}', 'sphere', 'Hips', m['glow'], location=(0, 0.180 - i * 0.012, rz), scale=(0.022, 0.012, 0.022), segments=8, rings=5)
    part('TorsoRobe', 'sphere', 'Spine', m['linen'], location=(0, 0, 0.505), scale=(0.172, 0.158, 0.142), segments=14, rings=8)
    part('Capelet', 'cone', 'Chest', m['cloth'], location=(0, 0, 0.602), scale=(0.202, 0.186, 0.122), radius_top=0.58, segments=16)
    part('BroochGem', 'sphere', 'Chest', m['glow'], location=(0, 0.186, 0.618), scale=(0.032, 0.020, 0.032), segments=10, rings=6)

    for side, s in (('L', -1), ('R', 1)):
        part(f'ShoulderPuff_{side}', 'sphere', f'UpperArm_{side}', m['cloth'], location=(s * 0.182, 0, 0.612), scale=(0.086, 0.086, 0.080), segments=12, rings=6)
        part(f'Sleeve_{side}', 'cone', f'UpperArm_{side}', m['linen'], location=(s * 0.195, 0, 0.515), rotation=(0, s * 14, 0), scale=(0.064, 0.064, 0.122), radius_top=0.72, segments=10)
        part(f'ForearmBell_{side}', 'cone', f'Forearm_{side}', m['cloth'], location=(s * 0.208, 0.015, 0.422), rotation=(0, s * 6, 0), scale=(0.068, 0.068, 0.102), radius_top=0.68, segments=10)
        chunky_fist(side, s, (s * 0.21, 0.025, 0.36), m['armor'], m['trim'], scale=0.96)

    _themed_head(theme, m, 0.785, rx=0.146, ry=0.138, rz=0.142, role='bishop')

    # Bold chunky cleft bishop mitre (boolean exact cut with material on cutter)
    torus('MitreBand', 'Head', m['trim'], 0.148, 0.020, location=(0, 0.008, mitre_z), squash_y=0.95, segments=16, rings=5)
    mitre = part('MitreBody', 'sphere', 'Head', m['cloth'], location=(0, 0.008, mitre_z + 0.110), scale=(0.152, 0.144, 0.172), segments=16, rings=8)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.045, 0.035, mitre_z + 0.155), rotation=Euler((0, math.radians(-38), 0), 'XYZ'))
    cutter = bpy.context.active_object
    cutter.scale = (0.5, 0.5, 0.048)
    bpy.ops.object.transform_apply(scale=True)
    cutter.data.materials.append(m['cloth'])
    mod = mitre.modifiers.new('Cleft', 'BOOLEAN')
    mod.operation = 'DIFFERENCE'
    mod.solver = 'EXACT'
    mod.object = cutter
    bpy.context.view_layer.objects.active = mitre
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cutter, do_unlink=True)
    part('MitreCore', 'sphere', 'Head', m['trim'], location=(0, 0.008, mitre_z + 0.095), scale=(0.114, 0.108, 0.124), segments=12, rings=6)
    part('MitreFinial', 'sphere', 'Head', m['glow'], location=(-0.018, 0.008, mitre_z + 0.278), scale=(0.038, 0.038, 0.038), segments=10, rings=6)

    # Chunky wizard/tech/crystal staff (Staff_R) + floating glowing Orb
    sx, sy = ref.HAND_R[0], ref.HAND_R[1]
    part('StaffShaft', 'cylinder', 'Staff_R', m['wood'] if theme != 'chunky-orbital' else m['armor'], location=(sx, sy, (ref.STAFF_FOOT + ref.STAFF_TOP) / 2), scale=(0.028, 0.028, ref.STAFF_TOP - ref.STAFF_FOOT), segments=12)
    part('StaffCollar', 'cylinder', 'Staff_R', m['trim'], location=(sx, sy, ref.STAFF_TOP - 0.02), scale=(0.048, 0.048, 0.056), segments=12)
    for side, s in (('L', -1), ('R', 1)):
        part(f'Crescent_{side}', 'sphere', 'Staff_R', m['trim'], location=(sx + s * 0.068, sy, ref.STAFF_TOP + 0.055), rotation=(0, -s * 24, 0), scale=(0.030, 0.032, 0.072), segments=10, rings=6)
    part('OrbCore', 'sphere', 'Orb', m['glow'], location=orb, scale=(0.054, 0.054, 0.054), segments=14, rings=8)
    torus('OrbHalo', 'Orb', m['trim'], 0.068, 0.010, location=orb, rotation=(65, 22, 0), segments=14, rings=4)

    body = cc.bind_parts(asset_name, rig)
    from bishop_anim import clips
    all_clips = clips()
    cc.author_clips(rig, all_clips)
    return _export_pack(theme, 'bishop', asset_name, rig, body, all_clips, floor=ref.PROPORTIONS.base_top - 0.001, exempt=('Root', 'Staff_R', 'Orb'))


def build_knight(theme: str, asset_name: str):
    ref = _ref_piece('knight')
    cc.reset_scene()
    m = theme_materials(theme)
    rig = cc.build_armature(asset_name, ref.knight_bones())

    chunky_base(m, royal=False)

    # Chunky cartoon steed (hover-horse / skeletal steed / marble warhorse)
    part('HorseBarrel', 'sphere', 'Horse', m['coat'], location=(0, -0.01, 0.39), scale=(0.150, 0.252, 0.136), segments=14, rings=8)
    part('Caparison', 'box', 'Horse', m['cloth'], location=(0, -0.015, 0.345), scale=(0.312, 0.450, 0.192), bevel=0.058, bevel_segments=1)
    part('CaparisonTrim', 'box', 'Horse', m['trim'], location=(0, -0.015, 0.258), scale=(0.318, 0.456, 0.030), bevel=0.012, bevel_segments=1)
    part('ChestGem', 'sphere', 'Horse', m['glow'], location=(0, 0.222, 0.388), scale=(0.048, 0.026, 0.048), segments=10, rings=6)

    for k, (top, joint, hoof) in ref.LEGS.items():
        mid_u = tuple((a + b) / 2 for a, b in zip(top, joint))
        mid_l = tuple((a + b) / 2 for a, b in zip(joint, hoof))
        part(f'UpperLeg_{k}', 'sphere', f'Leg_{k}', m['coat'], location=mid_u, scale=(0.042, 0.046, 0.070), segments=10, rings=5)
        part(f'Knee_{k}', 'sphere', f'Shin_{k}', m['trim'], location=joint, scale=(0.025, 0.025, 0.025), segments=8, rings=5)
        part(f'LowerLeg_{k}', 'cylinder', f'Shin_{k}', m['coat'], location=mid_l, scale=(0.024, 0.024, 0.072), segments=8)
        part(f'Hoof_{k}', 'cylinder', f'Hoof_{k}', m['leather'], location=(hoof[0], hoof[1] + 0.004, hoof[2] - 0.006), scale=(0.034, 0.038, 0.024), segments=10)

    tail_mat = m['glow'] if theme == 'chunky-infernal' else m['trim'] if theme == 'chunky-orbital' else m['hair']
    part('TailBody', 'sphere', 'Tail', tail_mat, location=(0, -0.320, 0.335), scale=(0.062, 0.066, 0.115), segments=10, rings=6)
    part('HorseNeckMesh', 'sphere', 'HorseNeck', m['coat'], location=(0, 0.225, 0.535), rotation=(-28, 0, 0), scale=(0.102, 0.110, 0.152), segments=12, rings=6)
    for i in range(4):
        t = i / 3
        part(f'Mane_{i}', 'sphere', 'HorseNeck', tail_mat, location=(0, 0.145 + t * 0.088, 0.485 + t * 0.175), scale=(0.050, 0.060, 0.052), segments=8, rings=5)

    part('HorseSkull', 'sphere', 'HorseHead', m['coat'], location=(0, 0.305, 0.635), scale=(0.104, 0.116, 0.104), segments=14, rings=8)
    part('HorseMuzzle', 'box', 'HorseHead', m['armor'] if theme != 'chunky-orbital' else m['cloth'], location=(0, 0.415, 0.562), rotation=(32, 0, 0), scale=(0.128, 0.132, 0.104), bevel=0.040, bevel_segments=1)
    part('Chanfron', 'box', 'HorseHead', m['trim'], location=(0, 0.375, 0.648), rotation=(34, 0, 0), scale=(0.082, 0.140, 0.040), bevel=0.014, bevel_segments=1)
    for side, s in (('L', -1), ('R', 1)):
        part(f'HorseEar_{side}', 'cone', 'HorseHead', m['coat'], location=(s * 0.064, 0.285, 0.755), rotation=(-10, s * 16, 0), scale=(0.034, 0.034, 0.092), radius_top=0.35, segments=8)
        part(f'HorseEye_{side}', 'sphere', 'HorseHead', m['glow'], location=(s * 0.088, 0.345, 0.645), scale=(0.024, 0.026, 0.028), segments=8, rings=5)

    # Chunky themed rider
    sy = -0.03
    part('RiderTorso', 'sphere', 'Spine', m['cloth'], location=(0, sy, 0.595), scale=(0.136, 0.126, 0.110), segments=12, rings=6)
    part('RiderChest', 'sphere', 'Chest', m['armor'], location=(0, sy + 0.012, 0.675), scale=(0.142, 0.130, 0.104), segments=12, rings=6)
    for side, s in (('L', -1), ('R', 1)):
        part(f'RiderPauldron_{side}', 'sphere', f'UpperArm_{side}', m['trim'], location=(s * 0.145, sy, 0.708), scale=(0.074, 0.076, 0.068), segments=10, rings=6)
        part(f'RiderArm_{side}', 'cylinder', f'UpperArm_{side}', m['cloth'], location=(s * 0.152, sy, 0.642), rotation=(0, s * 12, 0), scale=(0.040, 0.040, 0.092), segments=8)
        part(f'RiderForearm_{side}', 'cylinder', f'Forearm_{side}', m['armor'], location=(s * 0.162, 0.0, 0.558), scale=(0.038, 0.038, 0.084), segments=8)
        chunky_fist(side, s, (s * 0.165, 0.0, 0.49), m['armor'], m['trim'], scale=0.84)

    _themed_head(theme, m, 0.858, rx=0.132, ry=0.126, rz=0.130, role='knight')
    part('RiderPlume', 'sphere', 'Head', m['glow'] if theme == 'chunky-infernal' else m['cloth'], location=(0, sy - 0.035, 1.022), scale=(0.056, 0.112, 0.068), segments=10, rings=6)

    # Chunky shield (Shield_L) & lance (Lance_R)
    sc = (-0.21, 0.02, 0.56)
    part('ShieldBody', 'box', 'Shield_L', m['cloth'], location=sc, rotation=(0, 0, 12), scale=(0.040, 0.180, 0.220), bevel=0.016, bevel_segments=1)
    part('ShieldBoss', 'sphere', 'Shield_L', m['glow'], location=(sc[0] - 0.024, sc[1], sc[2]), scale=(0.034, 0.040, 0.040), segments=10, rings=6)

    lx, ly, lz = ref.HAND_R
    part('LanceButt', 'cylinder', 'Lance_R', m['dark'], location=(lx, ly, lz - 0.08), scale=(0.024, 0.024, 0.18), segments=10)
    part('LanceGuard', 'cone', 'Lance_R', m['trim'], location=(lx, ly, lz + 0.09), scale=(0.072, 0.072, 0.12), radius_top=0.38, segments=12)
    part('LanceShaft', 'cone', 'Lance_R', m['glow'] if theme == 'chunky-orbital' else m['armor'], location=(lx, ly, lz + 0.36), scale=(0.042, 0.042, 0.48), radius_top=0.18, segments=12)
    part('Pennant', 'box', 'Lance_R', m['cloth'], location=(lx, ly - 0.09, lz + 0.44), scale=(0.018, 0.160, 0.088), bevel=0.008, bevel_segments=1)

    body = cc.bind_parts(asset_name, rig)
    from knight_anim import clips
    all_clips = clips()
    cc.author_clips(rig, all_clips)
    return _export_pack(theme, 'knight', asset_name, rig, body, all_clips, floor=ref.BASE_TOP - 0.001, exempt=('Root', 'Lance_R', 'Shield_L'))


def build_rook(theme: str, asset_name: str):
    ref = _ref_piece('rook')
    cc.reset_scene()
    m = theme_materials(theme)
    bones = cc.humanoid_bones(ref.PROPORTIONS)
    for side, s in (('L', -1), ('R', 1)):
        head = (s * ref.TURRET[0], ref.TURRET[1], ref.TURRET[2])
        cc.add_anchor(bones, f'Turret_{side}', f'UpperArm_{side}', head, (head[0], head[1], head[2] + 0.1))
    rig = cc.build_armature(asset_name, bones)

    chunky_base(m, royal=False)
    for side, s in (('L', -1), ('R', 1)):
        x = s * 0.115
        part(f'Foot_{side}', 'box', f'Foot_{side}', m['stone'], location=(x, 0.026, 0.124), scale=(0.128, 0.168, 0.084), bevel=0.030, bevel_segments=1)
        part(f'Shin_{side}', 'cylinder', f'Shin_{side}', m['stone'], location=(x, 0.0, 0.195), scale=(0.070, 0.072, 0.092), segments=12)
        part(f'Thigh_{side}', 'sphere', f'Thigh_{side}', m['stone'], location=(x * 0.94, 0.0, 0.258), scale=(0.080, 0.080, 0.070), segments=10, rings=6)

    # Barrel tower / bunker / magma fortress torso
    part('WaistBlock', 'cylinder', 'Hips', m['stone'], location=(0, 0, 0.335), scale=(0.226, 0.210, 0.112), segments=18, bevel=0.024, bevel_segments=1)
    torus('WaistTrim', 'Hips', m['trim'], 0.226, 0.020, location=(0, 0, 0.378), squash_y=0.93, segments=18, rings=5)
    part('Banner', 'box', 'Hips', m['cloth'], location=(0, 0.205, 0.295), scale=(0.142, 0.028, 0.142), bevel=0.011, bevel_segments=1)
    part('TowerBody', 'cylinder', 'Chest', m['stone'], location=(0, 0, 0.535), scale=(0.240, 0.222, 0.272), segments=18, bevel=0.028, bevel_segments=1)
    torus('TowerBand', 'Chest', m['trim'], 0.242, 0.020, location=(0, 0, 0.635), squash_y=0.93, segments=18, rings=5)
    part('ChestFrame', 'box', 'Chest', m['trim'], location=(0, 0.218, 0.515), scale=(0.142, 0.046, 0.142), bevel=0.018, bevel_segments=1)
    part('ChestCore', 'sphere', 'Chest', m['glow'], location=(0, 0.238, 0.515), scale=(0.058, 0.036, 0.058), segments=12, rings=6)

    # Crown parapet + themed merlons
    top_z = 0.68
    part('ParapetRing', 'cylinder', 'Chest', m['armor'], location=(0, 0, top_z - 0.025), scale=(0.264, 0.244, 0.068), segments=18, bevel=0.020, bevel_segments=1)
    for i in range(8):
        a = 2 * math.pi * i / 8
        if abs(math.degrees(math.atan2(math.sin(a), math.cos(a)))) < 34.0:
            continue
        mx, my = math.sin(a) * 0.215, math.cos(a) * 0.215
        part(f'Merlon_{i}', 'box', 'Chest', m['stone'], location=(mx, my, top_z + 0.044), rotation=(0, 0, -math.degrees(a)), scale=(0.092, 0.078, 0.088), bevel=0.014, bevel_segments=1)

    # Expressive chunky golem/bot head inside crown
    part('GolemHead', 'box', 'Head', m['armor'], location=(0, 0.055, 0.725), scale=(0.192, 0.182, 0.142), bevel=0.046, bevel_segments=1)
    part('GolemBrow', 'box', 'Head', m['trim'], location=(0, 0.155, 0.768), scale=(0.182, 0.058, 0.044), bevel=0.018, bevel_segments=1)
    for side, s in (('L', -1), ('R', 1)):
        part(f'EyeSocket_{side}', 'box', 'Head', m['dark'], location=(s * 0.055, 0.146, 0.728), scale=(0.056, 0.024, 0.044), bevel=0.009, bevel_segments=1)
        part(f'GolemEye_{side}', 'sphere', 'Head', m['glow'], location=(s * 0.055, 0.158, 0.728), scale=(0.024, 0.018, 0.026), segments=8, rings=5)

    # Compact detachable shoulder turrets/pods + HUGE beveled fists (clearance-safe)
    for side, s in (('L', -1), ('R', 1)):
        tx, ty, tz = s * ref.TURRET[0], ref.TURRET[1], ref.TURRET[2]
        t_bone = f'Turret_{side}'
        part(f'TurretBody_{side}', 'cylinder', t_bone, m['stone'], location=(tx, ty, tz), scale=(0.076, 0.076, 0.082), segments=12, bevel=0.012, bevel_segments=1)
        part(f'TurretCap_{side}', 'sphere', t_bone, m['glow'], location=(tx, ty, tz + 0.052), scale=(0.044, 0.044, 0.036), segments=10, rings=6)
        part(f'UpperArm_{side}', 'sphere', f'UpperArm_{side}', m['stone'], location=(s * 0.255, 0.0, 0.565), scale=(0.084, 0.084, 0.100), segments=10, rings=6)
        part(f'Forearm_{side}', 'cylinder', f'Forearm_{side}', m['stone'], location=(s * 0.278, 0.015, 0.435), rotation=(0, s * 6, 0), scale=(0.086, 0.086, 0.138), segments=12, bevel=0.020, bevel_segments=1)
        torus(f'Cuff_{side}', f'Forearm_{side}', m['trim'], 0.088, 0.016, location=(s * 0.282, 0.018, 0.375), segments=12, rings=4)
        part(f'Fist_{side}', 'box', f'Hand_{side}', m['armor'], location=(s * 0.288, 0.022, 0.336), scale=(0.140, 0.130, 0.110), bevel=0.034, bevel_segments=1)
        part(f'Knuckle_{side}', 'box', f'Hand_{side}', m['glow'] if theme == 'chunky-infernal' else m['trim'], location=(s * 0.288, 0.084, 0.336), scale=(0.112, 0.028, 0.038), bevel=0.010, bevel_segments=1)

    body = cc.bind_parts(asset_name, rig)
    from rook_anim import clips
    all_clips = clips()
    cc.author_clips(rig, all_clips)
    return _export_pack(theme, 'rook', asset_name, rig, body, all_clips, floor=ref.PROPORTIONS.base_top - 0.001, exempt=('Root',))
