"""CC-245. Winged helm, long hair, a layered cuirass, ring mail and a flowing red cape."""
from atelier import *

def palette():
    global plate,chrome,iron,black,blue,navy,gold,brass,scarlet,wine,skin,rose,lip,white,silver,pupil,shine,hair,amber,leather,strap,rune
    plate=material('CC_Armor','c2c2ca',.77,.35,.15)
    chrome=material('Edge','ebebec',.86,.24)
    iron=material('Steel','71747c',.66,.35)
    black=material('Shadow','161821',.1,.55)
    blue=material('Mail','314766',.18,.43,.09)
    navy=material('Blue lining','182941',.13,.53)
    gold=material('CC_Trim','dfb765',.68,.37)
    brass=material('Bronze','9d723c',.55,.46)
    scarlet=material('CC_Cloth','bc1523',.01,.71)
    wine=material('Cape lining','78121b',.01,.76)
    skin=material('CC_Skin','ffc19f',0,.55)
    rose=material('Rouge','e38b71',0,.6)
    lip=material('Frown','8e4234',0,.63)
    white=material('Sclera','fff9f4',0,.4)
    silver=material('Iris','677280',.09,.29,.28)
    pupil=material('Pupil','100e14',0,.18,.31)
    shine=lamp('Reflection','ffffff',.62)
    hair=material('Gold locks','ffca61',.06,.48)
    amber=material('Straw','ca873b',.06,.48)
    leather=material('CC_Leather','633e2e',.02,.54)
    strap=material('Leather trim','43291d',.02,.57)
    rune=lamp('Storm','81e4ff',3.3)

def portrait():
    group('Head')
    face=[(204,45,58),(224,80,74),(257,102,93),(290,103,103),(322,100,101),
          (351,93,95),(378,81,89),(397,62,77),(410,39,57),(416,8,14)]
    def skinshape(x,v,d):
        if d<0:return x,v,d
        g=lambda x,y:exp(-x*x-y*y)
        d+=13*g((x+4)/11,(v-346)/8)+5*g((x+4)/10,(v-338)/14)+5*g((abs(x)-58)/28,(v-354)/19)
        d-=6*g((abs(x)-53)/24,(v-317)/18)
        d+=5*g((x+4)/34,(v-368)/14)-2*g((x+4)/18,(v-366)/2.4)
        return x,v,d
    loft('Face',face,skin,n=158,k=10,fn=skinshape)
    def depth(x,v):
        w,d=sample(face,v)
        return skinshape(x,v,d*sqrt(max(.02,1-(x/w)**2)))[2]
    for s in (-1,1):
        oval('Nostril',(s*5-4,350,depth(s*5-4,350)),(1.7,.76,.83),rose,n=10,h=6)
        def cornea(x,v):return depth(x,v)+3+13*max(0,1-((x-55)/29)**2-((v-318)/21)**2)
        def eye(x,v):return cornea(x,v)+1.2+3.1*max(0,1-((x-49)/18)**2-((v-318)/20)**2)
        def lens(ma,x0,v0,w,h,fn,offset):
            def at(r,t):
                x=x0+w*r*cos(t);v=v0+h*r*sin(t)
                return s*x,v,fn(x,v)+offset
            pts=[at(0,0)]+[at(i/10,a) for i in range(1,11) for a in angles(40)]
            faces=[(0,j+1,(j+1)%40+1) for j in range(40)]
            for i in range(9):
                for j in range(40):
                    k=1+40*i+j;l=1+40*i+(j+1)%40
                    faces.append((k,l,l+40,k+40))
            mesh('Lens',pts,faces,ma,thick=1,front=(0,0,1))
        lens(white,55,318,29,21,cornea,0)
        lens(black,49,317,18.3,20,eye,0)
        lens(silver,49,317,16.5,18.9,eye,.57)
        lens(pupil,49,314,12.5,13.3,eye,1.15)
        for x,v,r in [(49+s*6,307,3.8),(49-s*6,319,1.16)]:
            oval('Light',(s*x,v,eye(x,v)+2.25),(r,r,1.15),shine,n=14,h=8)
        arc=[(55+29*cos(a),318-21*sin(a)) for a in [i*pi/20 for i in range(21)]]
        tube('Eyeliner',[(s*x,y,cornea(x,y)+2) for x,y in arc],[.46+3.1*sin(pi*(j/20)**.7) for j in range(21)],black,2,9)
        tube('Brow',[(s*x,v,depth(x,v)+7) for x,v in [(17,304),(29,299),(63,283),(76,284),(86,290)]],
             [4,6,6,4,.9],amber,5,12)
        tube('Brow highlight',[(s*x,v,depth(x,v)+10) for x,v in [(19,302),(33,296),(63,282),(80,285)]],[2,4,4,.25],hair,5,9)
    tube('Frown',[(x-4,366+.013*x*x,depth(x-4,366+.013*x*x)+1) for x in range(-21,22,3)],
         [.22,.86,1.1,1.1,1.12,1.12,1.1,1,1,1,1,.95,.89,.76,.25],lip,2,8)
    # Continuous flowing locks. The tapered sections swing away from the gorget.
    loft('Hair back',[(205,64,46,0,-12),(251,101,80,0,-16),(320,114,80,0,-36),
         (382,116,77,10,-49),(429,107,55,18,-54),(459,68,31,16,-53)],amber,n=56)
    for s in [-1,1]:
        for i in range(8):
            x=101-i*13;shift=(29 if s==1 else 0)
            path=[(s*x,236+i*3,-45-i*6),(s*(x+10),298,-59-i*7),
                  (s*(x+15),353,-58-i*9),(s*(x+35),386+i*4,-55-i*9),
                  (s*(x+45+shift),398+i*8,-48-i*9),(s*(x+56+shift),415+i*8,-36-i*9)]
            tube('Lock',path,[11,24,25,24,11,1],hair if i%3!=2 else amber,5,16)
        for i in range(4):
            path=[(s*97,302,4),(s*109,350,-6),(s*(127+i*3),377+i*12,-8-i*6),
                  (s*(148+i*3),385+i*11,-10-i*7),(s*(161+i*5),382+i*12,-6-i*7),(s*(169+i*4),393+i*15,-8-i*5)]
            tube('Curl',path,[8,15,14,11,6,.45],hair,5,14)
            tube('Curl line',[(x,v+6,d+10) for x,v,d in path[1:]],[1.8,2,1.4,.94,.13],amber,4)
    helm()

