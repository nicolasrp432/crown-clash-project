"""Shared chunky_toy_3d_game_art (ADR-0010) sculpting helpers for Crown & Clash pieces.

Every helper produces softly beveled, rounded, oversized cartoon toy forms with zero sharp
90-degree corners, respecting rigid-bone weighting, <= 8,000 tri budget and strict z >= 0.08 clearance.
"""
from __future__ import annotations

import cc_rig as cc
from cc_rig import part


def chunky_materials(*, hair_rgb=(0.45, 0.24, 0.12), extra=None) -> dict:
    """Default Ivory-faction chunky toy materials (runtime overrides by name for both teams)."""
    m = dict(
        armor=cc.material('CC_Armor', (0.96, 0.92, 0.84), metallic=0.14, roughness=0.26),
        trim=cc.material('CC_Trim', (0.91, 0.66, 0.18), metallic=0.84, roughness=0.20),
        cloth=cc.material('CC_Cloth', (0.85, 0.32, 0.31), roughness=0.72),
        leather=cc.material('CC_Leather', (0.54, 0.35, 0.24), roughness=0.44),
        skin=cc.material('CC_Skin', (0.91, 0.65, 0.54), roughness=0.56),
        blush=cc.material('CC_Blush', (0.90, 0.48, 0.42), roughness=0.52),
        wood=cc.material('CC_Wood', (0.60, 0.38, 0.24), roughness=0.46),
        base=cc.material('CC_Base', (0.95, 0.77, 0.55), roughness=0.28),
        dark=cc.material('CC_Dark', (0.04, 0.04, 0.06), roughness=0.12),
        steel=cc.material('CC_Steel', (0.82, 0.86, 0.92), metallic=0.92, roughness=0.18),
        pearl=cc.material('CC_Pearl', (1.0, 1.0, 1.0), metallic=0.0, roughness=0.12),
        hair=cc.material('CC_Hair', hair_rgb, roughness=0.54),
    )
    if extra:
        m.update(extra)
    return m


def torus(name, bone, mat, radius, tube, *, location, rotation=(0, 0, 0), squash_y=1.0, segments=16, rings=5, bm_edit=None):
    return part(
        name, 'torus', bone, mat,
        location=location, rotation=rotation,
        scale=(radius, radius * squash_y, radius),
        radius_top=tube / radius, segments=segments, rings=rings, bm_edit=bm_edit,
    )


def chunky_base(m: dict, *, royal: bool = False):
    """Softly beveled glossy toy pedestal base (exact radius 0.34, top at z=0.08)."""
    part('Base', 'cylinder', 'Root', m['base'], location=(0, 0, 0.036), scale=(0.34, 0.34, 0.072), segments=22, bevel=0.015, bevel_segments=1)
    torus('BaseBand', 'Root', m['cloth'], 0.336, 0.017, location=(0, 0, 0.042), segments=22, rings=5)
    part('BaseTop', 'cylinder', 'Root', m['base'], location=(0, 0, 0.073), scale=(0.305, 0.305, 0.014), segments=22)
    if royal:
        torus('BaseGoldRim', 'Root', m['trim'], 0.312, 0.013, location=(0, 0, 0.068), segments=22, rings=5)


def chunky_legs(m: dict, *, x_off=0.088, boot_z=0.116, knee_z=0.205, thigh_z=0.268, armor_greave=True, scale=1.0):
    """Short stubby rounded legs & chunky puffy beveled boots (strictly clears z >= 0.08 even when kneeling)."""
    bz = max(boot_z, 0.114)
    bh = 0.062 * scale
    for side, s in (('L', -1), ('R', 1)):
        x = s * x_off
        part(f'Boot_{side}', 'box', f'Foot_{side}', m['leather'],
             location=(x, 0.024, bz), scale=(0.090 * scale, 0.138 * scale, bh),
             bevel=0.024 * scale, bevel_segments=1)
        part(f'BootToe_{side}', 'sphere', f'Foot_{side}', m['armor'] if armor_greave else m['leather'],
             location=(x, 0.074 * scale, bz + 0.002), scale=(0.044 * scale, 0.036 * scale, 0.026 * scale),
             segments=10, rings=6)
        part(f'BootCuff_{side}', 'cylinder', f'Shin_{side}', m['trim'],
             location=(x, 0.0, bz + 0.042), scale=(0.046 * scale, 0.046 * scale, 0.026 * scale),
             segments=10)
        part(f'Shin_{side}', 'cylinder', f'Shin_{side}', m['armor'] if armor_greave else m['cloth'],
             location=(x, 0.0, (bz + knee_z) * 0.5 + 0.01), scale=(0.044 * scale, 0.044 * scale, 0.072 * scale),
             segments=10)
        part(f'Knee_{side}', 'sphere', f'Shin_{side}', m['trim'] if armor_greave else m['cloth'],
             location=(x, 0.020 * scale, knee_z), scale=(0.028 * scale, 0.024 * scale, 0.024 * scale),
             segments=8, rings=5)
        part(f'Thigh_{side}', 'sphere', f'Thigh_{side}', m['cloth'],
             location=(x * 0.94, 0.0, thigh_z), scale=(0.058 * scale, 0.058 * scale, 0.070 * scale),
             segments=10, rings=6)


