"""CC-243. A cast close-up with studio lighting. Reopen doom-v1.blend first."""
from pathlib import Path
import bpy,sys
from mathutils import Vector
from math import pi
sys.path.insert(0,str(Path(__file__).parent.parent/'captain_study'))
import studio
out=Path(sys.argv[sys.argv.index('--')+1])
sc=bpy.context.scene
rig=bpy.data.objects['Doom_Rig']
ad=rig.animation_data
ad.action=bpy.data.actions['Cast']
ad.action_slot=ad.action.slots[0]
sc.frame_set(19)
sc.world.node_tree.nodes.get('Background').inputs[1].default_value=.14
def light(name,position,target,power,color,size):
    source=bpy.data.lights.new(name,'AREA');source.energy=power;source.color=color;source.shape='DISK';source.size=size
    obj=bpy.data.objects.new(name,source);sc.collection.objects.link(obj)
    obj.location=position;obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
for o in sc.objects:
    if o.type=='LIGHT':o.data.energy*=.29
light('Arc light',(.29,.386,.817),(.04,.04,.69),2,(.15,1,.46),.103)
light('Silver',(-.48,.41,.92),(.02,0,.68),5.4,(.62,.76,1),.31)
light('Emerald',(.45,-.4,.93),(0,0,.76),17,(.1,.85,.58),.31)
light('Amber',(-.35,-.3,1.3),(0,0,.64),8,(1,.68,.34),.41)
bpy.ops.mesh.primitive_plane_add(size=10,location=(0,-.8,1),rotation=(pi/2,0,0))
wall=bpy.data.materials.new('Slate')
wall.use_nodes=True
wall.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.018,.032,.044,1)
bpy.context.object.data.materials.append(wall)
light('Wall',(.4,-.37,.88),(.28,-.8,.72),10,(.25,.84,.97),.9)
sc.render.resolution_x=1440;sc.render.resolution_y=1180;sc.cycles.samples=28
sc.render.film_transparent=False
studio.aim((-.41,4,.72),(.103,0,.67),.745)
studio.shoot(out/'Conjuro.png')
