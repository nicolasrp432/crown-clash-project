"""GUARD: low ready (sword angled down, forward and out) + left fist on the hip. Body: Spine -2, Chest (-3,0,4), Head (6,0,-6)."""
from _common import Vector, v, elbows_out
BASE = {'Spine': (-2, 0, 0), 'Chest': (-3, 0, 4), 'Head': (6, 0, -6)}
VARIABLES = [
    ('UpperArm_R', 0, -20, 60), ('UpperArm_R', 1, -40, 10), ('UpperArm_R', 2, -40, 40),
    ('Forearm_R', 0, 0, 90), ('Forearm_R', 2, -40, 40), ('Hand_R', 0, -50, 50), ('Hand_R', 2, -50, 50),
    ('Weapon_R', 0, -120, 30), ('Weapon_R', 1, -60, 60), ('Weapon_R', 2, -60, 60),
    ('Shoulder_L', 2, -30, 10), ('UpperArm_L', 0, -40, 40), ('UpperArm_L', 1, 0, 70), ('UpperArm_L', 2, -60, 60),
    ('Forearm_L', 0, 0, 140), ('Forearm_L', 1, -90, 90), ('Forearm_L', 2, -90, 90), ('Hand_L', 0, -60, 60),
]
HR = Vector((0.215, 0.085, 0.4))
BLADE = Vector((0.36, 0.82, -0.46)).normalized()
HL = Vector((-0.13, 0.0, 0.455))      # knuckles on the girdle, at the side of the waist

def objective(fk):
    c = (fk.mid('Hand_R') - HR).length_squared * 100
    c += (fk.dir('Weapon_R') - BLADE).length_squared * 0.5
    c += (fk.mid('Hand_L') - HL).length_squared * 120
    # Akimbo: elbow out to the side and slightly back, hand pointing into the waist.
    e = fk.head('Forearm_L')
    c += ((e.x + 0.27) ** 2 + (e.y + 0.04) ** 2) * 20
    c += (fk.dir('Hand_L') - Vector((0.8, 0.1, -0.55)).normalized()).length_squared * 0.2
    return elbows_out(fk, c, ('R',))

def report(fk):
    print('HAND_R', v(fk.mid('Hand_R')), 'TIP', v(fk.head('Weapon_R') + fk.dir('Weapon_R') * 0.5), 'HAND_L', v(fk.mid('Hand_L')), 'ELBOW_L', v(fk.head('Forearm_L')))