def helm():
    dome=[(154,1,1),(158,34,36),(167,57,61),(184,81,85),(207,99,104),(234,111,113),(262,114,116),
        (289,111,116),(308,107,111),(337,102,110),(361,95,101)]
    def at(u,y,h=0):
        w,d=sample(dome,y)
        return (w+h)*sin(u/111),y,(d+h)*cos(u/111)
    def capline(u):
        table=[(0,306),(13,304),(27,284),(41,275),(71,270),(102,275),(125,293),(141,325),
               (159,349),(200,357),(245,343),(305,337),(350,336)]
        return sample(table,abs(u))[0]
    def shell(u,t):
        limit=capline(u)
        return at(u,154+(limit-154)*(.5-.5*cos(t*pi)),0)
    grid('Helmet',[[shell(u*111,i/66) for u in [-pi+tau*j/184 for j in range(184)]] for i in range(67)],
         plate,caps=False,front=(0,0,-1),thick=4)
    loft('Crest',[(139,1,2),(147,6,10),(156,13,16),(161,16,19)],chrome,n=20)
    loop=[at(u,capline(u),.4) for u in range(-348,349,3)]
    ring('Rim',loop,1.92,chrome)
    for s in [-1,1]:
        def trace(key,path,h,r,ma):
            tube(key,[at(s*x,y,h) for x,y in path],r,ma,4)
        trace('Visor',[(0,288),(10,287),(22,266),(41,260),(81,258),(114,268),(144,298)],.1,1.52,iron)
        trace('Crown break',[(0,257),(14,261),(28,245),(60,239),(90,239),(127,242),(183,253),(263,263),(349,267)],.18,1.26,iron)
        trace('Flute',[(12,283),(22,258),(32,223),(41,199),(48,180),(56,170),(66,162)],.6,1.7,iron)
        trace('Bevel',[(15,280),(25,257),(35,223),(44,199),(51,181),(59,170),(69,163)],.82,1.4,chrome)
        trace('Side flute',[(61,239),(69,214),(83,186),(93,178)],.36,1.16,iron)
        # Wing guards wrap from the cheek to the ear, then break into layered feathers.
        shape=[(63,411),(73,354),(93,336),(112,311),(121,274),(126,231),(142,201),
               (163,171),(181,126),(179,175),(172,222),(160,276),(143,316),(124,357),(98,392),(81,407)]
        def wing(x,y,h=0):return s*x,y,77-.82*(x-63)+h
        def blade(name,path,z,depth,bevel,material):
            # A single planar outline avoids slivers in the bevel on long, thin fins.
            mesh(name,[wing(x,y,z) for x,y in path],[tuple(range(len(path)))],
                 material,thick=depth,bev=bevel,front=(s,0,1))
        blade('Wing backing',shape,0,13,1.9,iron)
        main=[(63,411),(74,354),(97,332),(112,307),(123,250),(130,218),(154,184),(181,126),(173,169),
              (151,219),(141,245),(126,315),(91,368),(78,408)]
        blade('Leading edge',main,14,12,1.7,plate)
        tube('Bead',[wing(x,y,14.4) for x,y in [(67,410),(78,357),(98,339),(119,309),(130,257),(141,220),(165,173)]],2.35,chrome)
        for j in range(5):
            x=139-6*j;y=244+27*j
            feather=[(x-14,y+35),(x,y-8),(x+31,y-51),(x+42,y-77),(x+41,y-42),
                     (x+32,y-17),(x+16,y+5)]
            z=11-2.1*j
            blade('Flight feather',feather,z,5,1.3,plate)
            tube('Feather edge',[wing(u,v,z+.6) for u,v in feather[3:]],1.25,iron,3)
        blade('Cheek guard',[(77,411),(90,369),(120,332),(142,311),(122,365),(96,401)],8,7,1.6,plate)

