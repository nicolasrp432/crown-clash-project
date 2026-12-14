"""El Guardián — animation set (Idle, Move, Attack, Hit, Defeat, Victory).

Shared humanoid skeleton with golem proportions; helpers and axis semantics from tools/blender/cc_anim.py
(Euler degrees about ARMATURE axes; up-bones +X leans back, +Z twists the front left; arms/legs +X
swing forward; left arm +Y abducts, right arm -Y abducts). Hips offsets are in-place body motion.
Turret_L / Turret_R are anchors on the upper arms: they ride the shoulders until Defeat.

Contact poses (fists clasped overhead, fists smashing the base, the fist on the chest, fists planted
when he falls, the turrets lying on the base) were solved with tools/blender/pose_solve.py; specs in
tools/blender/pieces/rook_poses/.

Clip intent (GAME_DESIGN: slow, loyal, heavy; steps that shake the board; downward smash):
  Idle     heavy breathing (the tower rises and settles), slow looks, fists flexing.
  Move     a waddling stomp, the whole tower rolling from foot to foot.
  Attack   both fists raised and clasped overhead, a pause at the top, then a hammer blow on the stone (impact).
  Hit      rocked back on his heels, head snapped back, a step to keep his balance.
  Defeat   drops to one knee, falls forward onto his fists; the shoulder turrets crack off and fall.
  Victory  beats his chest, then raises both fists and roars.
"""
from __future__ import annotations

from cc_anim import Kit
from cc_rig import Clip
from rook import PROPORTIONS

# --- Solved contact poses (pose_solve.py).
HAMMER_R = {'UpperArm_R': (120, -12, 16), 'Forearm_R': (37, 0, 59), 'Hand_R': (-2, 0, -1)}
HAMMER_L = {'UpperArm_L': (120, 12, -16), 'Forearm_L': (37, 0, -59), 'Hand_L': (-2, 0, 1)}
SLAM_R = {'UpperArm_R': (55, 80, -8), 'Forearm_R': (0, 0, -60), 'Hand_R': (10, 0, 30)}
SLAM_L = {'UpperArm_L': (55, -80, 8), 'Forearm_L': (0, 0, 60), 'Hand_L': (10, 0, -30)}
BEAT_R = {'UpperArm_R': (43, -31, 35), 'Forearm_R': (60, 0, 40), 'Hand_R': (22, 0, -36)}
BEAT_L = {'UpperArm_L': (43, 31, -35), 'Forearm_L': (60, 0, -40), 'Hand_L': (22, 0, 36)}   # mirror of BEAT_R
PLANTED = {'UpperArm_R': (63, 80, -12), 'Forearm_R': (0, 0, -43), 'Hand_R': (6, 0, 30),
           'UpperArm_L': (63, -80, 12), 'Forearm_L': (0, 0, 43), 'Hand_L': (6, 0, -30)}
TURRET_DOWN_R = {'rot': (-102, 80, 36), 'off': (0.372, -0.009, -0.264)}   # lying on its side behind his right hip
TURRET_DOWN_L = {'rot': (-111, 144, 58), 'off': (-0.305, 0.007, -0.278)}

# --- Bodies the poses were solved on.
BODY = {'Spine': (-4, 0, 0), 'Chest': (-2, 0, 0), 'Head': (8, 0, 0)}
ARMS = {'Shoulder_R': (0, 0, 0), 'UpperArm_R': (6, -12, 0), 'Forearm_R': (26, 0, 8), 'Hand_R': (-12, 0, 0),
        'Shoulder_L': (0, 0, 0), 'UpperArm_L': (6, 12, 0), 'Forearm_L': (26, 0, -8), 'Hand_L': (-12, 0, 0)}
