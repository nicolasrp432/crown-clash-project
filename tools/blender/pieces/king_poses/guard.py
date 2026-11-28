from mathutils import Vector
BASE = {'Spine': (-3, 0, 0), 'Chest': (-4, 0, 0), 'Head': (4, 0, 0)}
VARIABLES = [
    ('Shoulder_R', 2, -10, 50), ('UpperArm_R', 0, -10, 120), ('UpperArm_R', 1, -70, 40), ('UpperArm_R', 2, -70, 70),
    ('Forearm_R', 0, 0, 140), ('Forearm_R', 2, -60, 60), ('Hand_R', 0, -70, 70), ('Hand_R', 2, -60, 60),
    ('Weapon_R', 0, -180, 180), ('Weapon_R', 1, -90, 90), ('Weapon_R', 2, -90, 90),
    ('Shoulder_L', 2, -50, 10), ('UpperArm_L', 0, -10, 120), ('UpperArm_L', 1, -40, 70), ('UpperArm_L', 2, -70, 70),
    ('Forearm_L', 0, 0, 140), ('Forearm_L', 2, -60, 60),
]
HR = Vector((0.05, 0.235, 0.49))
BLADE = Vector((0, 0.12, -0.99)).normalized()
HL = Vector((0.04, 0.226, 0.565))

def objective(fk):
    c = (fk.mid('Hand_R') - HR).length_squared * 100
    c += (fk.dir('Weapon_R') - BLADE).length_squared * 0.3
    c += (fk.mid('Hand_L') - HL).length_squared * 100
    # Elbows out, never inside the torso.
    for b, s in (('Forearm_R', 1), ('Forearm_L', -1)):
        e = fk.head(b)
        c += max(0.0, 0.15 - s * e.x) ** 2 * 50
    return c

def report(fk):
    print('HAND_R', tuple(round(a, 3) for a in fk.mid('Hand_R')), 'HAND_L', tuple(round(a, 3) for a in fk.mid('Hand_L')))
    print('BLADE', tuple(round(a, 3) for a in fk.dir('Weapon_R')), 'TIP', tuple(round(a, 3) for a in fk.head('Weapon_R') + fk.dir('Weapon_R') * 0.41))
    print('ELBOWS', tuple(round(a, 3) for a in fk.head('Forearm_R')), tuple(round(a, 3) for a in fk.head('Forearm_L')))