def mail(a,b,r,end=1):
    sleeve('Steel sleeve',a,b,[(0,r*.86),(.11,r),(.88,r),(1,r*.91)],iron,32)
    pos=axis(a,b)
    # Continuous crossing lozenges over the circumference, including the back.
    for sign in (-1,1):
        for j in range(13):
            tube('Reed',[pos(i/18*end,tau*j/13+sign*i*.177*end,r+.32) for i in range(19)],.93,black,1,5)
    for t in (0,.97*end):cuff(a,b,t,r*1.04,plate,.025)

def torso():
    group('Chest')
    loft('Neck',[(350,39,35),(393,47,45),(446,50,45)],skin)
    profile=[(409,68,46),(430,98,57),(467,108,76),(507,99,77),(544,87,68),(589,78,59),(608,75,56)]
    loft('Cuirass',profile,navy,n=50)
    def suit(x,y,p=0):
        w,d=sample(profile,y)
        return x,y,d*sqrt(max(.025,1-(x/w)**2))+p
    def tile(u,v,h=0):
        w,d=sample(profile,v)
        return (w+3+h)*sin(u/89),v,(d+4+h)*cos(u/89)
    for j in range(8):
        y=469+14*j
        for n in range(26):
            a=2*pi*(n+.5*(j%2))/26
            outline=[(-11,-1),(-10,6),(-3,13),(0,14),(3,13),(10,6),(11,-1),(0,-11)]
            mesh('Scale',[tile(a*89+x,y+v,1-v*.15) for x,v in outline]+[tile(a*89,y,4.7)],
                 [(i,(i+1)%8,8) for i in range(8)],blue,thick=2.1,bev=.28,front=(sin(a),0,cos(a)))
    for s in [-1,1]:
        crest=[(0,444),(54,425),(83,438),(95,483),(86,501),(66,516),(22,506),(0,493)]
        for i,ma in enumerate([navy,gold,blue]):
            f=1-.04*i
            def bulge(x,v):
                x=(x-46)*f+46;v=(v-472)*f+472
                return suit(s*x,v,13+i*3+9*exp(-((x-48)/41)**2-((v-475)/29)**2))
            panel('Breastplate',crest,ma,bulge,8,1,5)
        tube('Trim',[suit(s*x,y,h) for x,y,h in [(0,469,22),(49,447,24),(76,444,20)]],3.2,gold,3)
        tube('Neck guard',[(s*x,y,d) for x,y,d in [(45,384,13),(47,409,31),(49,431,50),(66,442,56)]],5,gold)
        tube('Shoulder seam',[(s*x,y,d) for x,y,d in [(82,430,45),(93,450,42),(99,475,37),(91,498,40),(82,513,45)]],4,gold)
        for x,y,d,r in [(65,444,87,25),(48,535,75,20)]:
            disc(s*x,y,d,r,s)
    group('Hips')
    loft('Pleats',[(569,78,64),(592,88,69),(630,104,75),(671,121,80)],blue,n=54,power=.85)
    loft('Belt',[(565,81,69),(570,85,72),(595,87,75),(604,86,74)],leather,power=.88)
    for y in [570,600]:
        ring('Gold welt',[(87*sin(a),y,75*cos(a)) for a in angles(48)],2.3,gold)
    for j,ma in enumerate([brass,gold]):
        panel('Buckle',mirror([(0,584),(23,584),(33,568),(63,568),(73,599),(34,612),(0,629)]),
              ma,lambda x,y:(x,y,80-.003*x*x+j*3),5,1.3,5)
    for s in (-1,1):
        disc(s*46,588,85,16,s)
        for j in range(4):
            tube('Hip scales',[(s*x,y+j*13,d) for x,y,d in [(55,598,61),(78,612,59),(93+j*6,619,35)]],4,navy)
        panel('Tasset',[(2,617),(51,600),(86,656),(28,703),(5,689)],gold,
              lambda x,y:(s*x,y,87-.003*(x*x)),5,1,6)
        panel('Tasset insert',[(10,622),(44,609),(76,654),(29,690),(10,675)],blue,
              lambda x,y:(s*x,y,91-.003*(x*x)),5,1,6)
        tube('Hem',[(s*x,y,d) for x,y,d in [(63,653,69),(76,657,64),(100,667,53),(118,671,28)]],3,gold)
    panel('Tabard',mirror([(0,635),(23,622),(28,695),(0,715)]),blue,lambda x,y:(x,y,93-.011*x*x),5,1,5)

