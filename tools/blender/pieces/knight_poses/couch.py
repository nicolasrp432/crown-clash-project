"""COUCH_R + COUCH_L (Attack impact): the lance couched under the right arm, levelled across the
horse's neck at the enemy's chest; shield forward. Body: knight_anim.CHARGE_BODY on CHARGE_HORSE."""
from _common import Vector, v, lance, shield_cost, horse, ARM_R, ARM_L
import knight_anim as K
_h, BASE_OFFSETS = horse(K.CHARGE_HORSE['pitch'], K.CHARGE_HORSE['off'])
BASE = {**K.CHARGE_BODY, **_h}
VARIABLES = ARM_R + ARM_L
DIR = Vector((-0.12, 0.97, -0.16)).normalized()
def objective(fk):
    g, d, butt, _ = lance(fk)
    ch = fk.head('Chest')
    c = (g - (ch + Vector((0.12, 0.11, -0.03)))).length_squared * 100 + (d - DIR).length_squared * 3
    c += (butt.x - (ch.x + 0.11)) ** 2 * 30            # butt tucked under the armpit
    c += (fk.mid('Hand_L') - (ch + Vector((-0.07, 0.15, -0.07)))).length_squared * 80 + shield_cost(fk, (-0.6, 0.8, 0), -0.12)
    return c
def report(fk):
    g, d, butt, tip = lance(fk)
    print('GRIP', v(g), 'DIR', v(d), 'BUTT', v(butt), 'TIP', v(tip), 'CHEST', v(fk.head('Chest')))
