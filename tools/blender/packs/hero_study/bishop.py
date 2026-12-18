"""CC-249. Doctor Strange, review sculpt. Frontal landmarks relative to x=395."""
from atelier import *
import random

def palette():
    global skin, blush, lip, beard, hair, walnut, copper, ebony, white, jade, lime, glint
    global red, wine, vermilion, silk, deep, lapis, gold, brass, honey, boot, hide, sole, orange, fire, core
    skin=material('CC_Skin','ffc69d',0,.56)
    blush=material('Peach','e99673',0,.61)
    lip=material('Lip','a55342',0,.59)
    beard=material('Van Dyke','38201c',0,.62)
    hair=material('Chestnut','422723',0,.46,.05)
    walnut=material('Sable','351c18',0,.5)
    copper=material('Hair glints','613b2b',0,.47)
    ebony=material('Pupil','110d12',.0,.22,.21)
    white=material('Sclera','fff9f5',0,.35)
    jade=material('Jade','455717',.08,.29,.26)
    lime=material('Peridot','9eb632',.05,.29,.2)
    glint=lamp('Window','fffefa',1.8)
    red=material('CC_Cloth','b41624',.01,.71)
    wine=material('Velvet lining','771124',.0,.74)
    vermilion=material('Scarlet piping','d7312a',.02,.58)
    silk=material('CC_Armor','153c6c',.06,.55,.09)
    deep=material('Midnight','0b1c3b',0,.66)
    lapis=material('Lapis','194976',.04,.55)
    gold=material('CC_Trim','efb75c',.72,.31,.16)
    brass=material('Patina','865025',.61,.42)
    honey=material('Sun gold','ffe19a',.68,.22,.3)
    boot=material('CC_Leather','533229',.01,.54)
    hide=material('Chestnut strap','895334',.02,.52)
    sole=material('Sole','301e1a',0,.68)
    orange=lamp('Amber glass','ff7e06',.26)
    fire=lamp('CC_Glow','ffb619',2.2)
    core=lamp('White heat','fff4b6',6.8)

def face():
    group('Head')
    rings=[(133,22,25),(162,96,98),(216,141,128),(259,150,139),(308,148,142),
           (348,143,141),(384,136,135),(414,122,127),(441,98,114),(459,65,91),(471,29,60),(474,3,18)]
    def shape(x,y,d):
        if d<0:return x,y,d
        g=lambda a,b:exp(-a*a-b*b)
        d+=18*g(x/14,(y-400)/9)+8*g(x/11,(y-389)/20)+3*g((abs(x)-11)/7,(y-403)/5)
        d+=7*g((abs(x)-76)/38,(y-395)/25)+10*g(x/53,(y-426)/21)
        d-=9*g((abs(x)-70)/34,(y-350)/28)+2*g(x/30,(y-428)/3)
        return x,y,d
    def dep(x,y):
        w,d=sample(rings,y)
        return shape(x,y,d*sqrt(max(.01,1-(x/w)**2)))[2]
    loft('Malar plane',rings,skin,n=192,k=11,fn=shape)
    rng=random.Random(249)
    for s in [-1,1]:
        oval('Ear',(s*144,364,0),(32,48,20),skin,(0,0,s*29),32,18)
        oval('Concha',(s*150,361,15),(18,31,6),blush,(0,0,s*28))
        tube('Helix',[(s*x,y,d) for x,y,d in [(153,397,10),(173,372,12),(180,342,11),(171,326,11),(155,338,16),(149,351,17)]],[2,4,5,6,6,2],skin,5,12)
        tube('Antihelix',[(s*x,y,21) for x,y in [(159,380),(164,358),(154,361),(151,374)]],[1,4,3,1],skin)
        oval('Nostril',(s*8,406,dep(s*8,406)+.2),(2.6,.93,1),lip,n=14,h=8)
        for j in range(25):
            x=s*rng.uniform(43,103);y=rng.uniform(388,409);r=rng.uniform(.31,.98)
            oval('Freckle',(x,y,dep(x,y)+.25),(r,r,.44),blush,n=7,h=4)
        def lid(x):return 352-.17*(x-76)
        def eye(x,y):return dep(x,y)+3.7+14*max(0,1-((x-76)/33)**2-((y-lid(x))/25)**2)
        def iris(x,y):return eye(x,y)+1.2+4*max(0,1-((x-69)/23)**2-((y-351)/24)**2)
        def lens(key,cx,cy,w,h,fn,ma,z=0):
            def pt(t,a):
                x=cx+w*t*cos(a);y=cy+h*t*sin(a)
                if key=='Eye':y=lid(x)+h*t*sin(a)*(1-.18*cos(a)**2)
                return s*x,y,fn(x,y)+z
            grid(key,[[pt(t,a) for a in angles(48)] for t in [.001,.18,.36,.53,.65,.76,.88,.95,1]],
                 ma,caps=False,front=(0,0,1),thick=1)
        lens('Eye',76,352,34,25,eye,white)
        lens('Limbus',69,351,23.5,24.5,iris,beard)
        lens('Iris',69,351,21.4,22.7,iris,jade,.8)
        for i in range(38):
            a=pi*i/37
            tube('Iris fibre',[(s*(69+r*cos(a)),351+r*sin(a),iris(69+r*cos(a),351+r*sin(a))+1.1) for r in [12,16,19,21]],[.16,.43,.48,.12],lime if i%3 else jade,1,6)
        lens('Pupil',69,348,16,17.4,iris,ebony,1.9)
        for x,y,r in [(70+s*7,340,3.8),(70-s*8,339,2),(70+s*10,348,.94)]:
            oval('Catchlight',(s*x,y,iris(x,y)+4),(r,r,1.3),glint,n=16,h=10)
        for top in [-1,1]:
            arc=[]
            for j in range(31):
                a=j*pi/30;x=76+34*cos(a);y=lid(x)+top*25*sin(a)*(1-.18*cos(a)**2)
                arc.append((s*x,y,eye(x,y)+1))
            tube('Eyelid',arc,3 if top<0 else 1.7,skin,2,9)
            if top<0:tube('Lash',[(x,y+1,z+4) for x,y,z in arc],[.6+3.1*sin(pi*i/30)**.6 for i in range(31)],beard,2,10)
        brow=[(19,311),(26,314),(46,309),(75,299),(94,294),(105,297),(115,306),(120,313),(104,309),(91,310),(70,316),(35,328),(25,328),(21,325)]
        panel('Brow',brow,beard,lambda x,y:(s*x,y,dep(x,y)+7),8,2,4)
        def tuft(path,rs,ma):
            tube('Moustache',[(s*x,y,dep(x,y)+3) for x,y in path],rs,ma,5,14)
        tuft([(4,413),(10,418),(22,419),(33,423),(40,431),(43,439)],[1,6,6.6,5.6,3,.6],beard)
    tube('Mouth',[(x,428+.004*x*x,dep(x,428+.004*x*x)+1.5) for x in range(-27,28,3)],
         [.3]+[1.45]*17+[.3],lip,2,9)
    tube('Lower lip',[(x,432+.002*x*x,dep(x,432+.002*x*x)+1) for x in [-17,-10,0,10,17]],[.1,1.8,2.4,1.8,.1],blush,4,9)
    # The beard wraps underneath the chin, following the transition to the neck.
    outline=[(0,436),(11,437),(9,442),(5,445),(9,454),(17,460),(27,459),(37,452),(40,445),(41,454),(40,466),(28,476),(13,482),(0,483)]
    def chin(x,y):
        v=min(y,457)
        return x,y,dep(x,v)+5-.53*max(0,y-457)
    panel('Goatee',mirror(outline),beard,chin,19,2,3)
    for i in range(-4,5):
        x=i*7
        tube('Beard line',[chin(x,y) for y in [461,466,472-abs(i)]],[.25,.78,.12],walnut,3,6)

