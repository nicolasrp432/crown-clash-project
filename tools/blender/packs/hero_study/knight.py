"""CC-244. Wolverine. The angular cowl and the jaw are sculpted in separate sections."""
from atelier import *

H=(35,0,96)
def palette():
    global blue,sky,navy,black,yellow,honey,skin,shadow,mouth,gum,ivory,tongue,white,steel,edge,red
    blue=material('CC_Armor','215486',.04,.47,.12)
    sky=material('Lapis','3066a0',.09,.45)
    navy=material('Blue shadow','102e50',.04,.53)
    black=material('Ink','16151b',.05,.48)
    yellow=material('CC_Cloth','ffbd12',0,.5)
    honey=material('Amber','d1810c',0,.53)
    skin=material('CC_Skin','edaa76',0,.58)
    shadow=material('Stubble','84482b',.02,.68)
    mouth=material('Throat','421920',0,.68)
    gum=material('Gum','b45149',0,.56)
    tongue=material('Tongue','e57a6b',.01,.45)
    ivory=material('Enamel','ffdf9f',.02,.4)
    white=lamp('Gaze','f6f7ed',.18)
    steel=material('CC_Trim','c6cbd0',.88,.27,.15)
    edge=material('Edge','f2f0e2',.8,.22)
    red=material('CC_Leather','b12423',.05,.5)

