"""CC-241 • Standalone sculpt, separate from the playable packs."""
import os
from pathlib import Path
import json
import bpy
import cc_rig as cc
import sculpt, performance, studio, framing
import finish

def show(rig,name,frame):
    ad=rig.animation_data
    for t in ad.nla_tracks:t.mute=True
    ad.action=bpy.data.actions[name]
    if ad.action_slot is None:ad.action_slot=ad.action.slots[0]
    bpy.context.scene.frame_set(frame)
def build():
    cc.reset_scene()
    bpy.context.preferences.filepaths.save_version=0
    out=Path(os.environ.get('CC_REVIEW_DIR',cc.ROOT/'qa-shots'/'cc-241')).resolve()
    out.mkdir(parents=True,exist_ok=True)
    name='Captain'
    rig=cc.build_armature(name,performance.skeleton())
    sculpt.model()
    body=cc.bind_parts(name,rig)
    # Sanitize Blender custom data after the rigid join, before saving either format.
    if body.data.validate():
        print('CC-241 cleaned duplicate triangles on panel edges')
    if body.data.validate(): raise ValueError('Mesh failed validation')
    finish.finish(body)
    clips=performance.actions()
    cc.author_clips(rig,clips)
    if finish.check_disk(body,rig): raise RuntimeError('Shield shell overlap during Victory')
    studio.setup(1000)
    if os.environ.get('CC_DRAFT'):
        for label,anim,frame,pos in [('pose','Victory',54,(0,4,.46)),('guard','Idle',0,(1.8,4,1.08)),('back','Victory',54,(-1,-4,1))]:
            show(rig,anim,frame);studio.aim(pos);studio.shoot(out/(label+'.png'))
        return dict(asset=name,triangles=len(body.data.polygons),glbBytes=0,bones=rig.data.bones,clips={})
    if cc.clearance(rig,body,clips,0):raise RuntimeError('Ground penetration')
    blend=cc.ROOT/'assets'/'blender'/'review'/'captain-v2.blend'
    dest=out/'captain-v2.glb';manifest=out/'captain-v2.manifest.json'
    result=cc.export(name,rig,body,clips,blend,dest,manifest)
    framing.set_poster(dest,'Victory',2.25)
    result['glbBytes']=dest.stat().st_size
    result['generator']='tools/blender/packs/captain_study/pawn.py'
    manifest.write_text(json.dumps(result,indent=2)+'\n')
    show(rig,'Victory',54)
    bpy.context.scene.frame_start=0;bpy.context.scene.frame_end=round(result['clips']['Victory']['duration']*cc.FPS)
    bpy.ops.object.select_all(action='DESELECT')
    rig.show_in_front=False
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            v=area.spaces.active;v.region_3d.view_distance=1.38;v.region_3d.view_location=(0,0,.46)
            v.region_3d.view_rotation=bpy.context.scene.camera.rotation_euler.to_quaternion()
            v.region_3d.view_perspective='ORTHO';v.overlay.show_overlays=False;v.shading.color_type='MATERIAL'
    bpy.ops.wm.save_as_mainfile(filepath=str(blend),compress=True)
    return result
