from mathutils import Vector
BASE = {}
VARIABLES = [('Shoulder_L', 2, -30, 30), ('UpperArm_L', 0, -40, 60), ('UpperArm_L', 1, 0, 90), ('UpperArm_L', 2, -60, 60),
             ('Forearm_L', 0, 0, 150), ('Forearm_L', 1, -60, 60), ('Forearm_L', 2, -90, 90), ('Hand_L', 0, -60, 60)]
T = Vector((-0.175, 0.04, 0.425))
def objective(fk):
    c = (fk.mid('Hand_L') - T).length_squared * 100
    e = fk.head('Forearm_L')
    c += max(0.0, e.x + 0.29) ** 2 * 60      # elbow well out to the side
    c += max(0.0, abs(e.y) - 0.05) ** 2 * 20  # in the body plane
    return c
def report(fk):
    print('HAND_L', tuple(round(a, 3) for a in fk.mid('Hand_L')), 'ELBOW_L', tuple(round(a, 3) for a in fk.head('Forearm_L')))
