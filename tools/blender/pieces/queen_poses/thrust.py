"""THRUST_R: the finisher (Attack f20, impact): arm fully extended, blade level at the target's chest.
Body: deep lunge (hips forward/down), Spine -14, Chest (-4,0,12), after the full turn."""
from _common import Vector, v
BASE = {'Spine': (-14, 0, 0), 'Chest': (-4, 0, 12), 'Head': (10, 0, -8)}
BASE_OFFSETS = {'Hips': (0, 0.055, -0.045)}
VARIABLES = [('Shoulder_R', 2, -10, 40), ('UpperArm_R', 0, 40, 130), ('UpperArm_R', 1, -40, 30), ('UpperArm_R', 2, -40, 40),
             ('Forearm_R', 0, 0, 40), ('Forearm_R', 2, -40, 40), ('Hand_R', 0, -50, 50), ('Hand_R', 2, -50, 50),
             ('Weapon_R', 0, -180, 180), ('Weapon_R', 1, -90, 90), ('Weapon_R', 2, -90, 90)]
HAND = Vector((0.1, 0.43, 0.53)); BLADE = Vector((-0.08, 1, 0.03)).normalized()
def objective(fk):
    c = (fk.mid('Hand_R') - HAND).length_squared * 100 + (fk.dir('Weapon_R') - BLADE).length_squared * 2
    return c
def report(fk):
    print('HAND', v(fk.mid('Hand_R')), 'TIP', v(fk.head('Weapon_R') + fk.dir('Weapon_R') * 0.5))