def disc(x,y,d,r,s):
    for i,ma in enumerate([iron,chrome,iron,plate]):
        oval('Boss',(x,y,d+2.6*i),(r-i*2.15,r-i*2.15,7),ma,(0,s*15,0),24,12)
    for j in range(12):
        t=tau*j/12
        oval('Pin',(x+(r-3.5)*cos(t),y+(r-3.5)*sin(t),d+8-s*.2*r*cos(t)),(1,1,.95),chrome,n=8,h=5)

def legs(s,k):
    group('Thigh_'+k)
    a=(s*47,636,0);b=(s*82,727,6);c=(s*116,849,0)
    mail(a,b,47)
    group('Shin_'+k)
    for j,ma in enumerate([black,blue]):
        oval('Knee',b,(48-j,42-j,46+j),blue,(0,0,-s*15),28,16,.79)
    sleeve('Boot',b,c,[(-.07,36),(.11,44),(.38,46),(.55,42),(.79,37),(1,38),(1.2,32)],leather,32)
    for t,r in [(.29,48),(.39,48),(.52,45),(.79,41)]:
        cuff(b,c,t,r,strap,.045);cuff(b,c,t+.037,r+.75,leather,.015)
    path=[(-46,701),(0,712),(36,699),(40,731),(30,751),(4,765),(-28,748)]
    for j,ma in enumerate([iron,navy,blue]):
        panel('Kneecap',path,ma,lambda x,y:(s*(88+x*(1-j*.06)),728+(y-728)*(1-j*.05),62+j*2.3-.009*x*x-.007*(y-728)**2),6,.75,6)
    group('Foot_'+k,c)
    loft('Boot',[(-34,29,30),(-17,37,41,0,9),(-2,39,53,0,16),(10,43,69,0,28),(29,45,77,0,33),(40,46,79,0,35)],leather,n=36,power=.78)
    loft('Sole',[(33,46,79,0,35),(36,47,80,0,35),(47,47,80,0,35),(50,45,78,0,35)],black,k=2,power=.76)
    loft('Sabaton',[(-36,37,37),(-30,40,41),(-23,40,44),(-16,39,49,0,4)],strap)
    tube('Instep',[(x,-10+.009*x*x,66-.021*x*x) for x in range(-38,39,4)],6,iron,3,9)
    for i in [-1,1]:
        oval('Clasp',(i*37,-15,21),(8,15,12),plate)
        tube('Welt',[(i*x,y,z) for x,y,z in [(43,36,45),(41,36,80),(29,36,103),(0,36,114)]],1.46,strap)
    for d in range(-24,100,14):
        box('Tread',(0,50,d),(68 if d<88 else 48,6,9),black,1.5)

armspec={'R':((-98,446,0),(-177,390,40),(-201,317,79)),
         'L':((94,451,0),(134,545,28),(170,604,55))}
