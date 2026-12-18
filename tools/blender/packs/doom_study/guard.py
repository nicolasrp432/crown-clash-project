"""CC-258 · Three officers of the guard. Coordinate system of the Doom study."""
from pathlib import Path
import os, sys, json
from math import sin, cos
import bpy
from mathutils import Matrix
import cc_rig as cc
sys.path.insert(1, str(Path(__file__).parent.parent / 'captain_study'))
import regalia as r
import studio, framing, bot, ceremony, bot_motion
from sculpt import P, S, group, oval, loft, box, panel, mirror, angles, material
from regalia import sleeve, cuff, stroke, loop
from bot import SIDES, disc, bolt

SCALE=1.044

def palette(role):
    global jade, green, glow, accent, polished
    r.palette()
    # Share the chassis design. Each order has its own enamel and crystal.
    dark, bright, light, core = {
        'lancer':('093641','117f72','14ffd0','ceffff'),
        'oracle':('10263f','155c58','bc51ff','f4ceff'),
        'bastion':('122f2b','426951','ff7608','ffec94')
    }[role]
    bot.jade=jade=material('Jade lacquer',dark,.53,.27,.25)
    r.green.name='Dye'
    bot.emerald=green=material('CC_Cloth',bright,.47,.29,.26)
    bot.plate=polished=r.plate
    glow=r.light
    accent=r.spark
    for m,h,p in [(glow,light,1.5),(accent,core,2.1)]:
        tint=tuple((int(h[i:i+2],16)/255)**2.2 for i in [0,2,4])+(1,)
        bs=m.node_tree.nodes['Principled BSDF'].inputs
        for key in ['Base Color','Emission Color']:bs[key].default_value=tint
        bs['Emission Strength'].default_value=p
    r.gaze=glow

def inset(name,path,ma,z,depth=8,curve=.002):
    panel(name,path,ma,lambda x,y:(x,y,z-curve*x*x),depth,1.7,step=5)

def crest():
    group('Head')
    loft('Bascinet',[(62,24,24),(78,69,67),(116,110,99),(160,130,128),(220,132,126),
          (259,124,111),(305,104,94),(337,63,64)],jade,n=52,power=.91)
    loft('Eye recess',[(157,123,128),(184,133,134),(233,129,130),(263,120,115)],r.shade,n=40,power=.78)
    for s,k in SIDES:
        visor=[(12,214),(34,200),(102,178),(86,207),(41,223)]
        inset('Inner sight',[(x*s,y) for x,y in visor],glow,143,12,.003)
        stroke('Optic',[(s*36,213,141),(s*63,204,132),(s*84,195,121)],3,accent)
        for i in range(3):
            x=s*(118+i*3)
            stroke('Swept wings',[(x,199+22*i,39),(s*(142+11*i),157+25*i,21),
                                  (s*(154+17*i),95+31*i,-29),(s*(145+24*i),38+43*i,-61)],
                                  [19,22,14,1.5],r.gold if not i else polished)
        for rad,dx,ma in [(44,125,r.black),(38,134,r.gold),(29,140,jade),(17,144,glow)]:
            oval('Pivot',(s*dx,211,12),(12,rad,rad),ma)
    # A ridged, slotted bevor wraps a continuous black inner shell.
    inset('Bevor',mirror([(0,228),(38,237),(106,209),(120,244),(95,293),(35,335),(0,341)]),polished,161,34,.0057)
    for s,k in SIDES:
        for i in range(4):
            x=s*(24+19*i)
            stroke('Air slit',[(x,252-i*4,164-.0057*x*x),(x-s*2,311-i*8,164-.0057*x*x)],4.3,r.black)
        stroke('Gold jawline',[(s*108,249,99),(s*85,293,124),(s*41,322,156),(0,338,164)],4,r.gold)
    inset('Bridge',mirror([(0,142),(19,185),(8,247),(0,322)]),r.gold,168,38,.012)
    inset('Brow',mirror([(0,101),(66,119),(104,144),(117,171),(72,180),(0,210)]),green,147,36,.005)
    stroke('Brow bevel',[(i,211-.39*abs(i),150-.005*i*i) for i in range(-110,111,10)],6,r.gold)
    oval('Crest jewel',(0,156,149),(16,28,12),glow,n=12,h=8)
    loft('Plume socket',[(16,21,24),(34,23,23),(74,33,36),(83,27,34)],r.gold)
    group('Mane')
    for j in range(-4,5):
        h=abs(j)
        stroke('Horsehair',[(j*3,40,4),(j*7,-7+3*h,-23),(j*10,-13+6*h,-110),
                            (j*9,54+5*h,-203),(j*7,182+12*h,-214),(j*4,251+10*h,-250)],
               [12,22,29,25,15,1],green if j%2 else jade,6,14)

