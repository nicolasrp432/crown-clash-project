"""GUARD_R + CHANNEL_L: staff upright in the right fist beside him, left palm up before the waist
(the channelling hand). Body: bishop_anim.BODY."""
from _common import Vector, v, elbows_out, staff, rot_penalty
import bishop_anim as B
BASE = dict(B.BODY)
VARIABLES = [
    ('UpperArm_R', 0, -30, 60), ('UpperArm_R', 1, -40, 10), ('UpperArm_R', 2, -40, 40),
    ('Forearm_R', 0, 0, 100), ('Forearm_R', 2, -40, 40), ('Hand_R', 0, -60, 60), ('Hand_R', 2, -60, 60),
    ('Staff_R', 0, -90, 90), ('Staff_R', 1, -90, 90), ('Staff_R', 2, -90, 90),
    ('UpperArm_L', 0, -30, 60), ('UpperArm_L', 1, -10, 60), ('UpperArm_L', 2, -60, 60),
    ('Forearm_L', 0, 0, 120), ('Forearm_L', 1, -90, 90), ('Forearm_L', 2, -90, 90), ('Hand_L', 0, -60, 60), ('Hand_L', 2, -60, 60),
]
GRIP = Vector((0.215, 0.07, 0.4)); UP = Vector((0.05, 0.08, 1)).normalized()
PALM = Vector((-0.08, 0.175, 0.47)); FINGERS = Vector((0.35, 0.9, -0.1)).normalized()
def objective(fk):
    g, d, _, _ = staff(fk)
    c = (g - GRIP).length_squared * 100 + (d - UP).length_squared * 2 + rot_penalty(fk, 'Staff_R')
    c += (fk.mid('Hand_L') - PALM).length_squared * 100 + (fk.dir('Hand_L') - FINGERS).length_squared * 0.3
    e = fk.head('Forearm_L')
    c += ((e.x + 0.19) ** 2 + (e.z - 0.5) ** 2) * 20
    return elbows_out(fk, c, min_x=0.18)
def report(fk):
    g, d, foot, orb = staff(fk)
    print('GRIP', v(g), 'UP', v(d), 'FOOT', v(foot), 'ORB', v(orb), 'PALM', v(fk.mid('Hand_L')), 'ELBOW_L', v(fk.head('Forearm_L')))
