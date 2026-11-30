"""LANCE_DOWN (Defeat): the lance lying on the base beside the fallen horse, its butt on the stone,
the vamplate resting on it so the head points a little up, past the base. Body: knight_anim.SLUMP_BODY
on DOWN_HORSE. Solves the Lance_R anchor rotation AND offset."""
from _common import Vector, v, lance, delta, horse
import knight_anim as K
_h, BASE_OFFSETS = horse(K.DOWN_HORSE['pitch'], K.DOWN_HORSE['off'])
BASE = {**K.SLUMP_BODY, **_h}
VARIABLES = [('Lance_R', i, -180, 180) for i in range(3)]
OFFSET_VARIABLES = [('Lance_R', i, -0.8, 0.8) for i in range(3)]
BUTT_AT = Vector((0.215, -0.2, 0.098)); DIR = Vector((0.08, 1, 0.1)).normalized()
def objective(fk):
    _, d, butt, _ = lance(fk)
    flat = abs((delta(fk, 'Lance_R') @ Vector((1, 0, 0))).z)    # pennant lying flat
    return (butt - BUTT_AT).length_squared * 100 + (d - DIR).length_squared * 2 + (1 - flat) ** 2 * 0.2
def report(fk):
    g, d, butt, tip = lance(fk)
    print('BUTT', v(butt), 'DIR', v(d), 'TIP', v(tip))
