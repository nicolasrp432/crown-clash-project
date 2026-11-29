"""HEART_L: left palm pressed to the bodice, over the heart (Hit, Defeat). Body: guard stance."""
from _common import Vector, v
BASE = {'Spine': (-2, 0, 0), 'Chest': (-3, 0, 4), 'Head': (6, 0, -6)}
VARIABLES = [('Shoulder_L', 2, -40, 20), ('UpperArm_L', 0, -20, 80), ('UpperArm_L', 1, -20, 60), ('UpperArm_L', 2, -60, 60),
             ('Forearm_L', 0, 0, 150), ('Forearm_L', 1, -90, 90), ('Forearm_L', 2, -90, 90), ('Hand_L', 0, -60, 60), ('Hand_L', 2, -60, 60)]
PALM = Vector((-0.045, 0.125, 0.575))
def objective(fk):
    c = (fk.mid('Hand_L') - PALM).length_squared * 150
    c += (fk.dir('Hand_L') - Vector((0.75, 0.05, -0.65)).normalized()).length_squared * 0.15   # fingers across the chest
    e = fk.head('Forearm_L')
    c += max(0.0, 0.17 + e.x) ** 2 * 40 + max(0.0, 0.03 - e.y) ** 2 * 10 + (e.z - 0.49) ** 2 * 20   # elbow low beside the body
    return c
def report(fk):
    print('HAND_L', v(fk.mid('Hand_L')), 'ELBOW_L', v(fk.head('Forearm_L')))
