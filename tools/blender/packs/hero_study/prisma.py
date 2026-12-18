"""CC-251. Original faceted court miniature for local force-field and veil tests."""
from atelier import *

def palette():
    global skin, blush, mouth, hair, plum, ribbon, dark, iris, sea, light, pearl, snow, gold, ink, silk, opal
    skin=material('CC_Skin','c47b58',0,.51,.04)
    blush=material('Terracotta','9f4f43',0,.62)
    mouth=material('Rose','6e2536',0,.51)
    hair=material('Aubergine','2e1936',0,.42,.13)
    plum=material('Amethyst','492554',0,.4,.14)
    ribbon=material('Mulberry','713c6b',.09,.5)
    dark=material('Kohl','1c0c1a',0,.38)
    iris=material('Jade','0b766f',.09,.22,.48)
    sea=material('Lagoon','34d6bd',.25,.25,.23)
    light=lamp('Catchlight','fff9ee',.64)
    snow=material('Porcelain','fff8f2',0,.31,.16)
    pearl=material('CC_Armor','f7e9d8',.22,.28,.4)
    gold=material('CC_Trim','f6b454',.78,.24,.28)
    ink=material('Velvet','281b4a',0,.71)
    silk=material('CC_Cloth','105363',.05,.48,.1)
    opal=lamp('Prism','54ebe3',1.25)

def gem(x,y,z,w,h,ma=None):
    if ma is None:ma=opal
    for k,m,d in [(1.26,gold,0),(1,ma,3)]:
        points=[(x,y-h*k,z+d),(x+w*k,y,z+d),(x,y+h*k,z+d),(x-w*k,y,z+d),(x,y,z+d+w*.57),(x,y,z-6)]
        mesh('Lozenge',points,[(j,(j+1)%4,4) for j in range(4)]+[((j+1)%4,j,5) for j in range(4)],m,sharp=10,bev=.65)

def portrait():
    group('Head')
    rings=[(114,4,8),(131,76,80),(175,129,124),(226,153,140),(290,159,147),
           (345,151,143),(390,140,132),(421,123,123),(449,89,101),(463,52,77),(471,7,33)]
    def shape(x,y,d):
        if d<0:return x,y,d
        g=lambda a,b:exp(-a*a-b*b)
        d+=14*g(x/14,(y-393)/9)+7*g(x/9,(y-380)/19)+6*g((abs(x)-78)/36,(y-389)/22)
        d+=10*g(x/40,(y-421)/17)-9*g((abs(x)-68)/34,(y-347)/31)
        return x,y,d
    def front(x,y):
        w,d=sample(rings,y)
        return shape(x,y,d*sqrt(max(.001,1-(x/w)**2)))[2]
    loft('Cheek and chin',rings,skin,n=152,k=9,fn=shape)
    for s in (-1,1):
        oval('Ear',(s*144,361,0),(26,41,20),skin,n=30,h=18)
        oval('Concha',(s*153,360,16),(13,24,7),blush)
        oval('Stud',(s*151,387,17),(10,10,9),gold)
        gem(s*151,409,21,8,15)
        def lid(x):return 347-.14*(x-70)
        def eye(x,y):return front(x,y)+3+13*max(0,1-((x-70)/39)**2-((y-lid(x))/30)**2)
        def lens(cx,cy,w,h,ma,z,lift=False):
            def pt(t,a):
                x=cx+w*t*cos(a); y=(lid(x) if lift else cy)+h*t*sin(a)
                return s*x,y,eye(x,y)+z
            grid('Eye',[[pt(t,a) for a in angles(48)] for t in [.001,.2,.4,.59,.78,.9,1]],ma,caps=False,front=(0,0,1),thick=1)
        lens(70,347,39,30,snow,0,True)
        lens(65,346,26,29,dark,1.3)
        lens(65,347,23,26,iris,2.1)
        for i in range(21):
            a=.21+i*.136
            tube('Iris stria',[(s*(65+r*cos(a)),347+r*sin(a),eye(65+r*cos(a),347+r*sin(a))+2.7) for r in (16,20,22)],[.25,1.25,.3],sea,2,6)
        lens(65,343,17,20,dark,3.2)
        for x,y,r in [(65+s*9,334,5.5),(65-s*9,348,2.3),(62,360,1.5)]:
            oval('Glint',(s*x,y,eye(x,y)+4),(r,r,2.1),light,n=14,h=8)
        line=[(70+39*cos(a),lid(70+39*cos(a))-29*sin(a)) for a in [pi*i/22 for i in range(23)]]
        tube('Eyeliner',[(s*x,y,eye(x,y)+1.55) for x,y in line],[1+4.4*(1-i/23)**.5 for i in range(23)],dark,2,10)
        for i in range(3):
            tube('Lash',[(s*x,y,front(x,y)+6) for x,y in [(98-i*4,327-i*3),(110-i*5,325-i*4),(121-i*6,315-i*6)]],[4,3,.18],dark)
        tube('Brow',[(s*x,y,front(x,y)+2) for x,y in [(28,303),(44,300),(66,292),(89,288),(110,297)]],[3,6,7,5,.5],hair,7,12)
        for x,y in [(71,389),(88,387),(80,395),(96,382)]:
            oval('Freckle',(s*x,y,front(x,y)),(1.3,1,.65),blush,n=9,h=5)
    tube('Smile',[(x,y,front(x,y)+.6) for x,y in [(-23,416),(-12,420),(0,421),(13,419),(24,413)]],[.5,1.6,2,1.8,.45],mouth,6,10)
    tube('Lip',[(x,y,front(x,y)) for x,y in [(-13,423),(0,424),(13,422)]],[.2,2,.2],blush)

