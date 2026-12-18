"""CC-243. Fresh session: verify the source, render control poses and macro shots."""
import sys,bpy
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent.parent/'captain_study'))
import studio
sys.path.insert(1,str(Path(__file__).resolve().parents[2]))
from pawn import show
out=Path(sys.argv[sys.argv.index('--')+1])
scene=bpy.context.scene
rig=bpy.data.objects['Doom_Rig']
assert not bpy.data.objects['Doom_Body'].data.validate(verbose=True)
print('ACTIONS',[(a.name,list(a.frame_range)) for a in bpy.data.actions])
assert all(i.packed_file for i in bpy.data.images if i.type=='IMAGE' and i.users)
def take(name,anim,f,eye=(0,4,.47),target=(0,0,.46),span=1.05):
    show(rig,anim,f)
    studio.aim(eye,target,span)
    studio.shoot(out/(name+'.png'))
scene.render.resolution_x=1216;scene.render.resolution_y=1520;scene.cycles.samples=18
take('DoctorDoom','Idle',0)
scene.render.resolution_x=510;scene.render.resolution_y=640;scene.cycles.samples=8
for clip,f,x in [('Idle',10,1.9),('Move',15,-1.7),('Attack',14,2),('Block',7,-1.2),('Cast',18,-1.35),('Cast',32,-3.3),('Check',18,-2),('Defeat',40,2),('Hit',4,1.8),('Victory',25,-1)]:
    long=clip=='Cast' and f>20
    take(clip+str(f),clip,f,(x,3,1),(0,.31 if long else 0,.486),1.42 if long else 1.12)
take('Espalda','Idle',0,(-1,-4,.8))
take('Capa','Move',18,(2,-4,1.2),span=1.15)
take('Estrategica','Idle',0,(1.8,2,4.2))
scene.render.resolution_x=1420;scene.render.resolution_y=1100;scene.cycles.samples=17
take('Mascara','Idle',0,(.58,4,.75),(-.003,0,.757),.503)
take('Guante','Idle',0,(-.58,4,.62),(.111,.12,.621),.424)
# Soft grey infinity floor for a pose comparison to the submitted photograph.
sc=scene
bpy.ops.mesh.primitive_plane_add(size=200, location=(0,0,-.00015))
floor=bpy.data.materials.new('Cyclorama');floor.use_nodes=True
shader=floor.node_tree.nodes.get('Principled BSDF')
shader.inputs['Base Color'].default_value=(.43,.5,.61,1)
shader.inputs['Roughness'].default_value=.79
shader.inputs['Emission Color'].default_value=(.27,.35,.42,1)
shader.inputs['Emission Strength'].default_value=.27
bpy.context.object.data.materials.append(floor)
sc.render.resolution_x=1000;sc.render.resolution_y=1250;sc.cycles.samples=20
sc.render.film_transparent=False
take('Estudio','Idle',0,(0,4,.787),(0,0,.465),1.055)
