"""CC-243. Blender source and preview only. No play pack registration."""
import bpy,sys,os,json
from pathlib import Path
from mathutils import Matrix
sys.path.insert(1,str(Path(__file__).resolve().parent.parent/'captain_study'))
import cc_rig as cc
import sculpt as sc, studio, framing, regalia as r
SCALE=1.11

def build():
    cc.reset_scene()
    bpy.context.preferences.filepaths.save_version=0
    out=Path(os.environ.get('CC_REVIEW_DIR',cc.ROOT/'qa-shots'/'cc-243')).resolve()
    out.mkdir(parents=True,exist_ok=True)
    draft=os.environ.get('CC_DRAFT')
    r.palette();r.mask();r.hood()
    studio.setup(1000)
    if draft=='face':
        for name,x in [('rostro',0),('lateral',-3)]:
            studio.aim((x,4,.68),(0,0,.69),.412)
            studio.shoot(out/(name+'.png'))
        return dict(asset='Doom',triangles=0,glbBytes=0,bones=[],clips={})
    import ceremony as act
    from pawn import show
    rig=cc.build_armature('Doom',act.skeleton(SCALE))
    r.body()
    for part in cc.PARTS:part.obj.matrix_world=Matrix.Scale(SCALE,4)
    body=cc.bind_parts('Doom',rig)
    body.data.validate()
    if body.data.validate():raise RuntimeError('Invalid geometry')
    act.cape_weights(body,SCALE)
    import surface
    surface.enrich(body,SCALE)
    clips=act.actions()
    cc.author_clips(rig,clips)
    act.scales(rig,clips)
    if draft:
        for label,anim,frame,pos in [('pose','Idle',0,(0,4,.46)),('shot','Cast',18,(2,4,1)),('back','Idle',0,(-2,-4,1))]:
            show(rig,anim,frame);studio.aim(pos,(0,0,.46),1.05);studio.shoot(out/(label+'.png'))
        return dict(asset='Doom',triangles=len(body.data.polygons),glbBytes=0,bones=rig.data.bones,clips={})
    if cc.clearance(rig,body,clips,0):raise RuntimeError('Ground penetration')
    blend=cc.ROOT/'assets'/'blender'/'review'/'doom-v1.blend'
    dest=out/'doom-v1.glb';manifest=out/'doom-v1.manifest.json'
    result=cc.export('Doom',rig,body,clips,blend,dest,manifest)
    framing.set_poster(dest,'Idle',0)
    result['glbBytes']=dest.stat().st_size
    result['generator']='tools/blender/packs/doom_study/king.py'
    manifest.write_text(json.dumps(result,indent=2)+'\n')
    show(rig,'Idle',0)
    studio.aim((0,4,.46),(0,0,.46),1.045)
    scene=bpy.context.scene
    scene.frame_start=0;scene.frame_end=64
    bpy.ops.object.select_all(action='DESELECT')
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            v=area.spaces.active;v.region_3d.view_distance=1.48;v.region_3d.view_location=(0,0,.46)
            v.region_3d.view_rotation=scene.camera.rotation_euler.to_quaternion()
            v.region_3d.view_perspective='ORTHO';v.overlay.show_overlays=False;v.shading.color_type='MATERIAL'
    bpy.ops.wm.save_as_mainfile(filepath=str(blend),compress=True)
    return result
