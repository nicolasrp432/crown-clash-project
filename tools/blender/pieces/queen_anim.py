"""La Soberana — animation set (Idle, Move, Attack, Hit, Defeat, Victory).

Axis semantics and helpers: tools/blender/cc_anim.py (Euler degrees about ARMATURE axes; up-bones
+X leans back, +Z twists the front left; arms/legs/Cape +X swings forward; left arm +Y abducts,
right arm -Y abducts). Hips offsets are in-place body motion, never root motion.

The cape reaches almost to the base: whenever the torso leans back (or the cape swings forward)
its back hem drops, so those keys swing the Cape back by about the lean (the build's clearance
check fails otherwise).

Contact poses (fist on the hip, sword low ready, palm on the heart, the salute, the sword lying on
the base) were solved with tools/blender/pose_solve.py; specs in tools/blender/pieces/queen_poses/.

Clip intent (GAME_DESIGN: imposing, precise; dash, pirouette, combo and finisher):
  Idle     low ready, fist on the hip, weight on one leg; chin high, slow appraising looks.
  Move     the dash: a leaping glide, body forward, sword trailing low behind, cape streaming.
  Attack   combo and finisher: forehand cut, backhand cut, a full pirouette, deep lunge thrust (impact).
  Hit      recoils, palm to the heart, the coronet knocked askew.
  Defeat   falls to one knee, the sword slips onto the stone, she bows; the coronet slides askew.
  Victory  the salute (hilt before the chin, blade vertical), then a flourish down and out.
"""
from __future__ import annotations

from cc_anim import Kit
from cc_rig import Clip
from queen import PROPORTIONS

# --- Solved contact poses (pose_solve.py).
READY_R = {'Shoulder_R': (0, 0, 0), 'UpperArm_R': (5, -15, -11), 'Forearm_R': (39, 0, 40), 'Hand_R': (-50, 0, -50), 'Weapon_R': (-2, 29, -21)}
AKIMBO_L = {'Shoulder_L': (0, 0, 10), 'UpperArm_L': (12, 20, 6), 'Forearm_L': (33, -86, -45), 'Hand_L': (-12, 0, 0)}
HEART_L = {'Shoulder_L': (0, 0, 1), 'UpperArm_L': (48, -20, -8), 'Forearm_L': (8, -90, 0), 'Hand_L': (-60, 0, -48)}
BACKHAND_R = {'Shoulder_R': (0, 0, 2), 'UpperArm_R': (96, -30, -30), 'Forearm_R': (51, 0, -28), 'Hand_R': (-60, 0, -58), 'Weapon_R': (-9, 17, -7)}
THRUST_R = {'Shoulder_R': (0, 0, 13), 'UpperArm_R': (93, -33, -8), 'Forearm_R': (3, 0, -39), 'Hand_R': (-50, 0, -41), 'Weapon_R': (-33, 50, -24)}
SALUTE_R = {'Shoulder_R': (0, 0, 13), 'UpperArm_R': (57, -2, 8), 'Forearm_R': (73, 0, 45), 'Hand_R': (-25, 0, -49), 'Weapon_R': (0, 18, -1)}

BODY = {'Spine': (-2, 0, 0), 'Chest': (-3, 0, 4), 'Head': (6, 0, -6)}
GUARD = {**BODY, **READY_R, **AKIMBO_L}

R_FREE = {'Shoulder_R': (0, 0, 0), 'Hand_R': (0, 0, 0), 'Weapon_R': (0, 0, 0)}
L_FREE = {'Shoulder_L': (0, 0, 0), 'Hand_L': (0, 0, 0)}

_kit = Kit(PROPORTIONS, GUARD)
pose, hips, at, keyed = _kit.pose, Kit.hips, _kit.at, _kit.keyed

# Weight on the right leg, left foot a little forward (contrapposto).
STANCE = dict(dx=0.006, dy=-0.004, dz=-0.004, left=0.035, right=-0.012)


def stance(*layers, dz=0.0, **overrides):
    s = dict(STANCE)
    return at(s.pop('dx'), s.pop('dy'), s.pop('dz') + dz, *layers, **s, **overrides)


