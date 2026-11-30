"""RAISED_R + REAR_L (Attack rear, Victory levade): the lance raised high, the horse rearing.
Body: knight_anim.REAR_BODY on REAR_HORSE."""
from _common import Vector, v, lance, shield_cost, horse, ARM_R, ARM_L
import knight_anim as K
_h, BASE_OFFSETS = horse(K.REAR_HORSE['pitch'], K.REAR_HORSE['off'])
BASE = {**K.REAR_BODY, **_h}
VARIABLES = ARM_R + ARM_L
UP = Vector((0.0, 0.2, 1)).normalized()
def objective(fk):
    g, d, _, _ = lance(fk)
    sh, ch = fk.head('UpperArm_R'), fk.head('Chest')
    c = (g - (sh + Vector((0.04, 0.05, 0.19)))).length_squared * 100 + (d - UP).length_squared * 2
    c += (fk.mid('Hand_L') - (ch + Vector((-0.06, 0.13, -0.06)))).length_squared * 80 + shield_cost(fk, (-0.9, 0.4, 0), ch.x - 0.15)
    return c
def report(fk):
    g, d, butt, tip = lance(fk)
    print('GRIP', v(g), 'DIR', v(d), 'BUTT', v(butt), 'TIP', v(tip))
