"""CC-244/245. Reopen, inspect, then render the saved rig with Cycles."""
import sys,bpy
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent.parent/'captain_study'))
sys.path.insert(1,str(Path(__file__).resolve().parents[2]))
import studio
from pawn import show
out=Path(sys.argv[sys.argv.index('--')+1])
sc=bpy.context.scene
w='Wolverine_Rig' in bpy.data.objects
v2=w and bpy.data.filepath.endswith('wolverine-v2.blend')
name='Wolverine' if w else 'Thor'
rig=bpy.data.objects[name+'_Rig']
assert not bpy.data.objects[name+'_Body'].data.validate(verbose=True)
assert all(i.packed_file for i in bpy.data.images if i.type=='IMAGE' and i.users)
print('ACTIONS',[(a.name,list(a.frame_range)) for a in bpy.data.actions])
def take(label,anim,f,eye,target,span):
    show(rig,anim,f);studio.aim(eye,target,span);studio.shoot(out/(label+'.png'))
def size(x,y,samples):
    sc.render.resolution_x=x;sc.render.resolution_y=y;sc.cycles.samples=samples
h=.35 if w else .463
span=1.27 if v2 else 1.18 if w else 1.055
aspect=1.395 if w else .80
if v2:
    bpy.data.lights['Fill'].color=(1,.92,.78)
    bpy.data.lights['Key'].color=(1,.92,.84)
    bpy.data.lights['Rim'].color=(1,.94,.87)
    bpy.data.lights['Edge'].energy=12
    bpy.data.lights['Key'].energy=23
    bpy.data.lights['Key'].size=.68
size(int(1100*aspect),1100,17)
take(name,'Idle',0,(0,4,h+.05),(0,0,h),span)
size(int(565*aspect),565,7)
frames={'Idle':22,'Move':15,'Attack':10,'Cleave':15,'Hit':4,'Defeat':33,'Victory':21,'Block':7} if w else {
    'Idle':22,'Move':14,'Attack':14,'Cast':16,'Throw':17,'Hit':4,'Defeat':31,'Victory':22,'Block':7}
for j,(clip,f) in enumerate(frames.items()):
    x=(-1)**j*1.65
    fly=clip=='Throw'
    take(clip+str(f),clip,f,(-3.4 if fly else x,3,h+.46),(0,.3 if fly else 0,h+(.095 if w and clip=='Move' else .008)),1.62 if fly else span*(1.28 if w and clip=='Move' else 1.1))
take('Espalda','Idle',0,(-1,-4,.8),(0,0,h),span)
take('Estrategica','Idle',0,(2,2,4.2),(0,0,h),span*1.12)
size(1260,950,16)
take('Detalle','Idle',0,(-.63,4,.58),(-.082,0,.446),.635) if w else take('Detalle','Idle',0,(.72,4,.8),(0,0,.66),.57)
bpy.ops.mesh.primitive_plane_add(size=200, location=(0,0,-.00015))
floor=bpy.data.materials.new('Studio');floor.use_nodes=True
shader=floor.node_tree.nodes.get('Principled BSDF')
shader.inputs['Base Color'].default_value=(.51,.585,.69,1)
shader.inputs['Roughness'].default_value=.79
shader.inputs['Emission Color'].default_value=(.32,.37,.45,1)
shader.inputs['Emission Strength'].default_value=.28
bpy.context.object.data.materials.append(floor)
sc.render.film_transparent=False
size(int(1120*aspect),1120,19)
take('Estudio','Idle',0,((-.025 if v2 else .12),4,h+(.16 if v2 else .38)),(-.025 if v2 else 0,0,h),span)
