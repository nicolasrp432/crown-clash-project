"""CC-254. Independent portrait rig in coordinates of the supplied 736 x 960 drawing."""
from atelier import *

def palette():
    global skin,rose,mouth,lip,lash,brow,ivory,iris,amber,ink,spark
    global copper,chestnut,umber,shine,berry,lining,binding,leather,welt,coal
    global jersey,russet,seam,blush,steel,metal,glint,ruby,magic,fire,core
    skin=material('CC_Skin','ffd0b6',0,.54)
    rose=material('Blush','b76c5e',0,.55)
    mouth=material('Smile','721f27',0,.5)
    lip=material('Carmine','c54a53',0,.38,.16)
    lash=material('Kohl','260e17',0,.47)
    brow=material('Brow','662c1c',0,.62)
    ivory=material('Sclera','fff9ed',0,.28)
    iris=material('Hazel','763626',.04,.29,.12)
    amber=material('Amber','efa768',.07,.27,.15)
    ink=material('Obsidian','160f19',.035,.25,.045)
    ink.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value=.21
    spark=lamp('Glimmer','fffffa',.9)
    chestnut=material('Auburn','78341f',.03,.54,.07)
    copper=material('Copper','9c4c2d',.045,.52,.06)
    umber=material('Burnt umber','542119',0,.48)
    shine=material('Silk strand','ce8756',.06,.5,.08)
    jersey=material('CC_Cloth','ae5276',0,.65)
    russet=material('Vermilion','bc3d30',0,.48,.04)
    seam=material('Cord','842332',0,.5)
    blush=material('Piping','db7561',.08,.44)
    berry=material('Velvet','860c26',.04,.48,.12)
    lining=material('Satin','651522',.12,.42,.13)
    binding=material('Bias tape','b22837',.17,.39)
    leather=material('Boot','582e23',.04,.49,.11)
    welt=material('Welt','865143',0,.46)
    coal=material('Sole','2e1620',0,.52)
    steel=material('CC_Armor','501322',.67,.33,.23)
    metal=material('Garnet','93273b',.65,.3,.28)
    glint=material('CC_Trim','d38e82',.77,.25,.23)
    ruby=material('Ruby','e41736',.34,.2,.4)
    magic=lamp('Chaos','c92040',.39)
    fire=lamp('Aura','ff4563',1.03)
    core=lamp('Corona','ffd5cc',2.28)

def face():
    group('Head')
    prof=[(98,3,7),(111,53,56),(145,87,86),(194,100,98),(239,97,96),(268,91,92),
          (293,81,84),(316,61,73),(333,33,50),(340,6,12)]
    def shape(x,y,d):
        if d<0:return x,y,d
        g=lambda a,b:exp(-a*a-b*b)
        d+=11*g(x/10,(y-281)/7)+7*g(x/8,(y-271)/17)+3*g((abs(x)-8)/5,(y-284)/4)
        d+=5*g((abs(x)-53)/24,(y-278)/20)+8*g(x/34,(y-304)/14)
        d-=7*g((abs(x)-47)/25,(y-246)/23)+1.4*g(x/21,(y-305)/3)
        return x,y,d
    def front(x,y):
        w,d=sample(prof,y)
        return shape(x,y,d*sqrt(max(.001,1-(x/w)**2)))[2]
    loft('Face',prof,skin,n=152,k=9,fn=shape)
    for s in (-1,1):
        oval('Ear',(s*90,262,0),(14,26,12),skin)
        oval('Concha',(s*94,264,9),(8,16,5),rose)
        oval('Nostril',(s*6,285,front(s*6,285)),(2,.92,1),rose,n=14,h=8)
        def lid(x):return 247-.09*(x-49)
        def eye(x,y):return front(x,y)+2+10*max(0,1-((x-49)/27)**2-((y-lid(x))/21)**2)
        def lens(cx,cy,w,h,ma,z,slant=False):
            def pt(t,a):
                x=cx+w*t*cos(a)
                y=(lid(x) if slant else cy)+h*t*sin(a)*(1-.22*cos(a)**2 if slant else 1)
                return s*x,y,eye(x,y)+z
            grid('Eyes',[[pt(t,a) for a in angles(40)] for t in [.001,.24,.46,.64,.8,.93,1]],ma,caps=False,front=(0,0,1),thick=.73)
        lens(49,247,26,20,ivory,0,True)
        lens(46,246,18.3,19.3,ink,.91)
        lens(46,247,16.3,17.2,iris,1.61)
        for i in range(25):
            a=.21+i*.113
            tube('Iris',[(s*(46+r*cos(a)),247+r*sin(a),eye(46+r*cos(a),247+r*sin(a))+2.07) for r in (9,13,16)],[.15,.62,.08],amber,2,5)
        lens(46,244,11.6,12.9,ink,2.4)
        for x,y,r in [(46+s*6,238,3.8),(46-s*6,241,1.45),(43,259,.91)]:
            oval('Catch light',(s*x,y,eye(x,y)+3.6),(r,r,1.25),spark,n=14,h=8)
        for b in (-1,1):
            line=[(49+26*cos(a),lid(49+26*cos(a))+b*20*sin(a)*(1-.22*cos(a)**2)) for a in [pi*i/22 for i in range(23)]]
            tube('Painted lid',[(s*x,y,eye(x,y)+1.2) for x,y in line],
                 [(.75+3.55*(1-i/23)**.5) if b<0 else (.25+.84*(1-i/23)) for i in range(23)],lash,2,8)
        for j in range(4):
            tube('Lashes',[(s*x,y,front(x,y)+4) for x,y in [(72-2*j,237-j*2),(78-3*j,235-j*2),(84-4*j,228-j*2)]],[2.25,1.48,.08],lash,4,8)
        tube('Brow',[(s*x,y,front(x,y)+1.9) for x,y in [(19,222),(25,219),(43,213),(63,207),(76,214),(81,220)]],[.84,4.35,4.35,3.5,1.59,.18],brow,6,10)
    for points,r,m in [([(-22,305),(-9,301),(0,302),(9,301),(22,305)],[.3,3.65,2.6,3.65,.3],lip),
                       ([(-20,306),(0,309),(20,306)],[.26,3.7,.26],lip),
                       ([(-23,305),(-10,305),(0,305),(10,305),(23,305)],[.18,1,1.2,1,.18],mouth)]:
        tube('Cupid bow',[(x,y,front(x,y)+2) for x,y in points],r,m,6,10)
    tube('Gleam',[(-8,308,front(-8,308)+5.4),(-4,308,front(-4,308)+5.9),(1,308,front(1,308)+5.9)],[.1,.56,.11],ivory)