def coiffure():
    group('Head')
    def sweep(x,y,d):
        a=np.arctan2(x,-d)
        u=(y-80)/345
        strand=sin(23*a+5*u+1.6*sin(a*3+u))+sin(45*a+9*u)*.27
        h=1+.025*strand*(max(0,sin(u*pi))**.45)
        return x*h,y,d*h
    loft('Hair volume',[(88,32,28,24,-20),(109,104,97,14,-20),(154,156,135,12,-20),(205,167,158,7,-24),
         (259,157,147,8,-40),(309,149,135,10,-55),(360,139,92,9,-72),(399,106,65,8,-77),(419,67,43,6,-76),(425,28,15,4,-72)],walnut,n=190,k=9,fn=sweep)
    def lock(path,radii,ma=hair,flatten=.76):
        # Elliptical sections with shallow lengthwise flutes and a tapered tip.
        pts=interpolate(path,7);rows=[];u=None
        for i,p in enumerate(pts):
            t=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
            if u is None:u=V((0,0,1)) if abs(t.z)<.93 else V((0,1,0))
            v=t.cross(u).normalized();u=v.cross(t).normalized()
            r=max(.52,curve([(a,0) for a in radii],i/7)[0])
            rows.append([p+r*(1+.024*cos(7*a+.5*i/len(pts))+.008*cos(14*a))*(v*sin(a)+u*(flatten*cos(a))) for a in angles(29)])
        grid('Swept lock',rows,ma)
    # Left temple and the lifted forelock.
    for s in (-1,1):
        for i in range(4):
            x=202-16*i;v=227+i*27
            lock([(s*108,206+i*17,50),(s*142,223+i*23,62),(s*(x-15),v+12,42),(s*x,v,18),(s*(x+10),v-16,7)],
                 [18,30-i,21-i,8,1],hair if i%2 else walnut)
        lock([(s*113,198,70),(s*138,232,64),(s*146,269,52),(s*141,324,33),(s*134,375,18)],[19,32,28,15,1],walnut)
        for i in range(7):
            a=s*(i+.48)*.214
            path=[]
            for j,(y,w,d,z) in enumerate([(99,72,48,-16),(134,117,112,-25),(199,147,153,-22),
                (261,156,142,-37),(325,139,117,-58),(366,114,80,-77),(405,76,61,-73),(421,46,26,-67)]):
                t=a+.29*(1-j/7)+.12*sin(j*.92)
                path.append((w*sin(t),y,z-d*cos(t)))
            lock(path,[1,14,24,24,23,17,9,1],hair if i%3 else walnut,.6)
    for i in range(3):
        lock([(-91,200+i*27,71),(-117,227+i*28,66),(-155,259+i*27,41),
             (-181+i*10,267+i*26,19),(-190+i*11,258+i*28,11)],[5,26,19,7,.6],hair)
    lock([(3,236,132),(-25,185,149),(-75,163,148),(-116,182,116),(-164,197,72),(-196,185,42)],[6,42,45,43,25,1])
    lock([(-5,237,133),(-17,171,149),(-54,139,141),(-98,151,108),(-149,172,78),(-157,143,51)],[6,40,44,30,16,.6],walnut)
    lock([(-7,239,130),(5,175,149),(-9,125,133),(-47,112,96),(-95,131,67),(-118,122,30),(-98,103,10)],[4,43,45,34,25,14,.5])
    lock([(1,237,132),(33,169,141),(24,117,112),(-6,101,58),(-70,126,-6),(-92,154,-65)],[5,34,39,27,17,1])
    lock([(14,229,129),(68,177,128),(79,124,80),(61,105,24),(24,111,-65),(15,145,-113)],[7,32,34,24,17,1])
    lock([(-7,243,133),(-44,200,146),(-87,181,142),(-133,203,113),(-180,212,80),(-192,176,70)],[2,25,31,26,12,.5])
    lock([(-3,237,137),(-32,187,154),(-74,171,154),(-98,201,141),(-105,250,124),(-89,277,120)],[3,15,21,19,10,.5],walnut)
    lock([(-5,239,136),(-34,199,164),(-60,187,166),(-80,224,159),(-72,264,156),(-55,279,151),(-42,274,145)],[1,17,21,16,11,6,.45])
    lock([(-7,241,129),(42,191,147),(60,124,108),(39,95,64),(3,81,40)],[1,25,27,16,.45],walnut)
    for i in range(4):
        lock([(46+i*18,220+i*4,116-i*11),(113+i*6,166+i*26,92),(147+i*5,170+i*32,77),
              (194+i*5,212+i*28,41),(214+i*2,234+i*22,16),(231+i*2,211+i*24,1)],
             [1,27,33-i*2,27-i*3,11,1],hair if i!=2 else walnut)
    lock([(100,218,101),(140,195,99),(174,219,80),(198,237,60),(216,231,32)],[2,17,15,8,1],hair)


