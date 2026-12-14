"""El Monarca — animation set (Idle, Move, Attack, Hit, Defeat, Victory + Check).

Axis semantics are the same as pawn_anim.py (Euler degrees about ARMATURE axes):
  * up-bones (Spine, Chest, Neck, Head, Crown): +X leans back, +Y tilts right, +Z twists the front left.
  * down-bones (arms, legs, Cape): +X swings forward; left arm +Y abducts, right arm -Y abducts.
Hips offsets are in-place body motion (never root motion).

Contact poses (both hands on the hilt, the fist on the hip, the hand on the crown, the sword and
crown landing on the base) were solved with tools/blender/pose_solve.py and pasted here; the
solver specs are in tools/blender/pieces/king_poses/ (one per constant, see its README).

Clip intent:
  Idle     leans on his sword, both hands on the pommel, surveys the field (pompous).
  Move     solemn walk: chin up, fist on hip, sword shouldered, hips and cape sway.
  Attack   lifts the sword off the ground and delivers a heavy royal slash (impact marker).
  Hit      indignant recoil; the crown wobbles and a hand flies up to hold it.
  Defeat   surrender for checkmate: kneels, the sword drops before him, head bows, crown falls.
  Victory  sword to the sky, head thrown back in laughter.
  Check    alarmed loop: sword up, one hand clamping the crown, head darting left and right.
"""
from __future__ import annotations

from cc_anim import Kit
from cc_rig import Clip, leg_ik
from king import PROPORTIONS

# --- Solved contact poses (pose_solve.py). Body context: Spine -3, Chest -4, Head 4.
GUARD_ARMS = {
    'Shoulder_R': (0, 0, 22), 'UpperArm_R': (48, 17, 0), 'Forearm_R': (31, 0, 48), 'Hand_R': (-9, 0, -60),
    'Weapon_R': (-98, -65, -27),
    'Shoulder_L': (0, 0, -40), 'UpperArm_L': (40, 56, -30), 'Forearm_L': (56, 0, -17),
}
AKIMBO_L = {'Shoulder_L': (0, 0, -8), 'UpperArm_L': (2, 27, 4), 'Forearm_L': (55, -60, -64), 'Hand_L': (0, 0, 0)}
CROWN_HAND_L = {'Shoulder_L': (30, 0, -7), 'UpperArm_L': (143, 15, 21), 'Forearm_L': (19, 0, -68), 'Hand_L': (-1, 0, 0)}

R_FREE = {'Shoulder_R': (0, 0, 0), 'Hand_R': (0, 0, 0), 'Weapon_R': (0, 0, 0)}
L_FREE = {'Shoulder_L': (0, 0, 0), 'Hand_L': (0, 0, 0)}

GUARD = {'Spine': (-3, 0, 0), 'Chest': (-4, 0, 0), 'Head': (4, 0, 0), **GUARD_ARMS}

# Sword shouldered for walking / held up in alarm: solved so the blade passes OUTSIDE the face
# (x > 0.33 at eye height) instead of crossing it.
SHOULDERED_R = {'Shoulder_R': (0, 0, -20), 'UpperArm_R': (24, -21, -20), 'Forearm_R': (76, 0, 60), 'Hand_R': (-60, 0, 60),
                'Weapon_R': (-80, -90, -48)}
RAISED_R = {'Shoulder_R': (0, 0, 12), 'UpperArm_R': (48, -19, -60), 'Forearm_R': (72, 0, 60), 'Hand_R': (60, 0, 9),
            'Weapon_R': (-8, -55, -68)}


_kit = Kit(PROPORTIONS, GUARD)
pose, hips, feet, at, keyed = _kit.pose, Kit.hips, _kit.feet, _kit.at, _kit.keyed


