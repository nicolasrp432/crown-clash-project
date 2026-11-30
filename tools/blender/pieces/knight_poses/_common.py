"""Shared imports for the knight's pose specs (run by tools/blender/pose_solve.py inside Blender)."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))  # tools/blender/pieces
sys.path.insert(0, str(Path(__file__).resolve().parents[2]))  # tools/blender
from mathutils import Vector  # noqa: E402,F401


def v(t):
    return tuple(round(a, 3) for a in t)


def elbows_out(fk, c, sides=('R', 'L'), min_x=0.13):
    """Penalty: elbows stay outside the torso."""
    for side in sides:
        s = 1 if side == 'R' else -1
        e = fk.head(f'Forearm_{side}')
        c += max(0.0, min_x - s * e.x) ** 2 * 50
    return c


# Lance_R geometry (knight.py): the anchor head is the grip; butt 0.17 behind, tip 0.62 ahead.
BUTT, TIP = 0.17, 0.62


def lance(fk):
    """(grip, dir, butt, tip) of the posed lance, armature space."""
    g, d = fk.head('Lance_R'), fk.dir('Lance_R')
    return g, d, g - d * BUTT, g + d * TIP


def delta(fk, bone):
    """World rotation of a posed bone relative to its rest (armature space)."""
    pb = fk.rig.pose.bones[bone]
    return pb.matrix.to_quaternion() @ fk.rig.data.bones[bone].matrix_local.to_quaternion().inverted()


def shield_cost(fk, normal, centre_x=-0.17):
    """Shield upright (its rest +Z stays up), its face toward `normal`, and outside the body."""
    q = delta(fk, 'Shield_L')
    c = ((q @ Vector((0, 0, 1))) - Vector((0, 0, 1))).length_squared * 0.5
    c += ((q @ Vector((-1, 0, 0))) - Vector(normal).normalized()).length_squared * 0.5
    c += max(0.0, fk.head('Shield_L').x - centre_x) ** 2 * 200
    return c


def horse(pitch, off):
    """BASE/BASE_OFFSETS entries for a horse state."""
    return {'Horse': (pitch, 0, 0)}, {'Horse': off}


ARM_R = [('UpperArm_R', 0, -40, 170), ('UpperArm_R', 1, -70, 20), ('UpperArm_R', 2, -60, 60),
         ('Forearm_R', 0, 0, 130), ('Forearm_R', 2, -60, 60), ('Hand_R', 0, -70, 70), ('Hand_R', 2, -60, 60),
         ('Lance_R', 0, -150, 150), ('Lance_R', 1, -150, 150), ('Lance_R', 2, -150, 150)]
ARM_L = [('UpperArm_L', 0, -40, 120), ('UpperArm_L', 1, -20, 70), ('UpperArm_L', 2, -60, 60),
         ('Forearm_L', 0, 0, 130), ('Forearm_L', 1, -90, 90), ('Forearm_L', 2, -90, 90), ('Hand_L', 0, -60, 60), ('Hand_L', 2, -60, 60),
         ('Shield_L', 0, -120, 120), ('Shield_L', 1, -120, 120), ('Shield_L', 2, -120, 120)]
