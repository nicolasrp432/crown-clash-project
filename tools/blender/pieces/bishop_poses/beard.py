"""BEARD_L: the left hand strokes the beard (Idle: calculating). Body: guard + head tilt."""
from _common import Vector, v, elbows_out
import bishop_anim as B
BASE = {**B.GUARD, 'Head': (-2, 0, 6), 'Neck': (0, 0, 4)}
VARIABLES = [('UpperArm_L', 0, -30, 90), ('UpperArm_L', 1, -10, 60), ('UpperArm_L', 2, -60, 60),
             ('Forearm_L', 0, 0, 150), ('Forearm_L', 1, -90, 90), ('Forearm_L', 2, -90, 90), ('Hand_L', 0, -60, 60), ('Hand_L', 2, -60, 60)]
PALM = Vector((-0.012, 0.158, 0.655)); FINGERS = Vector((0.25, 0.1, -1)).normalized()
def objective(fk):
    c = (fk.mid('Hand_L') - PALM).length_squared * 120 + (fk.dir('Hand_L') - FINGERS).length_squared * 0.2
    e = fk.head('Forearm_L')
    c += ((e.x + 0.15) ** 2 + (e.z - 0.53) ** 2) * 10 + max(0.0, 0.05 - e.y) ** 2 * 10
    return c
def report(fk):
    print('PALM', v(fk.mid('Hand_L')), 'ELBOW_L', v(fk.head('Forearm_L')))
