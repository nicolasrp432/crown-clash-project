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
rig=bpy.data.objects['Scarlet_Rig']
body=bpy.data.objects['Scarlet_Body']
assert not body.data.validate(verbose=True)
assert all(i.packed_file for i in bpy.data.images if i.type=='IMAGE' and i.users)
assert all(len(v.groups)==1 for v in body.data.vertices)
sequence=[('Idle','Reposo'),('Block','Escudo'),('Attack','Descarga'),('Move','Vuelo'),
          ('Throw','Orbe'),('Cast','Magia del caos'),('Victory','Victoria'),('Hit','Impacto'),('Defeat','Derrota')]
assert {t.name for t in rig.animation_data.nla_tracks}=={n for n,_ in sequence}
print('Verified',len(body.data.loop_triangles),'triangles',len(rig.data.bones),'bones',flush=True)
sc.render.film_transparent=False
world=next(n for n in sc.world.node_tree.nodes if n.type=='BACKGROUND')
world.inputs[0].default_value=(.24,.17,.24,1)
world.inputs[1].default_value=.43
bpy.data.lights['Key'].size=.56
bpy.data.lights['Key'].specular_factor=.44
bpy.data.lights['Fill'].energy=9
bpy.data.lights['Rim'].energy=17
bpy.data.lights['Rim'].color=(1,.76,.62)
bpy.data.lights['Edge'].color=(.95,.7,.98)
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
ramp.color_ramp.elements[0].color=(.43,.265,.328,1)
ramp.color_ramp.elements[1].position=.72
ramp.color_ramp.elements[1].color=(.038,.023,.058,1)
link(tex.outputs['Window'],dist.inputs[0])
link(dist.outputs['Value'],ramp.inputs[0])
link(ramp.outputs[0],bg.inputs[0])
link(lightpath.outputs[0],mix.inputs[0])
link(world.outputs[0],mix.inputs[1])
link(bg.outputs[0],mix.inputs[2])
link(mix.outputs[0],next(n for n in nodes if n.type=='OUTPUT_WORLD').inputs[0])
for k in ['L','R']:
    data=bpy.data.lights.new('Chaos '+k,'POINT')
    data.color=(1,.04,.08)
    data.energy=.085
    data.shadow_soft_size=.046
    o=bpy.data.objects.new('Palm light '+k,data)
    sc.collection.objects.link(o)
    c=o.constraints.new('COPY_LOCATION')
    c.target=rig;c.subtarget='Hex_'+k
    sc.view_layers[0].update()

def take(label,anim,f,eye,target,span,w,h,samples):
    sc.render.resolution_x=w
    sc.render.resolution_y=h
    sc.cycles.samples=samples
    show(rig,anim,f)
    studio.aim(eye,target,span)
    studio.shoot(out/(label+'.png'))

take('Bruja-Escarlata','Idle',0,(0,4,.46),(0,0,.46),1.055,1040,1300,28)
take('Caos','Cast',31,(.1,4,.62),(0,0,.54),1.28,1150,1230,20)
take('Tres-cuartos','Idle',14,(1.82,4,.8),(0,0,.47),1.105,850,1020,18)
take('Dorso','Idle',0,(-1,-4,.79),(0,0,.47),1.1,670,820,12)
take('Detalle','Idle',0,(-.48,4,.76),(.001,0,.739),.52,880,880,22)
take('Perfil','Move',18,(3.8,1.4,.85),(0,-.076,.55),1.22,850,870,14)

ad=rig.animation_data
ad.action=None
for track in ad.nla_tracks:track.mute=True
timeline=ad.nla_tracks.new()
timeline.name='Scarlet • secuencia'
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
studio.aim((.72,4,.79),(0,0,.516),1.24)
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        sp=area.spaces.active
        sp.region_3d.view_perspective='CAMERA'
        sp.overlay.show_overlays=False
        sp.shading.color_type='MATERIAL'
        sp.shading.light='STUDIO'
        sp.shading.show_cavity=True
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Scarlet-Anima.blend'),compress=True)
