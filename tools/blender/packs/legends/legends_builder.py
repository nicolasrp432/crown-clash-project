"""CC-248. Derive rigid game actors from the versioned study files, never modifying them."""
import json
import math
import os
import sys
from pathlib import Path
import bpy
import bmesh
from atlas import reduce_mesh
from mathutils import Matrix

import cc_rig as cc

sys.path.append(str(Path(__file__).parent.parent / 'captain_study'))
import studio
import framing

# Source name, sculpt revision, actor scale in the scene, authored contacts in frames.
SOURCES = {
    'lancer': ('Lancer', 'lancer-v1', .97, {
        'Attack': dict(impact=12), 'Cleave': dict(impact=16), 'Block': dict(impact=9)}),
    'oracle': ('Oracle', 'oracle-v1', .99, {
        'Attack': dict(release=12, impact=19), 'Cast': dict(release=18, impact=28), 'Block': dict(impact=9)}),
    'bastion': ('Bastion', 'bastion-v1', 1.04, {
        'Attack': dict(impact=14), 'Bash': dict(impact=18), 'Block': dict(impact=9)}),
    'pawn': ('Captain', 'captain-v2', .89, {
        'Attack': dict(impact=9), 'Block': dict(impact=7), 'Bash': dict(impact=10),
        'Throw': dict(release=10, impact=18, grab=26), 'Victory': dict(release=23, dock=33, salute=54)}),
    'doombot': ('Doombot', 'doombot-v1', .89, {
        'Attack': dict(release=16, impact=23), 'Throw': dict(release=18, impact=26),
        'Block': dict(impact=12), 'Bash': dict(impact=14)}),
    'knight': ('Wolverine', 'wolverine-v2', .86, {
        'Attack': dict(impact=10), 'Block': dict(impact=7), 'Cleave': dict(impact=15)}),
    'bishop': ('Strange', 'strange-v1', .97, {
        'Attack': dict(release=11, impact=17), 'Block': dict(impact=8),
        'Cast': dict(release=17, impact=26)}),
    'rook': ('Thor', 'thor-v1', .94, {
        'Attack': dict(impact=14), 'Block': dict(impact=8), 'Cast': dict(release=24, impact=31),
        'Throw': dict(release=10, impact=18, grab=26)}),
    'queen': ('Sue', 'sue-v1', 1.075, {
        'Attack': dict(release=12, impact=18), 'Block': dict(impact=10),
        'Cast': dict(release=13, impact=20), 'Promote': dict(release=52, impact=60)}),
    'king': ('Iron', 'iron-v2', 1.24, {'Attack': dict(impact=12), 'Block': dict(impact=7)}),
    'scarlet': ('Scarlet', 'scarlet-v1', 1.04, {
        'Attack': dict(release=12, impact=18), 'Throw': dict(release=20, impact=26),
        'Cast': dict(release=22, impact=34), 'Block': dict(impact=10)}),
    'rival': ('Doom', 'doom-v1', 1.12, {
        'Attack': dict(impact=14), 'Block': dict(impact=8), 'Cast': dict(release=21, impact=32)}),
}

def base(body, scale, dark):
    # Maintain a common world footprint and top, regardless of the character scale.
    rise = .085 / scale
    shift = Matrix.Translation((0,0,rise))
    body.data.transform(shift)
    rig = body.parent
    rig.data.transform(shift)
    base_mat = cc.material('CC_Cloth', (.018,.034,.058) if dark else (.84,.68,.39), .33,.33)
    rim_mat = cc.material('CC_Trim', (.07,.86,.46) if dark else (.08,.47,.94), .57,.23)
    bm = bmesh.new()
    bm.from_mesh(body.data)
    weights = bm.verts.layers.deform.verify()
    root = body.vertex_groups.get('Root') or body.vertex_groups.new(name='Root')
    slots = len(body.data.materials)
    body.data.materials.append(base_mat)
    body.data.materials.append(rim_mat)
    previous = None
    n = 32
    for z,r,slot in [(0,.313,0),(.012,.34,0),(.032,.34,0),(.048,.34,1),(.065,.334,0),(.085,.304,0)]:
        row=[]
        for i in range(n):
            angle = i*math.tau/n
            v=bm.verts.new((r*math.cos(angle)/scale,r*math.sin(angle)/scale,z/scale))
            v[weights][root.index]=1.
            row.append(v)
        if previous is None:
            bm.faces.new(row[::-1]).material_index=slots
        else:
            for i in range(n):
                f=bm.faces.new((previous[i-1],previous[i],row[i],row[i-1]))
                f.material_index=slots+slot
                f.smooth=True
        previous=row
    bm.faces.new(row).material_index=slots
    bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>3])
    bm.to_mesh(body.data)
    bm.free()
    arm=body.modifiers.new('Armature','ARMATURE')
    arm.object=rig
    return rise

