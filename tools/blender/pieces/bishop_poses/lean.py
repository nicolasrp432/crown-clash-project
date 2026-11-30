"""LEAN (Defeat): fallen to the base, he sags onto the staff planted before him, the right fist on it, the left hand slack on the knee.
The staff slides down through the fist (Staff_R offset) so its foot meets the stone.
Body: bishop_anim.SAGGED (hips offset FALLEN_HIPS)."""
from _common import Vector, v, staff, on_line, rot_penalty
import bishop_anim as B
BASE = dict(B.SAGGED)
BASE_OFFSETS = {'Hips': B.FALLEN_HIPS}
VARIABLES = [('UpperArm_R', 0, -30, 120), ('UpperArm_R', 1, -60, 30), ('UpperArm_R', 2, -60, 60),
             ('Forearm_R', 0, 0, 140), ('Forearm_R', 2, -60, 60), ('Hand_R', 0, -80, 60), ('Hand_R', 2, -60, 60),
             ('Staff_R', 0, -120, 120), ('Staff_R', 1, -120, 120), ('Staff_R', 2, -120, 120),
             ('UpperArm_L', 0, -30, 120), ('UpperArm_L', 1, -30, 60), ('UpperArm_L', 2, -60, 60),
             ('Forearm_L', 0, 0, 140), ('Forearm_L', 1, -90, 90), ('Forearm_L', 2, -90, 90), ('Hand_L', 0, -80, 60), ('Hand_L', 2, -60, 60)]
OFFSET_VARIABLES = [('Staff_R', i, -0.3, 0.3) for i in range(3)]
FOOT_AT = Vector((0.2, 0.19, 0.085)); UP = Vector((-0.04, -0.06, 1)).normalized()
LAP = Vector((-0.1, 0.17, 0.3))
def objective(fk):
    g, d, foot, _ = staff(fk)
    c = (foot - FOOT_AT).length_squared * 100 + (d - UP).length_squared * 2 + rot_penalty(fk, 'Staff_R', 0.001)
    hr = fk.mid('Hand_R')
    c += on_line(hr, g, d) * 300 + (hr.z - 0.5) ** 2 * 60
    c += (fk.mid('Hand_L') - LAP).length_squared * 100      # the other hand slack on the knee
    e = fk.head('Forearm_R'); c += max(0.0, 0.2 - e.x) ** 2 * 50
    e = fk.head('Forearm_L'); c += max(0.0, 0.15 + e.x) ** 2 * 50
    return c
def report(fk):
    g, d, foot, orb = staff(fk)
    print('GRIP', v(g), 'UP', v(d), 'FOOT', v(foot), 'ORB', v(orb), 'HAND_R', v(fk.mid('Hand_R')), 'HAND_L', v(fk.mid('Hand_L')))