def lance():
    group('Hand_R',(-175,630,0))
    a=(0,0,-184);b=(0,0,301)
    sleeve('Ash shaft',a,b,[(0,17),(.18,13),(.44,14),(.48,19),(.95,14),(1,23)],r.iron)
    for i in range(12):cuff(a,b,.021+i*.081,17 if i<5 else 19,r.gold if i%2 else green,.011)
    oval('Counterweight',a,(24,24,29),r.gold,power=.77)
    sleeve('Bell guard',a,b,[(.45,17),(.49,52),(.53,51),(.61,26),(.64,22),(.94,15)],green,20)
    for t,rad in [(.5,54),(.54,47),(.62,27),(.965,22)]:cuff(a,b,t,rad,r.gold,.012)
    for j in (-1,1):
        stroke('Fork',[(j*16,0,267),(j*42,0,306),(j*23,0,350),(j*19,0,377)],[10,12,6,1],polished)
    group('LanceTip',(-175,630,0))
    sleeve('Diamond point',(0,0,257),(0,0,459),[(0,11),(.22,16),(.38,34),(1,.6)],glow,6)
    stroke('White flame',[(0,18,305),(0,31,334),(0,2,456)],[4,6,1],accent)
    group('Hand_L',(180,630,0))
    box('Grip',(0,0,46),(26,88,96),r.iron,5)
    for scale,depth,ma in [(1,114,r.gold),(.93,123,jade),(.82,127,green)]:
        shape=mirror([(0,-157),(111,-118),(105,14),(78,78),(0,166)])
        inset('Kite',[(x*scale,y*scale) for x,y in shape],ma,depth,19,.004)
    for i in (-1,1):
        stroke('Chevron',[(i*79,-58,107),(0,9,134),(i*79,57,107)],6,r.gold)
        for x,y in [(86,-99),(81,22),(56,82),(22,124)]:bolt(x*i,y,126-.004*x*x,4)
    for rad,z,ma in [(39,133,r.gold),(30,139,r.iron),(22,146,glow)]:
        disc(0,-12,z,rad,ma,8)

def oracle():
    r.moss=material('Silk','10534f',.03,.65)
    r.green=material('Brocatelle','1b756e',.05,.48)
    r.lining=material('Iris lining','311e54',.06,.54)
    r.mask();r.hood()
    # A split mitre, enamel rim and chains framing the silver mask.
    for scale,depth,ma in [(1,128,r.gold),(.90,136,jade)]:
        inset('Mitre',[(x*scale,(v-67)*scale+67) for x,v in mirror([(0,-23),(71,45),(104,120),(96,182),(49,143),(0,171)])],ma,depth,45,.005)
    for s,k in SIDES:
        stroke('Diadem',[(x*s,v,142-.005*x*x) for x,v in [(0,2),(39,58),(51,111),(11,150)]],5,r.gold)
        stroke('Framing braid',[(s*81,164,92),(s*98,214,78),(s*132,298,54)],5,r.gold)
        disc(s*132,297,56,17,r.gold,6)
        disc(s*132,297,62,11,glow)
    oval('Vesper gem',(0,86,145),(26,49,21),glow,n=8,h=6)
    stroke('Cleft',[(-31,11,137),(21,84,169)],5,r.iron)
    r.mantle()
    group('Hips')
    loft('Split surcoat',[(534,100,75),(581,122,89),(695,154,142,0,9),(759,165,146,0,12)],r.moss,n=56,
         fn=lambda x,v,d:(x,v+12*sin(x*.04),d+5*sin(x*.095)))
    for s,k in SIDES:
        stroke('Stole edge',[(s*48,556,91),(s*51,656,135),(s*63,754,149)],5,r.gold)
    inset('Stole',mirror([(0,550),(46,554),(54,747),(0,801)]),r.lining,163,27)
    inset('Sigil',[(0,607),(32,689),(0,763),(-32,689)],r.gold,168)
    inset('Crystal',[(0,637),(20,688),(0,742),(-20,688)],glow,173)
    group('Hand_R',(-175,630,0))
    a=(0,0,-221);b=(0,0,341)
    sleeve('Obsidian',a,b,[(0,22),(.11,12),(.39,15),(.72,13),(.98,24),(1,25)],jade)
    for j in range(9): cuff(a,b,.03+.115*j,19,r.gold,.016)
    for s,k in SIDES:
        stroke('Crescent',[(0,0,307),(s*41,0,334),(s*63,0,385),(s*49,0,433),(s*22,0,461)],
               [20,15,12,8,2],r.gold,5,14)
    group('Orb',(-175,630,0))
    oval('Eye of dusk',(0,0,386),(44,44,44),glow,n=28,h=20)
    for i in range(3):
        loop('Astral guide',[(49*sin(t),49*cos(t)*cos(i*1.1),49*cos(t)*sin(i*1.1)+386) for t in angles(40)],2.8,accent)
    group('Hand_L',(175,630,0))
    disc(0,0,39,26,r.gold)
    disc(0,0,44,20,glow)

