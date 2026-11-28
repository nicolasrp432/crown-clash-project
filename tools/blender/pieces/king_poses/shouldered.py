exec(open(__file__.replace('shouldered.py', '_common.py')).read())
BASE = K.pose(K.AKIMBO_L, Spine=(5, 0, 0), Chest=(3, 0, 0), Head=(9, 0, 0))
BASE_OFFSETS = {'Hips': (0, 0, -0.02)}
VARIABLES = [('Shoulder_R', 2, -20, 40), ('UpperArm_R', 0, -30, 120), ('UpperArm_R', 1, -70, 30), ('UpperArm_R', 2, -60, 60),
             ('Forearm_R', 0, 0, 140), ('Forearm_R', 2, -60, 60), ('Hand_R', 0, -60, 60), ('Hand_R', 2, -60, 60),
             ('Weapon_R', 0, -180, 180), ('Weapon_R', 1, -90, 90), ('Weapon_R', 2, -90, 90)]
H = Vector((0.255, 0.06, 0.49)); D = Vector((0.32, -0.3, 0.9)).normalized()
def objective(fk):
    e = fk.head('Forearm_R')
    return (fk.mid('Hand_R') - H).length_squared * 100 + (fk.dir('Weapon_R') - D).length_squared + max(0.0, 0.24 - e.x) ** 2 * 30
def report(fk):
    w = fk.head('Weapon_R'); d = fk.dir('Weapon_R')
    print('HAND_R', v(fk.mid('Hand_R')), 'AT_FACE_HEIGHT', v(w + d * ((0.8 - w.z) / d.z)), 'TIP', v(w + d * 0.41))
