"""El Recluta — animation set (Idle, Move, Attack, Hit, Defeat, Victory, Bash).

Poses are Euler degrees about ARMATURE axes (cc_rig converts to bone-local quaternions):
  * up-bones (Spine, Chest, Neck, Head): +X leans back, +Y tilts to the right, +Z twists the front left.
  * down-bones (arms, legs): +X swings forward; on the left arm +Y abducts, on the right use -Y.
  * Weapon_R points forward when the arm hangs; blade angle from "down" ~ arm swing + 90 + Weapon_R.X.
Hips offsets are armature-space translations (in-place body motion, never root motion).
Attack declares its impact frame; it is exported to the manifest as `impactTime`.
"""
from __future__ import annotations

from cc_rig import Clip

GUARD = {
    'Spine': (-4, 0, 0), 'Chest': (0, 0, -8), 'Head': (4, 0, 6),
    'UpperArm_L': (22, 12, 0), 'Forearm_L': (62, 0, -22),
    # The shield hangs from the forearm: counter-rotate so its face stays upright in guard.
    'Shield_L': (-80, 0, 0),
    'UpperArm_R': (15, -10, 0), 'Forearm_R': (55, 0, 10),
    'Thigh_L': (12, 0, 0), 'Shin_L': (-20, 0, 0), 'Foot_L': (8, 0, 0),
    'Thigh_R': (12, 0, 0), 'Shin_R': (-20, 0, 0), 'Foot_R': (8, 0, 0),
}
GUARD_HIPS = (0, -0.011, -0.004)


def pose(**overrides):
    p = dict(GUARD)
    p.update({k: v for k, v in overrides.items()})
    return p


def hips(dx=0.0, dy=0.0, dz=0.0):
    return {'Hips': (GUARD_HIPS[0] + dx, GUARD_HIPS[1] + dy, GUARD_HIPS[2] + dz)}


