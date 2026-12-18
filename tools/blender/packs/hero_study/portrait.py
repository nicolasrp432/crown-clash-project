"""CC-246. A separate tabletop studio for the photograph comparison, never exported."""
from pathlib import Path
import bpy,sys
sys.path.insert(0,str(Path(__file__).parent.parent/'captain_study'))
import studio
from mathutils import Vector
out=Path(sys.argv[sys.argv.index('--')+1])
sc=bpy.context.scene
sc.frame_set(0)
sc.render.resolution_x=1764
sc.render.resolution_y=1256
sc.render.film_transparent=False
sc.cycles.samples=36
sc.cycles.max_bounces=8
sc.cycles.transmission_bounces=6
sc.view_settings.look='AgX - Medium High Contrast'
studio.aim((-.029,4,.625),(-.029,0,.331),1.22)
sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.85,.78,.62,1)
for name,power,color in [('Key',24,(1,.91,.79)),('Fill',5.5,(1,.97,.94)),('Bounce',1.2,(1,.78,.53)),('Edge',8,(1,.91,.74)),('Rim',18,(1,.93,.8))]:
    light=bpy.data.lights[name]
    light.energy=power
    light.color=color
bpy.data.lights['Key'].size=.68
bpy.data.lights['Key'].size_y=.73
def mat(name,color,rough):
    ma=bpy.data.materials.new(name)
    ma.use_nodes=True
    shader=ma.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=(*color,1)
    shader.inputs['Roughness'].default_value=rough
    return ma,shader
glass,bs=mat('Clear acrylic',(.88,.9,.98),.115)
bs.inputs['Transmission Weight'].default_value=.94
bs.inputs['IOR'].default_value=1.49
bpy.ops.mesh.primitive_cylinder_add(vertices=192,radius=.335,depth=.042,location=(-.015,.01,-.0213))
plinth=bpy.context.object
plinth.data.materials.append(glass)
bevel=plinth.modifiers.new('Polished edge','BEVEL')
bevel.width=.0035
bevel.segments=4
plinth.modifiers.new('Normals','WEIGHTED_NORMAL')
table,bs=mat('Honey oak',(.54,.325,.134),.39)
bs.inputs['Emission Color'].default_value=(.45,.31,.16,1)
bs.inputs['Emission Strength'].default_value=.32
bpy.ops.mesh.primitive_plane_add(size=10,location=(0,0,-.0424))
bpy.context.object.data.materials.append(table)
wall,bs=mat('Warm studio',(.59,.44,.28),.87)
bs.inputs['Emission Color'].default_value=(.56,.4,.22,1)
bs.inputs['Emission Strength'].default_value=.39
bpy.ops.mesh.primitive_plane_add(size=8,location=(0,-1.34,1),rotation=(1.570796,0,0))
bpy.context.object.data.materials.append(wall)
for x in (-.48,.5):
    bulb=bpy.data.lights.new('Soft pool','POINT')
    bulb.energy=6
    bulb.shadow_soft_size=.23
    bulb.color=(1,.76,.47)
    ob=bpy.data.objects.new('Backdrop light',bulb)
    sc.collection.objects.link(ob)
    ob.location=(x,-1.09,.68)
studio.shoot(out/'Retrato.png')