def make(role):
    name,source,scale,markers = SOURCES[role]
    cc.reset_scene()
    bpy.context.preferences.filepaths.save_version=0
    sc=bpy.context.scene
    with bpy.data.libraries.load(str(cc.ROOT/'assets'/'blender'/'review'/(source+'.blend')),link=False) as (_,dest):
        dest.objects=[name+'_Rig',name+'_Body']
    rig,body=dest.objects
    for obj in (rig,body):
        sc.collection.objects.link(obj)
    ad=rig.animation_data
    ad.action=None
    for t in ad.nla_tracks:
        t.mute=True
    if role=='king':
        brace={'Head':(-9,0,9),'Chest':(-8,0,12),'UpperArm_R':(35,0,18),'UpperArm_L':(32,0,-12),
               'Forearm_R':(65,0,21),'Forearm_L':(46,0,-18)}
        cc.author_clips(rig,[cc.Clip('Block',{0:{},5:brace,7:brace,10:dict(brace,Chest=(5,0,6)),19:{}})])
    clips=[]
    for track in ad.nla_tracks:
        a=track.strips[0].action
        start,end=map(int,a.frame_range)
        assert start==0 and a.name==track.name
        clips.append(cc.Clip(a.name,{0:{},end:{}},loop=a.name in ('Idle','Move','Check'),markers=markers.get(a.name,{})))
    for m in body.data.materials:
        # Keep the authored PBR factors. Full-resolution procedural maps stay in the study.
        for node in list(m.node_tree.nodes):
            if node.type in ('TEX_IMAGE','NORMAL_MAP'):
                m.node_tree.nodes.remove(node)
    bpy.context.view_layer.update()
    reduce_mesh(body,7260)
    rise=base(body,scale,role in ('rival','scarlet','doombot','lancer','oracle','bastion'))
    bpy.context.view_layer.objects.active=body
    bpy.ops.object.material_slot_remove_unused()
    body.data.validate()
    if body.data.validate():raise RuntimeError("Invalid game geometry")
    if len(body.data.polygons) > 8000:
        raise ValueError(f'{role} exceeds the 8,000 triangle budget')
    if cc.clearance(rig,body,clips,rise):
        raise ValueError('Actor penetrates plinth')
    studio.setup(720)
    studio.aim((0,4,.72/scale),(0,0,.49/scale),1.44/scale)
    path=Path('legends')/role
    blend=(cc.ROOT/'assets/blender'/path).with_suffix('.blend')
    glb=(cc.ROOT/'public/models'/path).with_suffix('.glb')
    manifest=(cc.ROOT/'src/scene/characters'/path).with_suffix('.manifest.json')
    result=cc.export(name,rig,body,clips,blend,glb,manifest)
    framing.set_poster(glb,'Idle',0)
    result.update(generator='tools/blender/packs/legends/'+role+'.py',source=source+'.blend',
                  glbBytes=glb.stat().st_size,boardScale=scale)
    manifest.write_text(json.dumps(result,indent=2)+'\n')

    for t in ad.nla_tracks:
        t.mute=True
    ad.action=bpy.data.actions['Idle']
    ad.action_slot=ad.action.slots[0]
    sc.frame_start=0
    sc.frame_end=int(ad.action.frame_range[1])
    sc.frame_set(0)
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.wm.save_as_mainfile(filepath=str(blend),compress=True)
    if os.environ.get('CC_REVIEW_DIR'):
        studio.shoot(Path(os.environ['CC_REVIEW_DIR'])/(role+'.png'))
    return result