def crown():
    group('Head')
    oval('Hair cap',(0,249,-49),(172,166,158),hair,n=64,h=40)
    oval('Part lining',(0,176,81),(74,52,54),hair,n=32,h=20)
    # Swept ridges converge at the knot and break the flat specular highlight at the nape.
    for j in range(-8,9):
        a=j*.161
        path=[]
        for i in range(13):
            t=i/12
            v=1.11-2.03*t
            u=a*(1-.38*t)
            path.append((174*sin(u)*cos(v),249+167*sin(v),-49-159*cos(u)*cos(v)))
        tube('Nape',path,[.4,2,4,5,6,6,6,6,5,4,3,2,.4],plum if j%3==0 else hair,2,8)
    oval('High knot',(0,126,-111),(118,103,109),plum,n=48,h=32)
    for j in range(14):
        a=tau*j/14
        tube('Coil',[(r*sin(a+t),y,-111+r*cos(a+t)) for r,y,t in [(70,180,-.6),(93,132,-.25),(89,84,0),(54,53,.28),(9,48,.67)]],[16,27,26,22,9],hair if j%2 else plum,6,14)
    for s in (-1,1):
        for j in range(6):
            path=[(s*(9+j*3),153-j*7,89-j*15),(s*77,180-j*5,129-j*17),(s*134,223-j*3,97-j*17),
                  (s*158,262+j*4,46-j*17),(s*153,310+j*8,21-j*17),(s*123,365+j*4,-38-j*14)]
            tube('Temple sweep',path,[25,38,34,25,16,2],hair if j%2 else plum,6,16)
            tube('Silk strand',[(x+s*7,y+6,z+d) for (x,y,z),d in zip(path,[22,36,32,22,13,1])],[.36,1.8,1.9,1.55,1,.15],ribbon,6,7)
        tube('Curl',[(s*129,242,80),(s*146,281,70),(s*137,326,68),(s*148,363,61)],[13,15,9,.5],hair,7,14)
        for j in range(4):
            path=[(s*(5+12*j),214-j*13,147-j*5),(s*(47+14*j),178-j*13,154-j*11),
                  (s*(84+15*j),142-j*11,126-j*17),(s*(100+13*j),122-j*7,81-j*19)]
            tube('Coronet plume',path,[5,9,6,.45],gold,6,12)
    path=[(166*sin(t),205+26*cos(4*t),153*cos(t)) for t in angles(88)]
    ring('Torque',path,7,gold,12)
    for j in range(-2,3):
        x=j*43
        gem(x,208-16*abs(j),158-.0022*x*x,21-5*abs(j),40-9*abs(j),opal if j==0 else sea)
    gem(0,258,148,6,11)
    for s in [-1,1]:
        tube('Diadem',[(s*x,y,z) for x,y,z in [(0,259,146),(41,244,142),(97,228,124),(143,209,91)]],[2.5,2,2.8,2],gold,6,9)