def chunky_fist(side: str, s: int, pos: tuple[float, float, float], mat, cuff_mat, *, scale=1.0):
    """Huge rounded cartoon hand/fist with sculpted knuckle dome & chunky thumb."""
    x, y, z = pos
    r = 0.062 * scale
    part(f'Fist_{side}', 'sphere', f'Hand_{side}', mat,
         location=(x, y, z), scale=(r * 0.98, r * 1.06, r * 0.96), segments=10, rings=7)
    part(f'Thumb_{side}', 'sphere', f'Hand_{side}', mat,
         location=(x - s * 0.036 * scale, y + 0.034 * scale, z + 0.012 * scale),
         scale=(0.028 * scale, 0.034 * scale, 0.028 * scale), segments=8, rings=5)
    torus(f'WristCuff_{side}', f'Forearm_{side}', cuff_mat, 0.050 * scale, 0.014 * scale,
          location=(x * 0.96, y * 0.8, z + 0.046 * scale), segments=10, rings=4)


def chunky_face(
    m: dict,
    head_z: float,
    *,
    rx: float = 0.148,
    ry: float = 0.140,
    rz: float = 0.146,
    nose_scale: float = 1.0,
    brow_angle: float = 14.0,
    brow_mat_key: str = 'hair',
    mustache: str = 'none',
    beard: str = 'none',
    smile: bool = False,
    cheek_blush: bool = True,
):
    """Oversized chunky toy cartoon head (~1/3 body height) with big rosy nose, glossy eyes,
    thick sculpted eyebrows and carved chunky wood-grain beard/mustache slabs."""
    part('Head', 'sphere', 'Head', m['skin'], location=(0, 0.012, head_z), scale=(rx, ry, rz), segments=16, rings=10)
    part('JawPuff', 'sphere', 'Head', m['skin'], location=(0, 0.030, head_z - rz * 0.22),
         scale=(rx * 0.88, ry * 0.84, rz * 0.68), segments=12, rings=7)

    for side, s in (('L', -1), ('R', 1)):
        part(f'Ear_{side}', 'sphere', 'Head', m['skin'],
             location=(s * (rx * 0.96), 0.005, head_z - 0.005),
             scale=(0.034, 0.036, 0.044), segments=8, rings=6)

    ns = nose_scale
    part('Nose', 'sphere', 'Head', m['blush'],
         location=(0, 0.012 + ry * 0.98, head_z - 0.012),
         scale=(0.040 * ns, 0.046 * ns, 0.036 * ns), segments=10, rings=7)

    eye_y = 0.012 + ry * 0.88
    eye_z = head_z + 0.022
    for side, s in (('L', -1), ('R', 1)):
        if cheek_blush:
            part(f'Cheek_{side}', 'sphere', 'Head', m['blush'],
                 location=(s * (rx * 0.56), 0.012 + ry * 0.78, head_z - 0.028),
                 scale=(0.038, 0.024, 0.026), segments=8, rings=5)
        part(f'Eye_{side}', 'sphere', 'Head', m['dark'],
             location=(s * (rx * 0.36), eye_y, eye_z),
             scale=(0.024, 0.020, 0.030), segments=10, rings=6)
        part(f'EyeGlint_{side}', 'sphere', 'Head', m['pearl'],
             location=(s * (rx * 0.36) + 0.009, eye_y + 0.016, eye_z + 0.012),
             scale=(0.009, 0.007, 0.010), segments=6, rings=4)
        part(f'Brow_{side}', 'box', 'Head', m[brow_mat_key],
             location=(s * (rx * 0.38), eye_y + 0.014, eye_z + 0.046),
             rotation=(0, -s * brow_angle, -s * 8),
             scale=(0.068, 0.028, 0.026), bevel=0.010, bevel_segments=1)

    if mustache == 'big':
        for side, s in (('L', -1), ('R', 1)):
            part(f'Mustache_{side}', 'box', 'Head', m['hair'],
                 location=(s * 0.054, eye_y + 0.024, head_z - 0.046),
                 rotation=(10, s * 18, -s * 14),
                 scale=(0.095, 0.044, 0.040), bevel=0.014, bevel_segments=1)
    elif mustache == 'royal':
        for side, s in (('L', -1), ('R', 1)):
            part(f'Mustache_{side}', 'box', 'Head', m['hair'],
                 location=(s * 0.062, eye_y + 0.028, head_z - 0.044),
                 rotation=(12, s * 22, -s * 16),
                 scale=(0.118, 0.048, 0.044), bevel=0.015, bevel_segments=1)
            part(f'MustacheCurl_{side}', 'sphere', 'Head', m['hair'],
                 location=(s * 0.118, eye_y + 0.012, head_z - 0.056),
                 scale=(0.028, 0.028, 0.028), segments=8, rings=5)

    if beard == 'royal':
        part('BeardCore', 'box', 'Head', m['hair'],
             location=(0, eye_y - 0.008, head_z - 0.105),
             rotation=(-12, 0, 0),
             scale=(0.155, 0.095, 0.118), bevel=0.032, bevel_segments=1)
        for side, s in (('L', -1), ('R', 1)):
            part(f'BeardSlab_{side}', 'box', 'Head', m['hair'],
                 location=(s * 0.072, eye_y - 0.028, head_z - 0.078),
                 rotation=(-6, s * 14, -s * 18),
                 scale=(0.074, 0.068, 0.095), bevel=0.020, bevel_segments=1)
    elif beard == 'wizard':
        part('BeardUpper', 'box', 'Head', m['hair'],
             location=(0, eye_y - 0.005, head_z - 0.098),
             rotation=(-10, 0, 0),
             scale=(0.140, 0.088, 0.105), bevel=0.028, bevel_segments=1)
        part('BeardMid', 'box', 'Head', m['hair'],
             location=(0, eye_y + 0.004, head_z - 0.175),
             rotation=(-6, 0, 0),
             scale=(0.104, 0.070, 0.110), bevel=0.024, bevel_segments=1)
        part('BeardTip', 'sphere', 'Head', m['hair'],
             location=(0, eye_y + 0.008, head_z - 0.238),
             scale=(0.042, 0.034, 0.052), segments=8, rings=5)
    elif smile:
        part('Smile', 'box', 'Head', m['blush'],
             location=(0, eye_y + 0.006, head_z - 0.056),
             scale=(0.048, 0.016, 0.014), bevel=0.005, bevel_segments=1)


