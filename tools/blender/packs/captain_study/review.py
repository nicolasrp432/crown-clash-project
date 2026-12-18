"""Reopen the saved Blender source and inspect key poses from all nine actions."""
import bpy,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
import studio
out=Path(sys.argv[sys.argv.index('--')+1])
sc=bpy.context.scene
rig=bpy.data.objects['Captain_Rig']
body=bpy.data.objects['Captain_Body']
print('MESH_INVALID',body.data.validate(verbose=True))
print('ACTIONS',[(a.name,list(a.frame_range)) for a in bpy.data.actions])
def frame(clip,f,position=(0,4,.425),span=.97):
    rig.animation_data.action=bpy.data.actions[clip]
    rig.animation_data.action_slot=rig.animation_data.action.slots[0]
    sc.frame_set(f);studio.aim(position,(0,.28 if clip=='Throw' else 0,.425),span)
sc.render.resolution_x=1248;sc.render.resolution_y=1560
frame('Victory',54);sc.cycles.samples=26
studio.shoot(out/'Capitan.png')
sc.render.resolution_x=540;sc.render.resolution_y=650;sc.cycles.samples=8
for clip,f,x in [('Victory',10,1.8),('Victory',54,-1.7),('Idle',0,-2.1),('Move',5,2.4),('Block',7,-1),('Bash',10,2.7),('Attack',9,-2.7),('Throw',18,-3.6),('Defeat',40,2.6),('Hit',3,2)]:
    frame(clip,f,(x,3,1),1.52 if clip=='Throw' else 1.01)
    studio.shoot(out/(clip+str(f)+'.png'))
frame('Victory',54,(-1,-4,.78));studio.shoot(out/'Espalda.png')
frame('Idle',0,(1.8,2,4.2));studio.shoot(out/'Estrategica.png')
for f in [0,10,15,20,23,26,30,33,43,54]:
    frame('Victory',f,(-3,-2,1.7),1.04)
    studio.shoot(out/('Anclaje%02d.png'%f))
frame('Victory',54)
sc.render.resolution_x=1400;sc.render.resolution_y=920;sc.cycles.samples=24
studio.aim((0,4,.58),(0,0,.58),.48)
studio.shoot(out/'Detalle.png')