def diadem():
    group('Head')
    # The tines are curved shells with raised, tapering ridges wrapping the temples.
    edge=[(3,197),(16,166),(35,143),(61,128),(82,125),(96,110),(104,63),(104.8,87),(108,116),(108,153),
          (113,182),(112,208),(99,250),(87,284),(75,294),(85,267),(90,224),(87,201),
          (78,185),(66,180),(48,180),(29,185),(16,196),(6,211)]
    ribs=[
        ([(7,207),(22,180),(40,165),(78,142),(97,121),(104,66)],[.3,4,5,5,4,.2]),
        ([(8,196),(28,159),(53,135),(84,127),(96,109)],[.2,3.4,4,3.4,.15]),
        ([(12,200),(39,178),(76,159),(97,140),(105,119)],[.2,4,4.7,4,.3]),
        ([(20,190),(49,176),(81,170),(99,161),(108,140)],[.2,3.9,5,3.9,.2]),
        ([(57,178),(87,177),(102,174),(109,159)],[.3,3,3.4,.34]),
        ([(67,180),(93,187),(106,181),(111,174)],[.2,3.6,3,.1]),
        ([(75,182),(89,196),(95,229),(88,275),(77,293)],[.1,2.7,3.8,2,.25])]
    for s in (-1,1):
        def at(x,y,h=0):
            return s*x,y,111-.0058*x*x-.0011*(y-188)**2+max(0,y-229)*.14+h
        panel('Diadem',edge,steel,at,7,1.25,4)
        for j,(path,r) in enumerate(ribs):
            tube('Fluted silver',[at(x,y,1.2) for x,y in path],r,metal,7,12)
            tube('Edge light',[at(x,y-1.42,1.3+w*.88) for (x,y),w in zip(path,r)],[v*.27 for v in r],glint,7,7)
        tube('Outline',[at(x,y,1.2) for x,y in edge[8:15]],[.25,1.45,1.63,1.5,1,.92,.17],glint,5,7)
        for x,y in [(61,134),(92,125),(102,164)]:
            oval('Inlay',at(x,y,5),(5.5,2.8,2.5),ruby,(0,0,-s*28),n=14,h=8,power=.8)
        tube('Key',[at(x,y,1) for x,y in [(4,186),(10,166),(26,150),(43,138)]],[1,3.8,3,0.2],glint,6,9)
    panel(' keystone',mirror([(0,152),(21,154),(14,179),(0,202)]),metal,lambda x,y:(x,y,112-abs(x)*.12),6,.74,4)
    for s in [-1,1]:
        tube('Bezel',[(0,155,113),(s*9,166,115),(s*6,181,115),(0,198,113)],[1.3,2.1,1.9,.22],steel,4,9)
    for y,h in [(160,4),(178,10)]:
        oval('Garnet',(0,y,117),(h*.52,h,h*.49),ruby,n=12,h=8,power=1.38)
        oval('Facet',(-1.5,y-h*.29,117+h*.445),(.9,h*.21,.65),spark,n=9,h=6)


