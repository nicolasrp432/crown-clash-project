"""Shared imports for the rook's pose specs (run by tools/blender/pose_solve.py inside Blender)."""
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


def mirror(pose):
    """Right-arm pose -> the same pose on the left arm (conventions are symmetric: X kept, Y and Z negated)."""
    return {k.replace('_R', '_L'): (x, -y, -z) for k, (x, y, z) in pose.items()}


ARM = lambda side: [(f'UpperArm_{side}', 0, -40, 180), (f'UpperArm_{side}', 1, -80, 80), (f'UpperArm_{side}', 2, -70, 70),
                    (f'Forearm_{side}', 0, 0, 140), (f'Forearm_{side}', 2, -60, 60), (f'Hand_{side}', 0, -70, 70), (f'Hand_{side}', 2, -50, 50)]


def delta(fk, bone):
    """World rotation of a posed bone relative to its rest (armature space)."""
    pb = fk.rig.pose.bones[bone]
    return pb.matrix.to_quaternion() @ fk.rig.data.bones[bone].matrix_local.to_quaternion().inverted()