# Genuflection on the right knee (Defeat): left foot planted forward (IK), right knee on the base
# directly under the hip, toes tucked. Hip drop = thigh length above the knee pad.
KNEEL_DROP = -0.085
KNEEL_HIPS = (0.0, -0.01, KNEEL_DROP)
KNEEL = {
    **leg_ik(PROPORTIONS, 'L', KNEEL_HIPS, foot_y=0.14),
    # Toes tucked: the shin rises behind the knee so the pointed shoe stands on its tip.
    'Thigh_R': (0, -4, 0), 'Shin_R': (-138, 0, 0), 'Foot_R': (128, 0, 0),
}
BOWED = {'Spine': (-16, 0, 0), 'Chest': (-10, 0, 0)}
HANGING = {**R_FREE, **L_FREE, 'UpperArm_R': (10, -8, 0), 'Forearm_R': (14, 0, 0), 'UpperArm_L': (10, 8, 0), 'Forearm_L': (14, 0, 0)}
HEAD_BOW = {'Neck': (-14, 0, 0), 'Head': (-30, 0, 8)}
# Surrender contact poses, solved with pose_solve.py on the kneeling, bowed body (static from frame 19,
# so the sword lying on the base never slides with the hand it is parented to).
SWORD_DOWN = {'rot': (35, 77, 112), 'off': (-0.067, 0.185, -0.15)}   # flat, across the front of the base
CROWN_TOUCH_L = {'Shoulder_L': (55, 0, -10), 'UpperArm_L': (62, 125, 6), 'Forearm_L': (47, 0, 44)}
CROWN_LIFT_L = {'Shoulder_L': (55, 0, 4), 'UpperArm_L': (70, 97, 4), 'Forearm_L': (48, 0, 35)}
CROWN_LIFT = {'rot': (34, -35, 2), 'off': (-0.051, -0.034, 0.07)}
CROWN_OFFER_L = {'Shoulder_L': (-16, 0, -24), 'UpperArm_L': (21, 47, -35), 'Forearm_L': (52, 0, 70)}
CROWN_OFFER = {'rot': (43, 1, -4), 'off': (-0.015, 0.314, -0.073)}  # held out low, tilted to show it