def medal(x,y,d,r,eye=False):
    for dz,k,h,ma in [(0,1.08,.32,brass),(3,1,.31,gold),(6,.86,.27,brass)]:
        oval('Reliquary',(x,y,d+dz),(r*k,r*k,r*h),ma,n=34,h=12)
    def at(a,k,z=0):return x+r*k*cos(a),y+r*k*sin(a),d+11+z
    ring('Rim',[at(a,.92,-2) for a in angles(40)],1.35,honey)
    for i in range(4):
        a=i*pi/2
        tube('Filigree',[at(a+b,k) for b,k in [(-.72,.84),(-.54,.56),(0,.39),(.54,.56),(.72,.84)]],1.6,gold,4,8)
        oval('Stud',at(a,.74),(1.6,1.6,1.2),honey,n=10,h=6)
    if eye:
        for s in [-1,1]:
            tube('Eye bezel',[(x+u*r,y+s*.42*r*(1-(u/.83)**2),d+13) for u in [-.83,-.55,-.25,0,.25,.55,.83]],2,gold,3,8)
        oval('Eye of Agamotto',(x,y,d+13),(6.9,7.5,4),honey,n=12,h=8)
        oval('Heart',(x,y,d+16),(4,5,2),fire,n=12,h=8)
    else:box('Diamond',(x,y,d+12),(r*.56,r*.56,5),gold,1.5,(0,0,45))

