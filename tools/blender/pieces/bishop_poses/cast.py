"""POINT_R + PUSH_L (Attack impact): the staff levelled at the enemy, orb first, slightly down
(the oblique bolt); the left palm thrust out beside it. Body: bishop_anim.CAST_BODY."""
from _common import Vector, v, staff, rot_penalty
import bishop_anim as B
BASE = dict(B.CAST_BODY)
VARIABLES = [('UpperArm_R', 0, -30, 150), ('UpperArm_R', 1, -90, 30), ('UpperArm_R', 2, -60, 60),
             ('Forearm_R', 0, 0, 120), ('Forearm_R', 2, -60, 60), ('Hand_R', 0, -80, 60), ('Hand_R', 2, -60, 60),
             ('Staff_R', 0, -150, 150), ('Staff_R', 1, -150, 150), ('Staff_R', 2, -150, 150),
             ('UpperArm_L', 0, -30, 150), ('UpperArm_L', 1, -10, 60), ('UpperArm_L', 2, -60, 60),
             ('Forearm_L', 0, 0, 120), ('Forearm_L', 1, -90, 90), ('Forearm_L', 2, -90, 90), ('Hand_L', 0, -80, 60), ('Hand_L', 2, -60, 60)]
GRIP = Vector((0.13, 0.25, 0.56)); UP = Vector((-0.06, 0.96, -0.2)).normalized()
PALM = Vector((-0.11, 0.27, 0.6)); FINGERS = Vector((0.0, 0.5, 0.86)).normalized()
def objective(fk):
    g, d, _, _ = staff(fk)
    c = (g - GRIP).length_squared * 100 + (d - UP).length_squared * 2 + rot_penalty(fk, 'Staff_R', 0.001)
    c += (fk.mid('Hand_L') - PALM).length_squared * 100 + (fk.dir('Hand_L') - FINGERS).length_squared * 0.3
    e = fk.head('Forearm_R'); c += max(0.0, 0.17 - e.x) ** 2 * 50
    e = fk.head('Forearm_L'); c += max(0.0, 0.15 + e.x) ** 2 * 50
    return c
def report(fk):
    g, d, foot, orb = staff(fk)
    print('GRIP', v(g), 'UP', v(d), 'FOOT', v(foot), 'ORB', v(orb), 'PALM', v(fk.mid('Hand_L')))
