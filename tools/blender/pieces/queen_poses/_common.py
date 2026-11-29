"""Shared imports for the queen's pose specs (run by tools/blender/pose_solve.py inside Blender)."""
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
