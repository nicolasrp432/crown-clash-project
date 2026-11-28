exec(open(__file__.replace('crown_lift.py', '_common.py')).read())
BASE = K.pose(K.HANGING, K.KNEEL, K.BOWED, Neck=(-8, 0, 0), Head=(-12, 0, 0), Cape=(-10, 0, 0))
BASE_OFFSETS = {'Hips': K.KNEEL_HIPS}
VARIABLES = [("Shoulder_L", 0, -40, 55), ("Shoulder_L", 2, -60, 40), ("UpperArm_L", 0, -60, 180), ("UpperArm_L", 1, -40, 160), ("UpperArm_L", 2, -90, 90), ("Forearm_L", 0, 0, 160), ("Forearm_L", 2, -90, 90)] + [('Crown', i, -90, 90) for i in range(3)]
OFFSET_VARIABLES = [('Crown', i, -0.5, 0.5) for i in range(3)]
def objective(fk):
    m = fk.rig.pose.bones['Crown'].matrix
    c = (fk.head('Crown') - Vector((-0.05, 0.25, 0.785))).length_squared * 100
    c += (fk.dir('Crown') - Vector((-0.45, 0.1, 0.89)).normalized()).length_squared
    rim = fk.head('Crown') - m.col[0].xyz.normalized() * 0.15
    c += (fk.mid('Hand_L') - rim).length_squared * 100
    e = fk.head('Forearm_L'); c += max(0.0, e.x + 0.24) ** 2 * 30
    return c
def report(fk):
    print('HAND_L', v(fk.mid('Hand_L')), 'CROWN', v(fk.head('Crown')), 'CDIR', v(fk.dir('Crown')))