def fortress():
    group('Head')
    loft('Citadel',[(107,99,88),(132,139,112),(184,148,121),(268,139,119),(321,106,82),
          (332,71,68)],jade,n=40,power=.54)
    loft('Visor',[(164,137,123),(188,150,129),(249,142,127),(262,136,124)],r.shade,n=40,power=.52)
    for s,k in SIDES:
        inset('Furnace',[(s*x,y) for x,y in [(15,213),(111,183),(102,213),(43,231),(16,228)]],glow,140,10,.0013)
        stroke('Optic',[(s*29,219,141),(s*92,204,131)],4,accent)
        for j in [0,1,2]:
            box('Cheek vent',(s*95,249+j*20,112),(45,14,26),polished,4,(0,s*21,s*-9))
        box('Earpiece',(s*144,223,-4),(44,114,81),r.iron,14)
    inset('Jaw',mirror([(0,219),(54,242),(64,281),(53,332),(0,344)]),r.iron,144,31)
    for i in range(-2,3):
        box('Grille',(i*20,284,141-i*i),(13,72-abs(i)*12,19),r.black,3)
        box('Flame',(i*20,286,149-i*i),(6,60-abs(i)*14,6),glow,2)
    for j,ma in enumerate([r.gold,r.iron,green]):
        box('Parapet',(0,168-j*14,0),(306,21,266),ma,8)
    for z in (-102,102):
        for i in range(-2,3):
            box('Merlon',(i*62,107,z),(47,71,61),green,6)
            box('Capstone',(i*62,77,z),(49,16,63),polished,4)
            box('Loophole',(i*62,109,z*1.3),(14,29,5),r.black,3)
            box('Lantern',(i*62,109,z*1.32),(6,18,4),glow,1)
    for s,k in SIDES:
        group('Head')
        for i in (-1,1):
            box('Merlon',(s*123,106,i*32),(48,69,44),green,7)
            box('Capstone',(s*123,78,i*32),(51,18,47),polished,4)
        group('Chest',(s*197,398,0))
        box('Bastion', (0,0,0),(156,145,194),jade,21)
        for j in [-1,0,1]:
            box('Armoured ridge',(j*43,-12,0),(33,142,205),green,9)
            box('Hazard',(j*43,-8,104),(16,55,7),r.gold,3,(0,0,s*-15))
        box('Rim',(0,45,0),(155,18,207),polished,6)
        for j in range(3):box('Intake',(s*76,-22+j*16,0),(14,8,121),glow if j==1 else r.black,2)
        group('Foot_'+k,(88*s,824,-13*s))
        box('Ram',(0,45,48),(113,61,163),jade,12)
        for j in range(4):box('Bumper',(-39+j*26,47,124),(21,42,19),polished,4)

