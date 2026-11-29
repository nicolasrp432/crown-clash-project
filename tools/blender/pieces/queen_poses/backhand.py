"""BACKHAND_R: end of the rising backhand cut (Attack f10): hand high and out to her right, blade up and
out, well clear of the face. Body: Spine -6, Chest (-4,0,-26), Head (0,0,16)."""
from _common import Vector, v, elbows_out
BASE = {'Spine': (-6, 0, 0), 'Chest': (-4, 0, -26), 'Head': (0, 0, 16), 'Hips': (0, 0, 0)}
BASE_OFFSETS = {'Hips': (0, 0.035, -0.022)}
VARIABLES = [('Shoulder_R', 2, -20, 40), ('UpperArm_R', 0, 0, 170), ('UpperArm_R', 1, -100, 20), ('UpperArm_R', 2, -60, 60),
             ('Forearm_R', 0, 0, 120), ('Forearm_R', 2, -60, 60), ('Hand_R', 0, -60, 60), ('Hand_R', 2, -60, 60),
             ('Weapon_R', 0, -180, 180), ('Weapon_R', 1, -90, 90), ('Weapon_R', 2, -90, 90)]
HAND = Vector((0.33, 0.12, 0.74)); BLADE = Vector((0.55, 0.15, 0.82)).normalized()
def objective(fk):
    c = (fk.mid('Hand_R') - HAND).length_squared * 100 + (fk.dir('Weapon_R') - BLADE).length_squared
    return elbows_out(fk, c, ('R',), 0.2)
def report(fk):
    print('HAND', v(fk.mid('Hand_R')), 'TIP', v(fk.head('Weapon_R') + fk.dir('Weapon_R') * 0.5))
