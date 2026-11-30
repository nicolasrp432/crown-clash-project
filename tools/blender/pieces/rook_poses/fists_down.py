"""PLANTED (Defeat): kneeling, fallen forward onto both fists planted on the base.
Body: rook_anim.KNEEL + FALLEN_BODY with KNEEL_HIPS."""
from _common import Vector, v, ARM
import rook_anim as R
BASE = {**R.KNEEL, **R.FALLEN_BODY}
BASE_OFFSETS = {'Hips': R.KNEEL_HIPS}
VARIABLES = ARM('R') + ARM('L')
def objective(fk):
    c = 0.0
    for side, s in (('R', 1), ('L', -1)):
        c += (fk.mid(f'Hand_{side}') - Vector((s * 0.15, 0.24, 0.142))).length_squared * 100
        c += (fk.dir(f'Hand_{side}') - Vector((0, 0.2, -1)).normalized()).length_squared * 0.3
    return c
def report(fk):
    print('HAND_R', v(fk.mid('Hand_R')), 'HAND_L', v(fk.mid('Hand_L')), 'TURRET_R', v(fk.head('Turret_R')))