def bodice():
    group('Chest')
    loft('Neck',[(438,35,34),(482,38,34),(500,44,40)],skin)
    profile=[(475,39,42),(487,79,51),(505,102,64),(531,95,71),(562,81,62),(605,68,49),(636,78,54)]
    loft('Gambeson',profile,ink,n=56,k=5)
    def drape(x,y,extra=0):
        w,d=sample(profile,y)
        return x,y,d*sqrt(max(.02,1-(x/w)**2))+extra
    for s in (-1,1):
        rows=[]
        for i in range(25):
            t=i/24
            y=486+t*119
            a=31+49*sin(pi*t)-19*t
            b=15*(1-t)+7+13*sin(pi*t)
            rows.append([drape(s*(b+(a-b)*j/13),y,5) for j in range(14)])
        grid('Pearl cuirass',rows,pearl,False,False,thick=6,front=(0,0,1))
        for j in (0,-1):
            tube('Gilt seam',[r[j] for r in rows],2.65,gold,2,9)
        tube('Filigree',[drape(s*x,y,7) for x,y in [(22,497),(41,523),(62,529),(56,545),(35,552),(18,581)]],[2,2,2.4,2,1.8,.4],gold,5)
        for i in range(3):
            tube('Rib',[(s*x,y+16*i,z) for x,y,z in [(36,551,56),(63,544,47),(85,531,20),(91,530,-10)]],2,silk)
    loft('Collar',[(465,41,38),(470,46,40),(489,50,45),(495,32,31)],gold,n=36)
    gem(0,524,74,16,27)
    gem(0,532,-73,20,36)
    group('Hips')
    loft('Mantle',[(596,69,53),(634,77,54),(660,84,59),(701,94,64),(723,101,70)],silk,n=64,
         fn=lambda x,y,d:(x,y+.17*abs(x) if y>700 else y,d))
    for j in range(12):
        def petal(t,a):
            v=(j+a*.492)*tau/12
            r=1.03+.09*t*cos(a*pi/2)
            return (74+52*t)*r*sin(v),611+(.85+.3*(1-cos(v)))*t*(142-33*a*a),(55+29*t)*r*cos(v)
        rows=[[petal(i/16,k/8) for k in range(-8,9)] for i in range(17)]
        grid('Tasset',rows,pearl if j%3!=0 else ink,False,False,thick=4)
        tube('Fold',[r[0] for r in rows]+rows[-1][1:]+[r[-1] for r in reversed(rows[:-1])],2.25,gold,1,8)
        x,y,z=petal(.84,0)
        oval('Rivet',(x,y,z),(4,5,4),opal,n=12,h=8)
    loft('Belt',[(595,70,53),(601,78,58),(624,83,63),(628,77,59)],gold,n=56)
    loft('Belt inlay',[(603,79,59),(611,82,62),(621,83,64)],silk,n=56)
    gem(0,614,65,21,24,sea)

def legs(s,k):
    x=71*s
    group('Thigh_'+k)
    sleeve('Twill',(s*53,644,0),(x,762,0),[(0,28),(.35,45),(.75,38),(1,29)],ink,32)
    group('Shin_'+k,(x,0,0))
    loft('Greave',[(740,32,33),(761,39,40),(790,37,35),(831,27,30),(858,26,29)],pearl,n=40)
    for y,r in [(755,40),(767,40),(836,31)]:
        loft('Boot trim',[(y-3,r-1,r),(y,r,r+2),(y+4,r-1,r)],gold)
    gem(0,772,39,12,19,sea)
    tube('Reed',[(0,788,36),(0,809,33),(0,838,30)],2,gold)
    group('Foot_'+k,(x,0,0))
    loft('Boot',[(830,25,26),(849,33,38,0,6),(861,39,54,4*s,19),(878,40,59,6*s,22),
                 (891,41,60,6*s,22)],ink,n=40,power=.8)
    for y,m in [(886,gold),(894,ink)]:
        loft('Sole',[(y-4,41,60,6*s,22),(y,43,61,6*s,22),(y+5,42,60,6*s,22)],m,n=40,power=.8)
    oval('Sabatons',(s*8,871,54),(37,15,28),pearl,n=32,h=16)

def arms(f,s,k):
    a=(s*94,506,0)
    b=(s*154,575,50) if s<0 else (s*147,594,8)
    c=(s*205,533,140) if s<0 else (s*182,666,80)
    f.bone('UpperArm_'+k,a,b,'Chest')
    f.bone('Forearm_'+k,b,c,'UpperArm_'+k)
    f.bone('Hand_'+k,c,(c[0]+s*9,c[1]+s*34,c[2]+10),'Forearm_'+k)
    group('UpperArm_'+k)
    sleeve('Sleeve',a,b,[(-.07,21),(.25,38),(.54,32),(.89,26),(1.05,25)],ink,32)
    sleeve('Epaulette',a,b,[(-.27,5),(-.19,28),(.01,42),(.25,44),(.38,38)],pearl,40)
    cuff(a,b,.36,42,gold)
    cuff(a,b,.68,32,sea,.022)
    group('Forearm_'+k)
    oval('Elbow',b,(27,27,27),ink)
    sleeve('Gauntlet',b,c,[(-.05,22),(.16,30),(.26,36),(.46,33),(.79,24),(1,21)],pearl,36)
    for t,r,m in [(.22,37,gold),(.37,36,silk),(.46,34,gold),(.83,26,sea),(.93,26,gold)]:cuff(b,c,t,r,m)
    group('Hand_'+k,c)
    oval('Palm',(s*5,s*14,10),(28,31,16),ink,n=32,h=18)
    oval('Palm setting',(s*5,s*14,25),(13,15,3),gold)
    oval('Palm emitter',(s*5,s*14,28),(10,11,3),opal)
    for j in range(4):
        x=(j-1.5)*12+5*s
        y=s*31
        f.bone('Digit%d_'%j+k,tuple(V(c)+V((x,y,11))),tuple(V(c)+V((x,y+s*22,14))),'Hand_'+k)
        group('Digit%d_'%j+k,c)
        length=[27,35,37,30][j]
        end=x+(j-1.5)*(8 if s<0 else 4)
        path=[(x,y-s*6,10),(x,y+s*6,11),(.5*(x+end),y+s*length*.64,15),(end,y+s*length,21),(end,y+s*(length+3),23)]
        tube('Finger',path,[6,6.6,6.1,5.6,.6],ink,4,10)
        cuff(path[1],path[2],.54,6.9,gold,.12,12)
    group('Hand_'+k,c)
    tube('Thumb',[(-s*12,0,9),(-s*22,s*11,14),(-s*32,s*25,22),(-s*35,s*32,23)],[10,10,8,2],ink,5,12)