def hair():
    group('Hair')
    loft('Centre part',[(99,18,8,0,53),(125,62,18,0,66),(147,62,20,0,71),
         (154,35,16,0,78),(162,4,8,0,87)],chestnut,48,3)
    loft('Hair mass',[(84,10,9,0,-12),(98,59,55,0,-17),(148,100,92,0,-22),
         (203,115,98,0,-28),(284,112,71,0,-56),(358,109,55,0,-82),(389,66,33,0,-93),(398,13,9,0,-93)],umber,54,4)
    def lock(path,r,m,detail=True):
        # Dark valleys cut longitudinal grooves into the curved sections.
        pts=interpolate(path,5)
        rows=[]
        for i,p in enumerate(pts):
            t=(pts[min(len(pts)-1,i+1)]-pts[max(i-1,0)]).normalized()
            u=t.cross(V((0,0,1))).normalized()
            v=u.cross(t)
            radius=curve([(v,0) for v in r],i/5)[0]
            rows.append([p+radius*(1+.06*sin(a*7+i*.15)+.025*cos(a*13-i*.08))*(u*cos(a)+v*.77*sin(a)) for a in angles(24)])
        grid('Marcel',rows,m)
        if detail:
            for j in (4,8):
                tube('Silk',[row[j] for row in rows],[.07+.88*sin(pi*i/(len(rows)-1))**.45 for i in range(len(rows))],shine if j==4 else umber,1,6)
    for s in (-1,1):
        for j in range(6):
            # Centre part, root lift and combed ridges disappearing behind the circlet.
            path=[(1,155-j*10,89-j*12),(9,133-j*8,86-j*12),(36,119-j*6+s*3*cos(j),76-j*12),
                  (69,132-j*6,55-j*12),(94,159-j*4,32-j*13),(104,205,20-j*11),(100,242,14-j*11)]
            lock([(s*x,y,d) for x,y,d in path],[3,12,15,16,15,11,4],copper if j%2==0 else chestnut,j in (1,3))
        for j in range(8):
            a=(j+.47)*pi/16
            x=133*sin(a)
            points=[(s*2,98,-30),(s*x*.55,111,-65*cos(a)-22),(s*x*.8,157,-91*cos(a)-32),
                    (s*x*.87,223,-116*cos(a)-26)]
            for q in range(6):
                b=j*.76+q*1.88+s
                points.append((s*(x+14*sin(b)+q*1.4),261+q*31+8*cos(j),-37-117*cos(a)+13*cos(b)-q*5))
            lock(points,[5,23,27,29,25,26,23,18,14,.32],[copper,chestnut,umber,chestnut][j%4],False)
        # Fine plait on the parting.
        rootpath=[(s*7,122,93),(s*20,110,89),(s*44,106,82),(s*68,118,69),(s*83,132,56)]
        for v in range(3):
            tube('Crown braid',[curve(rootpath,k/13)+V((0,2.4*sin(k*.95+v*tau/3),2.3*cos(k*.95+v*tau/3))) for k in range(53)],2.14,[umber,copper,chestnut][v],1,6)
        for j in range(3):
            p=[(81,145,27),(104,180,16),(111,221,17),(133,267,25),(123,310,36),
               (138,343,39),(131,369,46),(151,377,46),(161,362,49)]
            path=[(s*(x+j*4+sin(i*1.9+j*2+s)*9-10*max(0,i-5)*j),y-6*s-17*j+10*sin(j+i+s),d-24*j-8) for i,(x,y,d) in enumerate(p)]
            lock(path,[4,13,15,16,15,14,8,4,.13],chestnut if j!=1 else copper)
        lock([(s*x,y,d) for x,y,d in [(106,192,-1),(119,231,3),(145,262,-6),(132,304,-9),(143,327,1),(161,318,7),(157,307,4)]],[2,9,7,9,5,3,.2],copper,True)
        lock([(s*x,y+s*8,d) for x,y,d in [(107,212,7),(125,261,8),(120,313,22),(146,344,12),(165,349,12),(180,336,19)]],[2,9,11,8,4,.1],chestnut,True)
        path=[(s*105,208,34),(s*109,244,42),(s*98,282,48),(s*108,311,48),(s*100,345,57),(s*112,368,60)]
        for j in range(3):
            tube('Braid',[curve(path,i/15)+V((4.8*sin(i*.88+j*tau/3),0,3.8*cos(i*.88+j*tau/3))) for i in range(76)],3.7,[umber,copper,chestnut][j],1,8)
        oval('Tie',path[-1],(7,6,6),glint)
        lock([path[-1],(s*119,385,57),(s*111,400,58),(s*95,398,49)],[5,11,8,.1],copper,False)

