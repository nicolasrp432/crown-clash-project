"""SLAM_R + SLAM_L (Attack impact): the hammer blow ends low before him, fists together at the height of
a pawn's helmet, knuckles first.
Body: rook_anim.SLAM_BODY with SLAM_HIPS."""
from _common import Vector, v, ARM
import rook_anim as R
BASE = dict(R.SLAM_BODY)
BASE_OFFSETS = {'Hips': R.SLAM_HIPS}
VARIABLES = ARM('R') + ARM('L')
DOWN = Vector((0, 0.35, -1)).normalized()
def objective(fk):
    c = 0.0
    for side, s in (('R', 1), ('L', -1)):
        c += (fk.mid(f'Hand_{side}') - Vector((s * 0.06, 0.32, 0.2))).length_squared * 100
        c += (fk.dir(f'Hand_{side}') - DOWN).length_squared * 0.3
        c += max(0.0, 0.18 - s * fk.head(f'Forearm_{side}').x) ** 2 * 30
    return c
def report(fk):
    print('HAND_R', v(fk.mid('Hand_R')), 'HAND_L', v(fk.mid('Hand_L')), 'TAIL_R', v(fk.tail('Hand_R')))
