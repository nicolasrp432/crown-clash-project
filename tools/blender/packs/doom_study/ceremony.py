"""CC-243. Choreography in Blender axes, 24 fps. One rigid weight per vertex."""
from math import sin,pi,cos,exp
import bpy
import cc_rig as cc
import regalia as r
from sculpt import P, S

def skeleton(scale):
    bones=[]
    def add(name,p,end,parent=None):
        bones.append(cc.BoneSpec(name,P(*p)*S*scale,P(*end)*S*scale,parent))
    add('Root',(0,902,0),(0,858,0))
    add('Hips',(0,602,0),(0,500,0),'Root')
    add('Spine',(0,500,0),(0,449,0),'Hips')
    add('Chest',(0,449,0),(0,322,0),'Spine')
    add('Head',(0,325,20),(0,160,20),'Chest')
    add('Pouch',(-91,509,57),(-91,586,57),'Hips')
    for s,k in [(-1,'R'),(1,'L')]:
        a,b,c=r.joints[k]
        add('UpperArm_'+k,a,b,'Chest')
        add('Forearm_'+k,b,c,'UpperArm_'+k)
        add('Hand_'+k,c,(c[0],c[1]+52*s,c[2]+10),'Forearm_'+k)
        for j,pts in enumerate(r.digits if k=='R' else r.leftdigits):
            add('Finger%d_'%j+k,pts[0],pts[1],'Hand_'+k)
        hip=(s*63,600,s*-7);knee=(s*77,709,-s*12+15);ankle=(s*88,824,-s*13)
        add('Thigh_'+k,hip,knee,'Hips')
        add('Shin_'+k,knee,ankle,'Thigh_'+k)
        add('Foot_'+k,ankle,(s*88,900,-s*13),'Shin_'+k)
    for i in range(12):
        add('Cape%02d'%i,(0,326+i*41,-85-i*9),(0,367+i*41,-94-i*9),'Chest' if not i else 'Cape%02d'%(i-1))
    add('Arc',(-203,183,269),(-203,138,269),'Root')
    return bones

def cape_weights(body,scale):
    base=body.vertex_groups['Cape00']
    lists=[[] for i in range(12)]
    for v in body.data.vertices:
        if v.groups[0].group==base.index:
            i=int((902-v.co.z/(scale*S)-326)/41)
            if i>0:lists[min(i,11)].append(v.index)
    for i,verts in enumerate(lists):
        if not verts:continue
        base.remove(verts)
        g=body.vertex_groups.new(name='Cape%02d'%i)
        g.add(verts,1,'REPLACE')
    assert all(len(v.groups)==1 for v in body.data.vertices)