def torso():
    group('Chest')
    loft('Neck',[(302,23,23),(353,24,24),(382,35,27)],skin)
    profile=[(346,20,20),(355,55,29),(375,73,36),(398,67,43),(419,59,45),(452,50,35),
             (471,51,36),(500,65,41),(527,68,42),(548,60,37),(563,27,20),(577,3,7)]
    def cut(x,y,d):
        return x,y,d+(6*exp(-((abs(x)-26)/19)**2-((y-413)/20)**2) if d>0 else 0)
    loft('Bodice',profile,jersey,60,4,fn=cut)
    def fit(x,y,h=0):
        w,d=sample(profile,y)
        return cut(x,y,d*sqrt(max(.001,1-(x/w)**2))+h)
    def top(t):return 406-27*sin(pi*abs(t)*.77)
    def front(t,q):
        y=top(t)+(571-79*abs(t)**1.39-top(t))*q
        w,d=sample(profile,y)
        return fit(w*.975*t,y,2.1)
    grid('Scarlet corset',[[front(j/36,i/38) for j in range(-36,37)] for i in range(39)],russet,closed=False,caps=False,front=(0,0,1),thick=2)
    tube('Neckline',[front(j/36,0) for j in range(-36,37)],1.25,blush,1,8)
    for s in (-1,1):
        for t,h,m in [(.57,3,seam),(.60,3.1,blush),(.98,2.3,binding)]:
            p=[front(s*t,q/30) for q in range(31)]
            tube('Cording',[(x,y,d+h-2) for x,y,d in p],.94,m,1,6)
        tube('Edging',[front(s*j/36,1) for j in range(37)],1.48,seam,1,7)
        tube('Tabs',[(s*45,512,38),(s*55,499,33),(s*62,490,18),(s*61,490,-12)],[3.1,6.6,6,4],russet,5,11)
        oval('Rivet',(s*48,503,40),(2.65,2.65,1.66),glint)
    loft('Cowl',[(333,35,27),(338,62,38),(344,73,41),(353,75,42),(365,58,40),(369,14,24)],lining,52,3)
    for s in (-1,1):
        tube('Mantle',[(s*19,354,44),(s*48,344,39),(s*73,354,19),(s*87,376,-3),(s*94,413,-27),(s*93,435,-48)],[3,9,9,7,5,.23],berry,6,12)
    # Layered velvet drape round the collar.
    for i in range(4):
        path=[(x,345+i*6+5*cos(x*.068)-i*.072*abs(x)+10*(x/80)**6,47-abs(x)**2*.008-i*.3) for x in range(-80,81,4)]
        tube('Drape',path,[4+2.6*(abs(x)/80)**3 for x in range(-80,81,4)],berry if i%2 else lining,1,11)
        tube('Satin welt',[(x,y+1,d+4) for x,y,d in path],.84,binding,1,7)

def cape():
    group('Cape00')
    def at(t,q):
        a=t*(1.71+q**3*.52)
        pleat=(20*sin(11*a+.75+q*2)+14*cos(6*a-q)+7*cos(18*a-.9))*(.34+q*.81)
        w=88+142*q**1.65+63*exp(-((q-.8)/.21)**2)+pleat*(.85-.72*t**6)+7*q*sin(5*t)
        x=sin(a)*w+q*9*sin(q*7.2)
        y=349+q*(409+14*sin(a*9)+14*cos(a*3+1)-27*abs(t)**6-26*t**7-37*abs(t)**24)
        d=-25-(50+160*q)*cos(a)-42*q-pleat*(1-.79*t**8)+18*t*q
        return x,y,d
    cloth=grid('Velvet mantle',[[at(j/66,i/58) for j in range(-66,67)] for i in range(59)],
            berry,closed=False,caps=False,thick=5,front=(0,0,-1))
    cloth.data.materials.append(lining)
    for p in list(cloth.data.polygons)[58*132:116*132]:p.material_index=1
    for s in (-1,1):
        tube('Mantle piping',[at(s,i/58) for i in range(59)],3.3,berry,1,9)
        tube('Mantle stitch',[at(s*.975,i/58) for i in range(59)],1.26,binding,1,7)
        # Separate curved tails hang from the belt in front of the cloak.
        def tail(u,q):
            x=49+102*q+9*sin(q*pi*1.25)-13*q**9+u*(13+10*sin(q*pi)**.8)
            y=509+q*278-u*(23+43*q)
            d=42-78*q+52*sin(pi*q)-u*(23+84*q)+15*sin(q*9+u*3)*q
            return s*x,y,d
        grid('Tasset',[[tail(j/14,i/39) for j in range(15)] for i in range(40)],russet,closed=False,caps=False,thick=4,front=(0,0,1))
        for u,r,m in [(0,2.7,seam),(.09,1,blush),(1,1.9,seam)]:
            tube('Tasset binding',[tail(u,i/39) for i in range(40)],r,m,1,7)
    tube('Scallops',[at(j/66,1) for j in range(-66,67)],2.8,binding,1,8)


