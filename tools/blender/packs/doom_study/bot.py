"""CC-256. Mechanical pawn study based on the approved Doom mask. Local preview only."""
from pathlib import Path
import os,sys,json,math
import bpy
from mathutils import Matrix
sys.path.insert(1,str(Path(__file__).parent.parent/'captain_study'))
import cc_rig as cc
import regalia as r
import studio,framing
from sculpt import group,oval,box,panel,loft,mirror,grid,angles,P,S,material
from regalia import sleeve,cuff,stroke
from pawn import show

SCALE=1.044
SIDES=((-1,'R'),(1,'L'))

def disc(x,y,d,radius,ma,th=4,n=36):
    sleeve('Machined ring',(x,y,d),(x,y,d+th),[(0,radius*.94),(.25,radius),(0.85,radius),(1,radius*.95)],ma,n)

def bolt(x,y,d,size=3):
    disc(x,y,d,size+1,r.black,2,16)
    disc(x,y,d+1,size,r.chrome,2.7,12)
    disc(x,y,d+3,size*.54,r.iron,1,6)

def helmet():
    # Keep the bilateral sculpt and its sockets. A hard outer shell replaces the king's fabric.
    r.gaze=r.light
    r.mask()
    loft('Ceramic helmet',[(73,8,7,0,-8),(79,42,41,0,-11),(99,80,74,0,-14),
        (135,104,101,0,-18),(183,112,106,0,-21),(223,110,102,0,-24),
        (263,101,88,0,-26),(298,79,75,0,-24),(316,47,51,0,-25)],jade,n=64,k=5,power=.91)
    # Segmented crest follows the dome, ending in a pronounced V above the visor.
    path=[(139,73,86),(122,67,84),(93,55,57),(76,46,16),(72,43,-15),
          (79,43,-55),(96,41,-90),(117,40,-113),(145,37,-126),(178,35,-130),(213,34,-130),(245,32,-124),(270,27,-113),(286,26,-103)]
    def plate(name,shift,inner,outer,ma):
        rows=[]
        for i,(y,w,d) in enumerate(path):
            rows.append([(w*t,y+(14*(1-abs(t)) if i==0 else 0)+abs(t)**2*(10 if i<6 else 0)-shift*(1 if i<6 else 0),
                          d-abs(t)**2*(21 if i<3 else -7 if i>5 else 0)+(shift if i<3 else -shift if i>5 else 0))
                         for t in [inner+(outer-inner)*j/20 for j in range(21)]])
        grid(name,rows,ma,closed=False,caps=False,thick=6,bev=1.4)
    plate('Crest gasket',1,-1.06,1.06,r.black)
    plate('Crown rail',4,-1,1,emerald)
    plate('Spine',6,-.18,.18,jade)
    for s,k in SIDES:
        plate('Crest enamel',5,s*.87,s*.95,r.gold)
        # Recessed rotary ear actuators and ear plates.
        for x,w,ma in [(90,43,r.black),(101,41,r.iron),(108,39,jade),(115,32,r.gold),(118,28,r.iron),(121,23,r.black),(123,16,emerald),(126,7,r.light)]:
            # sleeve's radial basis is the horizontal. Rotate the lathe for this axis.
            grid('Temple actuator',[[(s*(x+i),204+a*math.cos(t),-2+a*math.sin(t)) for t in angles(40)]
                for i,a in [(0,w-2),(1,w),(6,w),(7,w-1)]],ma)
        for j in range(5):
            box('Skull exhaust',(s*59,166+17*j,-110),(24,9,14),r.black,2,(0,20*s,0))
            box('Cooling fin',(s*59,166+17*j,-117),(24,3,7),r.iron,1,(0,20*s,0))
        stroke('Optic core',[(s*32,211,108),(s*46,207,103),(s*60,203,94)],1.9,r.spark)
        stroke('Sensor rail',[(s*79,148,60),(s*91,169,50),(s*97,194,44),(s*95,235,44),(s*82,267,38),(s*66,291,34)],6,jade)
        stroke('Gold keyline',[(s*81,151,66),(s*93,174,55),(s*98,198,48),(s*96,229,48)],1.3,r.gold)
    for j in range(-2,3):
        box('Vocoder',(j*8,283,103),(3,10,3),r.chrome,1)
    for part in cc.PARTS:
        origin=P(0,218,0)*S
        part.obj.data.transform(Matrix.Translation(origin) @ Matrix.Scale(1.19,4) @ Matrix.Translation(-origin))

