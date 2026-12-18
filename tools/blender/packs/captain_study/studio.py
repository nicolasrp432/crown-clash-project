"""Softbox rig for character review renders."""
import bpy
from mathutils import Vector
def setup(size=900):
    sc=bpy.context.scene
    sc.world=bpy.data.worlds.new('Porcelain');sc.world.use_nodes=True
    bg=sc.world.node_tree.nodes.get('Background');bg.inputs[0].default_value=(.64,.72,.92,1);bg.inputs[1].default_value=.34
    def soft(name,pos,w,h,e,c):
        a=bpy.data.lights.new(name,'AREA');a.shape='RECTANGLE';a.size=w;a.size_y=h;a.energy=e;a.color=c
        o=bpy.data.objects.new(name,a);sc.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector((0,0,.5))-o.location).to_track_quat('-Z','Y').to_euler()
    soft('Key',(-.55,1.05,1.46),.36,.36,20,(1,.91,.85))
    soft('Fill',(.8,.65,.7),.8,1,7,(.74,.84,1))
    soft('Rim',(.46,-.55,1.4),.5,.8,13,(.75,.85,1))
    soft('Edge',(-1,-.38,.8),.6,1,17,(.8,.89,1))
    soft('Bounce',(-.1,.78,.28),.75,.58,2,(1,.79,.69))
    c=bpy.data.cameras.new('Portrait');c.type='ORTHO'
    cam=bpy.data.objects.new('Portrait',c);sc.collection.objects.link(cam);sc.camera=cam
    sc.render.engine='CYCLES';sc.cycles.samples=10;sc.cycles.use_denoising=True
    sc.render.resolution_y=size;sc.render.resolution_x=int(.8*size);sc.render.resolution_percentage=100
    sc.render.film_transparent=True
    sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
    aim()
def aim(pos=(0,4,.46),at=(0,0,.425),span=.965):
    cam=bpy.context.scene.camera;cam.location=pos;cam.rotation_euler=(Vector(at)-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.ortho_scale=span
def shoot(dest):
    bpy.context.scene.render.filepath=str(dest)
    bpy.ops.render.render(write_still=True)