def actions():
    def pose(turn=0,nod=0,lean=0,twist=0,right=0,reach=0,left=0,bend=0,close=0,spread=0):
        p=dict(Chest=(lean,0,twist),Head=(nod-lean*.55,0,turn-twist*.65),
              UpperArm_R=(right,0,spread),Forearm_R=(reach,0,0),Hand_R=(-.3*reach,0,0),
              UpperArm_L=(left,spread,0),Forearm_L=(bend,0,0),Hand_L=(.1*bend,0,0))
        p['Foot_L']=(0,0,32);p['Foot_R']=(0,0,-3)
        for j in range(5):
            p['Finger%d_R'%j]=(-close*(.91+j*.04),close*(.09-j*.04),0)
            p['Finger%d_L'%j]=(0.15*close,0,0)
        return p
    def make(name,keys,gust,loop=False,flight=0,arc=None,**marks):
        # Bend travels from shoulders to hem with a small phase lag.
        end=max(keys);partial={};off={}
        for i in range(end+1):
            t=i/end
            env=sin(pi*t)**2
            cloth={}
            for j in range(12):
                lag=j*.021
                wave=sin(2*pi*(t-lag))*env
                follow=sin(pi*max(0,min(1,(t-lag)*1.25)))**2
                cloth['Cape%02d'%j]=(-gust*(.48*follow+.4*wave)*(1 if j else 2),wave*.43,cos(j*.3)*wave*.31)
            cloth['Pouch']=(-gust*wave*2,wave*3,0)
            if i in keys:
                keys[i].update(cloth)
                off[i]={'Hips':(0,0,flight*env)}
            else:partial[i]=cloth
        if arc:
            for i,(angle,delta) in arc.items():
                keys[i]['Arc']=(0,angle,0);off[i]['Arc']=delta
        return cc.Clip(name,keys,off,loop,marks,partial=partial)
    def rest():return pose()
    idle=make('Idle',{0:rest(),16:pose(-5,-1,1,-1,1,-2,2,3,7),32:pose(2,2,2,1,-1,1,-1,0,4),
            48:pose(6,0,0,2,1,1,0,4,9),64:rest()},.67,True)
    move=make('Move',{0:rest(),6:pose(-3,-8,-6,-2,-10,0,8,7,23),
        14:pose(1,3,1,1,-12,-6,-8,3,7,7),23:pose(0,-2,-4,-1,-10,1,-9,4,6,6),
        31:pose(0,-5,-4,0,-6,0,8,5,16),38:rest()},2.6,flight=.069)
    gather=pose(-10,-5,2,-14,-24,18,8,17,48)
    command=pose(-4,-7,-9,17,16,-32,-14,2,-4,4)
    attack=make('Attack',{0:rest(),8:gather,14:command,17:pose(-3,-4,-6,14,13,-30,-10,0,8),29:rest()},2.1,impact=14)
    block=make('Block',{0:rest(),6:pose(-3,-8,-4,5,-12,6,29,53,18,-6),
        11:pose(-2,-6,2,8,-11,6,32,55,17,-7),19:pose(4,-3,1,3,-6,3,17,26,12),26:rest()},1.6,impact=8)
    hit=make('Hit',{0:rest(),4:pose(11,10,9,-10,-14,4,-18,11,45),
        10:pose(-8,-11,-6,5,-10,-4,12,8,24),21:rest()},1.15)
    check=make('Check',{0:rest(),7:pose(-21,-6,-4,-5,-6,7,18,25,25),
              18:pose(22,-4,-1,8,0,2,12,10,19),29:rest()},.9)
    bow=pose(0,-18,-12,0,-33,-17,4,4,62)
    defeat=make('Defeat',{0:rest(),6:pose(7,5,5,-6,-6,6,-3,5,13),20:bow,33:bow,43:bow},1.1)
    triumph=pose(0,8,1,0,2,8,23,19,-3,18)
    victory=make('Victory',{0:rest(),9:pose(0,-6,-3,-5,-11,9,10,6,23),20:triumph,
                  32:triumph,44:pose(3,3,1,0,-2,4,12,9,2,5),55:rest()},2,flight=.036)
    cast=make('Cast',{0:rest(),7:pose(-12,-2,0,-3,-3,-2,0,3,33),
          13:pose(-16,1,0,0,0,1,4,6,4),21:pose(-12,3,1,1,2,1,5,8,-3),
          27:command,32:command,38:pose(2,-7,-4,6,8,-18,0,5,7),49:rest()},2.2,
          arc={0:(0,(0,0,0)),7:(0,(0,0,0)),13:(42,(0,0,0)),21:(152,(0,.02,.018)),
               27:(275,(-.031,.235,-.106)),32:(382,(-.061,.406,-.186)),
               38:(430,(-.06,.412,-.19)),49:(430,(-.06,.412,-.19))},release=21,impact=32)
    return [idle,move,attack,cast,block,check,hit,defeat,victory]

def scales(rig,clips):
    ad=rig.animation_data
    for t in ad.nla_tracks:t.mute=True
    for clip in clips:
        ad.action=bpy.data.actions[clip.name]
        ad.action_slot=ad.action.slots[0]
        pb=rig.pose.bones['Arc']
        for f,v in ([(0,.0001),(6,.0001),(13,.7),(21,1),(27,.86),(32,1.3),(35,.0001),(49,.0001)]
                    if clip.name=='Cast' else [(0,.0001),(max(clip.keys),.0001)]):
            pb.scale=(v,v,v)
            pb.keyframe_insert('scale',frame=f)
    ad.action=None
    for t in ad.nla_tracks:t.mute=False
