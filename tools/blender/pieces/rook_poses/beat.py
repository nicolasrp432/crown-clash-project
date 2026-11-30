"""BEAT_R (Victory): the right fist pounding the chest plate; BEAT_L is its mirror. Body: rook_anim.BODY."""
from _common import Vector, v, ARM, mirror
import rook_anim as R
BASE = dict(R.BODY)
VARIABLES = ARM('R')
def objective(fk):
    c = (fk.mid('Hand_R') - Vector((0.05, 0.22, 0.56))).length_squared * 100
    c += (fk.dir('Hand_R') - Vector((-0.7, 0.2, 0.2)).normalized()).length_squared * 0.2
    c += max(0.0, 0.22 - fk.head('Forearm_R').x) ** 2 * 30
    return c
def report(fk):
    print('HAND_R', v(fk.mid('Hand_R')), 'ELBOW_R', v(fk.head('Forearm_R')))
