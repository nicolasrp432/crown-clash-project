exec(open(__file__.replace('raised.py', '_common.py')).read())
BASE = K.pose(K.CROWN_HAND_L, Spine=(-6, 0, 0), Chest=(-2, 0, 0), Head=(2, 0, 0))
BASE_OFFSETS = {'Hips': (0, 0, -0.02)}
VARIABLES = [('Shoulder_R', 2, -20, 40), ('UpperArm_R', 0, -30, 120), ('UpperArm_R', 1, -70, 30), ('UpperArm_R', 2, -60, 60),
             ('Forearm_R', 0, 0, 140), ('Forearm_R', 2, -60, 60), ('Hand_R', 0, -60, 60), ('Hand_R', 2, -60, 60),
             ('Weapon_R', 0, -180, 180), ('Weapon_R', 1, -90, 90), ('Weapon_R', 2, -90, 90)]
H = Vector((0.25, 0.17, 0.52)); D = Vector((0.32, 0.12, 0.94)).normalized()
def objective(fk):
    e = fk.head('Forearm_R')
    return (fk.mid('Hand_R') - H).length_squared * 100 + (fk.dir('Weapon_R') - D).length_squared + max(0.0, 0.24 - e.x) ** 2 * 30
def report(fk):
    w = fk.head('Weapon_R'); d = fk.dir('Weapon_R')
    print('HAND_R', v(fk.mid('Hand_R')), 'AT_FACE_HEIGHT', v(w + d * ((0.8 - w.z) / d.z)), 'TIP', v(w + d * 0.41))
