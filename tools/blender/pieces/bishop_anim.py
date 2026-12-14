"""El Arcanista — animation set (Idle, Move, Attack, Hit, Defeat, Victory).

Axis semantics and helpers: tools/blender/cc_anim.py (Euler degrees about ARMATURE axes; up-bones
+X leans back, +Z twists the front left; arms/legs +X swings forward; left arm +Y abducts, right
arm -Y abducts). Hips offsets are in-place body motion, never root motion.

He hovers: every key until the fall in Defeat lifts the hips by HOVER and the feet with them, so the
legs hang inside the robe and the gap between hem and base shows. The Orb anchor is offset in the
staff's frame (+Z runs along the staff toward its head).

Contact poses (staff upright, the hand on the beard, the staff raised, levelled and exalted, the
sag onto the planted staff, the staff tipping and lying on the board) were solved with
tools/blender/pose_solve.py; specs in tools/blender/pieces/bishop_poses/.

Clip intent (GAME_DESIGN: calculating, arcane; hover, channelling gesture, oblique arcane bolt):
  Idle     floats, staff upright, left palm up channelling; strokes his beard, weighing the board.
  Move     glides leaning into the travel, staff tilted ahead, legs trailing in the robe.
  Attack   rises and raises the staff over his shoulder, then levels it at the enemy like a lance,
           palm thrust beside it; the orb lunges out of the crescent at the impact.
  Hit      knocked back and up in the air, arms flung wide; he wobbles and steadies.
  Defeat   his levitation fails: he drops onto the base and sags on the staff; it slips from his
           hands, falls onto the board, and the orb rolls out of the crescent.
  Victory  rises higher, the staff raised straight overhead; the orb leaves the crescent and
           circles above it, then returns.
"""
from __future__ import annotations

from cc_anim import Kit
from cc_rig import Clip
from bishop import PROPORTIONS

HOVER = 0.03

# --- Solved contact poses (pose_solve.py).
GUARD_R = {'Shoulder_R': (0, 0, 0), 'UpperArm_R': (-5, -17, -3), 'Forearm_R': (39, 0, 38), 'Hand_R': (-30, 0, -31), 'Staff_R': (0, 0, 0)}
CHANNEL_L = {'Shoulder_L': (0, 0, 0), 'UpperArm_L': (29, 5, -32), 'Forearm_L': (26, -30, 1), 'Hand_L': (26, 0, 35)}
BEARD_L = {'UpperArm_L': (79, 11, -30), 'Forearm_L': (49, -33, -36), 'Hand_L': (-60, 0, 28)}
RAISE_R = {'UpperArm_R': (89, -43, -60), 'Forearm_R': (95, 0, 6), 'Hand_R': (-60, 0, -60), 'Staff_R': (-67, 51, -36)}
GATHER_L = {'UpperArm_L': (24, 28, -30), 'Forearm_L': (40, -79, 0), 'Hand_L': (47, 0, 2)}
POINT_R = {'UpperArm_R': (38, -90, 2), 'Forearm_R': (73, 0, 32), 'Hand_R': (60, 0, 28), 'Staff_R': (72, 0, 0)}
PUSH_L = {'UpperArm_L': (84, 18, -40), 'Forearm_L': (0, -4, 56), 'Hand_L': (58, 0, -32)}
EXALT_R = {'UpperArm_R': (121, -21, -60), 'Forearm_R': (75, 0, 24), 'Hand_R': (-60, 0, -60), 'Staff_R': (-100, 36, -43)}
OPEN_L = {'UpperArm_L': (63, -10, 15), 'Forearm_L': (98, 61, 0), 'Hand_L': (-33, 0, 4)}
LEAN = {'UpperArm_R': (89, -3, 1), 'Forearm_R': (0, 0, -4), 'Hand_R': (-80, 0, 19), 'Staff_R': (-1, 19, 2),
        'UpperArm_L': (46, -29, -3), 'Forearm_L': (0, -2, 88), 'Hand_L': (-2, 0, 29)}
LEAN_STAFF = (-0.05, -0.009, -0.142)                 # the staff slid down through the fist to the stone
STAFF_TIP = {'rot': (22, 46, 50), 'off': (0.084, 0.132, -0.096)}
STAFF_DOWN = {'rot': (98, 20, 92), 'off': (0.178, -0.112, -0.22)}  # on the base's edge, head on the board
ORB_ROLL = {'pop': (0.027, 0.072, 0.013), 'land': (0.07, 0.004, 0.05), 'bounce': (0.1, 0.023, 0.068), 'rest': (0.15, 0.006, 0.1)}