def face():
    group('Head',H)
    loft('Mask',[(117,10,12),(120,35,42),(130,59,58),(154,77,73),(184,79,79),
        (211,75,78),(236,69,66),(263,57,51),(276,22,32)],yellow,n=66,k=5,power=.93)
    loft('Cheeks',[(186,50,53,0,10),(207,67,71,0,10),(235,65,58,0,12),(259,62,53,0,16),(278,50,41,0,18)],skin,n=48,k=4,power=.72)
    # Mouth lines arch upwards at the corners. The inner surface retreats into the cheeks.
    def arch(x,y):return (x,y,95-.0069*x*x-.018*(y-246)**2)
    opening=mirror([(0,219),(26,217),(46,207),(55,208),(58,224),(58,257),(51,282),(35,293),(0,295)])
    panel('Throat',opening,mouth,arch,18,1.1,4)
    for s in [-1,1]:
        # A swept, curved fin with a round outside and an inset eye under the brow.
        prof=[(55,1,1,85,9),(64,5,7,85,11),(89,12,16,82,20),(108,21,24,76,29),
           (128,32,28,66,41),(145,42,30,55,49),(163,45,33,49,54),(178,40,29,44,55),
           (192,34,25,42,57),(203,24,21,48,54),(213,12,15,58,46)]
        loft('Swept fin',[(v,w,d,s*x,z) for v,w,d,x,z in prof],blue,n=40,k=4)
        loft('Sideburn',[(166,10,19,64*s,26),(194,17,26,63*s,37),(221,14,24,66*s,38),
            (258,11,15,66*s,44),(278,5,6,58*s,50)],blue,n=30,k=4)
        def mask(x,v,h=0):return s*x,v,94-.00755*x*x+h
        patch=[(1,191),(13,166),(38,152),(62,147),(74,160),(69,195),(62,211),(45,204),(31,209),(4,220)]
        panel('Brow',patch,blue,lambda x,y:mask(x,y,0),14,1.6,4)
        tube('Brow crest',[mask(x,y,d) for x,y,d in [(5,189,1),(12,176,2),(29,162,1),(55,143,-13),(75,117,-34)]],[4,9,13,15,2],blue,5,12)
        socket=[(8,191),(18,180),(38,165),(54,158),(55,170),(50,189),(40,197),(29,199),(16,196)]
        panel('Socket',socket,black,lambda x,y:mask(x,y,4.6),5,1.2,2)
        eye=[(17,190),(23,184),(38,174),(43,174),(44,180),(41,189),(36,194),(26,195),(20,193)]
        panel('White eye',eye,white,lambda x,y:mask(x,y,7.3),4,1.25,2)
        tube('Orbital edge',[mask(x,y,4.8) for x,y in [(10,191),(18,181),(37,166),(55,157)]],[1,2.1,2.3,.8],black,4)
        tube('Cheek ridge',[(s*x,y,d) for x,y,d in [(2,214,106),(26,205,96),(51,201,81),(64,209,65)]],[3,5,5,1.5],blue,4,10)
        oval('Jowl',(s*54,242,65),(14,39,20),skin,(0,0,-s*4),26,14)
        tube('Snarl',[(s*x,y,d) for x,y,d in [(-3,219,108),(26,214,103),(44,207,96),(53,208,88),(56,231,76),(62,272,82)]],[3,4,4,5,6,7],skin,4,12)
    # Forehead stripe converges on the nose.
    grid('Bridge',[[(-w,y,d),(0,y,z),(w,y,d)] for y,w,d,z in [(141,19,43,53),(160,18,70,76),
         (178,10,91,95),(191,7,96,103),(203,6,99,110),(219,1,110,113)]],yellow,closed=False,caps=False,front=(0,0,1),thick=7,bev=1.35)
    tube('Gingiva',[(x,214-.004*x*x,100-.005*x*x) for x in range(-46,47,4)],4.2,gum)
    for s in (-1,1):
        for j in range(5):
            x=4.8+10*j;v=224-.0048*x*x
            oval('Incisor',(s*x,v-2,99-.005*x*x),(5.8,6.45,5.4),ivory,(0,s*8,-s*x*.3),18,10,.63)
        loft('Canine',[(208,4,4,45*s,88),(215,6,6,45*s,89),(222,4,5,44*s,90),(229,1,2,43*s,89)],ivory,n=16)
    group('Jaw',H)
    loft('Chin',[(249,48,39,0,26),(269,61,45,0,44),(286,67,54,0,57),(299,62,56,0,63),
         (323,49,51,0,70),(336,38,38,0,72),(340,17,18,0,72)],skin,n=52,k=4,power=.72)
    oval('Lower mouth',(0,268,83),(55,21,26),mouth,power=.78)
    loft('Tongue',[(249,6,6,0,82),(253,25,11,0,87),(263,34,14,0,95),
                   (275,37,14,0,103),(281,27,10,0,101)],tongue,n=40,k=4,power=.91)
    tube('Tongue crease',[(0,252,95),(0,260,107),(0,275,117)],[.18,.85,.1],gum)
    for s in [-1,1]:
        tube('Lower lip',[(s*x,y,d) for x,y,d in [(-3,294,121),(29,291,118),(48,288,110),(60,282,97),(57,256,77),(54,226,75)]],[7,7,7,7,5,1.7],skin,4,12)
        tube('Lip contour',[(s*x,y,d) for x,y,d in [(-3,304,121),(21,302,119),(49,299,107),(60,298,91)]],[.65,1.55,1.6,.15],shadow,4)
        tube('Gums',[(s*x,y,d) for x,y,d in [(0,285,117),(25,284,114),(46,281,108),(49,270,99),(47,259,94)]],4.6,gum)
        for j in range(5):
            x=4.5+9.4*j
            oval('Tooth',(s*x,280-.0038*x*x,116-.005*x*x),(5.45,6.2,5.5),ivory,(0,s*10,-s*6),16,10,.7)
        loft('Fang',[(251,1,1,s*45,101),(258,4,4,s*46,103),(269,6,7,s*47,106),(278,6,6,s*46,106)],ivory,n=16)
        for j in range(11):
            x=(8+3*j)*s
            y=319+(j*7%8)
            d=119-abs(x)**2*.012
            tube('Whisker',[(x,y,d),(x+2*s,y+5,d-.3),(x+3*s,y+9,d-3)],[.18,.63,.1],shadow,2,5)