def chunky_sword(bone: str, m: dict, grip: tuple[float, float, float], *, length=0.32, width=0.064, ornate=False):
    """Oversized chunky cartoon broadsword pointing along +Y (exact Weapon_R bind-pose contract)."""
    gx, gy, gz = grip

    def taper_tip(bm):
        for v in bm.verts:
            if v.co.y > 0.36:
                v.co.z *= 0.24
                v.co.x *= 0.65

    part('Grip', 'cylinder', bone, m['leather'], location=(gx, gy + 0.01, gz), rotation=(-90, 0, 0),
         scale=(0.022, 0.022, 0.095), segments=10)
    part('Pommel', 'sphere', bone, m['trim'], location=(gx, gy - 0.044, gz),
         scale=(0.036, 0.036, 0.036), segments=10, rings=6)
    part('Guard', 'box', bone, m['trim'], location=(gx, gy + 0.062, gz),
         scale=(0.036, 0.036, 0.168 if ornate else 0.142), bevel=0.012, bevel_segments=1)
    if ornate and 'gem' in m:
        part('GuardGem', 'sphere', bone, m['gem'], location=(gx + 0.018, gy + 0.062, gz),
             scale=(0.018, 0.022, 0.022), segments=8, rings=5)
    part('Blade', 'box', bone, m['steel'],
         location=(gx, gy + 0.072 + length * 0.5, gz),
         scale=(0.020, length, width), bevel=0.007, bevel_segments=1, bm_edit=taper_tip)
