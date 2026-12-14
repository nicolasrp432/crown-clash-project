"""El Jinete — animation set (Idle, Move, Attack, Hit, Defeat, Victory).

Own skeleton (knight.py). Rotations are Euler degrees about ARMATURE axes, applied in the parent's
posed frame (as for the humanoids):
  * Horse (points forward): +X pitches the nose up (rears), +Z turns the head left. Offsets move the
    whole horse in place (never root motion).
  * HorseNeck / HorseHead / Tail and the legs: +X swings forward (for the neck: back/up; the head
    raises its nose).
  * Rider: Hips, Spine, Chest, Neck, Head, arms as the humanoids (up-bones +X leans back; arms +X
    swing forward, left arm +Y abducts, right arm -Y abducts).

Hooves are planted by `hoof_ik` (two-segment sagittal IK, the joint bends forward on the forelegs and
backward on the hind legs) for any horse pitch and offset, and re-solved on every in-between frame,
so the barrel can bob, lunge and rear without a hoof sinking into the base.

Contact poses (the lance upright at rest, couched for the charge, raised in triumph, lying on the
base) were solved with tools/blender/pose_solve.py; specs in tools/blender/pieces/knight_poses/.

Clip intent (GAME_DESIGN: impetuous; a leap/charge with a landing; a slanted lance charge):
  Idle     the horse breathes, tosses its head, swishes its tail and paws the stone; the rider
           holds his lance upright and scans the field.
  Move     the leap: horse stretched, forelegs tucked, rider crouched with the lance lowered.
  Attack   the horse rears, crashes down and lunges; the lance drops into the couch (impact).
  Hit      the horse shies back, half rearing; the rider raises his shield.
  Defeat   the forelegs buckle, the horse goes down; the rider slumps over its neck and the lance falls.
  Victory  a full rear, forelegs beating the air, the lance raised high.
"""
from __future__ import annotations

import math

from cc_rig import Clip
from knight import BARREL, FETLOCK, LEGS

# --- Solved contact poses (pose_solve.py).
UPRIGHT_R = {'Shoulder_R': (0, 0, 0), 'UpperArm_R': (0, -28, 57), 'Forearm_R': (0, 0, -60), 'Hand_R': (-70, 0, -24), 'Lance_R': (-20, 31, -122)}
REINS_L = {'Shoulder_L': (0, 0, 0), 'UpperArm_L': (32, -8, -1), 'Forearm_L': (0, -27, 5), 'Hand_L': (-57, 0, 60), 'Shield_L': (-44, 22, -25)}
COUCH_R = {'UpperArm_R': (37, -3, -38), 'Forearm_R': (106, 0, 60), 'Hand_R': (-70, 0, -60), 'Lance_R': (-48, -95, -75)}
COUCH_L = {'UpperArm_L': (54, -18, -29), 'Forearm_L': (33, 0, 0), 'Hand_L': (60, 0, -52), 'Shield_L': (-55, -22, -47)}
RAISED_R = {'UpperArm_R': (141, -25, -57), 'Forearm_R': (33, 0, -13), 'Hand_R': (-68, 0, -28), 'Lance_R': (-66, 150, 7)}
REAR_L = {'UpperArm_L': (24, 1, -5), 'Forearm_L': (29, -36, -20), 'Hand_L': (28, 0, -60), 'Shield_L': (-57, 24, -10)}
LANCE_DOWN = {'rot': (30, 59, 111), 'off': (0.015, 0.044, -0.229)}   # on the base, head past its edge

# --- Bodies the poses were solved on (rider bones; the horse state is in the spec).
RIDER = {'Hips': (0, 0, 0), 'Spine': (0, 0, 0), 'Chest': (0, 0, 0), 'Neck': (0, 0, 0), 'Head': (4, 0, 0)}
CHARGE_BODY = {'Hips': (-4, 0, 0), 'Spine': (-10, 0, 0), 'Chest': (-4, 0, 8), 'Head': (12, 0, -6)}
CHARGE_HORSE = dict(pitch=-14, off=(0.0, 0.13, -0.025))
REAR_BODY = {'Hips': (-20, 0, 0), 'Spine': (-6, 0, 0), 'Chest': (0, 0, 0), 'Head': (14, 0, 0)}
REAR_HORSE = dict(pitch=30, off=(0.0, -0.06, 0.03))
LIMP = {'Shoulder_R': (0, 0, 0), 'UpperArm_R': (12, -8, 0), 'Forearm_R': (20, 0, 0), 'Hand_R': (0, 0, 0),
        'Shoulder_L': (0, 0, 0), 'UpperArm_L': (14, 10, 0), 'Forearm_L': (24, 0, 0), 'Hand_L': (0, 0, 0)}