# One full turn on the Hips (Attack). Every key after the pirouette keeps -360 so the quaternion
# track never unwinds back through zero.
TURNED = {'Hips': (0, 0, -360)}

# Kneeling on the right knee (Defeat): knee cop on the stone under the hip, toes tucked; the left
# foot planted forward. Hip drop = thigh length above the knee; the hem stays above the base.
KNEEL_HIPS = (0.0, -0.01, -0.087)
KNEEL = {
    **{k: v for k, v in _kit.feet(*KNEEL_HIPS, left=0.14).items() if k.endswith('_L')},
    'Thigh_R': (0, -4, 0), 'Shin_R': (-138, 0, 0), 'Foot_R': (128, 0, 0),
}
BOWED = {'Spine': (-14, 0, 0), 'Chest': (-8, 0, 0)}
HANGING_R = {**R_FREE, 'UpperArm_R': (8, -10, 0), 'Forearm_R': (14, 0, 0)}
SWORD_DOWN = {'rot': (-23, 96, 0), 'off': (-0.048, -0.157, -0.176)}   # flat, diagonally before her right knee


def clips() -> list[Clip]:
    idle = keyed('Idle', {
        0: stance(),
        15: stance(dz=0.004, Chest=(-1, 0, 5), Head=(9, 0, -2), Cape=(2, 0, 0), Hand_R=(-46, 0, -50)),
        30: stance(Chest=(-3, 0, 8), Head=(5, 0, 14), Neck=(0, 0, 4), Cape=(-1, 0, 1), Weapon_R=(-4, 25, -21)),
        45: stance(dz=0.002, Chest=(-3, 0, 1), Head=(7, 0, -18), Neck=(0, 0, -5), Cape=(2, 0, -1)),
        60: stance(),
    }, loop=True)

    def glide(flutter):
        return at(0, 0, -0.025 + 0.006 * flutter, R_FREE, L_FREE, left=0.08, right=-0.07, lift_r=0.035 + 0.012 * flutter,
                  Spine=(-16 - flutter, 0, 0), Chest=(-6, 0, 0), Neck=(4, 0, 0), Head=(12 + flutter, 0, 0), Cape=(-30 - 6 * flutter, 0, 3 * flutter),
                  UpperArm_R=(-35, -18, 0), Forearm_R=(15, 0, 0), Weapon_R=(-130, 0, 0),
                  UpperArm_L=(40 + 2 * flutter, 30, 0), Forearm_L=(35, 0, 0))

    move = keyed('Move', {0: glide(0), 6: glide(1), 12: glide(0)}, loop=True)

    def spin(turn):
        return at(0, 0, 0.012, R_FREE, L_FREE, lift_l=0.018, lift_r=0.018,
                  Hips=(0, 0, turn), Spine=(-4, 0, 0), Chest=(0, 0, 0), Head=(6, 0, 0), Cape=(-34, 0, 0), Crown=(-3, 0, 0),
                  UpperArm_R=(0, -82, 0), Forearm_R=(4, 0, 0), Weapon_R=(-85, 0, 0),   # blade along the arm
                  UpperArm_L=(0, 72, 0), Forearm_L=(12, 0, 0))

    thrust = dict(Spine=(-14, 0, 0), Chest=(-4, 0, 12), Head=(10, 0, -8), Crown=(-4, 0, 0), Cape=(-24, 0, 0), **THRUST_R,
                  UpperArm_L=(-45, 55, 0), Forearm_L=(70, 0, 0))
    attack = keyed('Attack', {
        0: stance(),
        3: at(0, -0.025, 0.006, R_FREE, L_FREE, left=0.02, right=-0.03,
              Spine=(8, 0, 0), Chest=(4, 0, -20), Head=(2, 0, 16), Cape=(-16, 0, 0),
              UpperArm_R=(150, -30, 0), Forearm_R=(50, 0, 0), Weapon_R=(-60, 0, 0), UpperArm_L=(70, 20, 0), Forearm_L=(10, 0, 0)),
        6: at(0, 0.03, -0.02, R_FREE, L_FREE, left=0.08, right=-0.03,                         # forehand cut
              Spine=(-10, 0, 0), Chest=(-6, 0, 24), Head=(-2, 0, -14), Cape=(-10, 0, -6),
              UpperArm_R=(55, 25, 0), Forearm_R=(10, 0, 0), Weapon_R=(-70, 0, 0), UpperArm_L=(-30, 40, 0), Forearm_L=(30, 0, 0)),
        10: at(0, 0.035, -0.022, R_FREE, L_FREE, left=0.08, right=-0.03,                      # backhand cut
               Spine=(-6, 0, 0), Chest=(-4, 0, -26), Head=(0, 0, 16), Cape=(-8, 0, 8), **BACKHAND_R,
               UpperArm_L=(-20, 50, 0), Forearm_L=(30, 0, 0)),
        12: spin(-100), 14: spin(-230), 16: spin(-360),                                       # pirouette
        20: at(0, 0.055, -0.045, L_FREE, TURNED, left=-0.07, right=0.12, **thrust),  # finisher: lunge thrust (impact)
        23: at(0, 0.06, -0.047, L_FREE, TURNED, left=-0.07, right=0.12, **{**thrust, 'Spine': (-15, 0, 0)}),
        27: at(0, 0.02, -0.015, R_FREE, L_FREE, TURNED, left=-0.02, right=0.04,
               Spine=(-6, 0, 0), Chest=(-3, 0, 6), Head=(6, 0, -4), Cape=(-8, 0, 0),
               UpperArm_R=(40, -15, 0), Forearm_R=(40, 0, 20), Weapon_R=(-50, 10, -15), UpperArm_L=(5, 25, 0), Forearm_L=(40, -50, -30)),
        32: stance(TURNED),
    }, markers={'impact': 20})

    hit = keyed('Hit', {
        0: stance(),
        3: at(0, -0.035, 0.004, HEART_L, R_FREE, left=0.03, right=-0.02,
              Spine=(16, 0, 0), Chest=(8, 0, -16), Head=(18, 0, 12), Crown=(10, -8, 0), Cape=(-28, 0, 0),
              UpperArm_R=(20, -40, 0), Forearm_R=(30, 0, 0), Weapon_R=(-30, 0, 0)),
        7: at(0, 0.004, 0, HEART_L, R_FREE, left=0.035, right=-0.012,
              Spine=(-4, 0, 0), Chest=(-2, 0, 4), Head=(-4, 0, -4), Crown=(-6, 4, 0),
              UpperArm_R=(12, -25, 0), Forearm_R=(40, 0, 10), Weapon_R=(-20, 10, -10)),
        14: stance(),
    })

    knelt = (KNEEL, BOWED, HANGING_R, HEART_L)

    def kneeling(*layers, weapon=None, crown=None, **overrides):
        """Kneeling key (static body). weapon/crown: {'rot', 'off'} for the anchors."""
        o = {'Cape': (-22, 0, 0), **overrides}
        extra = {}
        for bone, spec in (('Weapon_R', weapon), ('Crown', crown)):
            if spec:
                o[bone] = spec['rot']
                extra[bone] = spec['off']
        return pose(*knelt, *layers, **o), hips(*KNEEL_HIPS, **extra)

    bounce = {'rot': SWORD_DOWN['rot'], 'off': tuple(a + d for a, d in zip(SWORD_DOWN['off'], (0.0, 0.004, 0.014)))}
    askew = {'rot': (0, 16, 4), 'off': (0.022, 0.0, -0.012)}
    slid = {'rot': (-4, 24, 8), 'off': (0.034, 0.006, -0.022)}
    defeat = keyed('Defeat', {
        0: stance(),
        4: at(0, -0.03, 0.004, HEART_L, R_FREE, left=0.03, right=-0.02,
              Spine=(14, 0, 0), Chest=(4, 0, -6), Head=(16, 0, 0), Crown=(8, 0, 0), Cape=(-22, 0, 0),
              UpperArm_R=(14, -30, 0), Forearm_R=(20, 0, 0), Weapon_R=(-40, 0, 0)),
        9: at(0, -0.015, -0.035, HEART_L, R_FREE, left=0.06, right=-0.05,
              Spine=(2, 0, 0), Head=(-2, 0, 0), Cape=(-6, 0, 0),
              UpperArm_R=(10, -14, 0), Forearm_R=(20, 0, 0), Weapon_R=(-30, 0, 8)),
        13: (pose(KNEEL, HEART_L, R_FREE, Spine=(-6, 0, 0), Head=(-8, 0, 0), Cape=(-18, 0, 0),
                  UpperArm_R=(8, -12, 0), Forearm_R=(16, 0, 0), Weapon_R=(-20, 0, 10)), hips(*KNEEL_HIPS)),
        15: kneeling(Weapon_R=(-14, 0, 22)),                     # the fingers open
        19: kneeling(weapon=SWORD_DOWN),                         # the sword strikes the stone...
        21: kneeling(weapon=bounce),                             # ...rattles...
        23: kneeling(weapon=SWORD_DOWN),                         # ...and lies still
        29: kneeling(weapon=SWORD_DOWN, crown=askew, Neck=(-6, 0, 0), Head=(-10, 0, -10)),
        37: kneeling(weapon=SWORD_DOWN, crown=slid, Neck=(-8, 0, 0), Head=(-14, 0, -14)),
        44: kneeling(weapon=SWORD_DOWN, crown=slid, Neck=(-8, 0, 0), Head=(-15, 0, -14)),
    })

    victory = keyed('Victory', {
        0: stance(),
        5: stance(R_FREE, dz=-0.02, Head=(-4, 0, 0), Cape=(-6, 0, 0), UpperArm_R=(40, -5, 0), Forearm_R=(90, 0, 0), Weapon_R=(-150, 0, 0)),
        10: stance(SALUTE_R, dz=0.01, Spine=(4, 0, 0), Chest=(0, 0, 0), Head=(10, 0, 0), Cape=(-6, 0, 0)),
        16: stance(SALUTE_R, dz=0.012, Spine=(4, 0, 0), Chest=(0, 0, 0), Head=(12, 0, 0), Cape=(-4, 0, 0)),
        22: stance(R_FREE, Chest=(-2, 0, -8), Head=(14, 0, -6), Cape=(-14, 0, -4),            # flourish down and out
                   UpperArm_R=(35, -55, 0), Forearm_R=(5, 0, 0), Weapon_R=(-110, 0, -20)),
        28: stance(R_FREE, dz=0.004, Chest=(-2, 0, -2), Head=(14, 0, 8), Cape=(-4, 0, 0),
                   UpperArm_R=(28, -50, 0), Forearm_R=(8, 0, 0), Weapon_R=(-108, 0, -20)),
        36: stance(),
    })

    # Phase B (CC-170): crisp fencer's parry for 2-beat clash duels.
    # Cape rotates backward whenever the torso leans back so the hem stays clear of the base.
    block = keyed('Block', {
        0: stance(),
        4: at(0, -0.014, -0.018, SALUTE_R, L_FREE, left=0.06, right=-0.04,
              Spine=(-4, 0, 0), Chest=(-2, 0, 18), Head=(6, 0, -14), Cape=(-14, 0, 0),
              UpperArm_L=(-18, 46, 0), Forearm_L=(44, 0, 0)),
        7: at(0, -0.042, -0.01, SALUTE_R, L_FREE, left=0.04, right=-0.06,
              Spine=(10, 0, 0), Chest=(6, 0, 24), Head=(12, 0, -18), Crown=(6, -4, 0), Cape=(-24, 0, 0),
              UpperArm_L=(-24, 54, 0), Forearm_L=(36, 0, 0)),
        13: at(0, -0.018, -0.014, SALUTE_R, L_FREE, left=0.05, right=-0.03,
               Spine=(-2, 0, 0), Chest=(-2, 0, 14), Head=(6, 0, -10), Cape=(-12, 0, 0),
               UpperArm_L=(-12, 40, 0), Forearm_L=(40, 0, 0)),
        20: stance(),
    }, markers={'impact': 7})

    return [idle, move, attack, hit, defeat, victory, block]
