"""CC-249. Reopen the study, verify the rig and render contact frames in Blender."""
import sys
from pathlib import Path
import bpy
sys.path.insert(0,str(Path(__file__).parent.parent/'captain_study'))
sys.path.insert(1,str(Path(__file__).resolve().parents[2]))
import studio
from pawn import show

out=Path(sys.argv[sys.argv.index('--')+1])
sc=bpy.context.scene
rig=bpy.data.objects['Strange_Rig']
body=bpy.data.objects['Strange_Body']
assert not body.data.validate(verbose=True)
assert all(i.packed_file for i in bpy.data.images if i.type=='IMAGE' and i.users)
assert all(len(v.groups)==1 for v in body.data.vertices)
frames={'Idle':22,'Cast':26,'Block':8,'Attack':17,'Move':20,'Hit':5,'Defeat':33,'Victory':20}
assert set(frames)=={t.name for t in rig.animation_data.nla_tracks}
print('Verified',len(body.data.loop_triangles),'triangles',len(rig.data.bones),'bones',flush=True)
for lamp in ['Key','Rim','Fill']:
    light=bpy.data.lights[lamp]
    light.color=(1,.92,.79) if lamp!='Fill' else (1,.94,.87)
bpy.data.lights['Key'].size=.56
bpy.data.lights['Key'].energy=24
bpy.data.lights['Fill'].energy=9
bpy.data.lights['Edge'].energy=13
h=.447
def take(label,anim,f,eye,target,span,width,height,samples):
    sc.render.resolution_x=width
    sc.render.resolution_y=height
    sc.cycles.samples=samples
    show(rig,anim,f)
    studio.aim(eye,target,span)
    studio.shoot(out/(label+'.png'))
take('Strange','Idle',0,(0,4,.465),(.015,0,h),1.035,920,1200,19)
for name,f in frames.items():
    ext=name in ('Cast','Attack')
    eye=(-3.75,2,.8) if name=='Attack' else (.83,4,.73)
    target=(0,.34 if name=='Attack' else 0,.50 if name in ('Move','Cast') else h)
    take(name+str(f),name,f,eye,target,1.52 if ext else 1.17,800 if ext else 560,655,8)
take('Espalda','Idle',0,(-1,-4,.8),(0,0,h),1.06,618,790,10)
take('Estrategica','Idle',0,(2,2,4.2),(0,0,h),1.17,680,780,9)
take('Detalle','Idle',0,(.72,4,.8),(.067,0,.62),.662,1220,935,17)
bpy.ops.mesh.primitive_plane_add(size=200, location=(0,0,-.00015))
floor=bpy.data.materials.new('Studio')
floor.use_nodes=True
shader=floor.node_tree.nodes.get('Principled BSDF')
shader.inputs['Base Color'].default_value=(.78,.74,.72,1)
shader.inputs['Roughness'].default_value=.79
shader.inputs['Emission Color'].default_value=(.83,.85,.96,1)
shader.inputs['Emission Strength'].default_value=.72
bpy.context.object.data.materials.append(floor)
sc.render.film_transparent=False
take('Estudio','Idle',0,(.09,4,.62),(.014,0,h),1.035,990,1290,20)
