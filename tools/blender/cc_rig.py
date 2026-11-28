"""Crown & Clash — reusable rigid-skin character toolkit for Blender 5.x (ADR-0005).

Imported by piece scripts in tools/blender/pieces/. Everything here is deterministic:
running the same script twice produces the same .blend and .glb.

Coordinate contract (Blender side):
  * Z up, +Y is the character's FRONT, +X is the character's RIGHT. 1 unit = 1 board square.
  * glTF export with export_yup=True maps Blender +Y -> three.js -Z (actor front, asset contract).
  * Origin at the centre of the miniature base, on the floor.

Rig contract:
  * Bone names never contain '.', ':' or '/' (three.js PropertyBinding strips them).
  * Every vertex is weighted 1.0 to exactly ONE bone (rigid skin, no soft deformation).
  * All parts are joined into one skinned mesh => one draw call per material.
  * Clips are authored per bone in ARMATURE axes and converted to bone-local quaternions,
    so a bone's roll never changes what an angle means. Every clip keys every bone at every
    key frame (rest when unspecified) so clips never leak into each other when crossfading.
  * No root motion: the Root bone is never animated; travel between squares is R3F's job.
"""
from __future__ import annotations

import json
import math
from dataclasses import dataclass, field
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Matrix, Quaternion, Vector

ROOT = Path(__file__).resolve().parents[1].parent
FPS = 24


# --------------------------------------------------------------------------------------
# Scene
# --------------------------------------------------------------------------------------

def reset_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = FPS
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.scale_length = 1.0


# --------------------------------------------------------------------------------------
# Materials (stable names: the runtime swaps faction palettes by name)
# --------------------------------------------------------------------------------------

def material(name: str, rgb: tuple[float, float, float], metallic: float = 0.0, roughness: float = 0.6) -> bpy.types.Material:
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.diffuse_color = (*rgb, 1.0)
    bsdf = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Base Color'].default_value = (*rgb, 1.0)
    bsdf.inputs['Metallic'].default_value = metallic
    bsdf.inputs['Roughness'].default_value = roughness
    return mat


# --------------------------------------------------------------------------------------
# Mesh building blocks (bmesh based: safe in background mode, no operator context)
# --------------------------------------------------------------------------------------

@dataclass
class Part:
    obj: bpy.types.Object
    bone: str


PARTS: list[Part] = []


def _object_from_bmesh(name: str, bm: bmesh.types.BMesh, mat: bpy.types.Material) -> bpy.types.Object:
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    mesh.materials.append(mat)
    return obj


def _apply_modifiers(obj: bpy.types.Object) -> None:
    if not obj.modifiers:
        return
    dg = bpy.context.evaluated_depsgraph_get()
    evaluated = obj.evaluated_get(dg)
    new_mesh = bpy.data.meshes.new_from_object(evaluated, preserve_all_data_layers=True, depsgraph=dg)
    old = obj.data
    obj.modifiers.clear()
    obj.data = new_mesh
    bpy.data.meshes.remove(old)


def _shade(obj: bpy.types.Object, sharp_angle: float) -> None:
    """Smooth shading with sharp edges above `sharp_angle` degrees (crisp armour, soft cloth)."""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    limit = math.radians(sharp_angle)
    for face in bm.faces:
        face.smooth = True
    for edge in bm.edges:
        if len(edge.link_faces) == 2 and edge.calc_face_angle(0.0) > limit:
            edge.smooth = False
    bm.to_mesh(obj.data)
    bm.free()


