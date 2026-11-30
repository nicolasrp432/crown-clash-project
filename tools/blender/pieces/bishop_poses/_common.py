"""Shared imports for the bishop's pose specs (run by tools/blender/pose_solve.py inside Blender)."""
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


# Staff_R geometry (bishop.py): the anchor head is the grip; the foot is 0.27 below it and the orb
# 0.615 above it along the staff.
FOOT, ORB = 0.27, 0.615


def staff(fk):
    """(grip, up, foot, orb) of the posed staff, armature space."""
    g, d = fk.head('Staff_R'), fk.dir('Staff_R')
    return g, d, g - d * FOOT, g + d * ORB


def delta(fk, bone):
    """World rotation of a posed bone relative to its rest (armature space)."""
    pb = fk.rig.pose.bones[bone]
    return pb.matrix.to_quaternion() @ fk.rig.data.bones[bone].matrix_local.to_quaternion().inverted()


def on_line(p, a, d):
    """Squared distance from point p to the line through a with direction d."""
    w = p - a
    return (w - d * w.dot(d)).length_squared


def rot_penalty(fk, bone, weight=0.002):
    """Small cost on an anchor's rotation relative to its parent (keeps the staff in the fist)."""
    import math
    q = fk.rig.pose.bones[bone].rotation_quaternion
    return weight * math.degrees(q.angle if q.angle <= math.pi else 2 * math.pi - q.angle) ** 2 / 100