def chest():
    group('Spine')
    loft('Trunk',[(147,38,43,9,-10),(164,80,62,5,-12),(190,110,78,2,-10),(232,111,85,0,-6),
        (264,96,74),(301,76,56),(330,66,53),(344,59,49)],yellow,n=52,k=4,power=.9)
    group('Chest')
    loft('Neck',[(148,46,51,24,34),(169,60,54,22,29),(217,68,70,19,36),(245,59,49,10,38)],black)
    for s in (-1,1):
        oval('Pectoral',(s*48,223,45),(56,46,37),yellow,(0,0,s*13),32,16)
        def rib(angle,y):
            w,h=sample([(164,80,62),(190,110,78),(232,111,85),(264,96,74),(301,76,56),(330,66,53)],y)
            return s*(w+3)*positive(cos(angle/80),.9),y,(h+3)*positive(sin(angle/80),.9)-max(0,(264-y)*.15)
        for j in range(3):
            y=242+j*22
            panel('Tiger stripe',[(-114,y-32),(-53,y-22),(4,y-4),(75,y+19),(7,y+9),(-58,y-4)],black,rib,4,.65,5,normal=(s,0,0))
        panel('Shoulder flash',[(21,176),(69,195),(79,219),(59,284),(50,249)],black,
             lambda x,y:(s*x,y,42+38*sqrt(max(.025,1-((x-48)/58)**2-((y-224)/49)**2))+7),7,.8,4)
    group('Hips')
    loft('Briefs',[(304,63,51),(326,73,56),(347,66,57),(371,41,41),(379,19,21)],blue,n=36)
    loft('Belt',[(310,72,56),(315,76,59),(335,74,60),(341,70,56)],red,n=44)
    box('Clasp',(0,328,61),(36,22,9),black,4)
    for sign in (-1,1):box('X',(0,328,66),(26,4,3),red,1,(0,0,sign*33))

def leg(s,k):
    a=(s*47,349,0);b=(s*93,392,16);c=(s*111,441,-5)
    group('Thigh_'+k)
    tube('Quadricep',[a,(s*66,363,6),(s*85,379,11),b],[28,34,33,26],yellow,4,26)
    oval('Vastus',(s*78,373,22),(46,23,21),yellow,(0,0,s*29),28,16)
    oval('Knee',b,(27,26,28),yellow)
    group('Shin_'+k)
    sleeve('Boot',b,c,[(-.07,24),(.2,29),(.34,26),(.7,21),(1,20),(1.2,19)],blue,28)
    cuff(b,c,.25,30,black,.093)
    tube('Spur',[(s*116,411,4),(s*121,393,9),(s*124,371,9)],[7,6,1],black)
    group('Foot_'+k,(s*111,441,-5))
    loft('Shoe',[(-16,18,20),(-4,22,28,0,7),(4,25,42,0,15),(12,27,51,0,24),(21,27,52,0,25)],blue,power=.79)
    loft('Sole',[(19,27,52,0,25),(22,28,53,0,25),(28,27,52,0,25),(29,26,51,0,25)],black,k=2,power=.76)
    tube('Toe line',[(0,-9,25),(0,1,51),(0,10,73),(0,19,76)],4,black,4,8)
    for x in (-9,9):
        tube('Trim',[(x,-7,22),(x,2,51),(x,10,71),(x,18,75)],.65,navy)

