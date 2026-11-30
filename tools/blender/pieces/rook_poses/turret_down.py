"""TURRET_DOWN_R / _L (Defeat): the shoulder turrets cracked off, lying on their sides on the base
behind and beside him. Body: the fallen pose (KNEEL + FALLEN_BODY + PLANTED arms, KNEEL_HIPS).
Run with SIDE=L for the left one. Solves the anchor rotation AND offset."""
import os
from _common import Vector, v, delta
import rook_anim as R
SIDE = os.environ.get('SIDE', 'R')
S = 1 if SIDE == 'R' else -1
B = f'Turret_{SIDE}'
BASE = {**R.KNEEL, **R.FALLEN_BODY, **R.PLANTED}
BASE_OFFSETS = {'Hips': R.KNEEL_HIPS}
VARIABLES = [(B, i, -180, 180) for i in range(3)]
OFFSET_VARIABLES = [(B, i, -0.8, 0.8) for i in range(3)]
# Turret: radius 0.082 (merlons reach 0.088), its axis along the bone. Lying on its side: centre 0.094 above the base top.
CENTRE = Vector((S * 0.215, -0.12 if S > 0 else -0.05, 0.08 + 0.094)); AXIS = Vector((S * 0.5, 0.85 if S > 0 else -0.8, 0)).normalized()
def objective(fk):
    q = delta(fk, B)
    axis = q @ Vector((0, 0, 1))
    centre = fk.head(B)                       # the anchor head is the turret's centre
    return (centre - CENTRE).length_squared * 100 + (axis - AXIS).length_squared
def report(fk):
    print(B, 'CENTRE', v(fk.head(B)), 'AXIS', v(delta(fk, B) @ Vector((0, 0, 1))))