# --- Bodies the poses were solved on.
BODY = {'Spine': (0, 0, 0), 'Chest': (0, 0, 4), 'Head': (4, 0, -4)}
RAISE_BODY = {'Spine': (8, 0, -6), 'Chest': (4, 0, -16), 'Head': (0, 0, 14)}
CAST_BODY = {'Spine': (-10, 0, 6), 'Chest': (-4, 0, 12), 'Head': (6, 0, -12)}
EXALT_BODY = {'Spine': (6, 0, 0), 'Chest': (2, 0, 0), 'Head': (16, 0, 0)}
FALLEN_HIPS = (0.0, -0.01, -0.055)                    # robe hem just above the base
SAGGED = {'Spine': (-12, 0, 0), 'Chest': (-6, 0, 0), 'Neck': (-4, 0, 0), 'Head': (-10, 0, 0)}
LIMP = {'Shoulder_R': (0, 0, 0), 'UpperArm_R': (6, -6, 0), 'Forearm_R': (40, 0, 10), 'Hand_R': (0, 0, 0),
        'Shoulder_L': (0, 0, 0), 'UpperArm_L': (6, 6, 0), 'Forearm_L': (40, 0, -10), 'Hand_L': (0, 0, 0)}
SLUMPED = {'Spine': (-16, 0, 0), 'Chest': (-8, 0, 0), 'Neck': (-6, 0, 0), 'Head': (-16, 0, -6), **LIMP}
GUARD = {**BODY, **GUARD_R, **CHANNEL_L}

_kit = Kit(PROPORTIONS, GUARD)
pose, hips, at, keyed = _kit.pose, Kit.hips, _kit.at, _kit.keyed


def hover(*layers, dx=0.0, dy=0.0, dz=0.0, orb=(0, 0, 0), staff=None, **overrides):
    """A floating key: hips and feet rise together (the legs hang). orb: Orb offset; staff: Staff_R offset."""
    h = HOVER + dz
    extra = {'Orb': orb, **({'Staff_R': staff} if staff else {})}
    return at(dx, dy, h, *layers, left=0.01, right=-0.008, lift_l=h + 0.006, lift_r=h, extra_offsets=extra, **overrides)


def grounded(dz, *layers, dx=0.0, dy=0.0, extra=None, **overrides):
    """Feet planted on the base (the fall in Defeat)."""
    return at(dx, dy, dz, *layers, left=0.02, right=-0.01, extra_offsets=extra, **overrides)