SLUMP_BODY = {'Hips': (-10, 0, 0), 'Spine': (-26, 0, 0), 'Chest': (-12, 0, 0), 'Neck': (-8, 0, 0), 'Head': (-14, 0, 8), **LIMP}
DOWN_HORSE = dict(pitch=-6, off=(0.0, -0.01, -0.13))

GUARD = {**RIDER, **UPRIGHT_R, **REINS_L, 'HorseNeck': (0, 0, 0), 'HorseHead': (0, 0, 0), 'Tail': (0, 0, 0)}

FRONT = ('FL', 'FR')
HIND = ('HL', 'HR')


def _ang(dy, dz):
    """Sagittal angle of a direction: 0 = straight down, + = forward (= +X rotation of a down-bone)."""
    return math.atan2(dy, -dz)


def _rot(y, z, a):
    return y * math.cos(a) - z * math.sin(a), y * math.sin(a) + z * math.cos(a)


def _leg_top(k, pitch, off):
    """Posed (y, z) of a leg's top joint for a horse pitch (radians) and barrel offset."""
    top = LEGS[k][0]
    y, z = _rot(top[1] - BARREL[1], top[2] - BARREL[2], pitch)
    return BARREL[1] + off[1] + y, BARREL[2] + off[2] + z


def _rest(k):
    top, joint, hoof = LEGS[k]
    l1 = math.hypot(joint[1] - top[1], joint[2] - top[2])
    l2 = math.hypot(hoof[1] - joint[1], hoof[2] - joint[2])
    return l1, l2, _ang(joint[1] - top[1], joint[2] - top[2]), _ang(hoof[1] - joint[1], hoof[2] - joint[2])


def _angles(k, pitch, upper, lower, hoof=0.0):
    """World sagittal angles of both segments -> armature-axis Euler X in each parent's posed frame.
    The hoof ends at world angle `hoof` (0 = flat on the ground; + = toe up)."""
    _, _, r1, r2 = _rest(k)
    u = upper - r1 - pitch
    w = (lower - r2) - (upper - r1)
    h = hoof - (lower - r2)
    return {f'Leg_{k}': (math.degrees(u), 0, 0), f'Shin_{k}': (math.degrees(w), 0, 0), f'Hoof_{k}': (math.degrees(h), 0, 0)}


def hoof_ik(k, pitch=0.0, off=(0, 0, 0), dy=0.0, lift=0.0):
    """Leg angles that put the hoof at its rest spot + dy (forward), lifted by `lift`."""
    l1, l2, _, _ = _rest(k)
    ty, tz = _leg_top(k, pitch, off)
    hy, hz = LEGS[k][2][1] + dy, FETLOCK + 0.002 + lift
    d = min(math.hypot(hy - ty, hz - tz), (l1 + l2) * 0.9999)
    phi = _ang(hy - ty, hz - tz)
    alpha = math.acos(max(-1.0, min(1.0, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))))
    beta = math.acos(max(-1.0, min(1.0, (l2 * l2 + d * d - l1 * l1) / (2 * l2 * d))))
    if k in FRONT:            # knee forward
        upper, lower = phi + alpha, phi - beta
    else:                     # hock backward
        upper, lower = phi - alpha, phi + beta
    return _angles(k, pitch, upper, lower)


def fold(k, pitch, off, joint, fetlock, hoof=0.0):
    """Leg aimed through a joint point and a fetlock point (y, z) — legs folded on the ground."""
    ty, tz = _leg_top(k, pitch, off)
    return _angles(k, pitch, _ang(joint[0] - ty, joint[1] - tz), _ang(fetlock[0] - joint[0], fetlock[1] - joint[1]), math.radians(hoof))


