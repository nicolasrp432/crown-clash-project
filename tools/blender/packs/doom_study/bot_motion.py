"""CC-256 · Physical emitter axes in armature space, independent scales per effect."""
import bpy,math
from mathutils import Euler,Vector
from sculpt import P,S
import cc_rig as cc

def skeleton(scale):
    bones=[]
    def add(name,p,end,parent=None):
        bones.append(cc.BoneSpec(name,P(*p)*S*scale,P(*end)*S*scale,parent))
    add('Root',(0,902,0),(0,858,0))
    add('Hips',(0,602,0),(0,500,0),'Root')
    add('Spine',(0,500,0),(0,449,0),'Hips')
    add('Chest',(0,449,0),(0,322,0),'Spine')
    add('Head',(0,338,20),(0,160,20),'Chest')
    for s,k in [(-1,'R'),(1,'L')]:
        def joint(name,x,y,z,parent):
            add(name+'_'+k,(x*s,y,z),(x*s,y+32,z),parent)
        joint('Medal',157,382,69,'Chest')
        joint('UpperArm',154,392,0,'Chest')
        joint('Forearm',175,494,0,'UpperArm_'+k)
        joint('Hand',175,607,0,'Forearm_'+k)
        for i in range(4): joint('Finger%d'%i,175+(i-1.5)*16,614,23,'Hand_'+k)
        joint('Thumb',142,624,-9,'Hand_'+k)
        joint('Thigh',63,600,-s*7,'Hips')
        joint('Shin',77,709,15-s*12,'Thigh_'+k)
        joint('Foot',88,824,-13*s,'Shin_'+k)
        joint('Jet',91,571,-125,'Chest')
        joint('BootJet',88,899,-13*s,'Foot_'+k)
        joint('Bolt',226,668,0,'Forearm_'+k)
    return bones

def pose(turn=0,nod=0,lean=0,right=5,bend=22,left=-6,guard=23,wide=3,flight=0,roll=0):
    p=dict(Chest=(lean,roll,0),Head=(nod-lean*.7,0,turn),
           UpperArm_R=(right,wide,0),Forearm_R=(bend,0,0),
           UpperArm_L=(left,-wide,0),Forearm_L=(guard,0,0),
           Thigh_R=(22*flight,0,0),Shin_R=(-49*flight,0,0),Foot_R=(-9*flight,0,-8),
           Thigh_L=(-9*flight,0,0),Shin_L=(-18*flight,0,0),Foot_L=(-12*flight,0,13))
    for k in ('R','L'):
        for i in range(4):p['Finger%d_'%i+k]=(-.07*(bend if k=='R' else guard),0,0)
    return p