HAMMER_BODY = {'Spine': (12, 0, 0), 'Chest': (8, 0, 0), 'Head': (14, 0, 0)}
SLAM_BODY = {'Spine': (-36, 0, 0), 'Chest': (-24, 0, 0), 'Neck': (10, 0, 0), 'Head': (32, 0, 0)}
SLAM_HIPS = (0.0, 0.03, -0.012)
KNEEL_HIPS = (0.0, -0.01, -0.02)
FALLEN_BODY = {'Spine': (-42, 0, 0), 'Chest': (-32, 0, 0), 'Neck': (10, 0, 0), 'Head': (14, 0, 0)}
GUARD = {**BODY, **ARMS}

_kit = Kit(PROPORTIONS, GUARD)
pose, hips, at, keyed = _kit.pose, Kit.hips, _kit.at, _kit.keyed

# Right knee on the stone, left foot planted forward (Defeat).
KNEEL = {
    **{k: v for k, v in _kit.feet(*KNEEL_HIPS, left=0.09).items() if k.endswith('_L')},
    'Thigh_R': (0, 0, 0), 'Shin_R': (-90, 0, 0), 'Foot_R': (90, 0, 0),
}


def clips() -> list[Clip]:
    idle = keyed('Idle', {
        0: at(),
        18: at(0, 0, 0.004, Spine=(-2, 0, 0), Chest=(1, 0, 0), Head=(6, 0, 10), Shoulder_R=(0, 0, -3), Shoulder_L=(0, 0, 3)),   # breathes in
        36: at(0, 0, -0.002, Spine=(-5, 0, 0), Chest=(-3, 0, 0), Head=(10, 0, 4)),
        50: at(0.006, 0, 0.002, left=0.0, right=0.0, Head=(8, 0, -12), Chest=(-1, 0, -4), Hand_R=(-30, 0, 0), Hand_L=(-30, 0, 0)),
        60: at(0.004, 0, -0.001, Head=(8, 0, -8), Chest=(-2, 0, -2)),
        72: at(),
    }, loop=True)

    def stomp(s):
        """Weight on one foot (s=+1: left foot forward, weight right), the tower rolling over it."""
        return at(-s * 0.016, 0, -0.008, left=0.05 * s, right=-0.05 * s,
                  Hips=(0, 0, -6 * s), Spine=(-6, -6 * s, 4 * s), Chest=(-2, 0, 4 * s), Head=(8, 4 * s, -4 * s),
                  UpperArm_R=(6 + 22 * s, -12, 0), UpperArm_L=(6 - 22 * s, 12, 0))

    def passing(s):
        lift = {'lift_l': 0.05} if s > 0 else {'lift_r': 0.05}
        return at(s * 0.02, 0, 0.01, left=0.0, right=0.0, **lift,
                  Spine=(-4, 4 * s, 0), Head=(8, -2 * s, 0))

    move = keyed('Move', {0: stomp(1), 4: passing(-1), 8: stomp(-1), 12: passing(1), 16: stomp(1)}, loop=True)

    hammer = dict(HAMMER_BODY, **HAMMER_R, **HAMMER_L)
    slam = dict(SLAM_BODY, **SLAM_R, **SLAM_L)
    attack = keyed('Attack', {
        0: at(),
        5: at(0, -0.01, 0.006, Spine=(6, 0, 0), Chest=(4, 0, 0), Head=(10, 0, 0),
              UpperArm_R=(90, -30, 0), Forearm_R=(70, 0, 30), UpperArm_L=(90, 30, 0), Forearm_L=(70, 0, -30)),
        10: at(0, -0.015, 0.012, hammer),                                                 # fists clasped overhead
        13: at(0, -0.018, 0.014, hammer, Spine=(14, 0, 0)),
        17: at(*SLAM_HIPS, slam, left=0.07, right=-0.02),                                 # the hammer blow (impact)
        19: at(SLAM_HIPS[0], SLAM_HIPS[1], SLAM_HIPS[2] - 0.006, slam, left=0.07, right=-0.02),
        25: at(0, 0.01, -0.006, left=0.04, right=-0.01, Spine=(-12, 0, 0), Chest=(-6, 0, 0), Head=(14, 0, 0),
               UpperArm_R=(30, -14, 0), Forearm_R=(30, 0, 8), UpperArm_L=(30, 14, 0), Forearm_L=(30, 0, -8)),
        34: at(),
    }, markers={'impact': 17})

    hit = keyed('Hit', {
        0: at(),
        4: at(0, -0.03, 0.004, left=0.0, right=-0.06, Spine=(10, 0, 0), Chest=(4, 0, -6), Head=(16, 0, 8),
              UpperArm_R=(20, -40, 0), Forearm_R=(30, 0, 0), UpperArm_L=(20, 40, 0), Forearm_L=(30, 0, 0)),
        9: at(0, 0.004, -0.008, left=0.0, right=-0.06, Spine=(-8, 0, 0), Head=(4, 0, -4)),
        16: at(),
    })

    fallen = dict(FALLEN_BODY, **PLANTED)

    def down(*layers, turrets=None, **o):
        """Kneeling on his fists; turrets: (R, L) {'rot', 'off'} specs once they have fallen."""
        p = pose(KNEEL, fallen, *layers, **o)
        extra = {}
        if turrets:
            for bone, spec in zip(('Turret_R', 'Turret_L'), turrets):
                p[bone] = spec['rot']
                extra[bone] = spec['off']
        return p, hips(*KNEEL_HIPS, **extra)

    def lifted(spec, dz):
        return {'rot': spec['rot'], 'off': (spec['off'][0], spec['off'][1], spec['off'][2] + dz)}

    defeat = keyed('Defeat', {
        0: at(),
        4: at(0, -0.025, 0.004, left=0.0, right=-0.05, Spine=(10, 0, 0), Head=(14, 0, 6), UpperArm_R=(14, -30, 0), UpperArm_L=(14, 30, 0)),
        7: at(0, -0.015, -0.012, left=0.07, right=-0.07, lift_r=0.05, Spine=(-4, 0, 0), Head=(2, 0, 0)),
        10: (pose(KNEEL, Spine=(-10, 0, 0), Head=(-4, 0, 0)), hips(KNEEL_HIPS[0], KNEEL_HIPS[1], KNEEL_HIPS[2] - 0.004)),   # drops to a knee
        15: down(),                                                                       # falls onto his fists
        19: down(Turret_R=(6, 0, -8), Turret_L=(-4, 0, 10)),                              # the turrets crack
        23: down(turrets=(TURRET_DOWN_R, TURRET_DOWN_L)),                                 # ...and fall
        25: down(turrets=(lifted(TURRET_DOWN_R, 0.015), lifted(TURRET_DOWN_L, 0.01))),
        28: down(turrets=(TURRET_DOWN_R, TURRET_DOWN_L)),
        36: down(turrets=(TURRET_DOWN_R, TURRET_DOWN_L), Head=(-14, 0, 6)),
        44: down(turrets=(TURRET_DOWN_R, TURRET_DOWN_L), Neck=(-8, 0, 0), Head=(-18, 0, 6)),
    })

    roar = dict(Spine=(10, 0, 0), Chest=(6, 0, 0), Head=(22, 0, 0),
                UpperArm_R=(150, -45, 0), Forearm_R=(25, 0, 0), UpperArm_L=(150, 45, 0), Forearm_L=(25, 0, 0))
    victory = keyed('Victory', {
        0: at(),
        5: at(0, 0, 0.004, BEAT_R, Spine=(2, 0, 0), Chest=(0, 0, -6)),                    # beats his chest
        8: at(0, 0, -0.002, BEAT_L, Spine=(2, 0, 0), Chest=(0, 0, 6)),
        11: at(0, 0, 0.004, BEAT_R, Spine=(2, 0, 0), Chest=(0, 0, -6)),
        14: at(0, 0, -0.002, BEAT_L, Spine=(2, 0, 0), Chest=(0, 0, 6)),
        20: at(0, -0.006, 0.012, **roar),                                                 # roars, fists high
        28: at(0, -0.006, 0.014, **{**roar, 'Head': (26, 0, 0)}),
        36: at(),
    })
    # F9 (CC-116): the throw. He stoops and tears a boulder out of the ground with his right fist
    # (grab), rears back with it high behind his head, the left arm aiming, then hurls it overhand
    # (release) and follows through. The boulder itself is the runtime's (it rides Hand_R from
    # `grab` to `release`, then flies to wherever the enemy stands).
    grab = dict(Spine=(-30, 0, 0), Chest=(-12, 0, 0), Head=(14, 0, 0),
                UpperArm_R=(42, -8, 0), Forearm_R=(14, 0, 0), UpperArm_L=(20, 20, 0), Forearm_L=(30, 0, -8))
    cock = dict(Spine=(14, 0, 0), Chest=(6, 0, 22), Head=(10, 0, -16),
                UpperArm_R=(152, -28, 0), Forearm_R=(74, 0, 0), UpperArm_L=(84, 18, 0), Forearm_L=(10, 0, 0))
    hurl = dict(Spine=(-20, 0, 0), Chest=(-8, 0, -20), Head=(12, 0, 12),
                UpperArm_R=(112, -10, 0), Forearm_R=(10, 0, 0), UpperArm_L=(-6, 30, 0), Forearm_L=(40, 0, 0))
    follow = dict(Spine=(-26, 0, 0), Chest=(-10, 0, -26), Head=(14, 0, 14),
                  UpperArm_R=(58, -12, 0), Forearm_R=(22, 0, 0), UpperArm_L=(-10, 30, 0), Forearm_L=(40, 0, 0))
    throw = keyed('Throw', {
        0: at(),
        7: at(0, 0.012, -0.014, left=0.05, right=0.0, **grab),                          # grabs the rock
        10: at(0, 0.004, -0.01, left=0.05, right=0.0, **{**grab, 'Spine': (-18, 0, 0), 'UpperArm_R': (60, -12, 0), 'Forearm_R': (40, 0, 0)}),
        15: at(0, -0.02, 0.008, left=0.0, right=-0.05, **cock),                          # reared back, aiming
        19: at(0, 0.03, -0.012, left=0.08, right=-0.03, **hurl),                         # release
        23: at(0, 0.035, -0.016, left=0.08, right=-0.03, **follow),
        34: at(),
    }, markers={'grab': 8, 'release': 19})

    # Phase B (CC-170): stone fortress brace for 2-beat clash duels.
    # Hunches behind both massive forearms raised across chest/parapet, absorbs shock, then opens.
    brace_arms = dict(UpperArm_R=(74, -22, 28), Forearm_R=(76, 0, 46), Hand_R=(14, 0, -24),
                      UpperArm_L=(74, 22, -28), Forearm_L=(76, 0, -46), Hand_L=(14, 0, 24))
    block = keyed('Block', {
        0: at(),
        4: at(0, -0.01, -0.016, left=0.04, right=-0.04, Spine=(-10, 0, 0), Chest=(-6, 0, 0), Head=(6, 0, 0), **brace_arms),
        7: at(0, -0.036, -0.012, left=0.03, right=-0.06, Spine=(6, 0, 0), Chest=(2, 0, 0), Head=(12, 0, 0),
              UpperArm_R=(82, -28, 22), Forearm_R=(82, 0, 42), Hand_R=(18, 0, -20),
              UpperArm_L=(82, 28, -22), Forearm_L=(82, 0, -42), Hand_L=(18, 0, 20)),
        13: at(0, -0.014, -0.014, left=0.04, right=-0.04, Spine=(-8, 0, 0), Chest=(-4, 0, 0), Head=(6, 0, 0), **brace_arms),
        20: at(),
    }, markers={'impact': 7})

    return [idle, move, attack, hit, defeat, victory, throw, block]
