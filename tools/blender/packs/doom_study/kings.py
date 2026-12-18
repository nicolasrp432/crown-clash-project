"""CC-243. Render the two saved poses at their authored scale, without the board."""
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
pose('iron-v1.blend','Iron',0,.325,.31)
pose('doom-v1.blend','Doom',0,-.323,-.3)
bpy.ops.mesh.primitive_plane_add(size=200, location=(0,0,-.00015))
floor=bpy.data.materials.new('Cyclorama');floor.use_nodes=True
shader=floor.node_tree.nodes.get('Principled BSDF')
shader.inputs['Base Color'].default_value=(.51,.59,.72,1)
shader.inputs['Roughness'].default_value=.79
shader.inputs['Emission Color'].default_value=(.34,.4,.52,1)
shader.inputs['Emission Strength'].default_value=.24
bpy.context.object.data.materials.append(floor)
sc.render.resolution_x=1640;sc.render.resolution_y=1180;sc.cycles.samples=18
sc.render.film_transparent=False
studio.aim((0,4,.86),(0,0,.458),1.52)
studio.shoot(out/'Reyes.png')
