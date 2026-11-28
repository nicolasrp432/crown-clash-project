exec(open(__file__.replace('crown_touch.py', '_common.py')).read())
BASE = K.pose(K.HANGING, K.KNEEL, K.BOWED, Neck=(-6, 0, 0), Head=(-8, 0, 0), Cape=(-10, 0, 0))
BASE_OFFSETS = {'Hips': K.KNEEL_HIPS}
VARIABLES = [("Shoulder_L", 0, -40, 55), ("Shoulder_L", 2, -60, 40), ("UpperArm_L", 0, -60, 180), ("UpperArm_L", 1, -40, 160), ("UpperArm_L", 2, -90, 90), ("Forearm_L", 0, 0, 160), ("Forearm_L", 2, -90, 90)]
def objective(fk):
    m = fk.rig.pose.bones['Crown'].matrix
    rim = fk.head('Crown') - m.col[0].xyz.normalized() * 0.15 + m.col[2].xyz.normalized() * 0.0
    e = fk.head('Forearm_L')
    return (fk.mid('Hand_L') - rim).length_squared * 100 + max(0.0, e.x + 0.24) ** 2 * 30
def report(fk):
    print('HAND_L', v(fk.mid('Hand_L')), 'CROWN', v(fk.head('Crown')))
