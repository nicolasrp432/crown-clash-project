"""Contact-pose solver for authoring clips (dev tool, never runs at build time).

Rigid miniatures have short arms, so poses with contacts (both hands on a hilt, a crown landing
on the base, a blade tip touching the floor) are impractical to hit by guessing Euler angles.
This solves the armature-axis Euler values that `<piece>_anim.py` stores, by minimising
position/direction errors with forward kinematics evaluated by Blender itself.

    Blender -b assets/blender/king.blend -P tools/blender/pose_solve.py -- <spec.py>

The spec module defines:
    BASE: dict[bone, (x, y, z)]            fixed pose (degrees, armature axes)
    BASE_OFFSETS: dict[bone, (x, y, z)]    fixed offsets (optional)
    VARIABLES: list[(bone, axis_index, lo, hi)]
    OFFSET_VARIABLES: list[(bone, axis_index, lo, hi)] (optional)
    def objective(fk) -> float             fk.head(b), fk.tail(b), fk.mid(b), fk.dir(b) in armature space
It prints the solved pose as a Python dict ready to paste into the animation module.
"""
from __future__ import annotations

import importlib.util
import random
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
import cc_rig as cc  # noqa: E402


class FK:
    def __init__(self, rig):
        self.rig = rig

    def apply(self, pose, offsets):
        for pb in self.rig.pose.bones:
            if pb.name == 'Root':
                continue
            pb.rotation_quaternion = cc._local_rotation(self.rig, pb.name, pose.get(pb.name, (0, 0, 0)))
            pb.location = cc._local_offset(self.rig, pb.name, offsets.get(pb.name, (0, 0, 0)))
        bpy.context.view_layer.update()

    def head(self, b):
        return self.rig.pose.bones[b].head.copy()

    def tail(self, b):
        return self.rig.pose.bones[b].tail.copy()

    def mid(self, b):
        return (self.head(b) + self.tail(b)) / 2

    def dir(self, b):
        return (self.tail(b) - self.head(b)).normalized()


def solve(rig, spec, iterations=2500, seed=7):
    rng = random.Random(seed)
    fk = FK(rig)
    rot_vars = list(spec.VARIABLES)
    off_vars = list(getattr(spec, 'OFFSET_VARIABLES', []))
    variables = [('rot', *v) for v in rot_vars] + [('off', *v) for v in off_vars]

    def build(values):
        pose = {k: list(v) for k, v in spec.BASE.items()}
        offsets = {k: list(v) for k, v in getattr(spec, 'BASE_OFFSETS', {}).items()}
        for (kind, bone, axis, _, _), value in zip(variables, values):
            target = pose if kind == 'rot' else offsets
            target.setdefault(bone, [0.0, 0.0, 0.0])[axis] = value
        return pose, offsets

    def cost(values):
        pose, offsets = build(values)
        fk.apply(pose, offsets)
        return spec.objective(fk)

    start = []
    for kind, bone, axis, lo, hi in variables:
        src = spec.BASE if kind == 'rot' else getattr(spec, 'BASE_OFFSETS', {})
        start.append(min(hi, max(lo, src.get(bone, (0, 0, 0))[axis])))
    best, best_cost = start[:], cost(start)
    steps = [(hi - lo) * 0.25 for _, _, _, lo, hi in variables]
    for _ in range(iterations):
        improved = False
        for i, (_, _, _, lo, hi) in enumerate(variables):
            for sign in (1, -1):
                trial = best[:]
                trial[i] = min(hi, max(lo, trial[i] + sign * steps[i]))
                c = cost(trial)
                if c < best_cost:
                    best, best_cost, improved = trial, c, True
                    break
        if not improved:
            steps = [s * 0.6 for s in steps]
            if max(steps) < 0.05:
                # Small random kick to escape shallow minima, then keep refining.
                kick = [min(hi, max(lo, v + rng.uniform(-3, 3))) for v, (_, _, _, lo, hi) in zip(best, variables)]
                if cost(kick) < best_cost * 1.5:
                    steps = [(hi - lo) * 0.05 for _, _, _, lo, hi in variables]
                else:
                    break
    pose, offsets = build(best)
    fk.apply(pose, offsets)
    return pose, offsets, best_cost, fk


def main():
    args = sys.argv[sys.argv.index('--') + 1:]
    spec_path = Path(args[0]).resolve()
    sys.path.insert(0, str(spec_path.parent))  # specs may share helpers (e.g. <piece>_poses/_common.py)
    module = importlib.util.spec_from_file_location('pose_spec', spec_path)
    spec = importlib.util.module_from_spec(module)
    module.loader.exec_module(spec)
    rig = next(o for o in bpy.context.scene.objects if o.type == 'ARMATURE')
    rig.animation_data.action = None
    for t in rig.animation_data.nla_tracks:
        t.mute = True
    pose, offsets, c, fk = solve(rig, spec)
    rounded = {b: tuple(round(a) for a in v) for b, v in pose.items() if any(abs(a) > 0.5 for a in v)}
    print('SOLVED cost', round(c, 6))
    print('POSE', rounded)
    if offsets:
        print('OFFSETS', {b: tuple(round(a, 3) for a in v) for b, v in offsets.items()})
    if hasattr(spec, 'report'):
        fk.apply({b: v for b, v in rounded.items()}, offsets)
        spec.report(fk)


main()
