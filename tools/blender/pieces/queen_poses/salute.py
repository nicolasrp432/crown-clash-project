"""SALUTE_R: hilt before the chin, blade vertical (Victory). Body: Spine 4, Head 10."""
from _common import Vector, v
BASE = {'Spine': (4, 0, 0), 'Chest': (0, 0, 0), 'Head': (10, 0, 0)}
VARIABLES = [('Shoulder_R', 2, -20, 40), ('UpperArm_R', 0, -10, 120), ('UpperArm_R', 1, -60, 40), ('UpperArm_R', 2, -60, 60),
             ('Forearm_R', 0, 0, 150), ('Forearm_R', 2, -80, 80), ('Hand_R', 0, -70, 70), ('Hand_R', 2, -70, 70),
             ('Weapon_R', 0, -180, 180), ('Weapon_R', 1, -90, 90), ('Weapon_R', 2, -90, 90)]
GRIP = Vector((0.045, 0.175, 0.64))
def objective(fk):
    c = (fk.head('Weapon_R') - GRIP).length_squared * 150
    c += (fk.dir('Weapon_R') - Vector((0, 0.08, 1)).normalized()).length_squared * 2
    # Flat of the blade faces the camera-ish (blade plane across the face): weapon X axis ~ world Y.
    c += (1 - abs(fk.rig.pose.bones['Weapon_R'].matrix.col[0].xyz.normalized().y)) ** 2 * 0.3
    e = fk.head('Forearm_R')
    c += max(0.0, 0.16 - e.x) ** 2 * 40
    return c
def report(fk):
    print('GRIP', v(fk.head('Weapon_R')), 'DIR', v(fk.dir('Weapon_R')), 'ELBOW', v(fk.head('Forearm_R')))