def folded(jdy, jz, fdy, fz, hoof=0.0):
    """Leg spec for key(): folded on the ground. Joint and fetlock given relative to the leg top's
    posed y (and absolute z), so the fold follows the body and is re-solved between keys."""
    return ('fold', jdy, jz, fdy, fz, hoof)


def _solve(k, pitch, off, s):
    """Leg angles for a spec ('ik', dy, lift) or ('fold', jdy, jz, fdy, fz, hoof); pitch in radians.
    A fold puts the joint at height jz on the side of jdy (at the segment's true length from the top)
    and aims the lower segment at the fetlock point."""
    if s[0] == 'ik':
        return hoof_ik(k, pitch, off, s[1], s[2])
    l1, _, _, _ = _rest(k)
    ty, tz = _leg_top(k, pitch, off)
    dz = min(l1 * 0.999, max(0.0, tz - s[2]))
    jy = ty + math.copysign(math.sqrt(l1 * l1 - dz * dz), s[1])
    return fold(k, pitch, off, (jy, tz - dz), (ty + s[3], s[4]), s[5])


def tuck(k, upper, lower, hoof=None):
    """A leg in the air: world angles (degrees) of the upper and lower segment (0 = straight down);
    the hoof curls back with the lower segment unless given."""
    return ('tuck', upper, lower, lower - 40 if hoof is None else hoof)


def key(pitch=0.0, off=(0.0, 0.0, 0.0), legs=None, anchors=None, **bones):
    """One full key. pitch: horse pitch in degrees (+ rears). legs: {k: ('ik', dy, lift) | ('tuck', up, low) | dict}.
    anchors: {bone: offset} (Lance_R...). Unlisted legs are planted where they stand at rest."""
    p = math.radians(pitch)
    spec = {k: ('ik', 0.0, 0.0) for k in LEGS}
    spec.update(legs or {})
    pose = dict(GUARD)
    for k, s in spec.items():
        if isinstance(s, dict):
            pose.update(s)
        elif s[0] in ('ik', 'fold'):
            pose.update(_solve(k, p, off, s))
        else:
            pose.update(_angles(k, p, math.radians(s[1]), math.radians(s[2]), math.radians(s[3])))
    pose['Horse'] = (pitch, 0, 0)
    pose.update(bones)
    return pose, {'Horse': off, **(anchors or {})}, (pitch, off, spec)


def keyed(name, frames, **kw):
    """Clip whose planted hooves are re-solved on every in-between frame (smoothstep like the curves)."""
    keys = {f: v[0] for f, v in frames.items()}
    offsets = {f: v[1] for f, v in frames.items()}
    partial, partial_offsets = {}, {}
    order = sorted(frames)
    for f0, f1 in zip(order, order[1:]):
        (p0, o0, s0), (p1, o1, s1) = frames[f0][2], frames[f1][2]
        planted = [k for k in LEGS if not isinstance(s0[k], dict) and not isinstance(s1[k], dict)
                   and s0[k][0] == s1[k][0] and s0[k][0] in ('ik', 'fold')]
        if not planted:
            continue
        for f in range(f0 + 1, f1):
            t = (f - f0) / (f1 - f0)
            t = t * t * (3 - 2 * t)
            pitch = p0 + (p1 - p0) * t
            off = tuple(a + (b - a) * t for a, b in zip(o0, o1))
            legs = {}
            for k in planted:
                mix = (s0[k][0], *(a + (b - a) * t for a, b in zip(s0[k][1:], s1[k][1:])))
                legs.update(_solve(k, math.radians(pitch), off, mix))
            legs['Horse'] = (pitch, 0, 0)
            partial[f] = legs
            partial_offsets[f] = {'Horse': off}
    return Clip(name, keys=keys, offsets=offsets, partial=partial, partial_offsets=partial_offsets, **kw)


