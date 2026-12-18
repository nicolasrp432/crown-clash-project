"""CC-251. Animated Cycles companion for the study. Run in background on the review blend."""
import bpy
import sys
from pathlib import Path
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).parent.parent/'captain_study'))
import studio

out=Path(sys.argv[sys.argv.index('--')+1])
sc=bpy.context.scene
hero='Sue' if 'Sue_Rig' in sc.objects else 'Prisma'
body=sc.objects[hero+'_Body']
rig=sc.objects[hero+'_Rig']
ad=rig.animation_data
ad.action=None
for track in ad.nla_tracks:
    track.mute=True
timeline=ad.nla_tracks.new()
timeline.name=hero+' • secuencia'
for start,name,label in [(1,'Idle','Reposo'),(62,'Block','Escudo'),(99,'Attack','Impulso'),
                         (129,'Cast','Cúpula'),(190,'Promote','Invisibilidad'),(263,'Victory','Victoria')]:
    strip=timeline.strips.new(name,start,bpy.data.actions[name])
    strip.extrapolation='NOTHING'
    sc.timeline_markers.new(label,frame=start)
sc.frame_start=1
sc.frame_end=315
sc.render.fps=24
sc.render.film_transparent=False
sc.cycles.transparent_max_bounces=48
sc.cycles.samples=16
sc.render.resolution_x=850
sc.render.resolution_y=920
studio.aim((.96,4,1.04),(0,0,.49),1.43)
world=next(n for n in sc.world.node_tree.nodes if n.type=='BACKGROUND')
world.inputs[0].default_value=(.105,.18,.295,1)
world.inputs[1].default_value=.48
bpy.data.lights['Fill'].energy=12

def node(tree,kind,x,y):
    n=tree.nodes.new('ShaderNode'+kind)
    n.location=(x,y)
    return n

def mathop(tree,kind,a,b,x,y):
    m=node(tree,'Math',x,y)
    m.operation=kind
    for i,v in enumerate((a,b)):
        if isinstance(v,(int,float)):m.inputs[i].default_value=v
        else:tree.links.new(v,m.inputs[i])
    return m.outputs[0]

def transparent(tree,original,factor,output,x):
    glass=node(tree,'BsdfTransparent',x,-400)
    mix=node(tree,'MixShader',x+230,80)
    tree.links.new(factor,mix.inputs[0])
    tree.links.new(original,mix.inputs[1])
    tree.links.new(glass.outputs[0],mix.inputs[2])
    output.location=(x+460,80)
    tree.links.new(mix.outputs[0],output.inputs['Surface'])

# Threshold crosses the deformed character in world space. Keep only a grazing reflection.
for mat in body.data.materials:
    tree=mat.node_tree
    output=next(n for n in tree.nodes if n.type=='OUTPUT_MATERIAL')
    shader=output.inputs['Surface'].links[0].from_socket
    pos=node(tree,'NewGeometry',-470,-480)
    xyz=node(tree,'SeparateXYZ',-240,-480)
    tree.links.new(pos.outputs['Position'],xyz.inputs[0])
    ramp=node(tree,'Value',-245,-710)
    ramp.label='Altura del velo'
    for f,v in [(193,-.16),(218,1.29),(233,1.29),(259,-.16)]:
        ramp.outputs[0].default_value=v
        ramp.outputs[0].keyframe_insert('default_value',frame=f)
    delta=mathop(tree,'SUBTRACT',ramp.outputs[0],xyz.outputs['Z'],10,-490)
    mask=mathop(tree,'MULTIPLY',delta,17,190,-490)
    mask.node.use_clamp=True
    # The first surface carries a cyan silhouette. Suppress the internal layers behind it.
    edge=node(tree,'LayerWeight',220,-780)
    rim=mathop(tree,'POWER',edge.outputs['Facing'],2.4,425,-755)
    ray=node(tree,'LightPath',210,-1050)
    front=mathop(tree,'LESS_THAN',ray.outputs['Transparent Depth'],.5,435,-1010)
    weight=mathop(tree,'MULTIPLY',rim,front,620,-750)
    strength=mathop(tree,'MULTIPLY',weight,.73,820,-750)
    glow=node(tree,'Emission',1020,-665)
    glow.inputs['Color'].default_value=(.09,.77,1.,1.)
    tree.links.new(strength,glow.inputs['Strength'])
    glass=node(tree,'BsdfTransparent',1010,-430)
    ghost=node(tree,'AddShader',1240,-390)
    tree.links.new(glass.outputs[0],ghost.inputs[0])
    tree.links.new(glow.outputs[0],ghost.inputs[1])
    mix=node(tree,'MixShader',1450,20)
    tree.links.new(mask,mix.inputs[0])
    tree.links.new(shader,mix.inputs[1])
    tree.links.new(ghost.outputs[0],mix.inputs[2])
    output.location=(1670,20)
    tree.links.new(mix.outputs[0],output.inputs['Surface'])