def clips() -> list[Clip]:
    idle = Clip('Idle', loop=True, keys={
        0: pose(),
        12: pose(Chest=(2, 0, -8), Shoulder_L=(0, 3, 0), Shoulder_R=(0, -3, 0), Hips=(0, 2, 0), Head=(3, 0, 10)),
        24: pose(Forearm_L=(66, 0, -22), Hips=(0, -1.5, 0), Head=(5, 0, 2)),
        36: pose(Chest=(2, 0, -9), Shoulder_L=(0, 2, 0), Shoulder_R=(0, -2, 0), Head=(4, 0, -2), Forearm_R=(58, 0, 10)),
        48: pose(),
    }, offsets={0: hips(), 12: hips(dx=0.006, dz=-0.003), 24: hips(dz=-0.001), 36: hips(dx=-0.005, dz=-0.003), 48: hips()})

    def step(lead, trail):
        return pose(**{
            'Spine': (-9, 0, 0), 'Head': (6, 0, 0),
            f'Thigh_{lead}': (30, 0, 0), f'Shin_{lead}': (-12, 0, 0), f'Foot_{lead}': (-12, 0, 0),
            f'Thigh_{trail}': (-14, 0, 0), f'Shin_{trail}': (-24, 0, 0), f'Foot_{trail}': (14, 0, 0),
            'UpperArm_R': (24, -10, 0),
        })

    def lift(swing, plant):
        return pose(**{
            'Spine': (-7, 0, 0), 'Head': (4, 0, 0),
            f'Thigh_{swing}': (28, 0, 0), f'Shin_{swing}': (-58, 0, 0), f'Foot_{swing}': (22, 0, 0),
            f'Thigh_{plant}': (4, 0, 0), f'Shin_{plant}': (-8, 0, 0), f'Foot_{plant}': (4, 0, 0),
            'UpperArm_R': (10, -10, 0),
        })

    move = Clip('Move', loop=True, keys={
        0: step('L', 'R'), 4: lift('R', 'L'), 8: step('R', 'L'), 12: lift('L', 'R'), 16: step('L', 'R'),
    }, offsets={0: hips(dz=-0.014), 4: hips(dz=0.012), 8: hips(dz=-0.014), 12: hips(dz=0.012), 16: hips(dz=-0.014)})

    attack = Clip('Attack', markers={'impact': 9}, keys={
        0: pose(),
        5: pose(Spine=(6, 0, 0), Chest=(4, 0, 26), Head=(0, 0, -16),
                UpperArm_R=(150, -22, 0), Forearm_R=(62, 0, 0), Weapon_R=(-72, 0, 0),
                Thigh_L=(22, 0, 0), Shin_L=(-30, 0, 0), Foot_L=(8, 0, 0)),
        9: pose(Spine=(-16, 0, 0), Chest=(-10, 0, -14), Head=(-4, 0, 10),
                UpperArm_R=(92, 4, 0), Forearm_R=(12, 0, 0), Weapon_R=(-58, 0, 0),
                Thigh_L=(36, 0, 0), Shin_L=(-34, 0, 0), Foot_L=(-2, 0, 0),
                Thigh_R=(-22, 0, 0), Shin_R=(-10, 0, 0), Foot_R=(32, 0, 0)),
        13: pose(Spine=(-12, 0, 0), Chest=(-8, 0, -32), UpperArm_R=(40, 10, 0), Forearm_R=(4, 0, 0), Weapon_R=(-96, 0, 0),
                 Thigh_L=(30, 0, 0), Shin_L=(-30, 0, 0), Thigh_R=(-16, 0, 0), Foot_R=(26, 0, 0)),
        22: pose(),
    }, offsets={0: hips(), 5: hips(dy=-0.02, dz=-0.02), 9: hips(dy=0.035, dz=-0.03), 13: hips(dy=0.03, dz=-0.025), 22: hips()})

    hit = Clip('Hit', keys={
        0: pose(),
        3: pose(Spine=(20, 0, 0), Chest=(10, 0, 16), Head=(22, 0, -12),
                UpperArm_L=(40, 34, 0), Forearm_L=(40, 0, -10), UpperArm_R=(5, -32, 0), Forearm_R=(30, 0, 0)),
        7: pose(Spine=(-6, 0, 0), Chest=(-2, 0, -4), Head=(-6, 0, 4)),
        14: pose(),
    }, offsets={0: hips(), 3: hips(dy=-0.04, dz=0.004), 7: hips(dy=0.006), 14: hips()})

    slump = dict(Spine=(-34, 0, 0), Chest=(-14, 0, 0), Head=(-36, 0, 14),
                 Thigh_L=(78, 6, 0), Shin_L=(-118, 0, 0), Foot_L=(40, 0, 0),
                 Thigh_R=(72, -6, 0), Shin_R=(-116, 0, 0), Foot_R=(44, 0, 0),
                 UpperArm_L=(4, 22, 0), Forearm_L=(18, 0, 0), UpperArm_R=(-6, -16, 0), Forearm_R=(12, 0, 0),
                 Weapon_R=(-84, 0, 32))
    defeat = Clip('Defeat', keys={
        0: pose(),
        4: pose(Spine=(26, 0, 0), Chest=(8, 0, 12), Head=(28, 0, 0),
                UpperArm_L=(30, 40, 0), UpperArm_R=(30, -40, 0), Forearm_R=(20, 0, 0)),
        12: pose(Spine=(-8, 0, 0), Head=(-10, 0, 0), Thigh_L=(70, 5, 0), Shin_L=(-112, 0, 0), Foot_L=(42, 0, 0),
                 Thigh_R=(66, -5, 0), Shin_R=(-110, 0, 0), Foot_R=(44, 0, 0),
                 UpperArm_R=(-4, -18, 0), Forearm_R=(10, 0, 0), Weapon_R=(-40, 0, 0)),
        20: pose(**slump),
        32: pose(**{**slump, 'Head': (-44, 0, 20), 'Spine': (-38, 0, 0)}),
    }, offsets={
        0: hips(), 4: hips(dy=-0.05, dz=0.01), 12: hips(dy=-0.03, dz=-0.11),
        20: {**hips(dy=-0.015, dz=-0.125), 'Weapon_R': (0.02, 0.06, -0.21)},
        32: {**hips(dy=-0.015, dz=-0.13), 'Weapon_R': (0.02, 0.07, -0.22)},
    })

    victory = Clip('Victory', keys={
        0: pose(),
        6: pose(Spine=(-10, 0, 0), UpperArm_R=(22, -10, 0), Thigh_L=(26, 0, 0), Shin_L=(-46, 0, 0), Foot_L=(20, 0, 0),
                Thigh_R=(26, 0, 0), Shin_R=(-46, 0, 0), Foot_R=(20, 0, 0)),
        12: pose(Spine=(6, 0, 0), Chest=(8, 0, 0), Head=(16, 0, 0), UpperArm_R=(172, -12, 0), Forearm_R=(0, 0, 0),
                 Weapon_R=(-82, 0, 0), UpperArm_L=(30, 26, 0), Forearm_L=(50, 0, -10),
                 Thigh_L=(0, 0, 0), Shin_L=(0, 0, 0), Foot_L=(0, 0, 0), Thigh_R=(0, 0, 0), Shin_R=(0, 0, 0), Foot_R=(0, 0, 0)),
        18: pose(Spine=(4, 0, 0), Chest=(6, 0, 0), Head=(10, 0, 12), UpperArm_R=(164, -16, 0), Forearm_R=(6, 0, 0), Weapon_R=(-84, 0, 0),
                 UpperArm_L=(28, 24, 0), Forearm_L=(54, 0, -12)),
        28: pose(),
    }, offsets={0: hips(), 6: hips(dz=-0.035), 12: hips(dz=0.02), 18: hips(dz=0.004), 28: hips()})

    # F9 (CC-116): a shield bash. He tucks in behind the shield, sword drawn back, then drives off the
    # back foot and rams the shield's face into the enemy (impact), and recovers.
    # Shield presented face-on (the arm set that keeps the boss pointing at the enemy), raised a little
    # higher for the ram; the bash itself is carried by the body: crouch, then the drive off the back foot.
    shield_up = dict(UpperArm_L=(18, 22, 0), Forearm_L=(78, 0, -30), Shield_L=(-90, 0, 0))
    shield_ram = dict(UpperArm_L=(34, 18, 0), Forearm_L=(70, 0, -28), Shield_L=(-98, 0, 0))
    sword_back = dict(UpperArm_R=(-14, -24, 0), Forearm_R=(60, 0, 6), Weapon_R=(-56, 0, 0))
    bash = Clip('Bash', markers={'impact': 10}, keys={
        0: pose(),
        5: pose(Spine=(8, 0, 0), Chest=(0, 0, -22), Head=(-4, 0, 16), **shield_up, **sword_back,
                Thigh_L=(30, 0, 0), Shin_L=(-50, 0, 0), Foot_L=(18, 0, 0),
                Thigh_R=(24, 0, 0), Shin_R=(-48, 0, 0), Foot_R=(22, 0, 0)),
        10: pose(Spine=(-22, 0, 0), Chest=(-8, 0, -26), Head=(12, 0, 18), **shield_ram, **sword_back,
                 Thigh_L=(42, 0, 0), Shin_L=(-30, 0, 0), Foot_L=(-8, 0, 0),
                 Thigh_R=(-26, 0, 0), Shin_R=(-8, 0, 0), Foot_R=(34, 0, 0)),
        13: pose(Spine=(-16, 0, 0), Chest=(-5, 0, -22), Head=(9, 0, 15), **shield_ram, **sword_back,
                 Thigh_L=(36, 0, 0), Shin_L=(-30, 0, 0), Thigh_R=(-20, 0, 0), Foot_R=(28, 0, 0)),
        24: pose(),
    }, offsets={0: hips(), 5: hips(dy=-0.025, dz=-0.035), 10: hips(dy=0.075, dz=-0.032), 13: hips(dy=0.068, dz=-0.028), 24: hips()})

    # Phase B (CC-170): active shield block for 2-beat clash duels.
    # Raises the shield high in a compact crouch, absorbs the clash blow with a short recoil, then steadies.
    block = Clip('Block', markers={'impact': 7}, keys={
        0: pose(),
        4: pose(Spine=(-8, 0, 0), Chest=(-4, 0, -24), Head=(6, 0, 18),
                UpperArm_L=(30, 14, 0), Forearm_L=(82, 0, -34), Shield_L=(-94, 0, 0),
                UpperArm_R=(6, -18, 0), Forearm_R=(64, 0, 14), Weapon_R=(-48, 0, 0),
                Thigh_L=(28, 0, 0), Shin_L=(-46, 0, 0), Foot_L=(18, 0, 0),
                Thigh_R=(18, 0, 0), Shin_R=(-36, 0, 0), Foot_R=(18, 0, 0)),
        7: pose(Spine=(10, 0, 0), Chest=(6, 0, -14), Head=(12, 0, 12),
                UpperArm_L=(36, 22, 0), Forearm_L=(86, 0, -28), Shield_L=(-88, 0, 0),
                UpperArm_R=(-4, -24, 0), Forearm_R=(54, 0, 10), Weapon_R=(-42, 0, 0),
                Thigh_L=(22, 0, 0), Shin_L=(-36, 0, 0), Foot_L=(14, 0, 0),
                Thigh_R=(26, 0, 0), Shin_R=(-46, 0, 0), Foot_R=(20, 0, 0)),
        12: pose(Spine=(-6, 0, 0), Chest=(-2, 0, -20), Head=(4, 0, 16),
                 UpperArm_L=(28, 16, 0), Forearm_L=(78, 0, -30), Shield_L=(-92, 0, 0),
                 UpperArm_R=(10, -14, 0), Forearm_R=(60, 0, 12), Weapon_R=(-52, 0, 0),
                 Thigh_L=(24, 0, 0), Shin_L=(-40, 0, 0), Foot_L=(16, 0, 0),
                 Thigh_R=(20, 0, 0), Shin_R=(-38, 0, 0), Foot_R=(18, 0, 0)),
        20: pose(),
    }, offsets={0: hips(), 4: hips(dy=-0.01, dz=-0.028), 7: hips(dy=-0.042, dz=-0.02), 12: hips(dy=-0.02, dz=-0.024), 20: hips()})

    return [idle, move, attack, hit, defeat, victory, bash, block]