def leg(f,s,k):
    lift=18 if s<0 else 0
    hip=(s*31,534,0);knee=(s*28,691-lift*.38,s*18);ankle=(s*22,811-lift,s*26-14)
    B=f.bone
    B('Thigh_'+k,hip,knee,'Hips')
    B('Shin_'+k,knee,ankle,'Thigh_'+k)
    B('Foot_'+k,ankle,(s*24,870-lift,ankle[2]+37),'Shin_'+k)
    group('Thigh_'+k)
    sleeve('Tights',hip,knee,[(-.17,25),(-.05,35),(.16,41),(.42,39),(.75,30),(.95,25),(1.05,23)],jersey,44)
    group('Shin_'+k)
    oval('Knee',knee,(23.8,29,24),jersey,n=28,h=16)
    sleeve('Calf',knee,ankle,[(-.06,23),(.26,26),(.58,21),(.92,15)],jersey,32)
    boot=[(.22,26),(.24,27),(.29,26),(.34,27),(.52,25),(.71,21),(.81,18),(.86,20),(.88,18),(.92,18),(.94,21),(.97,18),(1.07,18)]
    sleeve('Riding boot',knee,ankle,boot,leather,32)
    cuff(knee,ankle,.245,27.6,welt,.018)
    at=axis(knee,ankle)
    for j in range(3):
        tube('Wrinkles',[at(.81+.07*j+.027*sin(a*2+j),a,19.5+cos(a*3+j)) for a in angles(31)+[0]],1.3,leather,1,7)
    for a in [0,pi]:
        tube('Quarter seam',[at(t,a,r+.13) for t,r in boot],.85,welt,1,6)
    group('Foot_'+k,ankle)
    loft('Vamp',[(-8,17,17),(12,18,18),(31,20,20,0,9),(47,20,25,0,25),(60,19,21,0,36),(74,14,15,0,40),(79,2,6,0,42)],leather,36,4)
    oval('Outsole',(0,42,12),(21,42,8),coal,(39,0,0),n=32,h=16,power=.74)
    oval('Heel',(0,14,-9),(16,14,11),coal,(25,0,0),power=.46)
    tube('Toe welt',[(19*sin(a),48+3*cos(a),25+24*cos(a)) for a in angles(32)+[0]],1.1,welt,1,7)

centres={'R':(-174,458,198),'L':(174,309,178)}
def arm(f,s,k):
    right=s<0
    a=(s*65,380,0)
    b=(-113,437,55) if right else (145,390,59)
    c=(-139,448,140) if right else (162,350,137)
    palm=(-157,453,163) if right else (169,323,152)
    f.bone('UpperArm_'+k,a,b,'Chest')
    f.bone('Forearm_'+k,b,c,'UpperArm_'+k)
    f.bone('Hand_'+k,c,palm,'Forearm_'+k)
    group('UpperArm_'+k)
    oval('Cap',a,(26,23,26),jersey,n=32,h=16)
    sleeve('Sleeve',a,b,[(-.12,18),(.05,24),(.2,23),(.48,19),(.72,18),(.94,16),(1.05,15)],jersey,34)
    group('Forearm_'+k)
    oval('Elbow',b,(16,17,16),jersey)
    sleeve('Forearm',b,c,[(-.03,13),(.16,18),(.38,17),(.69,14),(.87,12),(1.02,12)],jersey,32)
    for i in [0,1]:
        cuff(b,c,.8+.09*i,14.4-i*.64,russet,.05)
    cuff(b,c,.9,14.2,blush,.013)
    group('Hand_'+k)
    sleeve('Glove',c,palm,[(-.16,12),(0,13),(.35,13),(.6,15),(.93,16)],russet,26)
    oval('Palm',palm,(18,13,16),russet,n=24,h=15,power=.78)
    digits=([ [(-151,453,173),(-146,459,181),(-141,466,186),(-142,471,187)],
              [(-161,457,173),(-172,456,187),(-178,461,196),(-181,472,201)],
              [(-168,454,169),(-179,453,183),(-188,458,191),(-193,471,193)],
              [(-168,448,164),(-180,448,177),(-188,449,184),(-195,457,187)],
              [(-164,446,161),(-174,442,168),(-180,441,175),(-187,445,177)] ] if right else [
              [(157,328,156),(150,320,165),(142,320,171),(137,325,172)],
              [(157,315,155),(155,301,160),(157,287,166),(159,275,166)],
              [(166,313,155),(166,301,163),(168,304,175),(168,311,177)],
              [(175,314,154),(178,303,160),(177,306,171),(176,312,173)],
              [(182,317,151),(188,308,156),(194,299,158),(201,289,159)] ])
    for j,pts in enumerate(digits):
        name='Digit%d_'%j+k
        f.bone(name,pts[0],pts[1],'Hand_'+k)
        group(name)
        r=[5.7,5.1,4.7,4.35,3.8][j]
        tube('Finger',pts,[r,r*.94,r*.79,r*.55],skin,5,10)
        oval('Fingertip',pts[-1],(r*.55,)*3,skin,n=10,h=6)
        tube('Glove edge',[pts[0],V(pts[0]).lerp(V(pts[1]),.6),pts[1]],[r*1.16,r*1.12,r],russet,3,10)

