"""Clip-authoring kit shared by the humanoid pieces (king, queen, bishop...).

A `Kit` binds a piece's proportions and guard pose and gives the helpers every `<piece>_anim.py`
uses to write keys:

    kit = Kit(PROPORTIONS, GUARD)
    kit.at(dx, dy, dz, *layers, left=, right=, lift_l=, lift_r=, **bone_overrides)
        -> one key: hips offset + IK-planted feet + pose layers (dicts of bone -> Euler degrees)
    kit.keyed(name, {frame: key}, loop=, markers=) -> Clip with per-frame planted legs between keys

Axis semantics (Euler degrees about ARMATURE axes, see pawn_anim.py):
  * up-bones (Spine, Chest, Neck, Head, Crown): +X leans back, +Y tilts right, +Z twists the front left.
  * down-bones (arms, legs, Cape): +X swings forward; left arm +Y abducts, right arm -Y abducts.
"""
from __future__ import annotations

from cc_rig import Clip, HumanoidProportions, leg_ik


class Kit:
    def __init__(self, proportions: HumanoidProportions, guard: dict):
        self.p = proportions
        self.guard = guard

    def pose(self, *layers, **overrides):
        p = dict(self.guard)
        for layer in layers:
            p.update(layer)
        p.update(overrides)
        return p

    @staticmethod
    def hips(dx=0.0, dy=0.0, dz=0.0, **extra):
        return {'Hips': (dx, dy, dz), **extra}

    def feet(self, dx=0.0, dy=0.0, dz=0.0, left=0.0, right=0.0, lift_l=0.0, lift_r=0.0):
        """Both legs solved so the shoes stay planted on the base for this hip offset."""
        h = (dx, dy, dz)
        return {**leg_ik(self.p, 'L', h, left, lift_l), **leg_ik(self.p, 'R', h, right, lift_r)}

    def at(self, dx=0.0, dy=0.0, dz=0.0, *layers, left=0.0, right=0.0, lift_l=0.0, lift_r=0.0, extra_offsets=None, **overrides):
        """One key: hips offset + planted feet + pose layers/overrides (+ anchor offsets)."""
        legs = self.feet(dx, dy, dz, left, right, lift_l, lift_r)
        return self.pose(legs, *layers, **overrides), self.hips(dx, dy, dz, **(extra_offsets or {})), (dx, dy, dz, left, right, lift_l, lift_r)

    def keyed(self, name, frames, **kw):
        """frames: {frame: (pose, offsets[, legs])} -> Clip.

        Between two keys whose legs are IK-planted, hips and legs are re-solved on every in-between
        frame (smoothstep, like the eased curves) so an interpolated stride never dips a shoe into
        the base. The rest of the body keeps Blender's own interpolation.
        """
        keys = {f: v[0] for f, v in frames.items()}
        offsets = {f: v[1] for f, v in frames.items()}
        partial, partial_offsets = {}, {}
        order = sorted(frames)
        for f0, f1 in zip(order, order[1:]):
            a, b = frames[f0], frames[f1]
            if len(a) < 3 or len(b) < 3:
                continue
            for f in range(f0 + 1, f1):
                t = (f - f0) / (f1 - f0)
                t = t * t * (3 - 2 * t)
                mid = [x + (y - x) * t for x, y in zip(a[2], b[2])]
                partial[f] = self.feet(*mid)
                partial_offsets[f] = self.hips(*mid[:3])
        return Clip(name, keys=keys, offsets=offsets, partial=partial, partial_offsets=partial_offsets, **kw)
