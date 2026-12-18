"""Check the model from disk and stage a separate, directly playable NLA sequence."""
import sys
from pathlib import Path
import bpy
sys.path.insert(0,str(Path(__file__).parent.parent/'captain_study'))
sys.path.insert(1,str(Path(__file__).resolve().parents[2]))
import studio
from pawn import show

out=Path(sys.argv[sys.argv.index('--')+1])
sc=bpy.context.scene
rig=bpy.data.objects['Doombot_Rig']
body=bpy.data.objects['Doombot_Body']
assert not body.data.validate(verbose=True)
assert all(i.packed_file for i in bpy.data.images if i.type=='IMAGE' and i.users)
assert all(len(v.groups)==1 for v in body.data.vertices)
sequence=[('Idle','Reposo'),('Block','Guardia'),('Attack','Descarga'),('Move','Vuelo'),
          ('Throw','Salva doble'),('Bash','Golpe'),('Victory','Victoria'),('Hit','Impacto'),('Defeat','Derrota')]
assert {t.name for t in rig.animation_data.nla_tracks}=={n for n,_ in sequence}
print('Verified',len(body.data.loop_triangles),'triangles',len(rig.data.bones),'bones',flush=True)
sc.render.film_transparent=False
world=next(n for n in sc.world.node_tree.nodes if n.type=='BACKGROUND')
world.inputs[0].default_value=(.44,.55,.64,1)
world.inputs[1].default_value=.43
bpy.data.lights['Key'].size=.56
bpy.data.lights['Key'].specular_factor=.44
bpy.data.lights['Fill'].energy=9
bpy.data.lights['Rim'].energy=17
bpy.data.lights['Rim'].color=(.86,1,.95)
bpy.data.lights['Edge'].color=(.5,1,.86)
# Camera-only gradient, independent of the light contribution of the studio.
tree=sc.world.node_tree
nodes=tree.nodes
link=tree.links.new
def add(kind,*coords):
    n=nodes.new('ShaderNode'+kind)
    n.location=coords
    return n
lightpath=add('LightPath',100,340)
mix=add('MixShader',420,120)
bg=add('Background',130,-100)
bg.inputs[1].default_value=.9
tex=add('TexCoord',-950,-100)
dist=add('VectorMath',-720,-100)
dist.operation='DISTANCE'
dist.inputs[1].default_value=(.5,.57,0)
ramp=add('ValToRGB',-480,-100)
ramp.color_ramp.elements[0].color=(.18,.37,.325,1)
ramp.color_ramp.elements[1].position=.72
ramp.color_ramp.elements[1].color=(.012,.036,.049,1)
link(tex.outputs['Window'],dist.inputs[0])
link(dist.outputs['Value'],ramp.inputs[0])
link(ramp.outputs[0],bg.inputs[0])
link(lightpath.outputs[0],mix.inputs[0])
link(world.outputs[0],mix.inputs[1])
link(bg.outputs[0],mix.inputs[2])
link(mix.outputs[0],next(n for n in nodes if n.type=='OUTPUT_WORLD').inputs[0])
def take(label,anim,f,eye,target,span,w,h,samples):
    sc.render.resolution_x=w
    sc.render.resolution_y=h
    sc.cycles.samples=samples
    show(rig,anim,f)
    studio.aim(eye,target,span)
    studio.shoot(out/(label+'.png'))

take('Doombot','Idle',3,(.93,4,.83),(0,0,.441),1.045,1080,1350,28)
take('Salva','Throw',22,(3.25,2.7,.96),(.02,.16,.46),1.235,1280,1120,22)
take('Vuelo','Move',19,(-2.2,-4,.64),(0,-.02,.58),1.14,960,1100,18)
take('Frente','Idle',0,(0,4,.48),(0,0,.445),1.05,820,980,16)
take('Detalle','Idle',0,(-.54,4,.78),(0,0,.704),.475,920,920,22)
take('Estrategica','Idle',14,(.8,2.4,3.8),(0,0,.44),.92,630,730,12)
take('Perfil','Attack',19,(4,1,.76),(0,.17,.46),1.21,1000,860,14)
for name,frame in [('Block',12),('Hit',6),('Bash',14),('Defeat',40),('Victory',20)]:
    take(name,name,frame,(.68,4,.78),(0,0,.45),1.11,540,650,8)

ad=rig.animation_data
ad.action=None
for track in ad.nla_tracks:track.mute=True
timeline=ad.nla_tracks.new()
timeline.name='Doombot • secuencia'
start=1
for name,label in sequence:
    strip=timeline.strips.new(name,start,bpy.data.actions[name])
    strip.extrapolation='NOTHING'
    sc.timeline_markers.new(label,frame=start)
    start=int(strip.frame_end)+1
sc.frame_start=1
sc.frame_end=start-1
sc.frame_set(1)
sc.render.fps=24
sc.render.resolution_x=960;sc.render.resolution_y=1080
studio.aim((1.05,4,.86),(0,0,.49),1.34)
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        sp=area.spaces.active
        sp.region_3d.view_perspective='CAMERA'
        sp.overlay.show_overlays=False
        sp.shading.color_type='MATERIAL'
        sp.shading.light='STUDIO'
        sp.shading.show_cavity=True
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Doombot-Anima.blend'),compress=True)
