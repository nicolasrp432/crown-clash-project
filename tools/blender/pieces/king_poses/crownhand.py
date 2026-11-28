from mathutils import Vector
BASE = {'Head': (0, 0, 0)}
VARIABLES = [('Shoulder_L', 0, -30, 30), ('Shoulder_L', 2, -40, 20), ('UpperArm_L', 0, -40, 180), ('UpperArm_L', 1, -30, 160), ('UpperArm_L', 2, -90, 90),
             ('Forearm_L', 0, 0, 160), ('Forearm_L', 2, -90, 90), ('Hand_L', 0, -60, 60)]
T = Vector((-0.15, 0.03, 0.875))
def objective(fk):
    c = (fk.mid('Hand_L') - T).length_squared * 100
    e = fk.head('Forearm_L')
    c += max(0.0, e.x + 0.25) ** 2 * 40
    return c
def report(fk):
    print('HAND_L', tuple(round(a, 3) for a in fk.mid('Hand_L')), 'ELBOW_L', tuple(round(a, 3) for a in fk.head('Forearm_L')))
