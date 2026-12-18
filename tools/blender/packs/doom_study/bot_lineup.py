"""One turntable study of three evaluated poses. Does not save over the animated source."""
import bpy,sys,math
from pathlib import Path
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).parent.parent/'captain_study'))
sys.path.insert(1,str(Path(__file__).resolve().parents[2]))
from pawn import show
from sculpt import material
import studio

out=Path(sys.argv[sys.argv.index('--')+1])
scene=bpy.context.scene
rig=scene.objects['Doombot_Rig']
body=scene.objects['Doombot_Body']
black=material('Obsidian','13292a',.35,.32)
green=material('Enamel','15423a',.44,.32)
gold=material('Brass trim','d4a857',.73,.26)
floor=material('Stage','274449',.05,.44)
def disc(x,y,z,r,h,ma):
    bpy.ops.mesh.primitive_cylinder_add(vertices=128,radius=r,depth=h,location=(x,y,z))
    obj=bpy.context.object
    obj.data.materials.append(ma)
    bevel=obj.modifiers.new('Rim','BEVEL')
    bevel.segments=4
    bevel.width=min(.006,h*.28)
    obj.modifiers.new('Normal','WEIGHTED_NORMAL')
def glow(pos,power):
    data=bpy.data.lights.new('Plasma','POINT')
    data.color=(.02,1,.21)
    data.energy=power
    data.shadow_soft_size=.065
    ob=bpy.data.objects.new('Reflection',data)
    scene.collection.objects.link(ob)
    ob.location=pos

for name,f,x,y,angle in [('Move',19,.79,-.08,-149),('Idle',6,.035,.43,-10),('Throw',22,-.688,-.03,29)]:
    show(rig,name,f)
    dg=bpy.context.evaluated_depsgraph_get()
    mesh=bpy.data.meshes.new_from_object(body.evaluated_get(dg))
    obj=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    obj.location=(x,y,0)
    obj.rotation_euler.z=math.radians(angle)
    bpy.context.view_layer.update()
    if name!='Idle':
        for k in ('R','L'):
            p=rig.pose.bones[('Jet_' if name=='Move' else 'Bolt_')+k].head.copy()
            if name=='Move':p.z-=.115
            glow(obj.matrix_world@p,1.35)
    disc(x,y,-.066,.328,.032,black)
    disc(x,y,-.046,.324,.009,gold)
    disc(x,y,-.025,.32,.034,green)
    disc(x,y,-.006,.309,.013,black)
body.hide_render=True
bpy.ops.mesh.primitive_plane_add(size=70,location=(0,0,-.082))
bpy.context.object.data.materials.append(floor)
scene.render.film_transparent=False
world=next(n for n in scene.world.node_tree.nodes if n.type=='BACKGROUND')
world.inputs[0].default_value=(.51,.64,.65,1)
world.inputs[1].default_value=.36
bpy.data.lights['Key'].size=.77
bpy.data.lights['Fill'].energy=12
bpy.data.lights['Rim'].energy=20
bpy.data.lights['Rim'].color=(.54,.99,.8)
bpy.data.lights['Edge'].color=(1,.86,.61)
scene.render.resolution_x=1840
scene.render.resolution_y=1072
scene.cycles.samples=24
studio.aim((0,5.5,1.6),(0,0,.435),2.59)
studio.shoot(out/'Doombots.png')
