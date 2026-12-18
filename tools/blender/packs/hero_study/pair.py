"""CC-244/245. Render the saved poses at their authored scale, without the board."""
from pathlib import Path
import bpy,sys
from mathutils import Matrix
sys.path.insert(0,str(Path(__file__).parent.parent/'captain_study'))
import studio
out=Path(sys.argv[sys.argv.index('--')+1])
root=Path(__file__).resolve().parents[4]/'assets'/'blender'/'review'
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
studio.setup(1460)
def pose(path,base,frame,x,yaw):
    with bpy.data.libraries.load(str(root/path),link=False) as (source,dest):
        dest.objects=[base+'_Rig',base+'_Body']
    arm,obj=dest.objects
    for o in (arm,obj):sc.collection.objects.link(o)
    sc.frame_set(frame)
    dg=bpy.context.evaluated_depsgraph_get()
    body=bpy.data.meshes.new_from_object(obj.evaluated_get(dg),depsgraph=dg)
    snap=bpy.data.objects.new(base,body);sc.collection.objects.link(snap)
    snap.matrix_world=Matrix.Translation((x,0,0))@Matrix.Rotation(yaw,4,'Z')
    obj.hide_render=True
v2='--v2' in sys.argv
pose('wolverine-v2.blend' if v2 else 'wolverine-v1.blend','Wolverine',0,.401 if v2 else .366,0 if v2 else .065)
pose('thor-v1.blend','Thor',0,-.515,-.165)
bpy.ops.mesh.primitive_plane_add(size=200, location=(0,0,-.00015))
floor=bpy.data.materials.new('Cyclorama');floor.use_nodes=True
shader=floor.node_tree.nodes.get('Principled BSDF')
shader.inputs['Base Color'].default_value=(.51,.59,.72,1)
shader.inputs['Roughness'].default_value=.79
shader.inputs['Emission Color'].default_value=(.34,.4,.52,1)
shader.inputs['Emission Strength'].default_value=.24
bpy.context.object.data.materials.append(floor)
sc.render.resolution_x=1860
sc.render.resolution_y=1080
sc.cycles.samples=20
sc.render.film_transparent=False
studio.aim((0,4,.78),(0,0,.456),1.985)
studio.shoot(out/'Wolverine-Thor.png')
if '--lineup' in sys.argv:
    bpy.data.objects['Wolverine'].location.x=1.415 if v2 else 1.365
    bpy.data.objects['Thor'].location.x=-.705
    pose('captain-v2.blend','Captain',54,.567,.175)
    pose('iron-v1.blend','Iron',0,-.028,.018)
    pose('doom-v1.blend','Doom',0,-1.403,-.20)
    # Keep both ends of the wider set lit at the same camera exposure.
    for offset in (1.52,-1.32):
        for name in ('Key','Rim'):
            lamp=sc.objects[name].copy()
            lamp.data=lamp.data.copy()
            lamp.location.x+=offset
            lamp.data.energy*=.75
            sc.collection.objects.link(lamp)
    sc.render.resolution_x=3000
    sc.render.resolution_y=1040
    studio.aim((.04,5,.955),(.04,0,.462),4.03 if v2 else 3.94)
    studio.shoot(out/'Coleccion.png')