def robes():
    group('Chest')
    loft('Neck',[(402,32,31,9),(471,41,37,9),(514,33,30,9)],skin)
    torso=[(461,53,41),(483,82,57),(520,102,69),(561,88,68),(599,76,59),(629,72,56)]
    loft('Tunic',[(y,w,d,8) for y,w,d in torso],silk,n=56,k=5)
    def lapel(x,y,h=0):
        w,d=sample(torso,y)
        return x+8,y,h+d*sqrt(max(.05,1-(x/w)**2))
    for s in [-1,1]:
        path=[(0,528),(s*41,462),(s*67,475),(s*19,587),(0,600),(-s*9,594)]
        panel('Crossed silk',path,deep,lambda u,y:lapel(u,y,4),5,.7,6)
        tube('Inner collar',[lapel(s*u,y,6) for u,y in [(47,462),(36,477),(17,500),(0,531)]],4,lapis,4,9)
        for j in [0,1,2]:
            tube('Pleat',[lapel(s*(x+j*9),y,3) for x,y in [(34,501),(51,539),(46,566),(38,601)]],
                 [1,3.8,2.4,.42],lapis if j==1 else silk,4,10)
        tube('Lapel trim',[lapel(s*x,y,6) for x,y in [(53,512),(44,542),(35,572),(28,602)]],1.8,gold,4,9)
    group('Hips')
    # Split, overlapping skirt panels drawn over a flared base.
    def skirt(a,q,extra=0):
        w=88+51*q**.73;d=72+29*q+extra+3*sin(7*a+q)*q
        return 6+w*sin(a),647+q*(68+6*cos(a*3)),d*cos(a)
    # Keep the inner layer beneath the longer side panels even at the outward flare.
    def lining(a,q):
        x,y,d=skirt(a,q)
        return x*(.94-.17*q),y+q*7,d*(.86-.12*q)
    grid('Under robe',[[lining(a,q/19) for a in angles(66)] for q in range(20)],deep)
    for start,end,drop,ma in [(-1.64,-.25,22,silk),(.69,1.64,21,silk),(-.10,.56,47,lapis)]:
        def flap(t,q):
            a=start+(end-start)*t
            x,y,d=skirt(a,q,6)
            fold=sin(pi*q)*sin(2*pi*t+q)*3
            return x+q*7,y+q*(drop+8*sin(pi*t)-6*cos(a*3)),d+9*q+5+fold
        grid('Tabard',[[flap(j/24,i/25) for j in range(25)] for i in range(26)],ma,
             closed=False,caps=False,front=(0,0,1),thick=4)
        for t in (0,1):tube('Gold braid',[flap(t,q/20) for q in range(21)],2.55,gold,1,9)
        tube('Hem',[flap(j/28,1) for j in range(29)],3.15,gold,1,10)
    loft('Sash',[(596,76,60,8),(602,81,65,8),(633,82,65,8),(654,86,67,8)],wine,n=52)
    for j in range(4):
        def sash(a,k):
            return 8+(81+j*1.6+k)*sin(a),599+13*j+k*13+3*sin(a*2+j), (66+j+k)*cos(a)
        grid('Wrapped silk',[[sash(a,k) for a in angles(64)] for k in [0,.16,.78,1]],red if j!=2 else wine,caps=False,thick=2)
    tube('Belt strap',[(-14,625,76),(-27,652,98),(-50,678,108),(-76,689,100),(-91,679,78)],[7,7,9,10,5],hide,5,13)
    for i in range(3):
        oval('Knot',(-75+i*3,677+i*7,106),(21-i*3,7,7),hide,(0,0,-12),23,10)
    medal(39,621,70,19)