def part(
    name: str,
    shape: str,
    bone: str,
    mat: bpy.types.Material,
    *,
    location=(0, 0, 0),
    rotation=(0, 0, 0),
    scale=(1, 1, 1),
    segments: int = 16,
    rings: int = 8,
    radius_top: float | None = None,
    bevel: float = 0.0,
    bevel_segments: int = 2,
    subdivide: int = 0,
    solidify: float = 0.0,
    sharp: float = 50.0,
    hemisphere: bool = False,
    taper: float = 1.0,
    bm_edit=None,
) -> bpy.types.Object:
    """Create a mesh part bound (rigidly) to `bone`.

    shape: 'box' | 'sphere' | 'cylinder' | 'cone' | 'torus'
      * cylinder/cone are unit height (z -0.5..0.5) and unit radius before `scale`.
      * radius_top (cone) is relative to the bottom radius 1.0.
      * hemisphere keeps only the upper half of a sphere (domes, helmets, bosses).
      * taper scales the top face of a box (blades, greaves).
    """
    bm = bmesh.new()
    if shape == 'box':
        bmesh.ops.create_cube(bm, size=1.0)
        if taper != 1.0:
            for v in bm.verts:
                if v.co.z > 0:
                    v.co.x *= taper
                    v.co.y *= taper
    elif shape == 'sphere':
        bmesh.ops.create_uvsphere(bm, u_segments=segments, v_segments=rings, radius=1.0)
        if hemisphere:
            bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -1e-4], context='VERTS')
    elif shape in ('cylinder', 'cone'):
        top = 1.0 if shape == 'cylinder' else (radius_top if radius_top is not None else 0.0)
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segments, radius1=1.0, radius2=top, depth=1.0)
    elif shape == 'torus':
        major, minor = 1.0, 0.25 if radius_top is None else radius_top
        verts = []
        for i in range(segments):
            a = 2 * math.pi * i / segments
            ring = []
            for j in range(rings):
                b = 2 * math.pi * j / rings
                r = major + minor * math.cos(b)
                ring.append(bm.verts.new((r * math.cos(a), r * math.sin(a), minor * math.sin(b))))
            verts.append(ring)
        for i in range(segments):
            for j in range(rings):
                bm.faces.new((verts[i][j], verts[(i + 1) % segments][j], verts[(i + 1) % segments][(j + 1) % rings], verts[i][(j + 1) % rings]))
    else:
        raise ValueError(shape)

    if bm_edit:
        bm_edit(bm)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.normal_update()
    obj = _object_from_bmesh(name, bm, mat)
    obj.scale = scale
    # Bake scale before bevel so bevel widths are in real units.
    obj.data.transform(Matrix.Diagonal((*scale, 1.0)))
    obj.scale = (1, 1, 1)

    if solidify:
        m = obj.modifiers.new('Solidify', 'SOLIDIFY')
        m.thickness = solidify
        m.offset = -1
    if bevel:
        m = obj.modifiers.new('Bevel', 'BEVEL')
        m.width = bevel
        m.segments = bevel_segments
        m.limit_method = 'ANGLE'
        m.angle_limit = math.radians(35)
        m.miter_outer = 'MITER_ARC'
    if subdivide:
        m = obj.modifiers.new('Subsurf', 'SUBSURF')
        m.levels = subdivide
        m.render_levels = subdivide
    _apply_modifiers(obj)
    _shade(obj, sharp)

    obj.rotation_euler = Euler([math.radians(a) for a in rotation])
    obj.location = location
    PARTS.append(Part(obj, bone))
    return obj


def cut(keep):
    """bm_edit factory: delete every vertex where keep(co) is False (unit-shape coordinates).

    Used for open shells: a cape is a cone without its front, a crown band has no top cap.
    """
    def edit(bm):
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not keep(v.co)], context='VERTS')
    return edit


def drop_faces(predicate):
    """bm_edit factory: delete faces whose normal matches `predicate(normal)` (e.g. a top cap)."""
    def edit(bm):
        bm.normal_update()
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if predicate(f.normal)], context='FACES_ONLY')
    return edit


# --------------------------------------------------------------------------------------
# Skeleton
# --------------------------------------------------------------------------------------

@dataclass
class BoneSpec:
    name: str
    head: tuple[float, float, float]
    tail: tuple[float, float, float]
    parent: str | None = None


@dataclass
class HumanoidProportions:
    """All heights in board units, measured from the floor (base included)."""
    base_top: float = 0.08
    ankle: float = 0.115
    knee: float = 0.22
    hip: float = 0.34
    waist: float = 0.44
    chest: float = 0.56
    neck: float = 0.655
    head_top: float = 1.0
    shoulder_width: float = 0.19
    hip_width: float = 0.085
    elbow_drop: float = 0.15
    forearm: float = 0.12
    hand: float = 0.06
    foot_length: float = 0.09


