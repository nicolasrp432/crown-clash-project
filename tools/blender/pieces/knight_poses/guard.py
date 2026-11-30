"""UPRIGHT_R + REINS_L: lance upright in the right fist, left hand on the reins before the pommel,
shield upright on the left forearm facing out. Body: knight_anim.RIDER, horse at rest."""
from _common import Vector, v, lance, shield_cost, ARM_R, ARM_L
import knight_anim as K
BASE = dict(K.RIDER)
VARIABLES = ARM_R + ARM_L
GRIP = Vector((0.175, 0.07, 0.56)); UP = Vector((0.03, 0.1, 1)).normalized()
REINS = Vector((-0.05, 0.1, 0.55))
def objective(fk):
    g, d, _, _ = lance(fk)
    c = (g - GRIP).length_squared * 100 + (d - UP).length_squared * 2
    c += (fk.mid('Hand_L') - REINS).length_squared * 100 + shield_cost(fk, (-0.95, 0.3, 0))
    c += max(0.0, 0.15 - fk.head('Forearm_R').x) ** 2 * 50
    return c
def report(fk):
    g, d, butt, tip = lance(fk)
    print('GRIP', v(g), 'DIR', v(d), 'BUTT', v(butt), 'TIP', v(tip), 'REINS', v(fk.mid('Hand_L')), 'SHIELD', v(fk.head('Shield_L')))