def cloak():
    group('Chest')
    # Raised collar swept out from the nape, then turned forward under the jaw.
    for s in [-1,1]:
        def collar(t,q):
            a=1.45*t
            x=9+s*((107+32*q)*sin(a))
            y=507-14*t-q*(105-85*t*t)
            d=-106*cos(a)-22+q*(-24+33*t)
            return x,y,d
        grid('High collar',[[collar(j/42,i/16) for j in range(43)] for i in range(17)],red,closed=False,caps=False,front=(0,0,1),thick=8,bev=1.3)
        tube('Collar piping',[collar(i/40,1) for i in range(41)],2.6,vermilion,1,9)
        # Face of the turned-up collar, with a folded return to the breast fastener.
        path=[(-38,492),(-68,414),(-109,406),(-135,431),(-145,445),(-100,461),(-52,493),(-28,516)] if s<0 else [(49,512),(93,408),(132,418),(160,434),(178,451),(145,464),(108,491),(78,521)]
        def fold(x,y):
            return x,y,18+(y-448)*.65+14*sin((x-s*50)*.027)
        panel('Turnback',path,red,fold,9,1.3,6)
        a=[(-9,521,80),(-39,499,80),(-82,481,70),(-113,483,46),(-132,503,15),(-126,514,-45),(-93,492,-104),(-40,480,-123),(0,481,-125)] if s<0 else [(72,528,70),(91,515,71),(104,509,57),(116,506,23),(114,511,-43),(92,489,-104),(38,480,-124),(0,481,-125)]
        def mantle(t,q):
            x,y,d=curve(a,t)
            return x,y+q*19,d+(9*cos(q*pi/2)+3)*(1 if t<3 else -1)
        rows=[[mantle(j/6,i/10) for j in range((len(a)-1)*6+1)] for i in range(-10,11)]
        grid('Shoulder mantle',rows,red,closed=False,caps=False,thick=10,front=(0,-1,.3))
        for q,r,ma in [(.42,2,gold),(.93,2.8,wine)]:
            tube('Shoulder binding',[mantle(j/6,q) for j in range((len(a)-1)*6+1)],r,ma,1,8)
        if s>0:
            tube('Embroidered edging',[(78,539,92),(96,532,83),(112,525,63),(117,522,35),(118,519,14)],1.9,gold,5,8)
        x=-13 if s<0 else 79
        for y in [524,539]:
            tube('Fastener',[(x,y-3,101 if s>0 else 92),((x+38)/2,y-1,94),(38,y+2,96)],2.7,gold,3,8)
        medal(x,523,96 if s>0 else 84,13)
    medal(38,533,96,18,True)
    group('Cape00')
    # Uneven hem and travelling accordion folds across the entire back.
    def at(t,q):
        a=t*1.56
        pleat=(sin(13*a+.5+q*1.4)*15+cos(6*a-q*.9)*12+cos(20*a+.7)*4)*(.46+q*.69)
        wind=8*q*q+14*q*sin(q*5)+29*q*max(0,t)**3
        w=111+118*q**1.35+43*sin(pi*q*.91)**3+16*q*sin(pi*q*1.6)+pleat*.43
        x=6+wind+w*sin(a)
        y=475+q*(312+10*sin(8*a+.4)+8*cos(15*a)-18*t-38*max(0,t)**6+18*abs(t)**16)
        d=-32-(89+98*q)*cos(a)-42*q-pleat+14*t
        return x,y,d
    cloth=grid('Cloak of Levitation',[[at(j/74,i/60) for j in range(-74,75)] for i in range(61)],
               red,closed=False,caps=False,thick=5.8,front=(0,0,-1))
    cloth.data.materials.append(wine)
    for p in list(cloth.data.polygons)[60*148:120*148]:p.material_index=1
    for s in [-1,1]:
        tube('Rolled selvage',[at(s,i/60) for i in range(61)],3.32,red,1,9)
        tube('Woven border',[at(s*.972,i/60) for i in range(61)],1.13,vermilion,1,7)
    tube('Hem',[at(j/74,1) for j in range(-74,75)],3.25,red,1,9)
    # Embroidered motif on the reverse follows the pleats of the fabric.
    for s in [-1,1]:
        for offset in [0,.014]:
            def stitch(t,q):
                x,y,d=at(s*(t+offset),q)
                return x,y,d-1
            points=[(0,.09),(.22,.19),(.31,.28),(.24,.38),(.10,.43),(.05,.37),(.16,.33),(.29,.49),(.45,.69),(.65,.79),(.91,.91)]
            tube('Brocade',[stitch(*u) for u in interpolate(points,12)],1.55 if offset==0 else .86,vermilion,1,6)
        tube('Brocade',[at(s*j/80,.962) for j in range(81)],1.7,vermilion,1,6)

def leg(s,k):
    group('Thigh_'+k)
    def gather(x,y,d):
        r=1+.046*cos(.114*x+s*.033*y)*exp(-((y-781)/29)**2)
        return s*62+(x-s*62)*r,y,d*r
    loft('Trousers',[(660,30,30,40*s),(698,41,39,43*s),(736,51,48,52*s),(770,62,60,62*s),
         (789,53,50,62*s),(807,37,39,62*s),(811,26,26,62*s)],silk,n=52,k=5,power=.85,fn=gather)
    for j in range(2):
        tube('Gather',[(s*x,y-j*4,d) for x,y,d in [(23,784,33),(39,796,40),(68,800,37),(94,795,33),(112,781,31)]],[1,4,4,3,1],silk,3,8)
    group('Shin_'+k,(62*s,797,0))
    loft('Boot leg',[(-12,33,38),(0,34,36),(17,30,31),(49,26,28),(63,29,30)],boot,n=36)
    for h in [3,20,45]:
        loft('Boot strap',[(h-3,31 if h<30 else 27,35 if h<30 else 30),(h,35 if h<30 else 30,38 if h<30 else 32),(h+7,34 if h<30 else 29,37 if h<30 else 31)],hide if h!=45 else boot,k=2)
    box('Boot tongue',(s*12,22,32),(13,36,7),hide,2,(0,0,-s*9))
    oval('Stud',(s*12,12,36),(3,3,2),brass,n=12,h=6)
    group('Foot_'+k,(62*s,850,0))
    loft('Vamp',[(-18,24,26),(-1,30,37,3*s,9),(9,35,55,12*s,22),(17,40,65,17*s,32),(31,42,66,19*s,33),(37,40,63,19*s,34)],boot,n=44,power=.82)
    loft('Welt',[(34,41,66,19*s,33),(36,42,67,19*s,33),(41,41,65,19*s,33),(44,37,60,19*s,33)],sole,power=.8)
    tube('Toe welt',[(s*x,y,d) for x,y,d in [(-20,25,48),(-12,16,75),(12,11,81),(33,14,81),(54,26,54)]],1.35,hide,4,8)
    for j in range(3):
        tube('Lace',[(s*x,y+j*4,d+j*5) for x,y,d in [(-16,3,45),(4,0,48),(22,1,44)]],1.65,hide,3,8)


arms={'R':((-89,525,6),(-129,560,67),(-175,558,134)),
      'L':((86,526,4),(92,597,13),(113,661,45))}
