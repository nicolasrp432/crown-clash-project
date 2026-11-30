"""STAFF_TIP / STAFF_DOWN (Defeat): the staff slips from his hands and falls to his right. Lying, it
rests on the base's edge with its head on the board, the crescent flat. Also prints the Orb offsets
(in the lying staff's frame) for the orb popping out of the crescent and rolling away.
Body: bishop_anim.SLUMPED (hips FALLEN_HIPS). Run with POSE=tip for the mid-fall key."""
import math
import os
from _common import Vector, v, staff, delta, FOOT, ORB
import bishop_anim as B
BASE = dict(B.SLUMPED)
BASE_OFFSETS = {'Hips': B.FALLEN_HIPS}
VARIABLES = [('Staff_R', i, -180, 180) for i in range(3)]
OFFSET_VARIABLES = [('Staff_R', i, -0.8, 0.8) for i in range(3)]
TIP = os.environ.get('POSE') == 'tip'
FLAT = Vector((0.97, 0.24, 0)).normalized()
EDGE = FLAT * 0.345 + Vector((0, 0, 0.092))
SLOPE = math.atan2(0.092 - 0.036, ORB + FOOT - 0.2)
DIR = (FLAT * math.cos(SLOPE) - Vector((0, 0, math.sin(SLOPE)))).normalized()
FOOT_AT = EDGE - DIR * 0.2
if TIP:
    FOOT_AT, DIR = Vector((0.085, 0.215, 0.09)), Vector((0.66, 0.16, 0.73)).normalized()
def objective(fk):
    g, d, foot, _ = staff(fk)
    c = (foot - FOOT_AT).length_squared * 100 + (d - DIR).length_squared * 2
    ring_normal = delta(fk, 'Staff_R') @ Vector((0, 1, 0))
    c += (1 - abs(ring_normal.z)) ** 2 * (0.05 if TIP else 1)
    return c
def report(fk):
    g, d, foot, orb = staff(fk)
    q = delta(fk, 'Staff_R')
    print('FOOT', v(foot), 'DIR', v(d), 'ORB', v(orb), 'RING_NORMAL', v(q @ Vector((0, 1, 0))))
    if not TIP:
        out = Vector((FLAT.y, -FLAT.x, 0)) * -1   # roll toward his front
        for name, w in (('POP', Vector((0.02, 0.0, 0.07)) + out * 0.03), ('LAND', FLAT * 0.05 + out * 0.07),
                        ('BOUNCE', FLAT * 0.07 + out * 0.1 + Vector((0, 0, 0.018))), ('REST', FLAT * 0.1 + out * 0.15)):
            target = Vector((orb.x, orb.y, 0.034)) + w
            print(name, 'target', v(target), 'Orb offset', v(q.inverted() @ (target - orb)))