def arm(k):
    s=-1 if k=='R' else 1
    a,b,c=armspec[k]
    group('UpperArm_'+k)
    oval('Shoulder',a,(39,39,42),iron)
    mail(a,b,38)
    group('Forearm_'+k)
    oval('Elbow',b,(37,37,37),iron)
    mail(b,c,33,.19)
    sleeve('Bracer',b,c,[(.13,36),(.18,40),(.29,39),(.88,36),(1,34)],leather)
    for t,r in [(.19,40),(.48,39),(.79,38),(1,35)]:
        cuff(b,c,t,r,strap,.035);cuff(b,c,t+.02,r+.7,leather,.014)
    if s>0:
        oval('Vambrace',(165,568,81),(19,39,9),plate,(0,0,-35),24,14,.62)
        tube('Ridge',[(145,539,87),(160,567,91),(182,592,84)],[1,3,1],chrome)
    group('Hand_'+k)
    if s>0:
        oval('Palm',(181,632,61),(29,33,26),skin,(0,0,-18),28,14,.8)
        for j in range(4):
            oval('Digit',(183+j*2,619+j*11,76),(21-j,8.5,12),skin,(0,0,-26),20,10,.79)
        oval('Thumb',(163,635,72),(11,20,13),skin,(0,0,23))
    else:
        oval('Grip',(-211,285,79),(31,39,29),skin,(0,0,15),32,18,.74)
        for j in range(4):
            v=251+j*16;x=-209-j*3
            tube('Finger',[(x-24,v+9,87),(x-22,v+1,103),(x-10,v,119),(x+8,v+4,124),(x+19,v+9,119),(x+22,v+10,113)],
                 [9,10,10,10,9,3],skin,4,14)
            tube('Crease',[(x-12,v+7,125),(x-3,v+8,129),(x+8,v+10,130)],[.18,.7,.14],rose)
        tube('Thumb',[(-192,307,89),(-185,290,98),(-181,269,107),(-185,263,112)],[14,14,12,5],skin,4,15)

def hammer():
    group('Hammer')
    a=(-235,351,93);b=(-179,153,95)
    sleeve('Handle',a,b,[(0,16),(.055,16),(.1,13),(.98,14),(1,18)],leather,30)
    for j in range(11):
        cuff(a,b,.048+.086*j,15,plate,.009)
    for t,r in [(.01,19),(.072,16),(.755,17),(.787,19)]:
        cuff(a,b,t,r,iron,.033)
    tube('Wrist loop',[(-239,345,87),(-252,386,91),(-259,423,97),(-249,447,114),(-232,445,120),(-228,419,116),(-232,389,109),(-235,349,93)],5.4,leather,5,10)
    # Local basis of the tilted head with the striking faces inset into the end bands.
    centre=V((-180,155,94));rot=(13,-29,16)
    M=Euler([rad(v) for v in rot]).to_matrix()
    def at(x,y,z):return centre+M@V((x,y,z))
    box('Mjolnir',centre,(148,104,94),plate,10,rot)
    for sign in [-1,1]:
        for x,w,h,d,ma,bv in [(65,19,106,96,chrome,7),(73,10,101,92,iron,4),(77,7,93,85,plate,3)]:
            box('Cap',at(sign*x,0,0),(w,h,d),ma,bv,rot)
        # Interleaved bands on both faces.
        for face in [-1,1]:
            box('Knot channel',at(sign*58,0,face*48),(13,82,2),iron,.8,rot)
            for phase in (0,pi):
                tube('Interlace',[at(sign*58+4*cos(i*pi/4+phase),i*2-38,face*(49.5+sin(i*pi/4+phase))) for i in range(39)],.94,chrome,1,6)
            tube('Bevel groove',[at(x,y,face*47) for x,y in [(-50,30),(-24,30),(-18,37),(38,37),(51,27)]],1.1,iron,1)
        ring('Medallion',[at(sign*81,29*cos(t),29*sin(t)) for t in angles(44)],1,chrome)
        for j in range(3):
            loop=[at(sign*81.3,22*cos(t)+6*cos(j*tau/3),22*sin(t)+6*sin(j*tau/3)) for t in angles(32)]
            ring('Triquetra',loop,.83,iron)
    group('Storm',(-180,155,94))
    for j in range(8):
        t=j*tau/8
        path=[]
        for i in range(9):
            u=t+.16*sin(i*8+j)
            r=51+i*(9+j%3)
            path.append((r*cos(u),r*sin(u),44+14*sin(i*6+j)))
        tube('Arc',path,[1,2.1,1.2,1.7,1.25,1.65,.96,.8,.12],rune,1,6)
        tube('Spark',[path[4],V(path[4])+V((14,-15,12)),V(path[4])+V((10,-23,18))],[1,.78,.14],rune,1,5)

