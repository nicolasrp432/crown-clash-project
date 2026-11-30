"""RAISE_R + GATHER_L (Attack windup): staff raised high over the right shoulder, tilted back;
left hand gathering power before the chest. Body: bishop_anim.RAISE_BODY."""
from _common import Vector, v, staff, rot_penalty
import bishop_anim as B
BASE = dict(B.RAISE_BODY)
VARIABLES = [('UpperArm_R', 0, -30, 180), ('UpperArm_R', 1, -90, 10), ('UpperArm_R', 2, -60, 60),
             ('Forearm_R', 0, 0, 140), ('Forearm_R', 2, -60, 60), ('Hand_R', 0, -60, 60), ('Hand_R', 2, -60, 60),
             ('Staff_R', 0, -120, 120), ('Staff_R', 1, -120, 120), ('Staff_R', 2, -120, 120),
             ('UpperArm_L', 0, -30, 120), ('UpperArm_L', 1, -10, 60), ('UpperArm_L', 2, -60, 60),
             ('Forearm_L', 0, 0, 150), ('Forearm_L', 1, -90, 90), ('Forearm_L', 2, -90, 90), ('Hand_L', 0, -60, 60), ('Hand_L', 2, -60, 60)]
GRIP = Vector((0.25, -0.03, 0.76)); UP = Vector((0.42, -0.32, 0.85)).normalized()
PALM = Vector((-0.03, 0.17, 0.57)); FINGERS = Vector((0.7, 0.4, 0.55)).normalized()
def objective(fk):
    g, d, _, _ = staff(fk)
    c = (g - GRIP).length_squared * 100 + (d - UP).length_squared * 2 + rot_penalty(fk, 'Staff_R')
    c += (fk.mid('Hand_L') - PALM).length_squared * 100 + (fk.dir('Hand_L') - FINGERS).length_squared * 0.3
    e = fk.head('Forearm_R'); c += max(0.0, 0.2 - e.x) ** 2 * 50
    e = fk.head('Forearm_L'); c += max(0.0, 0.16 + e.x) ** 2 * 50
    return c
def report(fk):
    g, d, foot, orb = staff(fk)
    print('GRIP', v(g), 'UP', v(d), 'FOOT', v(foot), 'ORB', v(orb), 'PALM', v(fk.mid('Hand_L')))