def clips() -> list[Clip]:
    idle = keyed('Idle', {
        0: key(),
        18: key(off=(0, 0, 0.004), HorseNeck=(4, 0, 0), HorseHead=(-6, 0, 4), Tail=(0, 0, 14), Head=(4, 0, 14)),
        36: key(HorseNeck=(-3, 0, 0), HorseHead=(8, 0, 0), Tail=(4, 0, -10)),
        44: key(off=(0, 0, 0.003), legs={'FR': ('ik', 0.05, 0.07)}, HorseNeck=(-6, 0, 0), HorseHead=(-4, 0, 0), Head=(2, 0, -12)),  # paws
        47: key(off=(0, 0, 0.003), legs={'FR': ('ik', 0.03, 0.03)}, HorseNeck=(-6, 0, 0), HorseHead=(-2, 0, 0), Head=(2, 0, -12)),
        50: key(off=(0, 0, 0.002), legs={'FR': ('ik', 0.025, 0.0)}, HorseNeck=(-4, 0, 0), Tail=(0, 0, 8), Head=(2, 0, -12)),
        58: key(legs={'FR': ('ik', 0.025, 0.0)}, HorseNeck=(2, 0, 0), HorseHead=(4, 0, -6)),
        72: key(),
    }, loop=True)

    def leap(f):
        return key(pitch=6 - 10 * f, off=(0, 0, 0.07),
                   legs={'FL': tuck('FL', 70 - 30 * f, -40 + 20 * f), 'FR': tuck('FR', 60 - 30 * f, -50 + 20 * f),
                         'HL': tuck('HL', -40 + 20 * f, -10 + 30 * f, 0), 'HR': tuck('HR', -45 + 20 * f, -15 + 30 * f, 0)},
                   HorseNeck=(-14, 0, 0), HorseHead=(10, 0, 0), Tail=(-40, 0, 0),
                   **CHARGE_BODY, **COUCH_R, **COUCH_L)

    move = keyed('Move', {0: leap(0), 6: leap(1), 12: leap(0)}, loop=True)

    charge = dict(CHARGE_BODY, **COUCH_R, **COUCH_L)
    rear = dict(REAR_BODY, **RAISED_R, **REAR_L)
    attack = keyed('Attack', {
        0: key(),
        4: key(pitch=22, off=(0, -0.05, 0.02), legs={'FL': tuck('FL', 75, -30), 'FR': tuck('FR', 62, -45), 'HL': ('ik', -0.02, 0), 'HR': ('ik', -0.02, 0)},
               HorseNeck=(-6, 0, 0), HorseHead=(-8, 0, 0), Tail=(-15, 0, 0), **rear),                       # rears
        8: key(pitch=-6, off=(0, 0.05, -0.01), legs={'FL': ('ik', 0.06, 0), 'FR': ('ik', 0.05, 0), 'HL': ('ik', -0.01, 0), 'HR': ('ik', -0.01, 0)},
               HorseNeck=(-10, 0, 0), HorseHead=(6, 0, 0), Tail=(-25, 0, 0), **charge),
        12: key(pitch=-12, off=(0, 0.1, -0.02), legs={'FL': ('ik', 0.1, 0), 'FR': ('ik', 0.09, 0), 'HL': ('ik', 0.03, 0), 'HR': ('ik', 0.03, 0)},
                HorseNeck=(-12, 0, 0), HorseHead=(8, 0, 0), Tail=(-30, 0, 0), **charge),
        15: key(legs={'FL': ('ik', 0.12, 0), 'FR': ('ik', 0.11, 0), 'HL': ('ik', 0.04, 0), 'HR': ('ik', 0.04, 0)},       # the lance strikes
                HorseNeck=(-14, 0, 0), HorseHead=(10, 0, 0), Tail=(-30, 0, 0), **CHARGE_HORSE, **charge),
        18: key(pitch=-8, off=(0, 0.11, -0.015), legs={'FL': ('ik', 0.12, 0), 'FR': ('ik', 0.11, 0), 'HL': ('ik', 0.04, 0), 'HR': ('ik', 0.04, 0)},
                HorseNeck=(-8, 0, 0), HorseHead=(4, 0, 0), Tail=(-20, 0, 0), **{**charge, 'Spine': (-6, 0, 0)}),
        23: key(pitch=5, off=(0, 0.04, 0.008), legs={'FL': ('ik', 0.04, 0.03), 'FR': ('ik', 0.04, 0.0), 'HL': ('ik', 0.01, 0), 'HR': ('ik', 0.01, 0)},
                HorseNeck=(4, 0, 0), HorseHead=(-4, 0, 0), Tail=(-6, 0, 0), Spine=(-3, 0, 0)),
        30: key(),
    }, markers={'impact': 15})

    hit = keyed('Hit', {
        0: key(),
        3: key(pitch=12, off=(0, -0.05, 0.015), legs={'FL': ('ik', -0.02, 0.06), 'FR': ('ik', -0.03, 0.04), 'HL': ('ik', -0.03, 0), 'HR': ('ik', -0.03, 0)},
               HorseNeck=(12, 0, 6), HorseHead=(15, 0, 0), Tail=(20, 0, 0),
               Hips=(-4, 0, 0), Spine=(6, 0, 0), Head=(14, 0, 8), UpperArm_L=(60, 30, 0), Forearm_L=(50, 0, 0)),
        7: key(pitch=-3, off=(0, -0.012, 0), legs={'FL': ('ik', -0.02, 0), 'FR': ('ik', -0.03, 0), 'HL': ('ik', -0.03, 0), 'HR': ('ik', -0.03, 0)},
               HorseNeck=(-6, 0, -4), HorseHead=(-4, 0, 0), Tail=(-6, 0, 0), Spine=(-4, 0, 0), Head=(-2, 0, 0)),
        14: key(),
    })

    def down(neck, head, tail, *, lance=None, rider=None):
        """The horse lying down, legs folded; the rider slumped over its neck."""
        p, off = DOWN_HORSE['pitch'], DOWN_HORSE['off']
        legs = {**{k: folded(0.06, 0.115, -0.06, 0.134, -90) for k in FRONT}, **{k: folded(-0.11, 0.12, 0.02, 0.12, 0) for k in HIND}}
        bones = {**SLUMP_BODY, **(rider or {}), 'HorseNeck': neck, 'HorseHead': head, 'Tail': tail}
        anchors = {}
        if lance:
            bones['Lance_R'] = lance['rot']
            anchors['Lance_R'] = lance['off']
        return key(p, off, legs=legs, anchors=anchors, **bones)

    bounce = {'rot': LANCE_DOWN['rot'], 'off': tuple(a + d for a, d in zip(LANCE_DOWN['off'], (0.0, 0.0, 0.015)))}
    defeat = keyed('Defeat', {
        0: key(),
        4: key(pitch=10, off=(0, -0.04, 0.012), legs={'FL': ('ik', -0.02, 0.05), 'FR': ('ik', -0.02, 0.03), 'HL': ('ik', -0.03, 0), 'HR': ('ik', -0.03, 0)},
               HorseNeck=(12, 0, 0), HorseHead=(12, 0, 0), Hips=(-4, 0, 0), Spine=(6, 0, 0), Head=(12, 0, 0)),
        7: key(pitch=-4, off=(0, -0.01, -0.012), legs={'FL': ('ik', 0.02, 0.05), 'FR': ('ik', 0.03, 0.06), 'HL': ('ik', -0.03, 0), 'HR': ('ik', -0.03, 0)},
               HorseNeck=(-6, 0, 0), HorseHead=(-2, 0, 0), Hips=(-10, 0, 0), Spine=(-4, 0, 0)),
        9: key(pitch=-16, off=(0, 0.01, -0.06),                                         # the forelegs buckle
               legs={k: folded(0.05, 0.12, -0.05, 0.135, -90) for k in FRONT},
               HorseNeck=(-16, 0, 0), HorseHead=(-6, 0, 0), Tail=(10, 0, 0),
               Hips=(-18, 0, 0), Spine=(-12, 0, 0), Head=(-8, 0, 0), UpperArm_L=(30, 40, 0), Forearm_L=(30, 0, 0)),
        14: down((-22, 0, 0), (-8, 0, 0), (16, 0, 0)),                                   # goes down
        18: down((-30, 0, 0), (-12, 0, 0), (18, 0, 0), lance=LANCE_DOWN),               # the lance hits the stone
        20: down((-32, 0, 0), (-12, 0, 0), (18, 0, 0), lance=bounce),
        22: down((-32, 0, 0), (-12, 0, 0), (18, 0, 0), lance=LANCE_DOWN),
        32: down((-30, 0, 0), (-12, 0, 4), (20, 0, 0), lance=LANCE_DOWN, rider={'Head': (-18, 0, 10)}),
        44: down((-31, 0, 0), (-13, 0, 4), (20, 0, 0), lance=LANCE_DOWN, rider={'Head': (-20, 0, 10)}),
    })

    def levade(a, b):
        return key(legs={'FL': tuck('FL', a, a - 90), 'FR': tuck('FR', b, b - 90), 'HL': ('ik', -0.02, 0), 'HR': ('ik', -0.02, 0)},
                   HorseNeck=(-8, 0, 0), HorseHead=(-6, 0, 0), Tail=(-10, 0, 0), **REAR_HORSE, **rear)

    victory = keyed('Victory', {
        0: key(),
        6: key(pitch=6, off=(0, -0.02, 0.005), legs={'FL': ('ik', -0.01, 0.03), 'FR': ('ik', 0.0, 0.0)}, HorseNeck=(4, 0, 0)),
        10: levade(80, 62),
        13: levade(62, 84),
        16: levade(84, 60),
        19: levade(60, 82),
        26: key(pitch=8, off=(0, -0.02, 0.01), legs={'FL': ('ik', 0.03, 0.05), 'FR': ('ik', 0.02, 0.04)}, HorseNeck=(2, 0, 0), **rear),
        30: key(pitch=-3, off=(0, 0.0, -0.004), legs={'FL': ('ik', 0.03, 0), 'FR': ('ik', 0.02, 0)}, HorseNeck=(-6, 0, 0)),
        36: key(),
    })
    # Phase B (CC-170): mounted shield block for 2-beat clash duels.
    # The warhorse braces back on planted hooves while the rider snaps his shield across his chest.
    shield_guard = dict(UpperArm_L=(62, 18, -14), Forearm_L=(54, 0, -20), Hand_L=(28, 0, -52), Shield_L=(-66, 12, -18))
    block = keyed('Block', {
        0: key(),
        4: key(pitch=6, off=(0, -0.022, 0.006),
               legs={'FL': ('ik', -0.02, 0), 'FR': ('ik', -0.02, 0), 'HL': ('ik', -0.02, 0), 'HR': ('ik', -0.02, 0)},
               HorseNeck=(6, 0, 0), HorseHead=(8, 0, 0), Tail=(10, 0, 0),
               Hips=(-4, 0, 0), Spine=(-4, 0, 0), Chest=(-2, 0, -18), Head=(8, 0, 14), **shield_guard),
        7: key(pitch=10, off=(0, -0.045, 0.01),
               legs={'FL': ('ik', -0.03, 0.02), 'FR': ('ik', -0.03, 0.01), 'HL': ('ik', -0.03, 0), 'HR': ('ik', -0.03, 0)},
               HorseNeck=(12, 0, 4), HorseHead=(14, 0, 0), Tail=(18, 0, 0),
               Hips=(-2, 0, 0), Spine=(8, 0, 0), Chest=(4, 0, -12), Head=(12, 0, 10),
               UpperArm_L=(72, 24, -10), Forearm_L=(62, 0, -16), Hand_L=(32, 0, -48), Shield_L=(-60, 14, -14)),
        13: key(pitch=4, off=(0, -0.018, 0.004),
                legs={'FL': ('ik', -0.01, 0), 'FR': ('ik', -0.01, 0), 'HL': ('ik', -0.02, 0), 'HR': ('ik', -0.02, 0)},
                HorseNeck=(4, 0, 0), HorseHead=(6, 0, 0), Tail=(6, 0, 0),
                Hips=(-4, 0, 0), Spine=(-2, 0, 0), Chest=(-2, 0, -14), Head=(6, 0, 10), **shield_guard),
        20: key(),
    }, markers={'impact': 7})

    return [idle, move, attack, hit, defeat, victory, block]
