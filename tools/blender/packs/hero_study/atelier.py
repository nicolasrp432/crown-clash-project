"""CC-244 and CC-245. Isolated review builder. Portrait drawing coordinates + depth."""
import bpy,sys,os,json
from pathlib import Path
from math import cos,sin,pi,tau,sqrt,exp
from mathutils import Vector as V, Matrix, Euler
import numpy as np
sys.path.insert(1,str(Path(__file__).resolve().parent.parent/'captain_study'))
import cc_rig as cc
import studio,framing
from finish import texture
from sculpt import (group,loft,oval,box,panel,tube,grid,mesh,material,angles,rad,curve,
                    interpolate,sample,positive,P,S)
from pawn import show

def lamp(name,color,power):
    mat=material(name,color,0,.37)
    shader=mat.node_tree.nodes.get('Principled BSDF').inputs
    shader['Emission Color'].default_value=shader['Base Color'].default_value
    shader['Emission Strength'].default_value=power
    return mat

def ring(name,coords,r,ma,n=7):
    tube(name,coords[-1:]+coords+coords[:2],r,ma,1,n)
def mirror(path):
    return path+[(-x,y) for x,y in reversed(path) if x]

def axis(a,b):
    a=V(a);b=V(b);z=(b-a).normalized()
    x=V((1,0,0))
    if abs(x.dot(z))>.94:x=V((0,0,1))
    u=(x-z*x.dot(z)).normalized();v=u.cross(z)
    def at(t,theta,r,p=1):
        return a.lerp(b,t)+r*(positive(cos(theta),p)*u+positive(sin(theta),p)*v)
    return at

def sleeve(name,a,b,profile,ma,n=24,p=1):
    at=axis(a,b)
    grid(name,[[at(t,angle,r,p) for angle in angles(n)] for t,r in profile],ma,sharp=49)
def cuff(a,b,t,r,ma,w=.04,n=28):
    sleeve('Rim',a,b,[(t-w,r*.91),(t-w*.72,r),(t+w*.72,r),(t+w,r*.91)],ma,n)

def surface(body,scale,mats):
    data=body.data
    xyz=np.empty((len(data.vertices),3),'f')
    data.vertices.foreach_get('co',xyz.ravel())
    li=np.empty(len(data.loops),'i');data.loops.foreach_get('vertex_index',li)
    norm=np.empty((len(data.polygons),3),'f')
    data.polygons.foreach_get('normal',norm.ravel())
    a=np.argmax(abs(norm),axis=1).repeat(3)
    uv=np.column_stack([xyz[li,(a+i)%3] for i in [1,2]]).astype('f')*(11/scale)
    data.uv_layers.new(name='Surface').data.foreach_set('uv',uv.ravel())
    cloth=texture('Diagonal twill',False);hide=texture('Fine grain',True)
    for ma,amount,is_cloth in mats:
        nodes=ma.node_tree.nodes;link=ma.node_tree.links.new
        im=nodes.new('ShaderNodeTexImage');im.image=cloth if is_cloth else hide;im.location=(-820,-30)
        normal=nodes.new('ShaderNodeNormalMap');normal.location=(-480,-25)
        normal.inputs['Strength'].default_value=amount
        link(im.outputs[0],normal.inputs['Color'])
        link(normal.outputs[0],nodes.get('Principled BSDF').inputs['Normal'])

class Figure:
    def __init__(self,name,role,task,floor,scale,target,span,aspect):
        self.name=name;self.task=task;self.role=role;self.scale=scale;self.floor=floor
        self.target=target;self.span=span;self.aspect=aspect;self.joints=[]
        self.elastic={}
    def point(self,pt):
        return (P(*pt)+V((0,0,self.floor-902)))*S*self.scale
    def bone(self,name,start,end,parent=None):
        self.joints.append(cc.BoneSpec(name,self.point(start),self.point(end),parent))
    def animate_scale(self,rig,clips):
        ad=rig.animation_data
        for t in ad.nla_tracks:t.mute=True
        for clip in clips:
            ad.action=bpy.data.actions[clip.name];ad.action_slot=ad.action.slots[0]
            for bone,(static,actions) in self.elastic.items():
                pb=rig.pose.bones[bone]
                for f,v in actions.get(clip.name,[(0,static),(max(clip.keys),static)]):
                    pb.scale=(v,v,v) if isinstance(v,(float,int)) else v
                    pb.keyframe_insert('scale',frame=f)
        ad.action=None
        for t in ad.nla_tracks:t.mute=False
    def run(self,model,motion,weights=None):
        cc.reset_scene();bpy.context.preferences.filepaths.save_version=0
        out=Path(os.environ.get('CC_REVIEW_DIR',cc.ROOT/'qa-shots'/self.task)).resolve()
        out.mkdir(parents=True,exist_ok=True)
        mats=model(self)
        rig=cc.build_armature(self.name,self.joints)
        transform=Matrix.Scale(self.scale,4)@Matrix.Translation((0,0,(self.floor-902)*S))
        for p in cc.PARTS:p.obj.matrix_world=transform
        body=cc.bind_parts(self.name,rig)
        body.data.validate()
        if body.data.validate():raise RuntimeError('Invalid geometry')
        if weights:weights(body,self)
        surface(body,self.scale,mats)
        clips=motion(self)
        cc.author_clips(rig,clips)
        self.animate_scale(rig,clips)
        studio.setup(850)
        scene=bpy.context.scene
        scene.render.resolution_x=int(850*self.aspect)
        target=(0,0,self.target)
        if os.environ.get('CC_DRAFT'):
            for label,pos in [('pose',(0,4,self.target+.04)),('side',(2.7,3,1)),('back',(-2,-4,1))]:
                show(rig,'Idle',0);studio.aim(pos,target,self.span);studio.shoot(out/(label+'.png'))
            return dict(asset=self.name,triangles=len(body.data.polygons),glbBytes=0,bones=rig.data.bones,clips={})
        if cc.clearance(rig,body,clips,0):raise RuntimeError('Ground penetration')
        slug=self.name.lower()+'-'+getattr(self,'version','v1')
        blend=cc.ROOT/'assets'/'blender'/'review'/(slug+'.blend')
        dest=out/(slug+'.glb');manifest=out/(slug+'.manifest.json')
        result=cc.export(self.name,rig,body,clips,blend,dest,manifest)
        framing.set_poster(dest,'Idle',0)
        result['glbBytes']=dest.stat().st_size
        result['generator']='tools/blender/packs/hero_study/'+self.role+'.py'
        manifest.write_text(json.dumps(result,indent=2)+'\n')
        show(rig,'Idle',0)
        studio.aim((0,4,self.target+.04),target,self.span)
        scene.frame_start=0;scene.frame_end=max(clips[0].keys)
        bpy.ops.object.select_all(action='DESELECT')
        for area in bpy.context.screen.areas:
            if area.type=='VIEW_3D':
                v=area.spaces.active;v.region_3d.view_distance=1.5;v.region_3d.view_location=target
                v.region_3d.view_rotation=scene.camera.rotation_euler.to_quaternion()
                v.region_3d.view_perspective='ORTHO';v.overlay.show_overlays=False;v.shading.color_type='MATERIAL'
        bpy.ops.wm.save_as_mainfile(filepath=str(blend),compress=True)
        return result

def performance(name,poses,lifts=None,loop=False,**markers):
    return cc.Clip(name,poses,{k:{'Hips':v} for k,v in (lifts or {}).items()},loop,markers)
