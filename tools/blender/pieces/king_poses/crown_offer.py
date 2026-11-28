exec(open(__file__.replace('crown_offer.py', '_common.py')).read())
BASE = K.pose(K.HANGING, K.KNEEL, K.BOWED, K.HEAD_BOW, Cape=(-10, 0, 0))
BASE_OFFSETS = {'Hips': K.KNEEL_HIPS}
VARIABLES = [("Shoulder_L", 0, -40, 40), ("Shoulder_L", 2, -60, 40), ("UpperArm_L", 0, -60, 180), ("UpperArm_L", 1, -40, 160), ("UpperArm_L", 2, -90, 90), ("Forearm_L", 0, 0, 160), ("Forearm_L", 2, -90, 90)] + [('Crown', i, -120, 120) for i in range(3)]
OFFSET_VARIABLES = [('Crown', i, -0.8, 0.8) for i in range(3)]
def objective(fk):
    m = fk.rig.pose.bones['Crown'].matrix
    c = (fk.head('Crown') - Vector((-0.06, 0.3, 0.33))).length_squared * 100
    c += (fk.dir('Crown') - Vector((0.0, 0.45, 0.89)).normalized()).length_squared
    rim = fk.head('Crown') - m.col[0].xyz.normalized() * 0.15
    c += (fk.mid('Hand_L') - rim).length_squared * 100
    return c
def report(fk):
    print('HAND_L', v(fk.mid('Hand_L')), 'CROWN', v(fk.head('Crown')), 'CDIR', v(fk.dir('Crown')))