def arm(role,s,k):
    tower=role=='bastion'
    x=s*(224 if tower else 175)
    a=(s*154,392,0);b=(x,494,0);c=(x,607,0)
    group('UpperArm_'+k)
    oval('Bearing',a,(52,49,53),r.iron)
    sleeve('Mail',a,b,[(0,42),(.57,48),(.82,40),(1,32)],r.iron if tower else r.lining)
    for i in range(3):cuff(a,b,.61+.12*i,48-i*3,r.brass)
    if not tower:
        group('Chest',(s*154,392,0))
        for i in range(3):
            y=i*19
            w=69-i*4
            loft('Pauldron',[(y-55,7,9),(y-32,w*.76,w*.88),(y,w,w),(y+15,w-2,w)],green if i==0 else jade,power=.78)
            cuff((0,0,0),(0,110,0),(y+10)/110,w+1,r.gold,.038)
        for z,rad,ma in [(66,21,r.gold),(71,16,jade),(73,11,glow)]:disc(0,-5,z,rad,ma)
    group('Forearm_'+k)
    oval('Elbow',b,(45,41,43),r.black)
    w=71 if tower else 46
    sleeve('Vambrace',b,c,[(0,w-16),(.12,w),(.43,w+3),(.91,w-3),(1,w-12)],green if tower else polished,32,.59)
    for t,ma in [(.15,r.gold),(.66,jade),(.79,glow),(.92,r.gold)]:cuff(b,c,t,w+6,ma,.037)
    group('Hand_'+k,(x,630,0))
    if tower:
        box('Siege ram',(0,25,0),(166,148,155),r.iron,19)
        for i in range(4):
            dx=(-1.5+i)*39
            box('Piston',(dx,53,60),(37,96,64),green,9)
            box('Cap',(dx,23,88),(31,31,20),polished,5)
            box('Heat sink',(dx,53,94),(26,9,5),glow,2)
        box('Thumb',(-s*88,29,14),(38,77,65),polished,11)
        for y,rad,ma in [(99,66,jade),(106,60,r.gold),(112,52,r.black)]:
            cuff((0,0,0),(0,116,0),y/116,rad,ma,.05)
        group('Core_'+k,(x,630,0))
        for y,rad,ma in [(116,46,glow),(121,35,r.iron),(125,26,accent)]:
            cuff((0,0,0),(0,132,0),y/132,rad,ma,.038)
    else:
        box('Fist',(0,0,0),(82,70,72),r.iron,11)
        for i in range(4):
            d=(i-1.5)*18
            box('Knuckle',(s*29,0,d),(37,64,16),polished,5)
            box('Fingertip',(0,29,d),(49,22,17),green,4)
        box('Thumb',(-s*33,7,19),(31,54,30),r.gold,7)

def skeleton(role):
    bones=[]
    for spec in bot_motion.skeleton(SCALE):
        if spec.name.startswith(('Medal','Jet','Bolt','BootJet','Thumb','Finger')):continue
        if role=='bastion' and spec.name.startswith(('Hand','Forearm')):
            for p in (spec.head,spec.tail):p.x*=224/175
        bones.append(spec)
    def joint(name,x,v,d,parent):
        bones.append(cc.BoneSpec(name,P(x,v,d)*S*SCALE,P(x,v-15,d)*S*SCALE,parent))
    if role=='lancer':
        joint('LanceTip',-175,630,445,'Hand_R')
        joint('Mane',0,40,4,'Head')
    elif role=='oracle':
        joint('Orb',-175,630,386,'Hand_R')
        for i in range(12):joint('Cape%02d'%i,0,326+i*41,-85-i*9,'Chest' if not i else 'Cape%02d'%(i-1))
    else:
        for s,k in SIDES:joint('Core_'+k,s*224,755,0,'Hand_'+k)
    return bones

def make(role):
    from guard_motion import animate
    cc.reset_scene()
    bpy.context.preferences.filepaths.save_version=0
    out=Path(os.environ.get('CC_REVIEW_DIR',cc.ROOT/'qa-shots'/'cc-258')).resolve()
    out.mkdir(parents=True,exist_ok=True)
    name=role.title()
    palette(role)
    bot.chassis()
    for part in cc.PARTS:
        if part.bone=='Shin_R' and part.obj.name.startswith(('Hip shield','Latch','Guard edge')):part.bone='Hips'
    for s,k in SIDES:arm(role,s,k)
    if role=='lancer':
        crest()
        lance()
    elif role=='oracle':oracle()
    else:fortress()
    studio.setup(920)
    rig=cc.build_armature(name,skeleton(role))
    for part in cc.PARTS:part.obj.matrix_world=Matrix.Scale(SCALE,4)
    body=cc.bind_parts(name,rig)
    body.data.validate()
    if role=='oracle':ceremony.cape_weights(body,SCALE)
    clips=animate(role,rig,body)
    if cc.clearance(rig,body,clips,0):raise RuntimeError('Ground penetration')
    blend=cc.ROOT/'assets'/'blender'/'review'/(role+'-v1.blend')
    dest=out/(role+'-v1.glb')
    manifest=out/(role+'-v1.manifest.json')
    result=cc.export(name,rig,body,clips,blend,dest,manifest)
    framing.set_poster(dest,'Idle',0)
    result['glbBytes']=dest.stat().st_size
    result['generator']='tools/blender/packs/doom_study/'+role+'.py'
    manifest.write_text(json.dumps(result,indent=2)+'\n')
    return result
