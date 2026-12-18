"""CC-258 · Reopen studies, then pose three independent actors on a studio stage."""
import sys, os
from pathlib import Path
import bpy

sys.path.insert(0,str(Path(__file__).parent.parent/'captain_study'))
sys.path.insert(1,str(Path(__file__).resolve().parents[2]))
from sculpt import material
import studio

root=Path(__file__).resolve().parents[4]
out=Path(sys.argv[sys.argv.index('--')+1])
game=os.getenv('CC_GAME')
source='legends' if game else 'review'
action=os.getenv('CC_POWER')
draft=os.getenv('CC_DRAFT')
names=['lancer','oracle','bastion']
def path(role):
    return str(root/'assets'/'blender'/source/(role+('.blend' if game else '-v1.blend')))

for role in names:
    bpy.ops.wm.open_mainfile(filepath=path(role),load_ui=False)
    name=role.title()
    arm=bpy.data.objects[name+'_Rig']
    body=bpy.data.objects[name+'_Body']
    assert body.parent==arm and not body.data.validate()
    assert len(arm.animation_data.nla_tracks)==8
    if game:
        assert len(body.data.polygons)<=8000
        m=body.data.materials['CC_Armor']
        assert len([n for n in m.node_tree.nodes if n.type=='TEX_IMAGE' and n.image.packed_file])==3
    print('Checked',role,len(body.data.polygons),flush=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
studio.setup()
basalt=material('Slate','10222c',.38,.34)
gold=material('Plinth','d4a857',.77,.25)
inlay=material('Patina','126457',.52,.24)
floor=material('Floor','223844',.19,.47)
def disc(x,y,z,r,h,ma):
    bpy.ops.mesh.primitive_cylinder_add(vertices=128,radius=r,depth=h,location=(x,y,z))
    obj=bpy.context.object
    obj.data.materials.append(ma)
    bevel=obj.modifiers.new('Rim','BEVEL')
    bevel.segments=4
    bevel.width=min(.006,h*.28)
    obj.modifiers.new('Normal','WEIGHTED_NORMAL')

for j,(role,x,y,yaw) in enumerate(zip(names,[.838,0,-.838],[-.045,.24,-.045],[-.143,-.04,-.33])):
    name=role.title()
    with bpy.data.libraries.load(path(role),link=False) as (_,dest):
        dest.objects=[name+'_Rig',name+'_Body']
    arm,body=dest.objects
    for ob in (arm,body):sc.collection.objects.link(ob)
    clip,frame=[('Attack',12),('Cast',14),('Attack',14)][j] if action else ('Idle',0)
    ad=arm.animation_data
    for t in ad.nla_tracks:t.mute=True
    ad.action=ad.nla_tracks[clip].strips[0].action
    ad.action_slot=ad.action.slots[0]
    sc.frame_set(frame)
    dg=bpy.context.evaluated_depsgraph_get()
    mesh=bpy.data.meshes.new_from_object(body.evaluated_get(dg),depsgraph=dg)
    obj=bpy.data.objects.new(name,mesh)
    sc.collection.objects.link(obj)
    body.hide_render=True
    obj.location=(x,y,0.)
    obj.rotation_euler.z=([.88,-.13,-.45][j] if action else yaw)
    if not game:
        disc(x,y,-.066,.341,.032,basalt)
        disc(x,y,-.046,.335,.009,gold)
        disc(x,y,-.025,.333,.034,inlay)
        disc(x,y,-.006,.319,.013,basalt)
    for light in ['Key','Fill','Rim']:
        original=sc.objects[light]
        if j==1:continue
        copy=original.copy()
        copy.data=original.data.copy()
        copy.data.energy*=.67
        copy.location.x+=1.36*x
        sc.collection.objects.link(copy)
bpy.ops.mesh.primitive_plane_add(size=70, location=(0,0,-.001 if game else -.082))
bpy.context.object.data.materials.append(floor)
sc.render.film_transparent=False
world=next(n for n in sc.world.node_tree.nodes if n.type=='BACKGROUND')
world.inputs[0].default_value=(.51,.64,.65,1)
world.inputs[1].default_value=.36
bpy.data.lights['Key'].size=.77
bpy.data.lights['Fill'].energy=12
bpy.data.lights['Rim'].energy=20
bpy.data.lights['Rim'].color=(.54,.99,.8)
bpy.data.lights['Edge'].color=(1,.86,.61)
sc.render.resolution_x=960 if draft else 1984
sc.render.resolution_y=564 if draft else 1160
sc.cycles.samples=4 if draft else 18
studio.aim((0,5.75,1.66),(0,0,.465 if not game else .50),2.72)
studio.shoot(out/(('Tablero' if game else 'Guardia')+('-ataque' if action else '')+('-draft' if draft else '')+'.png'))