def arm(s,k):
    a=(s*112,205,4);b=(s*166,313,52);c=(s*181,287,125)
    group('UpperArm_'+k)
    tube('Arm',[a,(s*134,242,22),(s*149,277,40),b],[44,51,43,33],skin,4,32)
    oval('Biceps',(s*147,263,56),(40,53,38),skin,(0,0,-s*27),32,18)
    oval('Triceps',(s*152,256,18),(42,61,39),skin,(0,0,-s*23),32,16)
    for j in range(10):
        x=121+j*5;y=254+(j*7)%16
        d=58+38*sqrt(max(.1,1-((x-147)/41)**2-((y-263)/50)**2))
        tube('Hair',[(s*x,y,d),(s*(x+3),y+3,d+1.6),(s*(x+6),y+7,d-.4)],[.1,.55,.09],shadow,2,5)
    group('Chest')
    oval('Shoulder shell',(s*114,201,20),(68,53,67),blue,(0,0,s*36),44,22,.86)
    for j in range(3):
        x0=128-j*4
        tube('Scratch',[(s*(x0+u),204-j*8+.17*u,85-.007*(u+17)**2) for u in (-8,2,14)],[.15,1.05,.14],navy)
    group('Forearm_'+k)
    sleeve('Cuff',b,c,[(-.32,18),(-.21,34),(-.02,41),(.2,49),(.51,50),(.69,44),(.99,35)],blue,32)
    cuff(b,c,.16,48,navy,.029)
    cuff(b,c,.76,42,navy,.032)
    group('Hand_'+k)
    x0=s*212
    oval('Glove',(x0,253,151),(48,58,44),blue,(0,0,s*16),36,18,.83)
    for j in range(4):
        v=205+j*23;u=202+(j%3)*5
        oval('Finger',(s*u,v,174),(34,16,26),blue,(0,0,s*17),28,12,.76)
        tube('Fold',[(s*(u-27),v+3,171),(s*(u-19),v+11,185),(s*(u-3),v+15,189)],1.2,navy)
    oval('Thumb',(s*176,233,146),(23,36,26),blue,(0,0,-s*33),24,14,.78)
    # Curved silver silhouettes on the outside of each glove.
    for j in range(3):
        x=s*(245-j*22);y=255+j*12;d=188+5*j
        cuff((x,y+20,d),(x,y-12,d),.42,10,steel,.26)
        oval('Socket',(x,y+3,d),(10,16,11),steel,n=22,h=10)
        for f in [0,10]:cuff((x,y+10,d),(x,y-18,d),.35+f/28,10,edge,.035)
        group('Fan%d_'%j+k)
        length=[171,197,173][j] if s<0 else [135,168,195][j]
        rows=[]
        for i in range(31):
            t=i/30
            w=(6.3+3*sin(pi*t))*(1-.98*t**9)
            x1=x+s*((24-26*j)*t+11*sin(pi*t)-33*t**4)
            depth=d+43*t+22*t*t
            rows.append([(x1+w*u,y-t*length,depth+w*z) for u,z in
                         [(-1,0),(-.63,.37),(.22,.62),(.83,.23),(1,0),(.14,-.5),(-.6,-.33)]])
        grid('Arc',rows,steel,sharp=24)
        tube('Specular edge',[row[0] for row in rows],[.63*(1-i/31) for i in range(31)],edge,1,5)
        group('Hand_'+k)

def model(f):
    palette()
    B=f.bone
    B('Root',(0,470,0),(0,440,0))
    B('Hips',(0,343,0),(0,313,0),'Root')
    B('Spine',(0,313,0),(0,263,0),'Hips')
    B('Chest',(0,263,0),(0,184,0),'Spine')
    B('Head',(35,192,96),(35,133,96),'Chest')
    B('Jaw',(35,224,142),(35,317,187),'Head')
    face();chest()
    for s,k in [(-1,'R'),(1,'L')]:
        B('Thigh_'+k,(s*47,349,0),(s*93,392,16),'Hips')
        B('Shin_'+k,(s*93,392,16),(s*111,441,-5),'Thigh_'+k)
        B('Foot_'+k,(s*111,441,-5),(s*111,469,-5),'Shin_'+k)
        B('UpperArm_'+k,(s*112,205,4),(s*166,313,52),'Chest')
        B('Forearm_'+k,(s*166,313,52),(s*181,287,125),'UpperArm_'+k)
        B('Hand_'+k,(s*181,287,125),(s*212,220,151),'Forearm_'+k)
        for j in range(3):
            x=s*(245-j*22);y=255+j*12;d=188+5*j
            B('Fan%d_'%j+k,(x,y,d),(x,y-112,d),'Hand_'+k)
            f.elastic['Fan%d_'%j+k]=(1,{'Victory':[(0,1),(8,.01),(14,.01),(18+j,1),(49,1)]})
        arm(s,k);leg(s,k)
    return [(blue,.26,False),(yellow,.4,True),(red,.4,False),(steel,.08,False)]

