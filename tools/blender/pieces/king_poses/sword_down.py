exec(open(__file__.replace('sword_down.py', '_common.py')).read())
BASE = K.pose(K.HANGING, K.KNEEL, K.BOWED, Cape=(-10, 0, 0))
BASE_OFFSETS = {'Hips': K.KNEEL_HIPS}
VARIABLES = [('Weapon_R', i, -180, 180) for i in range(3)]
OFFSET_VARIABLES = [('Weapon_R', i, -0.8, 0.8) for i in range(3)]
HILT = Vector((0.21, 0.22, 0.106)); DIR = Vector((-0.985, 0.17, 0)).normalized()
def objective(fk):
    m = fk.rig.pose.bones['Weapon_R'].matrix
    flat = abs(m.col[0].xyz.normalized().z)
    return (fk.head('Weapon_R') - HILT).length_squared * 100 + (fk.dir('Weapon_R') - DIR).length_squared + (1 - flat) ** 2
def report(fk):
    print('HILT', v(fk.head('Weapon_R')), 'DIR', v(fk.dir('Weapon_R')), 'TIP', v(fk.head('Weapon_R') + fk.dir('Weapon_R') * 0.41),
          'FLATNESS', round(abs(fk.rig.pose.bones['Weapon_R'].matrix.col[0].xyz.normalized().z), 3))