def arm(k):
    a,b,c=arms[k]
    group('UpperArm_'+k)
    sleeve('Sleeve',a,b,[(-.33,12),(-.21,29),(.08,41),(.42,39),(.76,36),(.94,37),(1.2,22)],silk,n=36)
    for i in [0,.28,.74]:cuff(a,b,i,40-i*3,silk,.046)
    group('Forearm_'+k)
    sleeve('Bell sleeve',b,c,[(-.41,12),(-.22,29),(.05,36),(.28,38),(.4,36),(.59,40),(.76,43 if k=='R' else 32),(.98,42 if k=='R' else 27)],silk,n=38)
    if k=='R':
        for t,r,m in [(.65,41,deep),(.71,44,brass),(.77,45,gold),(.86,46,brass),(.93,46,gold),(.995,46,red)]:
            cuff(b,c,t,r,m,.058)
        sleeve('Lining',b,c,[(.99,44),(1.03,44),(1.04,32),(1.045,25)],wine)
        sleeve('Under cuff',b,c,[(1.05,31),(1.06,30),(1.07,21)],deep)
        group('Hand_R')
        tube('Palm',[(-171,557,129),(-182,546,148),(-196,540,161),(-210,534,165)],
             [16,20,19,12],skin,4,20)
        oval('Open hand',(-201,535,164),(32,20,22),skin,(0,0,17),30,16)
        tube('Thumb',[(-178,544,161),(-177,528,168),(-173,516,165),(-171,507,160),(-172,502,160)],[10,10,9,7,1],skin,5,14)
        for j in range(4):
            x=-232+13*j;v=[508,505,500,509][j];z=170+j*4
            group('Digit%d_R'%j)
            tube('Finger',[(x+14,540,164),(x+3,536,z),(x,527,z+4),(x+1,v+9,z+5),(x+4,v+3,z+1),(x+6,v,z-3),(x+7,v,z-6)],
                 [7,8,7.8,7.5,6.8,5.3,.75],skin,4,14)
            oval('Nail',(x+2,v+10,z+12),(4.2,5,1.3),skin,(0,0,11),14,8)
    else:
        for i in range(6):cuff(b,c,.36+i*.123,38-2*i,gold if i%2 else brass,.087)
        group('Hand_L')
        oval('Fist',(121,680,51),(20,25,24),skin,(0,0,-13),28,16,power=.85)
        for i in range(4):
            x=108+i*9
            tube('Curled finger',[(x,676,57),(x,685,66),(x-2,695,64),(x-3,699,55),(x-4,695,48)],
                 [5.4,6.5,6.4,5.7,2],skin,4,12)
        tube('Thumb',[(122,671,64),(114,674,71),(110,680,76),(105,687,73),(106,691,69)],[10,11,10,7,1],skin,4,16)

def spell():
    # Axially separated rings, open cells, moving central aperture and orbiting sparks.
    for joint in ['Mandala','Wheel','Halo']:
        group(joint,(-226,451,147))
        def band(r,w,h,ma):
            grid('Arcane ring',[[(u*cos(a),u*sin(a),d) for a in angles(84)]
                 for u,d in [(r-w,h-1),(r+w,h-1),(r+w,h+1),(r-w,h+1),(r-w,h-1)]],ma,caps=False)
        if joint=='Mandala':
            oval('Radiance',(0,0,0),(24,24,7),core,n=40,h=15)
            for r,w,h,m in [(26,2,1,fire),(33,5,0,orange),(36,1.4,3,fire),(61,4,-1,orange),(66,2.4,-1,fire)]:
                band(r,w,h,m)
            for a in angles(12):
                tube('Spoke',[(u*cos(a),u*sin(a),1) for u in [36,56]],1.72,fire,1,8)
        elif joint=='Wheel':
            band(46,8,-2,orange)
            band(54,2.2,3,fire)
            for a in angles(12):
                tube('Seal',[(u*cos(a),u*sin(a),4) for u in [36,55]],1.65,fire,1,7)
                oval('Glyph',(60*cos(a),60*sin(a),2),(2.25,2.25,1.5),fire,n=9,h=6)
        else:
            band(74,1.2,0,fire)
            for j in range(2):
                ring('Square of protection',[(88*cos(a+j*pi/4),88*sin(a+j*pi/4),0) for a in angles(4)],1.9,fire)
            for i,a in enumerate(angles(36)):
                r=80+(i*19)%27
                tube('Spark',[(r*cos(a+b),r*sin(a+b),i%9*3-11) for b in [0,.024,.024+.012*(i%6)]],[.42,1.24,.15],core if i%4==0 else fire,1,6)
    group('Portal',(0,434,-302))
    for r,w,m in [(324,2.4,fire),(331,1,core),(336,1.2,orange)]:
        ring('Sling ring',[(r*cos(a),r*sin(a),0) for a in angles(128)],w,m)
    rng=random.Random(855)
    for a in angles(200):
        r=rng.uniform(322,343);v=rng.uniform(10,76);h=rng.uniform(-21,21)
        tube('Cinder',[((r+v*t)*cos(a+.12*t),(r+v*t)*sin(a+.12*t),h*t) for t in (0,.4,1)],
             [.36,rng.uniform(.9,2.15),.14],fire if v<51 else orange,1,5)
    group('Ray',(-226,451,147))
    for j in range(4):
        tube('Eldritch bolt',[(j*3*cos(t*13+j*2),j*3*sin(t*13+j*2),t*120) for t in np.linspace(0,1,34)],
             5.2 if j==0 else 1.65,core if j==0 else fire,1,9)