def actions(f):
    def pose(nod=0,turn=0,jaw=0,right=0,left=0,twist=0,lean=0,wide=0,legs=0):
        return dict(Head=(nod-lean*.55,0,16+turn-twist*.55),Jaw=(jaw,0,0),
            Hand_R=(-.3*right,0,-6),Hand_L=(-.3*left,0,10),
            UpperArm_R=(right,0,-wide),UpperArm_L=(left,0,wide),Chest=(lean,0,twist),
            Forearm_R=(-.42*right,-wide*.4,0),Forearm_L=(-.42*left,wide*.4,0),
            Thigh_R=(legs,0,0),Thigh_L=(-legs*.5,0,0),Shin_R=(-legs*.55,0,0),Shin_L=(-legs*.6,0,0),
            Foot_L=(0,0,44),Foot_R=(0,0,-9))
    idle=performance('Idle',{0:pose(),14:pose(2,-7,7,-4,-1,0,2),28:pose(-3,-8,9,3,2,-4,-3),
        42:pose(4,0,2,4,0,2,2),56:pose()},loop=True)
    crouch=pose(-10,-12,9,-14,-13,-5,-11,5)
    jump=performance('Move',{0:pose(),6:crouch,10:pose(3,-11,3,21,5,7,3,7,14),
         15:pose(6,-16,0,33,-12,-10,8,11,45),21:pose(-7,-12,1,16,6,-5,-6,9,17),
         25:crouch,30:pose(-4,-6,5,-4,-8,0,-5),36:pose()},
         {0:(0,0,0),6:(0,0,0),10:(0,.018,.148),15:(0,.061,.235),21:(0,.048,.132),
          25:(0,.018,0),30:(0,.006,0),36:(0,0,0)})
    wind=pose(3,-6,8,-27,13,-21,3,5)
    strike=pose(-7,-18,0,41,-13,28,-14,-6)
    attack=performance('Attack',{0:pose(),6:wind,10:strike,13:pose(-8,-15,2,31,-13,33,-9),21:pose() },impact=10)
    cleave=performance('Cleave',{0:pose(),6:wind,11:strike,15:pose(-4,-5,2,-24,39,-27,-13),19:pose(-3,-6,6,-20,17,-24,-8),28:pose()},impact=15)
    hit=performance('Hit',{0:pose(),4:pose(14,12,10,-17,-22,-9,12),11:crouch,20:pose()})
    block=performance('Block',{0:pose(),6:pose(-7,-15,9,32,28,5,-9,-18),10:pose(-5,-15,9,26,26,6,-4,-14),21:pose()},impact=7)
    down=pose(-19,-8,10,-19,-10,-6,-23,14)
    defeat=performance('Defeat',{0:pose(),4:pose(10,9,2,-18,-20,16,9),16:down,22:pose(-13,-6,10,-17,-15,-5,-15,13),34:down,42:down})
    victory=performance('Victory',{0:pose(),9:crouch,14:pose(-9,-7,9,-14,-21,-4,-9,6),
          20:pose(12,-5,0,16,18,0,9,9),29:pose(9,-12,2,9,12,0,7,12),40:pose(-3,-6,6,-1,1),49:pose()})
    return [idle,jump,attack,cleave,block,hit,defeat,victory]

def build():return Figure('Wolverine','knight','cc-244',470,1.66,.35,1.18,1.39).run(model,actions)