def clips() -> list[Clip]:
    idle = keyed('Idle', {
        0: at(),
        15: at(0, 0, 0.004, Chest=(-2, 0, 0), Head=(9, 0, 4), Cape=(2, 0, 0)),
        30: at(0.004, 0, 0, Head=(6, 0, 20), Neck=(0, 0, 6), Cape=(-1, 0, 1)),
        45: at(-0.004, 0, 0.002, Chest=(-3, 0, 0), Head=(5, 0, -16), Neck=(0, 0, -5), Cape=(2, 0, -1)),
        60: at(),
    }, loop=True)

    def walk(side, lead_l):
        # side: hips roll towards the planted foot (the pompous waddle); lead foot ahead.
        return at(-0.008 * side, 0, -0.01, SHOULDERED_R, AKIMBO_L,
                  left=0.035 if lead_l else -0.03, right=-0.03 if lead_l else 0.035,
                  Spine=(4, 0, 0), Chest=(2, 0, side * 4), Head=(8, 0, -side * 3), Cape=(-8, 0, side * 3))

    def passing(swing_l):
        return at(0, 0, 0.006, SHOULDERED_R, AKIMBO_L, lift_l=0.03 if swing_l else 0.0, lift_r=0.0 if swing_l else 0.03,
                  Spine=(5, 0, 0), Chest=(3, 0, 0), Head=(9, 0, 0), Cape=(-11, 0, 0))

    move = keyed('Move', {0: walk(1, True), 5: passing(False), 10: walk(-1, False), 15: passing(True), 20: walk(1, True)}, loop=True)

    attack = keyed('Attack', {
        0: at(),
        5: at(0, -0.02, 0.01, R_FREE, L_FREE, lift_l=0.02,
              Spine=(6, 0, 0), Chest=(6, 0, -22), Head=(0, 0, 14), Crown=(-4, 0, 0), Cape=(4, 0, 0),
              UpperArm_R=(150, -25, 0), Forearm_R=(60, 0, 0), Weapon_R=(-72, 0, 0), UpperArm_L=(-12, 34, 0), Forearm_L=(40, 0, 0)),
        10: at(0, 0.035, -0.025, R_FREE, L_FREE, left=0.11, right=-0.02,
               Spine=(-14, 0, 0), Chest=(-10, 0, 16), Head=(-4, 0, -10), Crown=(8, 0, -4), Cape=(-14, 0, 0),
               UpperArm_R=(95, 5, 0), Forearm_R=(10, 0, 0), Weapon_R=(-60, 0, 0), UpperArm_L=(-28, 38, 0), Forearm_L=(30, 0, 0)),
        14: at(0, 0.03, -0.02, R_FREE, L_FREE, left=0.11, right=-0.02,
               Spine=(-10, 0, 0), Chest=(-8, 0, 28), Head=(-2, 0, -6), Crown=(-3, 0, 2), Cape=(-8, 0, 0),
               UpperArm_R=(45, 10, 0), Forearm_R=(5, 0, 0), Weapon_R=(-95, 0, 0), UpperArm_L=(-16, 30, 0), Forearm_L=(36, 0, 0)),
        19: at(0, 0.01, -0.006, left=0.05, lift_l=0.015),
        24: at(),
    }, markers={'impact': 10})

    hit = keyed('Hit', {
        0: at(),
        3: at(0, -0.04, 0.004, CROWN_HAND_L, R_FREE, Spine=(18, 0, 0), Chest=(8, 0, 14), Head=(20, 0, -10), Crown=(16, 10, 0), Cape=(8, 0, 0),
              UpperArm_R=(10, -35, 0), Forearm_R=(35, 0, 0), Weapon_R=(-20, 0, 0)),
        7: at(0, 0.006, 0, CROWN_HAND_L, R_FREE, Spine=(-6, 0, 0), Chest=(-2, 0, -4), Head=(-6, 0, 4), Crown=(-8, -5, 0), Cape=(-4, 0, 0),
              UpperArm_R=(14, -20, 0), Forearm_R=(40, 0, 0), Weapon_R=(-10, 0, 0)),
        14: at(),
    })

    knelt = (HANGING, KNEEL, BOWED)

    def kneeling(*layers, weapon=None, crown=None, **overrides):
        """Kneeling key (static body). weapon/crown: {'rot', 'off'} for the anchors."""
        o = dict(overrides)
        extra = {}
        for bone, spec in (('Weapon_R', weapon), ('Crown', crown)):
            if spec:
                o[bone] = spec['rot']
                extra[bone] = spec['off']
        return pose(*knelt, *layers, Cape=(-10, 0, 0), **o), hips(*KNEEL_HIPS, **extra)

    bounce = {'rot': (32, 74, 110), 'off': tuple(a + d for a, d in zip(SWORD_DOWN['off'], (0.0, 0.004, 0.014)))}
    defeat = keyed('Defeat', {
        0: at(),
        5: at(0, -0.03, 0.004, Spine=(14, 0, 0), Chest=(2, 0, 0), Head=(16, 0, 0), Crown=(10, 0, 0), Cape=(6, 0, 0)),
        9: at(0, -0.02, -0.04, R_FREE, L_FREE, left=0.07, right=-0.06, Spine=(4, 0, 0), Head=(4, 0, 0), Crown=(2, 0, 0),
              UpperArm_R=(20, -10, 0), Forearm_R=(30, 0, 0), UpperArm_L=(16, 10, 0), Forearm_L=(24, 0, 0)),
        12: (pose(KNEEL, R_FREE, L_FREE, Spine=(-8, 0, 0), Head=(-6, 0, 0), Crown=(-4, 0, 0), Cape=(-6, 0, 0),
                  UpperArm_R=(14, -9, 0), Forearm_R=(20, 0, 0), UpperArm_L=(12, 8, 0), Forearm_L=(18, 0, 0)), hips(*KNEEL_HIPS)),
        14: kneeling(Weapon_R=(-14, 0, 6)),                     # the fingers open
        19: kneeling(weapon=SWORD_DOWN),                        # the sword hits the stone...
        21: kneeling(weapon=bounce),                            # ...rattles...
        23: kneeling(weapon=SWORD_DOWN),                        # ...and lies still
        28: kneeling(CROWN_TOUCH_L, weapon=SWORD_DOWN, Neck=(-6, 0, 0), Head=(-8, 0, 0)),
        34: kneeling(CROWN_LIFT_L, weapon=SWORD_DOWN, crown=CROWN_LIFT, Neck=(-8, 0, 0), Head=(-12, 0, 0)),
        42: kneeling(CROWN_OFFER_L, HEAD_BOW, weapon=SWORD_DOWN, crown=CROWN_OFFER),
        48: kneeling(CROWN_OFFER_L, HEAD_BOW, weapon=SWORD_DOWN, crown=CROWN_OFFER),
    })

    victory = keyed('Victory', {
        0: at(),
        6: at(0, 0, -0.03, R_FREE, AKIMBO_L, Spine=(-8, 0, 0), UpperArm_R=(40, -10, 0), Forearm_R=(50, 0, 0), Weapon_R=(-30, 0, 0), Cape=(4, 0, 0)),
        13: at(0, 0, 0.02, R_FREE, AKIMBO_L, Spine=(6, 0, 0), Chest=(10, 0, 0), Head=(20, 0, 0), Crown=(-6, 0, 0), Cape=(-12, 0, 0),
               UpperArm_R=(170, -12, 0), Forearm_R=(0, 0, 0), Weapon_R=(-82, 0, 0)),
        19: at(0, 0, 0.006, R_FREE, AKIMBO_L, Spine=(5, 0, 0), Chest=(8, 0, 0), Head=(14, 0, 10), Crown=(-3, 0, 0), Cape=(-8, 0, 0),
               UpperArm_R=(164, -16, 0), Forearm_R=(6, 0, 0), Weapon_R=(-84, 0, 0)),
        24: at(0, 0, 0.01, R_FREE, AKIMBO_L, Spine=(6, 0, 0), Chest=(9, 0, 0), Head=(16, 0, -8), Crown=(-4, 0, 0), Cape=(-9, 0, 0),
               UpperArm_R=(166, -14, 0), Forearm_R=(4, 0, 0), Weapon_R=(-83, 0, 0)),
        32: at(),
    })

    def alarmed(look, twist=0, dz=-0.022):
        return at(0, 0, dz, RAISED_R, CROWN_HAND_L, Spine=(-6, 0, 0), Chest=(-2, 0, twist), Head=(2, 0, look), Neck=(0, 0, look * 0.3),
                  Crown=(0, -look * 0.1, 0), Cape=(2, 0, 0))

    check = keyed('Check', {
        0: alarmed(24, 6), 6: alarmed(26, 6), 9: alarmed(-22, -6, -0.019), 15: alarmed(-24, -6),
        18: alarmed(20, 4), 24: alarmed(22, 4), 27: alarmed(-26, -6, -0.019), 33: alarmed(-24, -6), 36: alarmed(24, 6),
    }, loop=True)

    # F9 (CC-116): the royal cleave. The sword goes up over his head (crown tipping back), he rises on
    # his toes, then brings it straight down in front of him with all his weight (impact), deep in a
    # lunge, cape flying, and straightens up with dignity.
    overhead = dict(UpperArm_R=(172, -8, 0), Forearm_R=(28, 0, 0), Weapon_R=(-55, 0, 0), UpperArm_L=(70, 56, 0), Forearm_L=(30, 0, 0))
    chop = dict(UpperArm_R=(82, 2, 0), Forearm_R=(10, 0, 0), Weapon_R=(-44, 0, 0), UpperArm_L=(-20, 44, 0), Forearm_L=(36, 0, 0))
    cleave = keyed('Cleave', {
        0: at(),
        6: at(0, -0.025, 0.012, R_FREE, L_FREE, lift_l=0.01, Spine=(12, 0, 0), Chest=(8, 0, 0), Head=(10, 0, 0),
              Crown=(6, 0, 0), Cape=(10, 0, 0), **overhead),
        10: at(0, -0.02, 0.02, R_FREE, L_FREE, Spine=(14, 0, 0), Chest=(10, 0, 0), Head=(12, 0, 0),
               Crown=(8, 0, 0), Cape=(14, 0, 0), **{**overhead, 'UpperArm_R': (180, -6, 0)}),
        13: at(0, 0.045, -0.04, R_FREE, L_FREE, left=0.12, right=-0.03, Spine=(-26, 0, 0), Chest=(-10, 0, 0), Head=(14, 0, 0),
               Crown=(-6, 0, 0), Cape=(-24, 0, 0), **chop),
        17: at(0, 0.04, -0.036, R_FREE, L_FREE, left=0.12, right=-0.03, Spine=(-22, 0, 0), Chest=(-8, 0, 0), Head=(10, 0, 0),
               Crown=(-3, 0, 0), Cape=(-12, 0, 0), **{**chop, 'Weapon_R': (-54, 0, 0)}),
        24: at(0, 0.012, -0.008, left=0.05, lift_l=0.015),
        30: at(),
    }, markers={'impact': 13})

    # Phase B (CC-170): royal cross-guard parry for 2-beat clash duels.
    parry_r = dict(UpperArm_R=(84, -8, 0), Forearm_R=(64, 0, 48), Weapon_R=(-62, -24, -42))
    parry_l = dict(UpperArm_L=(44, 24, 0), Forearm_L=(58, 0, -34))
    block = keyed('Block', {
        0: at(),
        4: at(0, -0.015, -0.02, R_FREE, L_FREE, left=0.05, right=-0.04,
              Spine=(-6, 0, 0), Chest=(-4, 0, 16), Head=(4, 0, -12), Crown=(-2, 0, 0), Cape=(-8, 0, 0), **parry_r, **parry_l),
        7: at(0, -0.045, -0.012, R_FREE, L_FREE, left=0.04, right=-0.06,
              Spine=(10, 0, 0), Chest=(6, 0, 22), Head=(12, 0, -14), Crown=(8, 4, 0), Cape=(6, 0, 0),
              UpperArm_R=(96, -16, 0), Forearm_R=(70, 0, 42), Weapon_R=(-54, -20, -36),
              UpperArm_L=(52, 30, 0), Forearm_L=(52, 0, -28)),
        13: at(0, -0.02, -0.016, R_FREE, L_FREE, left=0.05, right=-0.04,
               Spine=(-4, 0, 0), Chest=(-2, 0, 14), Head=(4, 0, -10), Crown=(0, 0, 0), Cape=(-6, 0, 0), **parry_r, **parry_l),
        20: at(),
    }, markers={'impact': 7})

    return [idle, move, attack, hit, defeat, victory, check, cleave, block]