def humanoid_bones(p: HumanoidProportions) -> list[BoneSpec]:
    """Reusable biped: pawn, king, queen, bishop. Knights and golems get their own skeletons."""
    neck_top = p.neck + 0.05
    bones = [
        BoneSpec('Root', (0, 0, 0), (0, 0.18, 0)),
        BoneSpec('Hips', (0, 0, p.hip), (0, 0, p.waist), 'Root'),
        BoneSpec('Spine', (0, 0, p.waist), (0, 0, p.chest), 'Hips'),
        BoneSpec('Chest', (0, 0, p.chest), (0, 0, p.neck), 'Spine'),
        BoneSpec('Neck', (0, 0, p.neck), (0, 0, neck_top), 'Chest'),
        BoneSpec('Head', (0, 0, neck_top), (0, 0, p.head_top), 'Neck'),
    ]
    sw, shoulder_z = p.shoulder_width, p.neck - 0.035
    elbow_z = shoulder_z - p.elbow_drop
    wrist_z = elbow_z - p.forearm
    for side, s in (('L', -1), ('R', 1)):
        bones += [
            BoneSpec(f'Shoulder_{side}', (s * 0.05, 0, shoulder_z), (s * sw, 0, shoulder_z), 'Chest'),
            BoneSpec(f'UpperArm_{side}', (s * sw, 0, shoulder_z), (s * (sw + 0.04), 0, elbow_z), f'Shoulder_{side}'),
            BoneSpec(f'Forearm_{side}', (s * (sw + 0.04), 0, elbow_z), (s * (sw + 0.05), 0.02, wrist_z), f'UpperArm_{side}'),
            BoneSpec(f'Hand_{side}', (s * (sw + 0.05), 0.02, wrist_z), (s * (sw + 0.05), 0.03, wrist_z - p.hand), f'Forearm_{side}'),
            BoneSpec(f'Thigh_{side}', (s * p.hip_width, 0, p.hip), (s * (p.hip_width + 0.005), 0, p.knee), 'Hips'),
            BoneSpec(f'Shin_{side}', (s * (p.hip_width + 0.005), 0, p.knee), (s * (p.hip_width + 0.005), 0, p.ankle), f'Thigh_{side}'),
            BoneSpec(f'Foot_{side}', (s * (p.hip_width + 0.005), 0, p.ankle), (s * (p.hip_width + 0.005), p.foot_length, p.base_top + 0.01), f'Shin_{side}'),
        ]
    return bones


def leg_ik(p: HumanoidProportions, side: str, hips: tuple[float, float, float] = (0, 0, 0),
           foot_y: float = 0.0, lift: float = 0.0, foot_pitch: float = 0.0) -> dict[str, tuple[float, float, float]]:
    """Planted-foot leg pose (armature-axis degrees) for a hip offset, solved in the sagittal plane.

    The ankle goes to (foot_y, p.ankle + lift); the knee bends forward; the foot stays flat
    (plus `foot_pitch`, + = toes down). Keeps feet on the base whatever the hips do, so clips
    never push a shoe through the stone (see `clearance`).
    """
    l1, l2 = p.hip - p.knee, p.knee - p.ankle
    dy = foot_y - hips[1]
    dz = (p.ankle + lift) - (p.hip + hips[2])
    d = min(math.hypot(dy, dz), (l1 + l2) * 0.9999)
    phi = math.atan2(dy, -dz)  # direction hip->ankle, 0 = straight down, + = forward
    alpha = math.acos(max(-1.0, min(1.0, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))))
    beta = math.acos(max(-1.0, min(1.0, (l2 * l2 + d * d - l1 * l1) / (2 * l2 * d))))
    thigh = phi + alpha
    shin = -(alpha + beta)
    foot = -(thigh + shin)
    deg = math.degrees
    return {f'Thigh_{side}': (deg(thigh), 0, 0), f'Shin_{side}': (deg(shin), 0, 0), f'Foot_{side}': (deg(foot) + foot_pitch, 0, 0)}


def add_anchor(bones: list[BoneSpec], name: str, parent: str, head, tail) -> None:
    """Equipment socket (sword, shield, staff, crown...). Rigid parts can bind to it."""
    bones.append(BoneSpec(name, tuple(head), tuple(tail), parent))