def chaos(f,s,k):
    x,y,d=centres[k]
    name='Hex_'+k
    f.bone(name,(x,y,d),(x,y,d+46),'Hand_'+k)
    group(name,(x,y,d))
    # Braided tapered flares that can be animated from the hand even without the viewer.
    for j in range(9):
        def flame(t,u):
            a=s*(tau*j/9+t*(2.55+.67*sin(j*9)))
            r=55+5*sin(a*3+j*2.7)+5*cos(a*2+j*1.17)+17*t**7
            w=(6.8+3*cos(j*2))*(sin(pi*t)**.73+.012)
            r+=u*w
            return (r*cos(a),r*sin(a),12*sin(2*a+j*3.7)+u*4+5*cos(3*u+t*4)-s*r*cos(a)*.24)
        grid('Spiral',[[flame(i/30,l/3) for l in range(-3,4)] for i in range(31)],magic if j%3 else fire,closed=False,caps=False,front=(0,0,1),thick=1.6)
        for u,ma in [(.44,core),(-.93,fire)]:
            tube('Energy filament',[V(flame(i/30,u))+V((0,0,2)) for i in range(31)],[.12+sin(pi*i/30)**.73*(1.15 if u>0 else 2) for i in range(31)],ma,1,6)

def weights(body,f):
    verts=body.data.vertices
    xyz=np.empty((len(verts),3),'f')
    verts.foreach_get('co',xyz.ravel())
    x,d,y=(xyz/(S*f.scale)).T
    y=f.floor-y
    warm=(.56*np.exp(-(x/16)**2-((y-280)/11)**2)+.4*np.exp(-((abs(x)-60)/24)**2-((y-281)/21)**2)+.52*np.exp(-((abs(x)-48)/31)**2-((y-231)/11)**2))*(d>29)
    rgba=np.ones((len(verts),4),'f')
    shader=skin.node_tree.nodes.get('Principled BSDF')
    rgba[:,:3]=np.array(shader.inputs['Base Color'].default_value[:3])*(1-warm[:,None]*[0,1.21,1.13])
    attr=body.data.color_attributes.new(name='Complexion',type='FLOAT_COLOR',domain='POINT')
    attr.data.foreach_set('color',rgba.ravel())
    node=skin.node_tree.nodes.new('ShaderNodeVertexColor')
    node.layer_name='Complexion'
    skin.node_tree.links.new(node.outputs[0],shader.inputs['Base Color'])
    for source,stem,start,step,n in [('Hair','Lock',288,34,4),('Cape00','Cape',390,38,10)]:
        src=body.vertex_groups[source]
        lists=[[] for _ in range(n)]
        for v in verts:
            if v.groups[0].group==src.index and y[v.index]>start:
                lists[min(n-1,int((y[v.index]-start)/step))].append(v.index)
        for i,ids in enumerate(lists):
            if ids:
                src.remove(ids)
                body.vertex_groups.new(name=stem+'%02d'%(i+1)).add(ids,1,'REPLACE')

def model(f):
    palette()
    B=f.bone
    B('Root',(0,890,0),(0,830,0))
    B('Hips',(0,533,0),(0,474,0),'Root')
    B('Chest',(0,474,0),(0,348,0),'Hips')
    B('Head',(0,333,0),(0,186,0),'Chest')
    B('Hair',(0,168,-99),(0,288,-88),'Head')
    for j in range(4):
        B('Lock%02d'%(j+1),(0,288+j*34,-88),(0,322+j*34,-88),'Hair' if not j else 'Lock%02d'%j)
    for j in range(11):
        B('Cape%02d'%j,(0,352+j*38,-90),(0,390+j*38,-97),'Chest' if not j else 'Cape%02d'%(j-1))
    face();hair();diadem();torso();cape()
    for s,k in [(-1,'R'),(1,'L')]:
        leg(f,s,k);arm(f,s,k);chaos(f,s,k)
    spell(f)
    return [(jersey,.39,True),(berry,.37,True),(lining,.26,True),(russet,.22,False),
            (leather,.39,False),(chestnut,.10,False),(copper,.08,False)]

def build():
    return Figure('Scarlet','scarlet','cc-254',890,1.12,.46,1.045,.805).run(model,actions,weights)




