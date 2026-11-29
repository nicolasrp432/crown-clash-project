"""SWORD_DOWN: the sword lying flat on the base, diagonally in front of her right knee (Defeat).
Body: the kneeling, bowed pose of queen_anim. Solves the Weapon_R anchor rotation AND offset."""
from _common import Vector, v
import queen_anim as Q
BASE = Q.pose(Q.KNEEL, Q.BOWED, Q.HANGING_R, Q.HEART_L, Cape=(-22, 0, 0))
BASE_OFFSETS = {'Hips': Q.KNEEL_HIPS}
VARIABLES = [('Weapon_R', i, -180, 180) for i in range(3)]
OFFSET_VARIABLES = [('Weapon_R', i, -0.8, 0.8) for i in range(3)]
HILT = Vector((0.25, -0.12, 0.098)); DIR = Vector((-0.45, 0.89, -0.03)).normalized()
def objective(fk):
    flat = abs(fk.rig.pose.bones['Weapon_R'].matrix.col[0].xyz.normalized().z)
    return (fk.head('Weapon_R') - HILT).length_squared * 100 + (fk.dir('Weapon_R') - DIR).length_squared + (1 - flat) ** 2
def report(fk):
    print('HILT', v(fk.head('Weapon_R')), 'DIR', v(fk.dir('Weapon_R')), 'TIP', v(fk.head('Weapon_R') + fk.dir('Weapon_R') * 0.5),
          'FLATNESS', round(abs(fk.rig.pose.bones['Weapon_R'].matrix.col[0].xyz.normalized().z), 3))