def material(name,color,metal=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    sh=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    sh.inputs['Base Color'].default_value=(*color,1)
    sh.inputs['Roughness'].default_value=.31
    sh.inputs['Metallic'].default_value=metal
    return m

def field(name,opacity):
    m=material(name,(.08,.64,1))
    tree=m.node_tree
    outnode=next(n for n in tree.nodes if n.type=='OUTPUT_MATERIAL')
    shine=node(tree,'Emission',240,150)
    shine.inputs['Color'].default_value=(.06,.77,1,1)
    shine.inputs['Strength'].default_value=2.5
    rim=node(tree,'LayerWeight',-620,-330)
    k=mathop(tree,'POWER',rim.outputs['Facing'],2.3,-420,-330)
    weight=mathop(tree,'MULTIPLY',k,.62,-220,-330)
    fade=mathop(tree,'SUBTRACT',1-opacity,weight,0,-330)
    transparent(tree,shine.outputs[0],fade,outnode,440)
    return m

bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.073))
bpy.context.object.data.materials.append(material('Horizon',(.04,.085,.14)))
for z,h,r,color,metal in [(-.053,.04,.315,(.045,.07,.155),.5),(-.032,.012,.311,(.92,.51,.15),.79),(-.014,.028,.304,(.92,.82,.71),.17)]:
    bpy.ops.mesh.primitive_cylinder_add(vertices=128,radius=r,depth=h,location=(0,0,z))
    ob=bpy.context.object
    ob.data.materials.append(material('Pedestal',color,metal))
    b=ob.modifiers.new('Bisel','BEVEL')
    b.width=.003
    b.segments=3

def barrier(name,scales,shape):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=80,ring_count=48)
    o=bpy.context.object
    o.name=name
    o.data.materials.append(field(name,.028))
    o.visible_shadow=False
    for poly in o.data.polygons:poly.use_smooth=True
    for f,v in scales:
        o.scale=Vector(shape)*max(.00001,v)
        o.keyframe_insert('scale',frame=f)
    return o

dome=barrier('Cúpula',[(1,0),(133,0),(149,1),(163,.97),(172,1),(188,0),(315,0)],(.574,)*3)
dome.location=(0,0,.525)
wall=barrier('Escudo',[(1,0),(63,0),(71,1),(86,1),(97,0),(104,0),(111,.52),(118,.57),(126,0),(315,0)],(.34,.078,.34))
for f in range(62,128):
    sc.frame_set(f)
    hand=rig.matrix_world @ rig.pose.bones['Hand_R'].head
    wall.location=hand+Vector((.025,.082+min(1,max(0,(f-111)/12))*.51,.055))
    wall.keyframe_insert('location',frame=f)

sc.frame_set(155)
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        v=area.spaces.active
        v.region_3d.view_perspective='CAMERA'
        v.overlay.show_overlays=False
        v.shading.type='MATERIAL'
bpy.ops.object.select_all(action='DESELECT')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/(hero+'-FX.blend')),compress=True)
for f in [155,206,222]:
    sc.frame_set(f)
    studio.shoot(out/('Cycles-'+str(f)+'.png'))