def spell(f):
    # Crystal spindle and streams of spiralling plasma, launched from the right palm.
    f.bone('Bolt',centres['R'],(-174,458,253),'Hand_R')
    group('Bolt',centres['R'])
    oval('Heart',(0,0,0),(24,24,39),core,n=24,h=15,power=1.27)
    for j in range(7):
        path=[]
        for i in range(35):
            t=i/34
            a=t*7+j*tau/7
            r=5+29*sin(t*pi)
            path.append((r*cos(a),r*sin(a),66-t*128-67*t**5))
        tube('Vortex',path,[.12+5*sin(pi*i/34)**.78 for i in range(35)],fire if j%2 else magic,1,7)
    f.bone('Sigil',(0,386,-263),(0,386,-200),'Hips')
    group('Sigil',(0,386,-263))
    for r,w,ma in [(273,3,fire),(282,1.5,core),(299,4.4,magic),(306,1.4,fire)]:
        ring('Circle',[(r*cos(a),r*sin(a),0) for a in angles(100)],w,ma,6)
    for a in angles(12):
        def pt(t,r,z=1):return (r*cos(a+t),r*sin(a+t),z)
        for s in (-1,1):
            tube('Thorn',[pt(s*u,r) for u,r in [(0,240),(.071,269),(.17,288),(.224,320)]],[.5,4,2,.22],fire,4,6)
            tube('Ray',[pt(0,346),pt(s*.056,298),pt(0,280)],[.4,3.8,.85],core,3,6)
            tube('Seal',[pt(s*.14,276),pt(s*.21,254),pt(s*.31,247)],[.22,2.4,.28],magic,4,6)
        oval('Spark',pt(0,306,4),(5,5,4),core,n=8,h=6)
    f.bone('Ward',(0,399,243),(0,399,282),'Chest')
    group('Ward',(0,399,243))
    for j in range(9):
        a=tau*j/9
        path=[((203+9*cos(t*pi))*cos(a+t),(203+9*cos(t*pi))*sin(a+t),18*cos(9*t)) for t in [i/30 for i in range(32)]]
        for z,r,ma in [(0,6,magic),(5,2,core),(-9,2,fire)]:
            tube('Rampart',[(x,y,d+z) for x,y,d in path],[.12+r*sin(pi*i/31) for i in range(32)],ma,1,6)