def animate(rig):
    tracks={}
    def take(name,keys,lift=None,shots=None,**marks):
        offsets={i:{'Hips':(0,0,(lift or {}).get(i,0))} for i in keys}
        tracks[name]={}
        if lift:
            for k in 'RL':
                tracks[name]['Jet_'+k]=[(i,min(1,h*8+.28) if h else .0001) for i,h in lift.items()]
                tracks[name]['BootJet_'+k]=[(i,min(1,h*6.2) if h else .0001) for i,h in lift.items()]
        for k,(release,impact) in (shots or {}).items():
            # The arm holds its angle through the burst. Translate the round along the barrel.
            key='Bolt_'+k
            tracks[name][key]=[(0,.0001),(release-7,.0001),(release-2,.56),(release,1),
                (impact-1,1),(impact,.81),(impact+2,.0001),(max(keys),.0001)]
            for i in keys:
                if release<=i<=impact+2:
                    offsets[i][key]=(0,0,-.021-.43*(i-release)/(impact-release))
        return cc.Clip(name,keys,offsets,name=='Idle',marks)
    rest=pose()
    idle=take('Idle',{0:rest,15:pose(-7,1,-1,4,19,-7,26),34:pose(-4,-2,1,7,23,-4,25),
                      48:pose(9,1,0,6,25,-5,22),64:rest})
    up=pose(-4,3,-12,-23,14,-30,18,8,1,3)
    move=take('Move',{0:rest,6:pose(0,-8,-9,-18,33,-16,27),
        11:pose(0,4,-6,-12,16,-14,10,9,.48),19:up,27:pose(5,2,-14,-30,16,-24,13,9,.9,-2),
        35:pose(0,-4,3,12,16,6,12,10,.37),39:pose(0,-9,-8,3,31,-4,24),46:rest},
        {0:0,6:0,11:.088,19:.159,27:.146,35:.057,39:0,46:0})
    aim=pose(-5,-4,-3,42,51,-19,42,0)
    fire=take('Attack',{0:rest,7:pose(-9,-7,-6,5,55,-12,33),14:aim,16:aim,20:aim,23:aim,25:aim,
               28:pose(4,4,5,31,66,-8,27),33:pose(0,-3,-4,18,42,-8,29),41:rest},
               shots={'R':(16,23)},release=16,impact=23)
    twin=pose(0,-4,-5,42,53,42,53,0)
    burst=take('Throw',{0:rest,8:pose(0,-5,-9,-7,52,-9,46,9),16:twin,18:twin,22:twin,26:twin,28:twin,
                    31:pose(0,7,7,28,68,28,68),39:pose(0,-4,-3,11,45,11,45),48:rest},
               shots={'L':(18,26),'R':(18,26)},release=18,impact=26)
    bash=take('Bash',{0:rest,8:pose(-9,-6,-5,-31,68,16,44,5),14:pose(0,-6,-12,81,18,-32,41,0),
                      17:pose(0,-4,-11,75,15,-26,40,0),24:pose(5,2,4,12,65,6,44),34:rest},impact=14)
    block=take('Block',{0:rest,8:pose(0,-8,-10,41,95,37,93,-10),12:pose(0,-5,-7,48,98,40,95,-10),
                        18:pose(-3,4,6,31,90,35,92,-7),26:pose(0,-4,-3,14,54,10,49),33:rest},impact=12)
    hit=take('Hit',{0:rest,5:pose(18,14,11,-21,23,-14,13,9,0,7),11:pose(-8,-9,-7,4,35,12,24),23:rest})
    off=pose(4,-22,-25,-7,8,1,8,1,0,5)
    defeat=take('Defeat',{0:rest,6:pose(-7,9,9,-18,21,-14,14,11),15:pose(4,-18,-17,-12,26,-6,18),
            20:pose(12,1,4,6,16,-1,15,7),27:off,33:pose(0,-15,-20,-6,11,1,7),39:off,42:off,45:off})
    # On overload the two shoulder covers shear off and tumble, then hit the floor.
    for sign,side in ((1,'R'),(-1,'L')):
        joint='Medal_'+side
        for f,dx,dy,dz in [(15,0,0,0),(20,.06,.12,.08),(27,.12,.21,-.055),(33,.152,.26,-.244),(39,.177,.30,-.514),(42,.19,.32,-.48),(45,.201,.34,-.517)]:
            # Convert the ballistic path to the moving chest's local frame.
            e=Euler([math.radians(v) for v in defeat.keys[f]['Chest']])
            center=Vector((.164*sign,.072,.07))
            delta=Vector((dx*sign,dy,dz))
            defeat.offsets[f][joint]=tuple(e.to_matrix().inverted()@(center+delta)-center)
            defeat.keys[f][joint]=((f-15)*9,(f-15)*6*sign,sign*(f-15)*3)
    salute=pose(-8,8,1,85,66,-8,14,10)
    victory=take('Victory',{0:rest,10:pose(0,-5,-4,30,67,-13,28,9),18:salute,31:salute,
                         42:pose(0,1,-4,15,55,2,18),54:rest})
    clips=[idle,move,fire,burst,bash,block,hit,defeat,victory]
    cc.author_clips(rig,clips)
    ad=rig.animation_data
    for t in ad.nla_tracks:t.mute=True
    for clip in clips:
        ad.action=bpy.data.actions[clip.name]
        ad.action_slot=ad.action.slots[0]
        for pb in rig.pose.bones:
            if not pb.name.startswith(('Bolt_','Jet_','BootJet_')):continue
            for i,a in tracks[clip.name].get(pb.name,[(0,.0001),(max(clip.keys),.0001)]):
                # A compressed rest mesh keeps the sole jets above the bind-pose floor.
                length=a/.03 if pb.name.startswith('BootJet_') and a>.001 else a
                pb.scale=(a,length,a)
                pb.keyframe_insert('scale',frame=i)
    ad.action=None
    for t in ad.nla_tracks:t.mute=False
    return clips