def cape():
    group('Chest')
    loft('Scarf',[(376,81,60,0,-40),(390,106,65,0,-40),(421,127,66,0,-40),(439,112,53,0,-40)],scarlet,n=44)
    for s in (-1,1):
        tube('Cloth roll',[(s*x,y,d) for x,y,d in [(45,422,56),(77,415,56),(116,408,43),(129,431,-2),(132,460,-28)]],[10,21,24,17,9],scarlet,5,14)
    group('Cape00')
    def at(t,q):
        a=t*1.41
        wind=-71*sin(q*pi*.72)**2
        folds=sin(a*14+q*2)*16+cos(a*9-q)*8
        w=125+136*q**1.21+folds
        return wind+w*sin(a),398+q*(384+33*t+27*sin(7*a+.7)+12*sin(14*a)), -34-(82+65*q)*cos(a)-56*q-folds
    train=grid('Cape',[[at(j/60,i/54) for j in range(-60,61)] for i in range(55)],scarlet,
          caps=False,closed=False,thick=6,front=(0,0,-1))
    train.data.materials.append(wine)
    for face in list(train.data.polygons)[54*120:2*54*120]:face.material_index=1
    for s in (-1,1):tube('Border',[at(s,i/54) for i in range(55)],3.3,scarlet,1)
    tube('Hem',[at(j/60,1) for j in range(-60,61)],2.8,scarlet,1)

def weights(body,f):
    root=body.vertex_groups['Cape00']
    lists=[[] for i in range(10)]
    for v in body.data.vertices:
        if v.groups[0].group==root.index:
            i=int((f.floor-v.co.z/(f.scale*S)-403)/37)
            if i>0:lists[min(i,9)].append(v.index)
    for i,verts in enumerate(lists):
        if not verts:continue
        root.remove(verts);body.vertex_groups.new(name='Cape%02d'%i).add(verts,1,'REPLACE')
    assert all(len(v.groups)==1 for v in body.data.vertices)

def model(f):
    palette();B=f.bone
    B('Root',(0,902,0),(0,860,0))
    B('Hips',(0,630,0),(0,565,0),'Root')
    B('Chest',(0,565,0),(0,408,0),'Hips')
    B('Head',(0,406,0),(0,200,0),'Chest')
    portrait();torso();cape()
    for i in range(10):
        B('Cape%02d'%i,(0,403+i*37,-115),(0,440+i*37,-121),'Chest' if i==0 else 'Cape%02d'%(i-1))
    for s,k in [(-1,'R'),(1,'L')]:
        B('Thigh_'+k,(s*47,636,0),(s*82,727,6),'Hips')
        B('Shin_'+k,(s*82,727,6),(s*116,849,0),'Thigh_'+k)
        B('Foot_'+k,(s*116,849,0),(s*116,899,0),'Shin_'+k)
        a,b,c=armspec[k]
        B('UpperArm_'+k,a,b,'Chest')
        B('Forearm_'+k,b,c,'UpperArm_'+k)
        B('Hand_'+k,c,(c[0],c[1]+40*s,c[2]),'Forearm_'+k)
        legs(s,k);arm(k)
    B('Hammer',(-211,285,94),(-180,155,94),'Hand_R')
    B('Storm',(-180,155,94),(-180,105,94),'Hammer')
    f.elastic['Storm']=(.0001,{'Cast':[(0,.0001),(8,.0001),(13,.91),(17,.68),(20,1.08),(24,.72),(29,.0001),(44,.0001)],
          'Attack':[(0,.0001),(10,.0001),(14,.86),(17,.1),(18,.0001),(30,.0001)],
          'Throw':[(0,.0001),(8,.0001),(15,.64),(20,.57),(28,.0001),(39,.0001)]})
    hammer()
    return [(plate,.08,False),(leather,.5,False),(blue,.41,True),(scarlet,.65,True),(wine,.38,True),(hair,.1,False)]

