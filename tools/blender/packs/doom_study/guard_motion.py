"""CC-258 · Rigid skeletal animation. Euler degrees in Blender axes, 24 frames/s."""
from math import sin, pi, atan2, acos, degrees, hypot
import bpy
import cc_rig as cc

def animate(role,rig,body):
    feet=[body.vertex_groups['Foot_'+side].index for side in 'RL']
    soles=[[v.co.copy() for v in body.data.vertices if v.groups[0].group==i and v.co.z<.004] for i in feet]
    lance=role=='lancer'
    mage=role=='oracle'
    tower=role=='bastion'
    stance=(3,59,76,13,38,10) if lance else (2,51,89,-8,44,32) if mage else (0,20,20,-7,33,26)
    def pose(arms=stance,lean=0,yaw=0,nod=0,turn=0,wide=4,roll=0):
        right,bend,wrist,left,guard,palm=arms
        p=dict(Chest=(lean,roll,yaw), Head=(nod-lean*.72,0,turn-yaw*.8),
               UpperArm_R=(right,wide,0), Forearm_R=(bend,0,0), Hand_R=(wrist-right-bend-lean,0,0),
               UpperArm_L=(left,-wide,0), Forearm_L=(guard,0,0), Hand_L=(palm-left-guard-lean,0,0))
        return p
    def planted(key,drop,stepR=0,stepL=0):
        # Sagittal two-link IK. Heel/toe rotation remains level in either stance.
        for s,k,step in [(-1,'R',stepR),(1,'L',stepL)]:
            p=15-s*5
            q=-15-s
            a=hypot(109,p);b=hypot(115,q)
            depth=p+q+step
            down=224-drop
            c=hypot(depth,down)
            angle=atan2(depth,down)
            thigh=angle+acos(min(1,(a*a+c*c-b*b)/(2*a*c)))
            shin=angle-acos(min(1,(b*b+c*c-a*a)/(2*b*c)))
            h=degrees(thigh-atan2(p,109))
            j=degrees(shin-atan2(q,115))
            key['Thigh_'+k]=(h,0,0)
            key['Shin_'+k]=(j-h,0,0)
            key['Foot_'+k]=(-j,0,9*s)
    clips=[]
    pulses={}
    def take(name,poses,drops=None,lifts=None,signal=None,**markers):
        end=max(poses)
        poses={i:dict(p) for i,p in poses.items()}
        offsets={}
        for i,p in poses.items():
            drop=(drops or {}).get(i,0)
            lift=(lifts or {}).get(i,0)
            offsets[i]={'Hips':(0,0,lift-drop*.001044)}
            planted(p,drop)
            if name=='Move' and lift>.02:
                if tower:
                    side='R' if i<18 else 'L'
                    p['Thigh_'+side]=(32,0,0);p['Shin_'+side]=(-49,0,0);p['Foot_'+side]=(15,0,0)
                else:
                    p['Thigh_R']=(32 if lance else 12,0,0)
                    p['Shin_R']=(-56 if lance else -35,0,0)
                    p['Foot_R']=(-7,0,-13)
                    p['Thigh_L']=(-18,0,0);p['Shin_L']=(-19,0,0);p['Foot_L']=(-12,0,9)
        partial={}
        for i in range(end+1):
            t=i/end
            env=sin(pi*t)**2
            wave=env*sin(2*pi*t)
            strength=1 if name=='Idle' else 3.8 if name in ('Attack','Move','Cast','Cleave') else 2
            extra={}
            if mage:
                for j in range(12):
                    lag=j*.028
                    bend=sin(pi*max(0,min(1,(t-lag)*1.32)))**2
                    drift=env*sin(2*pi*(t-lag))
                    extra['Cape%02d'%j]=(-strength*(.67*bend+.36*drift),drift*.29,wave*.19)
                extra['Orb']=(36*wave,155*env,42*wave)
            if lance:extra['Mane']=(-strength*(4*env+3*wave),8*wave,5*wave)
            if extra:
                if i in poses:poses[i].update(extra)
                else:partial[i]=extra
        pulses[name]={0:1,**(signal or {}),end:0.02 if name=='Defeat' else 1}
        clips.append(cc.Clip(name,poses,offsets,name in ('Idle','Move'),markers,partial=partial))

    rest=pose()
    take('Idle',{0:rest,16:pose(lean=1,yaw=-3,turn=-9),33:pose(lean=-2,nod=-3,turn=-4),
                 51:pose(lean=1,yaw=3,turn=9),66:rest},signal={16:1.04,33:.97,51:1.04})
    if lance:
        take('Move',{0:rest,6:pose((-26,65,57,24,42,12),-11,-9,-5),
             13:pose((9,44,31,37,44,2),-9,3,6),21:pose((41,26,12,23,37,9),-8,8,2),
             27:pose((15,42,33,7,48,7),-15,4,-3),32:rest},
             {6:21,27:19},{13:.071,21:.063},signal={8:.9,18:1.21})
        thrust=pose((70,28,2,-23,38,12),-10,15,-5,2,2)
        take('Attack',{0:rest,7:pose((-36,84,32,34,41,12),-4,-23,-7),
             12:thrust,15:thrust,22:pose((22,44,33,3,42,12),-4,9),32:rest},
             {7:27,12:38,15:36,22:12},signal={7:.8,12:1.32,17:1},impact=12)
        take('Cleave',{0:rest,8:pose((42,78,93,-27,46,16),3,-29,6,0,18),
             13:pose((53,47,38,6,48,13),-6,-10,1,1,9),
             16:pose((79,16,-7,11,54,10),-10,21,-4,3,0),
             20:pose((61,29,-17,2,57,9),-9,30,-5,6,2),32:pose(lean=-3),40:rest},
             {8:9,13:12,16:43,20:48},signal={8:1.1,16:1.46,22:.9},impact=16)
    elif mage:
        take('Move',{0:rest,6:pose(lean=-7,nod=-6),13:pose((-13,53,70,-17,45,42),-4,2,5,0,19),
             26:pose((-18,65,69,-23,30,31),-7,1,2,3,23),35:pose(nod=-6),44:rest},
             {6:12,35:11},{13:.114,26:.12},signal={13:1.17,26:1.09})
        shoot=pose((46,40,41,34,59,68),-4,10,-4,1,7)
        take('Attack',{0:rest,7:pose((8,67,103,-12,27,18),4,-8,5,3,10),
             12:shoot,19:shoot,26:pose(nod=-3),34:rest},signal={9:1.17,12:1.32,17:.56,24:.95},release=12,impact=19)
        conjure=pose((14,76,86,39,66,100),2,-7,8,0,14)
        send=pose((49,44,54,52,48,85),-6,9,-3,1,9)
        take('Cast',{0:rest,8:pose(lean=-9,nod=-8),14:conjure,18:send,28:send,36:pose(nod=-6),44:rest},
             {8:7,36:8},{14:.042,18:.059,28:.054},signal={14:1.35,18:1.25,24:.61,33:1},release=18,impact=28)
    else:
        take('Move',{0:rest,4:pose(lean=-6),9:pose((-21,28,12,27,34,71),-4,-6,-2),
             16:pose(lean=-8),19:pose(),26:pose((26,34,70,-21,28,12),-5,6,-3),32:pose(lean=-8),38:rest},
             {4:14,16:17,32:17},{9:.025,26:.025})
        take('Attack',{0:rest,8:pose((-37,83,56,28,54,78),4,-19,-6),
             14:pose((88,19,91,-32,37,12),-13,24,-8,5,5),
             18:pose((76,24,87,-30,42,23),-13,19,-6),27:pose(nod=-4),35:rest},
             {8:26,14:35,18:38,27:9},signal={8:.74,14:1.25,20:1},impact=14)
        high=pose((69,64,127,69,64,127),5,0,4,0,18)
        slam=pose((32,8,3,32,8,3),-25,0,-7,0,3)
        take('Bash',{0:rest,5:pose(lean=-4),12:high,15:high,18:slam,22:slam,32:pose(lean=-11,nod=-8),42:rest},
             {5:22,18:110,22:104,32:21},{12:.069,15:.052},signal={12:1.21,17:1.19,21:.81},impact=18)
    brace=pose((-18,81,69,41,62,7),-6, -15,-4,0,7) if lance else pose((9,74,73,53,73,90),-7,-11,-6) if mage else pose((41,69,96,41,69,96),-7,0,-6,0,-9)
    take('Block',{0:rest,6:brace,9:brace,13:pose(lean=7,nod=2),22:rest},{6:19,9:31,13:13},impact=9)
    take('Hit',{0:rest,5:pose(lean=14,yaw=-9,nod=14,turn=11,wide=17,roll=5),
                11:pose(lean=-9,nod=-7,turn=-4),21:rest},{5:13,11:21})
    slump=pose((-13,19,42 if mage else 8,-9,17,4),-21,6,-24,8,13,6)
    take('Defeat',{0:rest,6:pose(lean=9,nod=8,wide=19),13:pose(lean=-9,nod=-12),20:slump,27:pose(lean=-15,nod=-11),38:slump,43:slump},
         {6:8,13:32,20:68 if mage else 85,27:64 if mage else 75,38:74 if mage else 99,43:74 if mage else 99},signal={10:.33,14:1.1,25:.1})
    salute=pose((49,68,103,-12,36,19),6,-6,8,-9,13) if not tower else pose((64,58,136,47,50,106),5,-7,6,2,11)
    take('Victory',{0:rest,6:pose(nod=-7,lean=-7),13:salute,21:salute,28:pose(turn=7),38:rest},
         {6:15},signal={12:1.21,21:1.17})
    cc.author_clips(rig,clips)
    sockets=['Orb'] if mage else ['LanceTip'] if lance else ['Core_L','Core_R']
    ad=rig.animation_data
    for t in ad.nla_tracks:t.mute=True
    for name,pulse in pulses.items():
        ad.action=bpy.data.actions[name]
        ad.action_slot=ad.action.slots[0]
        # Interpolating two joint angles does not preserve plantar contact. Re-bake
        # vertical travel with both transformed soles as the support plane.
        corrected={}
        for f in range(max(pulse)+1):
            bpy.context.scene.frame_set(f)
            hips=rig.pose.bones['Hips']
            z=hips.head.z-hips.bone.head_local.z
            transforms=[rig.pose.bones['Foot_'+side].matrix @ rig.data.bones['Foot_'+side].matrix_local.inverted() for side in 'RL']
            floor=min((m@pt).z for m,foot in zip(transforms,soles) for pt in foot)
            corrected[f]=z-floor+(max(0,z) if name=='Move' else max(0,floor))
        for f,z in corrected.items():
            hips.location=cc._local_offset(rig,'Hips',(0,0,z))
            hips.keyframe_insert('location',frame=f)
        for joint in sockets:
            bone=rig.pose.bones[joint]
            for f,v in pulse.items():
                bone.scale=(v,1,v) if lance else (v,v,v)
                bone.keyframe_insert('scale',frame=f)
    ad.action=None
    for t in ad.nla_tracks:t.mute=False
    return clips