def build_armature(name: str, bones: list[BoneSpec]) -> bpy.types.Object:
    arm_data = bpy.data.armatures.new(f'{name}_Rig')
    arm_obj = bpy.data.objects.new(f'{name}_Rig', arm_data)
    bpy.context.scene.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    arm_obj.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    edit = arm_data.edit_bones
    for spec in bones:
        b = edit.new(spec.name)
        b.head = spec.head
        b.tail = spec.tail
        b.roll = 0.0
        b.use_deform = True
        b.use_connect = False
    for spec in bones:
        if spec.parent:
            edit[spec.name].parent = edit[spec.parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    for pb in arm_obj.pose.bones:
        pb.rotation_mode = 'QUATERNION'
    arm_obj.show_in_front = True
    return arm_obj


def bind_parts(name: str, arm_obj: bpy.types.Object) -> bpy.types.Object:
    """Join every Part into one mesh; each vertex weighted 1.0 to its part's bone."""
    bone_names = {b.name for b in arm_obj.data.bones}
    # matrix_world is only refreshed by a depsgraph update; without this the last parts
    # created would be baked with a stale (identity) transform.
    bpy.context.view_layer.update()
    for p in PARTS:
        if p.bone not in bone_names:
            raise ValueError(f'Part {p.obj.name} targets unknown bone {p.bone}')
        # Bake the part transform into its mesh, then tag all its vertices.
        p.obj.data.transform(p.obj.matrix_world)
        p.obj.matrix_world = Matrix.Identity(4)
        group = p.obj.vertex_groups.new(name=p.bone)
        group.add(list(range(len(p.obj.data.vertices))), 1.0, 'REPLACE')

    bpy.ops.object.select_all(action='DESELECT')
    for p in PARTS:
        p.obj.select_set(True)
    bpy.context.view_layer.objects.active = PARTS[0].obj
    bpy.ops.object.join()
    body = bpy.context.view_layer.objects.active
    body.name = f'{name}_Body'
    body.data.name = f'{name}_Body'

    # Determinism: multithreaded modifier evaluation leaves ~1e-8 float noise that changes the
    # exporter's vertex de-duplication (and therefore index order). Quantise to 1e-5 units.
    for v in body.data.vertices:
        v.co = (round(v.co.x, 5), round(v.co.y, 5), round(v.co.z, 5))
    # Triangulate with fixed rules so the exporter never chooses quad diagonals itself.
    bm = bmesh.new()
    bm.from_mesh(body.data)
    bmesh.ops.triangulate(bm, faces=bm.faces[:], quad_method='FIXED', ngon_method='EAR_CLIP')
    bm.to_mesh(body.data)
    bm.free()

    # Rigid-skin invariant: exactly one group with weight 1.0 per vertex.
    for v in body.data.vertices:
        weights = [g.weight for g in v.groups if g.weight > 0]
        if len(weights) != 1 or abs(weights[0] - 1.0) > 1e-6:
            raise RuntimeError(f'Vertex {v.index} is not rigidly bound: {weights}')

    mod = body.modifiers.new('Armature', 'ARMATURE')
    mod.object = arm_obj
    body.parent = arm_obj
    PARTS.clear()
    return body


# --------------------------------------------------------------------------------------
# Animation
# --------------------------------------------------------------------------------------

Pose = dict[str, tuple[float, float, float]]  # bone -> armature-axis Euler degrees (X, Y, Z)


@dataclass
class Clip:
    name: str
    keys: dict[int, Pose]
    offsets: dict[int, dict[str, tuple[float, float, float]]] = field(default_factory=dict)  # armature-space translation
    loop: bool = False
    markers: dict[str, int] = field(default_factory=dict)  # e.g. {'impact': 9}
    # Extra keys for a SUBSET of bones (e.g. IK-solved legs between two full keys). They refine one
    # chain's curve without changing how the rest of the body interpolates.
    partial: dict[int, Pose] = field(default_factory=dict)
    partial_offsets: dict[int, dict[str, tuple[float, float, float]]] = field(default_factory=dict)


def _rest_rotation(arm_obj, bone_name) -> Quaternion:
    return arm_obj.data.bones[bone_name].matrix_local.to_quaternion()


def _local_rotation(arm_obj, bone_name, degrees) -> Quaternion:
    """Rotation about ARMATURE axes, expressed in the bone's local frame."""
    rest = _rest_rotation(arm_obj, bone_name)
    world = Euler([math.radians(a) for a in degrees], 'XYZ').to_quaternion()
    return rest.inverted() @ world @ rest


def _local_offset(arm_obj, bone_name, offset) -> Vector:
    return _rest_rotation(arm_obj, bone_name).inverted() @ Vector(offset)


def author_clips(arm_obj: bpy.types.Object, clips: list[Clip]) -> None:
    """Each clip becomes an Action pushed to an NLA track named exactly like the clip."""
    arm_obj.animation_data_create()
    bones = [b.name for b in arm_obj.data.bones]
    animated = [b for b in bones if b != 'Root']  # no root motion, ever
    for clip in clips:
        action = bpy.data.actions.new(clip.name)
        action.use_fake_user = True
        arm_obj.animation_data.action = action
        frames = sorted(clip.keys)
        for frame in frames:
            pose = clip.keys[frame]
            offsets = clip.offsets.get(frame, {})
            for name in animated:
                pb = arm_obj.pose.bones[name]
                pb.rotation_quaternion = _local_rotation(arm_obj, name, pose.get(name, (0, 0, 0)))
                pb.location = _local_offset(arm_obj, name, offsets.get(name, (0, 0, 0)))
                pb.keyframe_insert('rotation_quaternion', frame=frame)
                pb.keyframe_insert('location', frame=frame)
        for frame, partial in sorted(clip.partial.items()):
            if frame in clip.keys:
                continue
            for name, degrees in partial.items():
                pb = arm_obj.pose.bones[name]
                pb.rotation_quaternion = _local_rotation(arm_obj, name, degrees)
                pb.keyframe_insert('rotation_quaternion', frame=frame)
            for name, offset in clip.partial_offsets.get(frame, {}).items():
                pb = arm_obj.pose.bones[name]
                pb.location = _local_offset(arm_obj, name, offset)
                pb.keyframe_insert('location', frame=frame)
        track = arm_obj.animation_data.nla_tracks.new()
        track.name = clip.name
        strip = track.strips.new(clip.name, frames[0], action)
        strip.name = clip.name
        arm_obj.animation_data.action = None
        for name in animated:
            pb = arm_obj.pose.bones[name]
            pb.rotation_quaternion = Quaternion()
            pb.location = Vector()


def clearance(arm_obj, body, clips: list[Clip], floor: float, exempt=('Root',)) -> dict[str, tuple[float, str]]:
    """Lowest world Z reached by each clip (excluding `exempt` bones) and the bone responsible.

    Evaluates the skinned mesh at every key and in-between frame, so a kneel that pushes the
    robe through the stone base is caught here instead of in the browser.
    """
    names = {g.index: g.name for g in body.vertex_groups}
    owner = [names[v.groups[0].group] for v in body.data.vertices]
    ad = arm_obj.animation_data
    for t in ad.nla_tracks:
        t.mute = True
    scene = bpy.context.scene
    result = {}
    for clip in clips:
        ad.action = bpy.data.actions[clip.name]
        if hasattr(ad, 'action_slot') and ad.action_slot is None and ad.action.slots:
            ad.action_slot = ad.action.slots[0]
        lowest = (math.inf, '')
        for frame in range(min(clip.keys), max(clip.keys) + 1):
            scene.frame_set(frame)
            mesh = body.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
            for v, bone in zip(mesh.vertices, owner):
                if bone not in exempt and v.co.z < lowest[0]:
                    lowest = (v.co.z, f'{bone}@{frame}')
            body.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh_clear()
        result[clip.name] = (round(lowest[0], 4), lowest[1])
    ad.action = None
    for t in ad.nla_tracks:
        t.mute = False
    scene.frame_set(1)
    bad = {k: v for k, v in result.items() if v[0] < floor - 0.004}
    print('CC_CLEARANCE ' + json.dumps(result))
    if bad:
        print(f'CC_CLEARANCE_FAIL below floor {floor}: {bad}')
    return bad


# --------------------------------------------------------------------------------------
# Export & report
# --------------------------------------------------------------------------------------

def export(name: str, arm_obj, body, clips: list[Clip], blend_path: Path, glb_path: Path, manifest_path: Path) -> dict:
    blend_path.parent.mkdir(parents=True, exist_ok=True)
    glb_path.parent.mkdir(parents=True, exist_ok=True)
    manifest_path.parent.mkdir(parents=True, exist_ok=True)
    bpy.context.scene.frame_set(1)
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path), compress=True)
    stale_backup = blend_path.with_suffix(".blend1")
    if stale_backup.exists():
        stale_backup.unlink()

    bpy.ops.object.select_all(action='DESELECT')
    arm_obj.select_set(True)
    body.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=str(glb_path),
        export_format='GLB',
        use_selection=True,
        export_yup=True,
        export_apply=False,
        export_skins=True,
        export_def_bones=True,
        export_animations=True,
        export_animation_mode='NLA_TRACKS',
        export_force_sampling=True,
        export_optimize_animation_size=True,
        export_anim_slide_to_zero=True,
        export_morph=False,
        export_extras=False,
        export_cameras=False,
        export_lights=False,
    )

    tris = sum(len(p.vertices) - 2 for p in body.data.polygons)
    manifest = {
        'asset': name,
        'generator': f'tools/blender/pieces/{glb_path.stem}.py via cc_rig.py',
        'blender': bpy.app.version_string,
        'fps': FPS,
        'bones': [b.name for b in arm_obj.data.bones],
        'materials': [m.name for m in body.data.materials],
        'triangles': tris,
        'height': round(max(v.co.z for v in body.data.vertices), 4),
        'clips': {
            c.name: {
                'duration': (max(c.keys) - min(c.keys)) / FPS,
                'loop': c.loop,
                **{f'{k}Time': (v - min(c.keys)) / FPS for k, v in c.markers.items()},
            } for c in clips
        },
        'glbBytes': glb_path.stat().st_size,
    }
    manifest_path.write_text(json.dumps(manifest, indent=2) + '\n')
    print('CC_REPORT ' + json.dumps(manifest))
    return manifest