def actions(f):
    def pose(nod=0,turn=0,right=0,left=0,elbow=0,twist=0,lean=0,roll=0):
        return dict(Head=(nod-lean*.55,0,turn-twist*.65),Chest=(lean,0,twist),
            UpperArm_R=(right,roll,0),UpperArm_L=(left,0,0),Forearm_L=(elbow,0,0),
            Hand_R=(right*.16,0,0),Foot_R=(0,0,-11),Foot_L=(0,0,12))
    def take(name,poses,gust=1,lifts=None,**marks):
        end=max(poses);part={}
        for i in range(end+1):
            t=i/end
            cloth={}
            for j in range(10):
                u=max(0,min(1,(t-j*.022)*1.25));v=sin(pi*u)**2
                cloth['Cape%02d'%j]=(-gust*v*(1 if j else 1.8),.54*sin(2*pi*u)*v,0)
            if i in poses:poses[i].update(cloth)
            else:part[i]=cloth
        clip=performance(name,poses,lifts,name=='Idle',**marks);clip.partial=part
        return clip
    idle=take('Idle',{0:pose(),16:pose(2,-7,4,0,6,2,1),30:pose(-1,-6,-2,2,2),48:pose(1,5,3,-4,4,-3),60:pose()},.58)
    move=take('Move',{0:pose(),6:pose(-5,-5,9,13,9,0,-6),14:pose(7,-4,-12,-15,2,5,0,6),
           22:pose(1,-2,-21,-21,0,4,-3),30:pose(-5,0,8,7,5,0,-6),37:pose()},2,
           {0:(0,0,0),6:(0,0,0),14:(0,.03,.096),22:(0,.05,.083),30:(0,.012,0),37:(0,0,0)})
    wind=pose(7,-12,22,13,19,-9,4,10)
    strike=pose(-8,-8,-83,-15,4,14,-10,-8)
    attack=take('Attack',{0:pose(),7:wind,14:strike,17:pose(-8,-8,-78,-8,3,12,-7,-4),23:pose(-5,-2,-32,7,8),30:pose()},1.6,impact=14)
    cast=take('Cast',{0:pose(),8:pose(-3,-8,-16,11,17,-6,-3),15:pose(10,-10,5,23,29,-5,2,5),
         23:pose(7,-6,9,20,24,3,4,7),31:pose(-9,-7,-53,8,11,13,-8),44:pose()},1.4,release=24,impact=31)
    attack2=pose(-3,-8,-56,-10,0,7,-4,-3)
    keys={0:pose(),5:wind,10:attack2,26:attack2,32:pose(-2,-3,-33,1,7,0,-4),39:pose()}
    for j in range(1,16):
        t=j/16
        keys[10+j]=dict(attack2,Hammer=(-720*t,0,0))
    keys[26]['Hammer']=(-720,0,0)
    throw=take('Throw',keys,1.34,release=10,impact=18,grab=26)
    from mathutils import Euler
    q=Euler([rad(v) for v in attack2['Chest']]).to_quaternion()
    for k in ['UpperArm_R','Hand_R']:q=q@Euler([rad(v) for v in attack2[k]]).to_quaternion()
    for j in range(1,16):
        t=j/16;u=4*t*(1-t)
        throw.offsets[10+j]={'Hammer':q.inverted()@V((-.13*u,.55*u,.13*u))}
    block=take('Block',{0:pose(),6:pose(-8,-5,-26,45,57,4,-4,-13),11:pose(-4,1,-29,46,49,9,2,-14),22:pose()},1,impact=8)
    hit=take('Hit',{0:pose(),4:pose(13,10,9,-14,8,-11,11),11:pose(-9,-3,-22,13,10,2,-7),20:pose()})
    down=pose(-17,5,-122,-8,0,3,-13,-13)
    defeat=take('Defeat',{0:pose(),6:pose(6,5,-10,-9,3,-6,7),19:down,28:pose(-11,2,-115,0,1,1,-9,-14),39:down})
    victory=take('Victory',{0:pose(),8:pose(-4,-2,-11,5,8,0,-4),18:pose(9,-9,6,8,25,-5,5,6),30:pose(7,-7,5,19,21,-4,3,4),47:pose()},1.4)
    return [idle,move,attack,cast,throw,block,hit,defeat,victory]

def build():return Figure('Thor','rook','cc-245',902,1.11,.458,1.08,.82).run(model,actions,weights)