def chassis():
    group('Chest')
    loft('Gorget',[(318,58,50),(338,69,62),(355,78,67),(372,75,64)],r.iron)
    for i in range(3):cuff((0,318,0),(0,372,0),.28+i*.23,69+i*4,r.chrome)
    loft('Carapace',[(346,77,64),(361,125,74),(393,143,87),(428,134,91),
        (461,111,83),(480,83,72)],jade,n=48,power=.76)
    def front(x,y,extra=0):return (x,y,97-.00198*x*x-.002*(y-418)**2+extra)
    for s,k in SIDES:
        def piece(label,pts,ma,d,th):
            panel(label,[(x*s,y) for x,y in pts],ma,lambda x,y:front(x,y,d),th,1.6,step=5)
        wing=[(5,379),(64,355),(120,365),(129,396),(114,437),(54,465),(13,449)]
        piece('Plastron',wing,emerald,4,14)
        piece('Gilded chevron',[(16,391),(79,364),(111,370),(65,379),(26,407)],r.gold,8,5)
        piece('Floating lower edge',[(37,454),(119,417),(113,435),(56,463)],jade,8,6)
        for x,y in [(104,391),(64,438)]:bolt(*front(s*x,y,4))
        for j in range(3):
            stroke('Chest vents',[front(s*67,399+j*8,6),front(s*89,391+j*8,6)],2.3,r.black)
    for z,rad,ma in [(91,45,r.black),(98,42,r.iron),(103,38,r.gold),(108,33,r.black),(111,28,r.light),
                     (114,24,jade),(117,20,r.iron),(121,16,r.light),(124,11,r.spark)]:disc(0,415,z,rad,ma,6,48)
    for j in range(8):
        t=math.pi*j/4
        bolt(36*math.sin(t),415+36*math.cos(t),108,2)
    group('Spine')
    oval('Waist coupling',(0,499,0),(83,80,61),r.black)
    for j in range(3):
        y=453+32*j
        loft('Abdominal lame',[(y,86,64),(y+5,98,70),(y+30,91,67),(y+36,80,64)],r.iron if j==1 else plate,n=36,power=.75,
             fn=lambda x,v,d:(x,v+12*(1-abs(x)/100),d))
        box('Lock',(0,y+26,70),(44,14,7),jade,3)
        box('Lock light',(0,y+26,75),(20,2,3),r.light,1)
    group('Hips')
    loft('Pelvis',[(537,80,56),(554,103,71),(593,107,73),(630,79,52),(648,44,36)],r.black,power=.75)
    loft('Belt',[(547,100,72),(554,108,76),(576,110,77),(581,104,72)],r.brass,power=.78)
    box('Buckle',(0,566,78),(70,38,13),r.gold,5)
    box('Buckle inset',(0,565,85),(52,24,7),r.iron,2)
    for i in [-1,0,1]:box('Buckle cell',(12*i,565,89),(6,13,3),r.light,1)
    panel('Tasset',mirror([(0,588),(62,586),(42,624),(0,650)]),jade,lambda x,y:(x,y,80-.004*x*x-.16*(y-588)),14,2)
    for s,k in SIDES:
        stroke('Guard edge',[(s*53,594,72),(s*36,622,72),(0,645,71)],2,r.brass)
        box('Hip shield',(s*91,594,23),(61,85,94),emerald,12,(0,s*21,s*-11))
        for j in (0,1):box('Latch',(s*91,575+j*15,73),(31,6,9),r.gold if j==0 else r.iron,2,(0,s*20,0))
        r.legs(s,k)
        group('Shin_'+k)
        x=s*77; d=15-12*s
        oval('Kneecap',(x,708,d+42),(35,30,16),jade,n=28,h=13,power=.82)
        box('Patellar insert',(x,710,d+58),(29,6,5),r.gold,1)
        for i in (-1,1):bolt(x+i*20,708,d+54,2.3)
        group('Foot_'+k,(88*s,824,-13*s))
        for i in (-1,1):box('Sole light',(i*40,65,56),(4,5,39),r.light,1)
        box('Toe cap',(0,55,116),(63,21,18),jade,6)
        for t in (0,1,2):
            box('Tread',(0,76,50+23*t),(69,4,10),r.black,1.5)
        for size,y,ma in [(23,74,r.iron),(19,75,r.gold),(16,76,r.black),(12,76.4,r.light)]:
            cuff((0,0,0),(0,100,0),y*.01,size,ma,.015,24)
        group('Shin_'+k)
        box('Greave panel',(83*s,772,35-13*s),(31,51,9),r.iron,4,(-10,0,-5*s))
        for j in range(3):
            box('Shin grille',(83*s,762+j*10,41-13*s-j*2),(21,4,4),r.gold if j==0 else r.black,1)