def model(f):
    palette()
    f.bone('Root',(0,899,0),(0,849,0))
    f.bone('Hips',(0,637,0),(0,590,0),'Root')
    f.bone('Chest',(0,590,0),(0,477,0),'Hips')
    f.bone('Head',(0,463,0),(0,205,0),'Chest')
    portrait()
    crown()
    bodice()
    for s,k in [(-1,'R'),(1,'L')]:
        f.bone('Thigh_'+k,(s*53,644,0),(s*71,762,0),'Hips')
        f.bone('Shin_'+k,(s*71,762,0),(s*71,852,0),'Thigh_'+k)
        f.bone('Foot_'+k,(s*71,852,0),(s*71,890,0),'Shin_'+k)
        legs(s,k)
        arms(f,s,k)
    return [(ink,.35,True),(silk,.4,True),(hair,.1,False),(plum,.08,False)]

def actions(f):
    def pose(turn=0,nod=0,arm=0,left=0,curl=0,bend=0):
        p={'Chest':(bend,0,turn),'Head':(nod-.6*bend,0,-.7*turn),
           'UpperArm_R':(arm,0,-arm*.47),'Forearm_R':(-.5*arm,0,arm*.35),'Hand_R':(-arm*.45,0,0),
           'UpperArm_L':(left,0,.25*left),'Forearm_L':(.38*left,0,-left*.14),'Hand_L':(-.3*left,0,0)}
        for j in range(4):
            p['Digit%d_R'%j]=(-curl*(1-j*.1),0,0)
            p['Digit%d_L'%j]=(curl*.45,0,0)
        return p
    rest=pose()
    guard=pose(8,4,19,32,-4,4)
    release=pose(16,3,14,9,-3,7)
    high=pose(-10,-6,28,66,2,-5)
    drift=pose(12,-5,-9,45,11,-4)
    drift.update(Thigh_L=(16,0,0),Shin_L=(-38,0,0),Foot_L=(-12,0,10),Thigh_R=(-10,0,2))
    down=pose(-22,26,-32,7,58,25)
    return [
        performance('Idle',{0:rest,18:pose(3,-3,4,5,12),38:pose(-3,-1,-2,1,6),60:rest},loop=True),
        performance('Move',{0:rest,6:pose(-5,5),13:drift,23:drift,33:rest,38:rest},
                    {0:(0,0,0),6:(0,0,0),13:(0,0,.089),23:(0,0,.077),33:(0,0,0),38:(0,0,0)},True),
        performance('Block',{0:rest,6:guard,10:pose(4,6,16,29,1,-7),15:guard,23:guard,36:rest},impact=10),
        performance('Attack',{0:rest,7:pose(-18,3,-8,17,54,-8),12:release,18:release,29:rest},release=12,impact=18),
        performance('Cast',{0:rest,7:pose(0,8,-8,23,41,4),20:high,33:pose(6,-6,19,72),44:high,60:rest},
                    {0:(0,0,0),7:(0,0,0),20:(0,0,.052),33:(0,0,.075),44:(0,0,.06),60:(0,0,0)},impact=20),
        performance('Promote',{0:rest,12:pose(-12,6,5,20,19),27:drift,43:high,55:pose(7,-3,15,46),72:rest},
                    {0:(0,0,0),12:(0,0,0),27:(0,0,.08),43:(0,0,.083),55:(0,0,.05),72:(0,0,0)}),
        performance('Hit',{0:rest,5:pose(18,-12,-24,24,16,-14),12:pose(-5,6,5),21:rest}),
        performance('Defeat',{0:rest,8:pose(-8,-9,-18,11,11,-8),20:down,38:down}),
        performance('Victory',{0:rest,10:pose(8,6,-6,12),23:high,38:pose(7,-3,18,38),52:rest})]

def build():
    return Figure('Prisma','prisma','cc-251',899,1.08,.48,1.16,.84).run(model,actions)
