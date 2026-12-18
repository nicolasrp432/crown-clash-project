"""CC-242 • Reopen the king for an independent turntable and action check."""
import bpy,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
import studio
out=Path(sys.argv[sys.argv.index('--')+1])
sc=bpy.context.scene
rig=bpy.data.objects['Iron_Rig']
assert not bpy.data.objects['Iron_Body'].data.validate(verbose=True)
print('ACTIONS',[(a.name,list(a.frame_range)) for a in bpy.data.actions])
def frame(clip,f,position=(0,4,.46),span=1.07,h=.46):
    rig.animation_data.action=bpy.data.actions[clip]
    rig.animation_data.action_slot=rig.animation_data.action.slots[0]
    sc.frame_set(f);studio.aim(position,(0,0,h),span)
sc.render.resolution_x=1248;sc.render.resolution_y=1560
frame('Idle',0);sc.cycles.samples=24
studio.shoot(out/'IronMan.png')
sc.render.resolution_x=600;sc.render.resolution_y=750;sc.cycles.samples=10
for clip,f,x in [('Idle',10,2),('Move',12,-2.8),('Check',16,-1.7),('Attack',12,-1),('Defeat',30,2.4),('Hit',4,2),('Victory',20,-1.4)]:
    frame(clip,f,(x,3,1),1.2,.505)
    studio.shoot(out/(clip+str(f)+'.png'))
frame('Idle',0,(-1,-4,.78));studio.shoot(out/'Espalda.png')
frame('Idle',0,(1.8,2,4.2));studio.shoot(out/'Estrategica.png')