def weights(body,f):
    root=body.vertex_groups['Cape00']
    lists=[[] for i in range(11)]
    for v in body.data.vertices:
        if v.groups[0].group==root.index:
            i=int((f.floor-v.co.z/(f.scale*S)-478)/30)
            if i>0:lists[min(i,10)].append(v.index)
    for i,verts in enumerate(lists):
        if verts:
            root.remove(verts)
            body.vertex_groups.new(name='Cape%02d'%i).add(verts,1,'REPLACE')
    # Colour the nose, cheeks and ear rims on the actual curved surface.
    attr=body.data.color_attributes.new(name='Complexion',type='FLOAT_COLOR',domain='POINT')
    pos=np.empty((len(body.data.vertices),3),'f')
    body.data.vertices.foreach_get('co',pos.ravel())
    x,d,y=(pos/(S*f.scale)).T
    y=f.floor-y
    warm=(.43*np.exp(-(x/19)**2-((y-400)/13)**2)+.23*np.exp(-((abs(x)-86)/38)**2-((y-398)/24)**2))*(d>60)
    rgba=np.ones((len(pos),4),'f')
    rgba[:,:3]=np.array(skin.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value[:3])*(1-warm[:,None]*[0,1.26,1.45])
    attr.data.foreach_set('color',rgba.ravel())
    node=skin.node_tree.nodes.new('ShaderNodeVertexColor');node.layer_name='Complexion'
    skin.node_tree.links.new(node.outputs[0],skin.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])

def model(f):
    palette();B=f.bone
    B('Root',(0,894,0),(0,849,0))
    B('Hips',(0,637,0),(0,596,0),'Root')
    B('Chest',(0,596,0),(0,466,0),'Hips')
    B('Head',(0,461,0),(0,208,0),'Chest')
    face();coiffure();robes();cloak()
    for i in range(11):
        B('Cape%02d'%i,(0,478+i*30,-122),(0,508+i*30,-128),'Chest' if not i else 'Cape%02d'%(i-1))
    for s,k in [(-1,'R'),(1,'L')]:
        B('Thigh_'+k,(s*47,655,0),(s*62,763,0),'Hips')
        B('Shin_'+k,(s*62,763,0),(s*62,850,0),'Thigh_'+k)
        B('Foot_'+k,(s*62,850,0),(s*62,888,0),'Shin_'+k)
        a,b,c=arms[k]
        B('UpperArm_'+k,a,b,'Chest')
        B('Forearm_'+k,b,c,'UpperArm_'+k)
        B('Hand_'+k,c,(c[0]+s*16,c[1]+s*35,c[2]+10),'Forearm_'+k)
        leg(s,k);arm(k)
    for j in range(4):
        x=-232+j*13
        B('Digit%d_R'%j,(x+7,538,166),(x,507,178),'Hand_R')
    for key in ['Mandala','Wheel','Halo','Ray']:
        B(key,(-226,451,147),(-226,451,196),'Hand_R' if key=='Mandala' else 'Mandala')
    B('Portal',(0,434,-302),(0,434,-200),'Hips')
    spell()
    f.elastic['Halo']=(.0001,{})
    f.elastic['Ray']=(.0001,{})
    return [(silk,.36,True),(red,.51,True),(wine,.33,True),(boot,.45,False),(hide,.37,False),(lapis,.31,True),(hair,.08,False)]


