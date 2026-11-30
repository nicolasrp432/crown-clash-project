"""HAMMER_R + HAMMER_L (Attack windup): both fists clasped overhead, elbows out, leaning back.
Body: rook_anim.HAMMER_BODY."""
from _common import Vector, v, ARM
import rook_anim as R
BASE = dict(R.HAMMER_BODY)
VARIABLES = ARM('R') + ARM('L')
def objective(fk):
    c = (fk.mid('Hand_R') - Vector((0.045, 0.02, 0.9))).length_squared * 100 + (fk.mid('Hand_L') - Vector((-0.045, 0.02, 0.9))).length_squared * 100
    for side, s in (('R', 1), ('L', -1)):
        e = fk.head(f'Forearm_{side}')
        c += max(0.0, 0.2 - s * e.x) ** 2 * 40
    return c
def report(fk):
    print('HAND_R', v(fk.mid('Hand_R')), 'HAND_L', v(fk.mid('Hand_L')), 'ELBOW_R', v(fk.head('Forearm_R')))