def propulsion(s,k):
    x=91*s
    group('Chest',(x,0,-125))
    box('Turbine mount',(0,417,30),(74,146,78),r.iron,12)
    a=(0,303,0);b=(0,566,0)
    sleeve('Booster',a,b,[(0,28),(.035,41),(.2,43),(.62,41),(.72,39),(.89,33),(.99,42)],r.iron,40)
    sleeve('Nacelle',a,b,[(.08,44),(.1,47),(.59,47),(.62,43)],emerald,32,.78)
    for t,rad,ma in [(.05,42,r.chrome),(.105,48,r.gold),(.62,46,r.gold),(.67,41,r.black),(.715,40,r.light),(.8,38,r.chrome),(.9,37,r.black),(.99,43,r.chrome)]:
        cuff(a,b,t,rad,ma,.019)
    for i in range(-2,3):
        box('Nacelle grille',(0,395+i*16,-46),(47,11,8),r.black,2)
        box('Nacelle light',(0,395+i*16,-50),(34,3,3),r.light,1)
    cuff(a,b,1.005,34,r.black,.015)
    cuff(a,b,1.02,27,r.light,.014)
    group('Jet_'+k,(x,571,-125))
    loft('Exhaust',[(0,24,24),(24,30,30),(61,22,22),(117,13,13),(153,1,1)],r.light,n=24)
    for i in range(6):
        t=i*math.pi/3
        stroke('Ion trail',[(w*math.sin(t),y,w*math.cos(t)) for y,w in [(0,18),(23,29),(55,23),(104,14),(166,0)]],[2,4,3,2,.25],r.spark)
    group('BootJet_'+k,(88*s,899,-13*s))
    loft('Sole exhaust',[(0,15,18),(.39,19,21),(1.11,12,16),(2.16,1,1)],r.light,n=20)

def arm(s,k):
    x=s*175
    a=(s*154,392,0);b=(x,494,0);c=(x,607,0)
    group('UpperArm_'+k)
    oval('Shoulder bearing',a,(57,54,54),r.black)
    sleeve('Bicep',a,b,[(0,32),(.44,42),(.76,38),(.91,32),(1,30)],plate)
    for t in [.63,.78,.9]:cuff(a,b,t,40 if t<.7 else 36,r.iron)
    group('Chest',(157*s,393,0))
    loft('Pauldron',[(-61,14,17),(-53,42,45),(-25,67,65),(10,73,71),(24,71,69),(27,66,63)],emerald,n=36,power=.85)
    for y,ma in [(14,r.black),(20,r.gold),(28,jade),(36,r.iron)]:
        loft('Armour rim',[(y-4,69,67),(y,73,71),(y+5,73,71),(y+7,68,67)],ma,k=2)
    group('Medal_'+k,(157*s,393,0))
    disc(0,-11,60,25,r.gold,9)
    disc(0,-11,68,19,r.black)
    disc(0,-11,71,15,jade)
    for j in [-1,0,1]:
        box('Squad mark',(j*6,-11,76),(3,15-abs(j)*4,3),r.chrome,1,(0,0,14))
    group('Chest',(157*s,393,0))
    for j in (-1,1):bolt(37*j,3,62,3)
    group('Forearm_'+k)
    oval('Elbow',b,(39,39,39),r.iron)
    sleeve('Gauntlet',b,c,[(0,30),(.12,46),(.27,50),(.7,46),(.95,38),(1,35)],jade,36,.81)
    for t,rad,ma in [(.14,48,r.chrome),(.22,51,r.gold),(.77,45,r.iron),(.85,43,r.light),(.9,42,r.chrome),(.975,37,r.black)]:
        cuff(b,c,t,rad,ma,.027)
    box('Vambrace',(x,550,44),(51,62,16),plate,6)
    for i in range(-1,2):box('Vent',(x,551+i*12,53),(32,5,4),r.iron,1)
    # Twin outer forearm cannons leave a complete articulated fist visible.
    u=s*226
    a=(u,507,0);e=(u,665,0)
    sleeve('Pulse emitter',a,e,[(0,13),(.06,24),(.22,26),(.63,23),(.82,21),(1,26)],r.iron,24,.75)
    for t,rad,ma in [(.14,27,r.gold),(.36,25,r.black),(.42,26,r.light),(.48,25,r.black),(.55,24,r.light),(.7,25,plate),(.82,24,r.gold),(.95,27,r.chrome),(1,24,r.black),(1.016,15,r.light)]:
        cuff(a,e,t,rad,ma,.022)
    group('Hand_'+k)
    box('Fist',(x,628,0),(68,57,58),r.iron,10)
    for i in range(4):
        dx=x+s*(i-1.5)*16
        group('Finger%d_'%i+k)
        box('Knuckle',(dx,629,25),(15.3,36,23),plate,4,(0,0,s*(i-2)*3))
        box('Phalanx',(dx,651,12),(15,19,30),r.chrome,4,(12,0,0))
        box('Fingertip',(dx,649,-10),(14,20,20),plate,4,(-30,0,0))
        bolt(dx,628,36,1.7)
    group('Thumb_'+k)
    oval('Thumb joint',(x-s*33,626,-9),(16,20,18),r.black)
    box('Thumb plate',(x-s*31,637,-20),(24,40,25),plate,6,(0,0,s*-25))
    group('Bolt_'+k,(u,668,0))
    oval('Plasma',(0,0,0),(21,54,21),r.light,n=24)
    for j in range(6):
        t=j*math.pi/3
        stroke('Flare',[(w*math.cos(t),y,w*math.sin(t)) for y,w in [(-134,3),(-33,17),(0,21),(32,17),(52,0)]],[.5,2,4,2,.2],r.spark)