def actions(f):
    def pose(nod=0,yaw=0,arm=0,elbow=0,guard=0,lean=0,turn=0,curl=0,sweep=0):
        p=dict(Chest=(lean,0,turn),Head=(nod-lean*.7,0,yaw-turn*.68),
            UpperArm_R=(arm,0,sweep),Forearm_R=(elbow,0,0),Hand_R=(-.53*(arm+elbow),0,0),
            UpperArm_L=(guard*.63,0,0),Forearm_L=(guard*.92,guard*.11,-guard*.34),
            Foot_R=(0,0,-3),Foot_L=(0,0,14),Mandala=(-.47*(arm+elbow)-lean,0,-turn-sweep))
        for i in range(4):p['Digit%d_R'%i]=(curl*(1-i*.085),0,0)
        return p
    def take(name,poses,gust=1,lifts=None,spin=1,**marks):
        end=max(poses)
        clip=performance(name,poses,lifts,name=='Idle',**marks)
        for i in range(end+1):
            t=i/end
            partial=dict(Wheel=(0,spin*360*t,0),Halo=(0,-spin*360*t,0),Portal=(0,360*t,0))
            for j in range(11):
                u=max(0,min(1,(t-j*.021)*1.28))
                wave=sin(pi*u)**2
                partial['Cape%02d'%j]=(-gust*wave*(1.9 if j==0 else .96),.85*sin(tau*u)*wave,.56*wave*cos(tau*u))
            if i in poses:poses[i].update(partial)
            else:clip.partial[i]=partial
        return clip
    tiny=.0001
    f.elastic['Mandala']=(1,{
        'Idle':[(0,1),(20,1.055),(40,.96),(64,1)],
        'Attack':[(0,1),(7,.68),(11,1.24),(16,.85),(20,.52),(29,1)],
        'Cast':[(0,1),(8,.37),(18,1.35),(34,1.18),(44,.69),(54,1)],
        'Block':[(0,1),(7,1.82),(11,1.6),(14,1.84),(25,1)],
        'Move':[(0,1),(7,.78),(20,.44),(34,.83),(40,1)],
        'Hit':[(0,1),(5,.21),(12,.52),(21,1)],
        'Defeat':[(0,1),(8,.65),(13,tiny),(38,tiny)],
        'Victory':[(0,1),(16,1.36),(37,1.08),(50,1)]})
    f.elastic['Halo']=(tiny,{k:[(0,tiny),(a,tiny),(b,1),(c,.94),(d,tiny),(end,tiny)]
        for k,a,b,c,d,end in [('Block',1,6,14,21,25),('Attack',4,9,16,22,29),('Cast',6,16,35,48,54),('Victory',6,17,34,41,50)]})
    f.elastic['Ray']=(tiny,{'Attack':[(0,tiny),(10,tiny),(12,(.43,1.72,.43)),(15,(1.37,5.48,1.37)),(17,(1.38,5.52,1.38)),(20,tiny),(29,tiny)]})
    f.elastic['Portal']=(tiny,{'Cast':[(0,tiny),(6,tiny),(18,.87),(24,1.07),(36,1.03),(49,tiny),(54,tiny)]})
    idle=take('Idle',{0:pose(),16:pose(-5,-9,3,2,2,-1,-2,7),34:pose(-2,-6,-2,2,4,0,-1,-3),
         49:pose(2,4,1,-2,-2,1,1,2),64:pose()},.75)
    move=take('Move',{0:pose(),6:pose(-4,0,-9,3,6,-5),13:pose(6,-6,12,3,13,1,-4,-12),
         24:pose(3,3,5,8,7,-4,-2,-7),34:pose(-5,1,-5,2,0,-6),40:pose()},2.65,
         {0:(0,0,0),6:(0,0,0),13:(0,0,.112),24:(0,.025,.121),34:(0,.008,.012),40:(0,0,0)})
    for i in [13,24]:
        move.keys[i].update(Thigh_L=(16,0,0),Shin_L=(-42,0,0),Foot_L=(-12,0,15),
                            Thigh_R=(-16,0,0),Shin_R=(-10,0,0),Foot_R=(-18,0,-13))
    wind=pose(-4,-9,12,3,35,6,-11,15,12)
    blast=pose(3,0,-5,7,9,-10,11,-16,11)
    attack=take('Attack',{0:pose(),7:wind,12:blast,17:blast,22:pose(5,1,6,-3,8,2,3,7),29:pose()},
                1.94,release=11,impact=17)
    cast=take('Cast',{0:pose(),7:pose(-6,-8,-14,-7,34,-4,-6,10),17:pose(7,-7,14,11,45,2,-7,-13,4),
               26:pose(11,0,17,9,23,3,3,-14,8),36:pose(1,4,6,8,12,0,4,-9),45:pose(-6,-6,-7,0,2,-3),54:pose()},
               2.45,{0:(0,0,0),7:(0,0,0),17:(0,0,.056),26:(0,0,.08),36:(0,0,.06),45:(0,0,0),54:(0,0,0)},
               spin=2,release=17,impact=26)
    brace=pose(-5,0,-7,-2,47,-4,12,9,21)
    block=take('Block',{0:pose(),7:brace,11:pose(-8,-2,-12,1,48,6,9,12,24),15:brace,25:pose()},1.6,impact=8)
    hit=take('Hit',{0:pose(),5:pose(12,9,3,-14,-18,12,-14,16),13:pose(-8,-6,-15,1,12,-8),21:pose()})
    down=pose(-28,-7,-48,-12,-12,-17,6,14)
    defeat=take('Defeat',{0:pose(),6:pose(10,9,11,-5,-11,11,-9),18:down,27:pose(-22,-7,-44,-13,-10,-15,6,16),38:down},.52)
    victory=take('Victory',{0:pose(),9:pose(-4,-7,-8,-3,18,-2,-7),17:pose(8,-6,12,8,34,1,-3,-9,5),
         31:pose(4,4,8,7,39,2,6,-4),42:pose(-6,0,-2,0,23,-4),50:pose()},1.66)
    return [idle,move,attack,cast,block,hit,defeat,victory]

def build():
    return Figure('Strange','bishop','cc-249',894,1.08,.445,1.045,.81).run(model,actions,weights)
