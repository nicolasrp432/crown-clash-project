"""Reopen the independent Blender study, verify its bind and photograph the actual mesh."""
import sys
from pathlib import Path
import bpy
sys.path.insert(0,str(Path(__file__).parent.parent/'captain_study'))
sys.path.insert(1,str(Path(__file__).resolve().parents[2]))
import studio
from pawn import show

out=Path(sys.argv[sys.argv.index('--')+1])
sc=bpy.context.scene
hero='Sue' if 'Sue_Rig' in sc.objects else 'Prisma'
rig=bpy.data.objects[hero+'_Rig']
body=bpy.data.objects[hero+'_Body']
assert not body.data.validate(verbose=True)
assert all(i.packed_file for i in bpy.data.images if i.type=='IMAGE' and i.users)
assert all(len(v.groups)==1 for v in body.data.vertices)
assert {t.name for t in rig.animation_data.nla_tracks}==set('Idle Move Attack Cast Promote Block Hit Defeat Victory'.split())
print('Verified',len(body.data.loop_triangles),'triangles',len(rig.data.bones),'bones',flush=True)
sc.render.film_transparent=False
world=next(n for n in sc.world.node_tree.nodes if n.type=='BACKGROUND')
world.inputs[0].default_value=(.24,.32,.49,1)
world.inputs[1].default_value=.5
bpy.data.lights['Key'].size=.68
bpy.data.lights['Fill'].energy=11
bpy.data.lights['Rim'].energy=16
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.0005))
mat=bpy.data.materials.new('Slate')
mat.use_nodes=True
bs=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
bs.inputs['Base Color'].default_value=(.12,.19,.3,1)
bs.inputs['Roughness'].default_value=.57
bpy.context.object.data.materials.append(mat)
def take(label,anim,f,eye,target,span,w,h,samples):
    sc.render.resolution_x=w
    sc.render.resolution_y=h
    sc.cycles.samples=samples
    show(rig,anim,f)
    studio.aim(eye,target,span)
    studio.shoot(out/(label+'.png'))
if hero=='Sue':
    take('Sue','Idle',0,(0,4,.51),(.015,0,.45),1.045,1040,1260,24)
    take('Tres-cuartos','Idle',20,(-1.6,4,.91),(.01,0,.45),1.11,850,1020,18)
else:
    take('Prisma','Idle',0,(.58,4,.9),(0,0,.47),1.11,960,1160,24)
take('Dorso','Idle',0,(-1,-4,.89),(0,0,.47),1.11,650,800,12)
take('Detalle','Block',9,(-.95,4,1.05),(.025,0,.66),.68,860,860,16)
take('Perfil','Cast',20,(3.8,1.4,.85),(0,0,.5),1.15,650,800,12)
