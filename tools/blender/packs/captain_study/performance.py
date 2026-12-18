"""CC-241. Analytic two-link solves in drawing coordinates. All translations stay local.
The wrist target, elbow pole and shield normal define the guard. Root never moves.
"""
from math import pi, radians, sqrt
from mathutils import Quaternion as Q, Vector as V, Euler
from sculpt import P, S, xyz
import cc_rig as cc

def skeleton():
    nodes=[]
    def add(name,a,b,parent=None):nodes.append(cc.BoneSpec(name,P(*a)*S,P(*b)*S,parent))
    add('Root',(0,902,0),(0,867,0))
    add('Hips',(0,603,0),(0,552,0),'Root')
    add('Spine',(0,552,0),(0,495,0),'Hips')
    add('Chest',(0,495,0),(0,394,0),'Spine')
    add('Head',(0,384,0),(0,132,0),'Chest')
    for s,side in [(1,'L'),(-1,'R')]:
        def joint(name,x,v,u,parent,d=0):
            add(name+'_'+side,(s*x,v,d),(s*x,u,d),parent)
        joint('UpperArm',98,427,529,'Chest')
        joint('Forearm',98,529,615,'UpperArm_'+side)
        joint('Hand',98,615,669,'Forearm_'+side)
        joint('Thumb',98,669,702,'Hand_'+side,8)
        for j in range(4):
            x,v,d=(115,624+12.6*j,7) if s==1 else (-117+12.7*j,641,10)
            add('Digit%d_'%j+side,(x,v,d),(x,v+12,d),'Hand_'+side)
        joint('Thigh',47,603,738,'Hips')
        joint('Shin',47,738,850,'Thigh_'+side)
        joint('Foot',47,850,895,'Shin_'+side)
    add('Shield_L',(0,472,-105),(0,422,-105),'Root')
    return nodes

def rotate(a=0,b=0,c=0):return Euler(tuple(radians(x) for x in (a,b,c))).to_quaternion()
down=V((0,0,-1))
def solve(a,goal,pole,l1,l2):
    d=goal-a;n=d.normalized()
    t=min(l1+l2-.001,max(abs(l1-l2)+.01,d.length))
    along=(t*t+l1*l1-l2*l2)/(2*t)
    b=a+n*along+(pole-n*pole.dot(n)).normalized()*sqrt(max(0,l1*l1-along*along))
    c=a+n*t
    return down.rotation_difference(b-a),down.rotation_difference(c-b),c

# Motion controls in pixels and degrees, left and right refer to the performer's body.
DEFAULT=dict(hip=(0,10,0),chest=(0,0,0),head=(0,0,0),
    left=(106,479,142),right=(-112,503,123),lrot=(118,0,-18),rrot=(112,0,12),
    shield=(162,497,137,47,0,0),lf=(99,850,15),rf=(-99,850,-15),thumb=(119,115),
    poleL=(.84,1,-.38),poleR=(-.84,1,-.38),free=(0,),openhand=(0,0))
def key(**kwargs):return dict(DEFAULT,**kwargs)
def between(a,b,u):
    return {k:tuple(v+(w-v)*u for v,w in zip(a[k],b[k])) for k in a}
def pose(k):
    rot={};off={}
    hip=xyz(k['hip']);ch=rotate(*k['chest']);hd=rotate(*k['head'])
    off['Hips']=hip*S
    rot['Chest']=ch;rot['Head']=ch.inverted()@hd
    center=P(0,495,0)
    for s,side in [(1,'L'),(-1,'R')]:
        ankle=P(*k['lf' if s==1 else 'rf'])
        a,b,c=solve(P(47*s,603,0)+hip,ankle,xyz((s*.19,0,1)),135,112)
        rot['Thigh_'+side]=a
        rot['Shin_'+side]=a.inverted()@b
        rot['Foot_'+side]=b.inverted()@rotate(0,0,s*16)
        # Exact sole contact even on a fully extended leg.
        off['Foot_'+side]=(b.inverted()@(ankle-c))*S
        joint=center+hip+ch@(P(98*s,427,0)-center)
        wrist=P(*k['left' if s==1 else 'right'])+hip
        upper,fore,hand=solve(joint,wrist,xyz(k['pole'+side]),102,86)
        rot['UpperArm_'+side]=ch.inverted()@upper
        rot['Forearm_'+side]=upper.inverted()@fore
        handrot=rotate(*k['lrot' if s==1 else 'rrot'])
        rot['Hand_'+side]=fore.inverted()@handrot
        for j in range(4):
            a=k['openhand'][0 if s==1 else 1]*(1-.086*j)
            rot['Digit%d_'%j+side]=rotate(0,0,-a) if s==1 else rotate(a,0,0)
        if s==1: grip=hand+handrot@(down*29)
        rot["Thumb_"+side]=rotate(k["thumb"][0] if s==1 else k["thumb"][1]-84,0,0)
    x,v,d,turn,tilt,roll=k['shield']
    axis=rotate(tilt,0,turn)
    bound=grip+axis@V((-32,42,0))
    disk=bound.lerp(P(x,v,d)+hip,k['free'][0])
    off['Shield_L']=(disk-P(0,472,-105))*S
    rot['Shield_L']=axis@rotate(0,roll,0)@rotate(0,0,180)
    return rot,off