def actions(f):
    def p(nod=0,yaw=0,right=0,left=0,turn=0,lean=0,spread=0,curl=0,flight=0):
        pose=dict(Chest=(lean,0,turn),Head=(nod-lean*.7,0,yaw-turn*.72),
           UpperArm_R=(right*.6,-spread*.52,spread*.62),Forearm_R=(right*.4,0,-spread*.72),
           UpperArm_L=(left*.58,spread*.42,-spread*.61),Forearm_L=(left*.42,0,spread*.62),
           Hand_R=(-right*.5,-spread*.5,0),Hand_L=(-left*.6,spread*.3,0),
           Thigh_L=(flight*.6,0,0),Shin_L=(-flight*.83,0,0),Foot_L=(-flight*.26,0,0),
           Thigh_R=(-flight*.41,0,0),Shin_R=(-flight*.79,0,0),Foot_R=(-flight*.3,0,0))
        for k in ['L','R']:
            for j in range(5):pose['Digit%d_'%j+k]=(-curl*(.26 if j==0 else .7+.22*sin(j)),0,0)
        return pose
    def take(name,beats,lifts,gust,turns,**markers):
        end=max(beats)
        clip=performance(name,beats,{t:(0,0,h*.001) for t,h in zip(sorted(beats),lifts)},name in ['Idle','Move'],**markers)
        for i in range(end+1):
            t=i/end
            pose={'Hex_R':(0,turns*t*360,0),'Hex_L':(0,-turns*t*360,0),
                  'Sigil':(0,-t*90,0),'Bolt':(0,t*720,0),'Ward':(0,t*360,0)}
            for j in range(11):
                u=max(0,min(1,(t-j*.016)*1.23))
                wave=sin(pi*u)**2
                pose['Cape%02d'%j]=(-gust*wave*(1.55 if j==0 else .57),.48*gust*sin(tau*u)*wave,.27*gust*wave*cos(tau*u))
            for j in range(4):
                z=sin(pi*t)**2
                pose['Lock%02d'%(j+1)]=(-gust*z*.51,gust*z*.61*sin(8*t-j*.6),.5*gust*z*cos(tau*t))
            if i in beats:beats[i].update(pose)
            else:clip.partial[i]=pose
        return clip
    tiny=.0001
    halo={'Idle':[(0,1),(18,.9),(38,1.07),(60,1)],
          'Move':[(0,1),(11,.61),(27,.71),(40,1)],
          'Attack':[(0,1),(7,.53),(13,1.25),(18,.62),(32,1)],
          'Cast':[(0,1),(10,.6),(26,1.35),(44,1.19),(60,1)],
          'Block':[(0,1),(11,.74),(22,.81),(36,1)],
          'Throw':[(0,1),(16,1.34),(22,.43),(42,1)],
          'Hit':[(0,1),(5,.21),(12,.47),(22,1)],
          'Defeat':[(0,1),(8,.81),(16,tiny),(44,tiny)],
          'Victory':[(0,1),(18,1.26),(34,1.12),(54,1)]}
    for k in ('R','L'):f.elastic['Hex_'+k]=(1,halo)
    f.elastic['Sigil']=(tiny,{'Cast':[(0,tiny),(7,tiny),(22,.96),(32,1.07),(45,.96),(55,tiny),(60,tiny)],
                              'Victory':[(0,tiny),(7,tiny),(18,.78),(34,.89),(47,tiny),(54,tiny)]})
    f.elastic['Ward']=(tiny,{'Block':[(0,tiny),(3,tiny),(10,1.04),(15,.94),(22,1),(32,tiny),(36,tiny)]})
    f.elastic['Bolt']=(tiny,{'Attack':[(0,tiny),(4,tiny),(12,1),(17,1.27),(21,tiny),(32,tiny)],
                             'Throw':[(0,tiny),(9,tiny),(19,1.5),(24,1.7),(28,tiny),(42,tiny)]})
    idle=take('Idle',{0:p(),15:p(-3,-6,3,-3,-3,1,3,9),32:p(2,3,5,2,3,1,-3,1),47:p(1,5,1,4,1,-1,2,-5),60:p()},[0,12,16,8,0],.84,1)
    move=take('Move',{0:p(),6:p(-6,3,-7,4,2,4,5),14:p(4,-9,16,8,-9,-6,-6,10,26),26:p(1,4,12,5,5,-4,-7,7,23),35:p(-4,0,-5,2,1,2,3),40:p()},[0,4,90,94,12,0],3.2,1)
    attack=take('Attack',{0:p(),7:p(-6,8,-19,7,13,5,13,33),12:p(-2,-8,24,-4,-11,-4,-14,-13),18:p(-3,-4,25,-6,-13,-5,-11,-4),25:p(2,5,8,4,6,2,1,7),32:p()},[0,10,35,31,9,0],2.1,1,release=12,impact=18)
    throw=take('Throw',{0:p(),8:p(-6,6,-14,2,9,5,15,12),16:p(-7,-8,14,16,4,3,9,32,14),20:p(1,-8,28,-6,-13,-6,-11,-14,18),26:p(0,-5,27,-4,-13,-4,-9,-13,15),35:p(4,4,3,7,5,1,9,12),42:p()},[0,15,60,65,58,14,0],2.7,2,release=20,impact=26)
    for clip,a,b in [(attack,12,18),(throw,20,26)]:
        for i in clip.keys:
            t=max(0,min(1,(i-a)/(b-a)))
            clip.offsets.setdefault(i,{})['Bolt']=(0,.37*t if i<=b else 0,-.045*t if i<=b else 0)
    cast=take('Cast',{0:p(),10:p(-12,10,3,-16,10,4,-9,35),22:p(5,-6,26,4,-3,1,4,-14,18),34:p(5,1,31,5,0,1,-1,-8,26),44:p(1,6,18,6,5,-3,4,6,17),53:p(-6,2,-3,-9,4,1,-7,18),60:p()},[0,9,70,88,61,11,0],2.6,2,release=22,impact=34)
    block=take('Block',{0:p(),5:p(-5,5,4,-6,6,2,6,16),10:p(-2,1,28,-11,0,-4,-21,-16),16:p(-4,-2,23,-14,-2,1,-17,-6),24:p(1,3,16,-6,4,1,-11,3),36:p()},[0,4,28,21,17,0],1.6,1,impact=10)
    hit=take('Hit',{0:p(),5:p(13,-18,-16,12,-14,11,11,23),12:p(-6,7,-14,-9,9,-4,13,12),22:p()},[0,29,6,0],1.7,1)
    down=p(-22,-7,-43,-46,7,-13,7,27)
    defeat=take('Defeat',{0:p(),7:p(10,-14,1,18,-15,11,13,26),17:p(-19,4,-31,-32,7,-9,9,17),29:p(-14,-4,-37,-41,3,-11,8,22),44:down},[0,38,10,8,0],1,1)
    victory=take('Victory',{0:p(),9:p(-7,-8,-5,-4,-6,1,8,11),19:p(9,-9,32,18,-2,4,1,-11,19),32:p(4,8,22,12,4,1,1,1,17),44:p(-3,4,5,8,4,-3,4,6),54:p()},[0,7,54,46,16,0],2.2,2)
    return [idle,move,attack,throw,cast,block,hit,defeat,victory]