def clips() -> list[Clip]:
    beard = dict(BEARD_L, Head=(-2, 0, 8), Neck=(0, 0, 4))
    idle = keyed('Idle', {
        0: hover(),
        14: hover(dz=0.008, orb=(0, 0, 0.007), Head=(6, 0, 10), Chest=(0, 0, 7)),
        28: hover(dz=0.003, **beard),
        36: hover(dz=0.001, orb=(0, 0, 0.004), **{**beard, 'Forearm_L': (40, -33, -36), 'Hand_L': (-52, 0, 28)}),  # strokes down
        44: hover(dz=0.004, **{**beard, 'Head': (-1, 0, 10)}),
        58: hover(dz=0.008, orb=(0, 0, 0.007), Head=(5, 0, -12), Chest=(0, 0, 0), Neck=(0, 0, -3)),
        72: hover(),
    }, loop=True)

    def glide(f):
        return hover(dz=0.006 * f, orb=(0, 0, -0.006 * f),
                     Spine=(-9, 0, 0), Chest=(-3, 0, 4), Head=(9 + 2 * f, 0, -4),
                     Staff_R=(-24 - 3 * f, 0, 0), UpperArm_L=(14 - 4 * f, 14, -24), Forearm_L=(30, -30, 1),
                     Thigh_L=(-14 - 4 * f, 0, 0), Shin_L=(-10, 0, 0), Foot_L=(-30, 0, 0),
                     Thigh_R=(-18 + 4 * f, 0, 0), Shin_R=(-14, 0, 0), Foot_R=(-34, 0, 0))

    move = keyed('Move', {0: glide(0), 12: glide(1), 24: glide(0)}, loop=True)

    cast = dict(CAST_BODY, **POINT_R, **PUSH_L)
    attack = keyed('Attack', {
        0: hover(),
        4: hover(dz=0.02, orb=(0, 0, -0.004), Spine=(4, 0, -3), Chest=(2, 0, -6), Head=(2, 0, 6),
                 UpperArm_R=(50, -30, -30), Forearm_R=(70, 0, 20), Hand_R=(-45, 0, -45), Staff_R=(-25, 20, -10), **GATHER_L),
        8: hover(RAISE_BODY, RAISE_R, GATHER_L, dz=0.045, orb=(0, 0, -0.008)),          # gathers power, staff high
        11: hover(RAISE_BODY, RAISE_R, GATHER_L, dz=0.05, orb=(0, 0, -0.01), Spine=(10, 0, -8), Chest=(5, 0, -20)),
        14: hover(dz=0.03, orb=(0, 0, 0.02), Spine=(-4, 0, 2), Chest=(0, 0, 0), Head=(4, 0, -2),   # the swing comes down
                  UpperArm_R=(80, -70, -20), Forearm_R=(85, 0, 20), Hand_R=(0, 0, -10), Staff_R=(10, 20, -10),
                  UpperArm_L=(60, 20, -36), Forearm_L=(20, -40, 30), Hand_L=(50, 0, -15)),
        16: hover(cast, dz=0.012, dy=0.02, orb=(0, 0, 0.05)),                              # levelled: the bolt (impact)
        18: hover(cast, dz=0.022, dy=0.0, orb=(0, 0, 0.03), Spine=(-4, 0, 6)),            # recoil
        22: hover(cast, dz=0.018, dy=0.005, Spine=(-6, 0, 6)),
        27: hover(dz=0.008, Spine=(-2, 0, 2), Chest=(0, 0, 6), Head=(5, 0, -8),
                  UpperArm_R=(14, -40, -2), Forearm_R=(55, 0, 36), Hand_R=(-10, 0, -10), Staff_R=(30, 0, 0),
                  UpperArm_L=(40, 10, -36), Forearm_L=(15, -20, 20), Hand_L=(30, 0, 10)),
        32: hover(),
    }, markers={'impact': 16})

    hit = keyed('Hit', {
        0: hover(),
        3: hover(dz=0.018, dy=-0.035, orb=(0, 0, -0.012), Spine=(14, 0, 0), Chest=(6, 0, -8), Head=(16, 0, 10),
                 UpperArm_R=(-10, -40, -3), Forearm_R=(30, 0, 30), Staff_R=(18, 0, -14),
                 UpperArm_L=(25, 55, -10), Forearm_L=(30, 0, 0), Hand_L=(0, 0, 0)),
        7: hover(dz=-0.01, dy=0.006, orb=(0, 0, 0.008), Spine=(-5, 0, 0), Chest=(-2, 0, 6), Head=(-4, 0, -6), Staff_R=(-6, 0, 4),
                 UpperArm_L=(25, 15, -30), Forearm_L=(30, -30, 1)),
        14: hover(),
    })

    lean = dict(SAGGED, **LEAN)
    slumped = dict(SLUMPED)

    def fallen(*layers, staff=None, orb=(0, 0, 0), **o):
        """Static body on the base; staff: {'rot','off'} for the dropped staff."""
        p = pose(_kit.feet(*FALLEN_HIPS, left=0.02, right=-0.01), slumped, *layers, **o)
        extra = {'Orb': orb}
        if staff:
            p['Staff_R'] = staff['rot']
            extra['Staff_R'] = staff['off']
        return p, hips(*FALLEN_HIPS, **extra)

    defeat = keyed('Defeat', {
        0: hover(),
        4: hover(dz=0.015, dy=-0.03, Spine=(12, 0, 0), Chest=(4, 0, -6), Head=(14, 0, 6), Staff_R=(12, 0, -8),
                 UpperArm_L=(20, 45, -10), Forearm_L=(30, 0, 0)),
        9: grounded(-0.02, dy=-0.012, Spine=(-4, 0, 0), Head=(-4, 0, 0), Staff_R=(4, 0, 0),             # the levitation fails
                    UpperArm_L=(40, 40, -20), Forearm_L=(40, 0, 0), UpperArm_R=(10, -30, -3)),
        12: grounded(FALLEN_HIPS[2] - 0.012, lean, dy=-0.01, extra={'Staff_R': LEAN_STAFF}, Spine=(-15, 0, 0)),   # thud
        15: grounded(FALLEN_HIPS[2], lean, dy=-0.01, extra={'Staff_R': LEAN_STAFF}),
        20: grounded(FALLEN_HIPS[2], lean, dy=-0.01, extra={'Staff_R': LEAN_STAFF}, Head=(-14, 0, 0)),
        22: grounded(FALLEN_HIPS[2], lean, dy=-0.01, extra={'Staff_R': LEAN_STAFF}, Head=(-15, 0, 0),   # the fist opens
                     Hand_R=(-60, 0, 19), Staff_R=(-1, 40, 2)),
        24: fallen(staff=STAFF_TIP),                                          # the staff slips...
        27: fallen(staff=STAFF_DOWN),                                         # ...strikes the board
        29: fallen(staff=STAFF_DOWN, orb=ORB_ROLL['pop']),                    # the orb jumps out
        32: fallen(staff=STAFF_DOWN, orb=ORB_ROLL['land']),
        34: fallen(staff=STAFF_DOWN, orb=ORB_ROLL['bounce']),
        39: fallen(staff=STAFF_DOWN, orb=ORB_ROLL['rest'], Head=(-20, 0, -8)),
        44: fallen(staff=STAFF_DOWN, orb=ORB_ROLL['rest'], Neck=(-8, 0, 0), Head=(-22, 0, -8)),
    })

    exalt = dict(EXALT_BODY, **EXALT_R, **OPEN_L)
    victory = keyed('Victory', {
        0: hover(),
        5: hover(dz=0.025, Spine=(3, 0, 0), Head=(8, 0, 0), UpperArm_R=(60, -30, -30), Forearm_R=(80, 0, 20), Staff_R=(-40, 20, -20)),
        10: hover(exalt, dz=0.06, orb=(0, 0, 0.04)),
        14: hover(exalt, dz=0.066, orb=(0.06, 0, 0.1)),                       # the orb circles above
        18: hover(exalt, dz=0.07, orb=(0, 0.06, 0.12)),
        22: hover(exalt, dz=0.068, orb=(-0.06, 0, 0.1)),
        26: hover(exalt, dz=0.064, orb=(0, -0.06, 0.08)),
        30: hover(exalt, dz=0.05, orb=(0, 0, 0.01)),
        36: hover(),
    })

    # F9 (CC-116): the rune cast. He soars with the staff raised over his head, the orb climbing out of
    # the crescent, then drops onto the base driving the staff's foot into the stone (impact): that
    # is where the rune circle opens under the enemy. He rises back into his hover.
    slam_staff = (LEAN_STAFF[0], LEAN_STAFF[1], LEAN_STAFF[2] - 0.035)
    slam = dict(LEAN, Spine=(-14, 0, 0), Chest=(-6, 0, 0), Head=(10, 0, 0))
    cast_clip = keyed('Cast', {
        0: hover(),
        6: hover(exalt, dz=0.045, orb=(0, 0, 0.02)),
        11: hover(exalt, dz=0.075, orb=(0, 0, 0.05), Head=(20, 0, 0)),
        15: grounded(-0.02, extra={'Staff_R': slam_staff, 'Orb': (0, 0, 0)}, **slam),
        19: grounded(-0.016, extra={'Staff_R': slam_staff, 'Orb': (0, 0, 0)}, **{**slam, 'Head': (4, 0, 0)}),
        30: hover(),
    }, markers={'impact': 15})

    # Phase B (CC-170): arcane ward block for 2-beat clash duels.
    # Levels palm and staff forward to raise a runic barrier, jolts back on clash, then steadies.
    block = keyed('Block', {
        0: hover(),
        4: hover(PUSH_L, dz=0.02, dy=-0.01, orb=(0, 0, 0.035),
                 Spine=(-6, 0, 0), Chest=(-4, 0, -12), Head=(6, 0, 10),
                 UpperArm_R=(58, -12, -10), Forearm_R=(62, 0, 32), Hand_R=(-22, 0, -24), Staff_R=(-18, 8, -8)),
        7: hover(PUSH_L, dz=0.028, dy=-0.04, orb=(0, 0, 0.05),
                 Spine=(10, 0, 0), Chest=(6, 0, -8), Head=(12, 0, 6),
                 UpperArm_R=(68, -22, -12), Forearm_R=(68, 0, 28), Hand_R=(-26, 0, -24), Staff_R=(-10, 12, -12)),
        13: hover(PUSH_L, dz=0.016, dy=-0.018, orb=(0, 0, 0.02),
                  Spine=(-4, 0, 0), Chest=(-2, 0, -10), Head=(5, 0, 8),
                  UpperArm_R=(52, -14, -8), Forearm_R=(56, 0, 34), Hand_R=(-24, 0, -26), Staff_R=(-14, 6, -6)),
        20: hover(),
    }, markers={'impact': 7})

    return [idle, move, attack, hit, defeat, victory, cast_clip, block]