def clip(name,keys,loop=False,**markers):
    # Sample actual solved poses. Keep the same Euler branch between neighbouring keys.
    rotations={};locations={};last={}
    times=sorted(keys)
    for start,end in zip(times,times[1:]):
        for i in range(start,end+1):
            t=(i-start)/(end-start);t=t*t*(3-2*t)
            q,d=pose(between(keys[start],keys[end],t))
            rotations[i]={};locations[i]=d
            for b,quat in q.items():
                angles=quat.to_euler('XYZ',last[b]) if b in last else quat.to_euler('XYZ')
                last[b]=angles;rotations[i][b]=tuple(x*180/pi for x in angles)
    return cc.Clip(name,rotations,locations,loop,markers)

def actions():
    guard=key()
    portrait=key(left=(148,435,117),right=(-119,535,92),lrot=(2,178,0),rrot=(8,46,0),
        poleL=(.65,1,-.25),poleR=(-1,.45,-.3),thumb=(0,111),shield=(0,486,-116,180,0,0),free=(1,),
        hip=(0,8,0),lf=(98,850,0),rf=(-98,850,0))
    # Guard holds, shoulders rise and the chin follows the gaze.
    idle=clip('Idle',{0:guard,16:key(head=(0,0,-4),chest=(1,0,-2),hip=(-3,9,0)),
        31:key(hip=(0,7,0),head=(1,1,1),chest=(2,0,1),left=(105,472,146),right=(-109,497,123),shield=(0,0,0,48,1,1)),
        48:key(head=(0,0,3),hip=(3,9,0),chest=(0,0,2)),60:guard},True)
    # Footfalls alternate. The actor layer supplies travel across the board later.
    walk={}
    for i,phase in enumerate([0,1,2,3,0]):
        stride=[65,0,-65,0][phase]
        walk[i*5]=key(hip=([0,6,0,-6][phase],22 if stride else 14,0),chest=(-6,0,-stride*.13),head=(-2,0,stride*.045),
            left=(123,501,121-stride*.49),right=(-121,523,78+stride*.99),rrot=(61+stride*.6,5,0),lrot=(95,0,-18),
            lf=(89,850-(48 if phase==3 else 0),stride),rf=(-89,850-(48 if phase==1 else 0),-stride),
            shield=(0,0,0,55,0,-stride*.08))
    move=clip('Move',walk,True)
    gather=key(hip=(-8,29,-17),head=(-6,0,4),chest=(-4,3,-18),right=(-129,531,53),rrot=(87,12,16),
               left=(79,467,157),shield=(0,0,0,24,2,-14))
    punch=key(hip=(6,22,44),head=(-5,0,-4),chest=(-16,0,26),right=(-34,426,243),rrot=(91,0,23),
              left=(164,503,92),shield=(0,0,0,65,0,16))
    attack=clip('Attack',{0:guard,5:gather,9:punch,11:dict(punch,hip=(6,24,38)),16:key(hip=(4,16,11),chest=(-6,0,9),right=(-91,466,161)),23:guard},impact=9)
    brace=key(hip=(0,30,-5),chest=(-9,1,-17),head=(-5,0,9),left=(9,435,178),right=(-96,514,108),
              lrot=(104,0,5),shield=(0,0,0,-2,8,7))
    recoil=key(hip=(-7,45,-29),chest=(2,0,-13),head=(1,-2,11),left=(12,459,139),right=(-109,505,99),shield=(0,0,0,7,8,-2))
    block=clip('Block',{0:guard,5:brace,7:brace,9:recoil,13:brace,20:guard},impact=7)
    push=key(hip=(-8,33,38),chest=(-17,0,-32),head=(-2,-3,6),left=(14,457,254),lrot=(89,0,3),
             right=(-151,507,21),rrot=(40,9,7),shield=(0,0,0,2,-7,-13))
    bash=clip('Bash',{0:guard,6:recoil,10:push,12:dict(push,hip=(-5,36,32)),18:brace,26:guard},impact=10)
    hurt=key(hip=(-13,36,-26),head=(15,-10,-15),chest=(17,-8,-14),left=(181,484,88),right=(-184,492,41),
             lrot=(69,0,-27),rrot=(33,-14,23),shield=(0,0,0,59,15,20))
    stagger=key(hip=(-5,44,-16),head=(-17,-5,9),chest=(-14,3,-7),left=(121,562,104),right=(-73,510,118),lrot=(52,0,-15),shield=(0,0,0,56,-17,14))
    hit=clip('Hit',{0:guard,3:hurt,6:dict(hurt,head=(10,-6,-12)),11:stagger,18:guard})
    kneel=key(hip=(5,119,-39),head=(-24,5,12),chest=(-21,6,-14),left=(147,575,133),right=(-124,592,95),
              lf=(89,850,57),rf=(-80,850,-129),lrot=(30,0,-8),rrot=(24,0,4),shield=(0,0,0,62,-8,18))
    defeat=clip('Defeat',{0:guard,4:hurt,11:stagger,18:dict(kneel,hip=(6,121,-31)),23:dict(kneel,hip=(4,102,-36),head=(-13,5,9)),35:kneel,42:kneel})
    # Flight is animated by the accessory bone. The disc makes two turns in its own plane.
    wind=key(hip=(18,34,-8),chest=(-9,-3,26),head=(-4,0,-3),left=(245,440,20),lrot=(68,-12,-45),
             shield=(0,0,0,55,31,-35),right=(-78,485,155))
    release=key(hip=(-5,29,25),chest=(-12,2,-27),head=(-6,0,2),left=(62,431,243),lrot=(91,0,11),
                right=(-156,533,43),shield=(0,0,0,10,27,0))
    reach=key(hip=(-12,31,20),chest=(-13,3,-30),head=(-8,0,6),left=(-13,451,193),lrot=(85,0,23),
              right=(-175,547,9),rrot=(40,0,0))
    flight={0:guard,6:wind,10:release}
    for i in range(1,17):
        u=i/16; t=1-abs(2*u-1)
        k=between(release,reach,t)
        k.update(shield=(103-180*u*(1-u)*3,423-56*4*u*(1-u),308+410*t,10-40*t,27+36*t,720*u),free=(1,))
        release_fraction=min(1,i/3,(16-i)/3)
        k.update(openhand=(57*release_fraction,0),thumb=(119-63*release_fraction,115))
        flight[10+i]=k
    flight.update({26:dict(release,shield=(0,0,0,10,27,720)),30:dict(recoil,shield=(0,0,0,25,11,721)),39:dict(guard,shield=(0,0,0,47,0,720))})
    throw=clip('Throw',flight,release=10,impact=18,grab=26)
    # Sweep around the outside of the shoulder. Release before the harness
    # takes the shield so the wrist can return without passing through it.
    def sweep(x,v,d,pitch,yaw,turn,head,spin,roll,**kw):
        return dict(guard,left=(x,v,d),lrot=(pitch,0,yaw),shield=(124,487,-222,turn,0,roll),
            head=(0,0,head),chest=(0,0,spin),poleL=(1,1,-.15),**kw)
    keys={0:guard,5:sweep(85,459,151,108,-10,34,8,-4,-12),
          10:sweep(178,490,128,98,-42,70,17,7,-24),
          15:sweep(237,501,13,87,-85,105,23,14,-36),
          20:sweep(205,500,-91,80,-128,141,16,19,-28),
          23:sweep(150,489,-141,83,-156,162,9,16,-14),
          26:dict(sweep(162,514,-111,69,-150,176,3,11,-7,openhand=(49,0),thumb=(54,115)),
                  shield=(73,482,-211,176,0,-7),free=(1,)),
          30:dict(sweep(193,545,-42,34,-102,181,-3,5,1,openhand=(33,0),thumb=(77,115)),
                  shield=(11,484,-146,181,0,1),free=(1,)),
          33:dict(portrait,left=(181,567,8),lrot=(16,18,-57),right=(-128,516,114),rrot=(85,17,10),
                  head=(-4,0,-4),thumb=(108,114),openhand=(12,0)),
          38:dict(portrait,left=(161,555,91),lrot=(27,38,-30),thumb=(107,113),head=(-6,1,-6)),
          43:dict(portrait,left=(168,492,133),lrot=(19,107,-12),thumb=(63,113),head=(-2,4,-3)),
          49:dict(portrait,left=(147,423,119),head=(4,3,-4),hip=(0,7,0)),
          54:portrait,60:portrait,65:dict(portrait,head=(-6,0,0)),71:portrait,78:portrait}
    # Cubic Hermite curves with monotonic tangents through intermediate poses.
    frames={};ts=sorted(keys)
    for j,(a,b) in enumerate(zip(ts,ts[1:])):
        p=ts[max(0,j-1)];n=ts[min(len(ts)-1,j+2)]
        def slope(x,y):return 2*x*y/(x+y) if x*y>0 else 0
        def hermite(w,x,y,z):
            v=(y-x)/(b-a)
            m=slope((x-w)/max(1,a-p),v)
            l=slope(v,(z-y)/max(1,n-b))
            return x+(y-x)*u*u*(3-2*u)+(b-a)*u*(1-u)*((1-u)*m-u*l)
        for f in range(a,b+1):
            u=(f-a)/(b-a)
            frames[f]={k:tuple(hermite(*v) for v in zip(*(keys[t][k] for t in (p,a,b,n)))) for k in guard}
    victory=clip('Victory',frames,release=23,dock=33,salute=54)
    return [idle,move,attack,block,bash,throw,hit,defeat,victory]
