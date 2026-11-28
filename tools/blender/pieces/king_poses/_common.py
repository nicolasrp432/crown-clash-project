"""Shared imports for the king's pose specs (run by tools/blender/pose_solve.py inside Blender)."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))  # tools/blender/pieces
import king_anim as K  # noqa: E402,F401
from mathutils import Vector  # noqa: E402,F401


def v(t):
    return tuple(round(a, 3) for a in t)