def build():
    global jade,emerald,plate
    import bot_motion as motion
    cc.reset_scene()
    bpy.context.preferences.filepaths.save_version=0
    out=Path(os.environ.get('CC_REVIEW_DIR',cc.ROOT/'qa-shots'/'cc-256')).resolve()
    out.mkdir(parents=True,exist_ok=True)
    r.palette()
    # Leave exposure headroom for green plasma and a pale, hotter core.
    for mat,tint,power in [(r.light,(.001,.83,.052,1),1.25),(r.spark,(.17,1,.41,1),2.1)]:
        bs=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED').inputs
        bs['Base Color'].default_value=tint
        bs['Emission Color'].default_value=tint
        bs['Emission Strength'].default_value=power
    jade=material('Deep jade','124436',.6,.29,.26)
    emerald=material('CC_Cloth','19734e',.53,.28,.34)
    plate=r.plate
    helmet()
    chassis()
    for s,k in SIDES:
        propulsion(s,k)
        arm(s,k)
    group('Chest')
    box('Dorsal spine',(0,424,-105),(130,156,73),jade,12)
    for i in range(6):
        box('Radiator',(0,380+i*18,-142),(91,13,12),r.iron,3)
        box('Rad slit',(0,380+i*18,-149),(68,4,4),r.light if i%2 else r.black,1)
    studio.setup(960)
    rig=cc.build_armature('Doombot',motion.skeleton(SCALE))
    for part in cc.PARTS:part.obj.matrix_world=Matrix.Scale(SCALE,4)
    body=cc.bind_parts('Doombot',rig)
    body.data.validate()
    clips=motion.animate(rig)
    if os.getenv('CC_DRAFT'):
        for label,anim,frame,pos in [('pose','Idle',0,(.58,4,.72)),('shot','Attack',18,(3,3,1)),('back','Move',18,(-2,-4,1))]:
            show(rig,anim,frame);studio.aim(pos,(0,0,.52),1.22);studio.shoot(out/(label+'.png'))
        return dict(asset='Doombot',triangles=len(body.data.polygons),glbBytes=0,bones=rig.data.bones,clips={})
    if cc.clearance(rig,body,clips,0):raise RuntimeError('Ground penetration')
    blend=cc.ROOT/'assets'/'blender'/'review'/'doombot-v1.blend'
    dest=out/'doombot-v1.glb';manifest=out/'doombot-v1.manifest.json'
    result=cc.export('Doombot',rig,body,clips,blend,dest,manifest)
    framing.set_poster(dest,'Idle',0)
    result['glbBytes']=dest.stat().st_size
    result['generator']='tools/blender/packs/doom_study/bot.py'
    manifest.write_text(json.dumps(result,indent=2)+'\n')
    return result
