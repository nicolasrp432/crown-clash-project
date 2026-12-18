"""CC-246. Sculpt in frontal reference coordinates, with the head turned in the rest mesh."""
from atelier import *
import knight as original

def palette():
    global blue,navy,black,yellow,skin,shadow,mouth,gum,ivory,tongue,white,steel,edge,red
    blue=material('CC_Armor','215789',.02,.52,.06)
    navy=material('Blue shadow','102e50',.04,.55)
    black=material('Ink','14141a',.03,.61)
    yellow=material('CC_Cloth','ffc407',0,.55)
    skin=material('CC_Skin','ecae7c',0,.62)
    shadow=material('Stubble','84482b',.02,.68)
    mouth=material('Throat','371514',0,.86)
    gum=material('Gum','b25948',0,.7)
    tongue=material('Tongue','c86156',.01,.57)
    ivory=material('Enamel','f5d485',.01,.5)
    white=material('Gaze','efeee5',0,.34)
    steel=material('CC_Trim','c6c2bc',.75,.28)
    edge=material('Edge','f2f0e2',.77,.27)
    red=material('CC_Leather','a21f1d',.02,.58)

def fuse(bone,mat,voxel,passes):
    """Unify the volumes within one rigid material, preserving the joint pivot."""
    parts=[p for p in cc.PARTS if p.bone==bone and p.obj.data.materials[0]==mat]
    bpy.ops.object.select_all(action='DESELECT')
    for p in parts:p.obj.select_set(True)
    ob=parts[0].obj
    bpy.context.view_layer.objects.active=ob
    cc.PARTS[:]=[p for p in cc.PARTS if p not in parts[1:]]
    bpy.ops.object.join()
    volume=ob.modifiers.new('Union','REMESH')
    volume.mode='VOXEL'
    volume.voxel_size=voxel*S
    volume.use_smooth_shade=True
    smooth=ob.modifiers.new('Polish','SMOOTH')
    smooth.factor=.85
    smooth.iterations=passes
    simplify=ob.modifiers.new('Curvature reduction','DECIMATE')
    simplify.ratio=.22
    cc._apply_modifiers(ob)
    for poly in ob.data.polygons:poly.use_smooth=True
    ob.select_set(False)

def face():
    group('Head',(-350,0,96))
    loft('Cowl',[(117,8,11,393,-5),(120,35,39,393,-5),(135,64,61,397,0),(162,76,73,398,1),
          (191,76,77,399,0),(214,72,72,400,0),(248,66,59,398,1),(273,45,43,398,6),(289,17,30,400,9)],
          yellow,n=64,k=5,power=.91)
    loft('Face',[(190,56,59,409,13),(211,63,59,406,15),(235,62,54,404,17),
        (260,60,46,403,20),(282,48,42,405,26)],skin,n=52,k=5,power=.8)
    def depth(x):return 98-.008*(x-404)**2
    def mask(x,v,h=0):return x,v,depth(x)-.006*(v-189)**2+h
    # The outer edge of each fin curls back above the ear. The front follows the arch of the eye.
    for side,profile,patch,socket,eye in [
      (-1,[(55,.8,1,301,-10),(60,4,5,300,-8),(79,12,16,299,2),(96,20,25,305,11),
           (112,32,31,316,19),(128,49,41,335,32),(143,62,44,349,39),
           (154,62,44,354,45),(165,56,40,362,48),(177,48,34,370,52),(189,31,24,363,49),(201,15,16,356,42)],
       [(333,141),(363,133),(396,146),(418,166),(426,188),(432,219),(379,200),(356,212),(339,197)],
       [(369,157),(384,162),(405,174),(422,190),(411,197),(395,200),(381,196),(373,188),(370,180)],
       [(381,170),(392,174),(402,181),(411,189),(406,196),(393,197),(384,192),(380,183)]),
      (1,[(65,.8,1,457,-26),(71,5,7,461,-25),(93,9,13,469,-19),(118,10,19,470,-8),
          (139,14,24,465,9),(155,19,27,461,18),(174,19,30,459,24),(189,15,23,456,24),(201,6,14,457,22)],
       [(440,188),(448,165),(467,139),(476,156),(476,181),(471,204),(455,204),(437,219)],
       [(445,191),(452,180),(467,167),(475,161),(474,183),(470,195),(461,199),(452,197)],
       [(450,189),(459,179),(468,172),(471,174),(471,184),(467,195),(460,197),(454,195)])]:
        loft('Swept fin',profile,blue,n=44,k=5)
        panel('Mask',patch,blue,mask,16,1.3,3)
        def rounded(loop):
            # Two corner-cutting passes preserve the eye tilt without sharp facets.
            for _ in range(2):
                loop=[tuple(V(a).lerp(V(b),u)) for a,b in zip(loop,loop[1:]+loop[:1]) for u in (.19,.81)]
            return loop
        panel('Socket',rounded(socket),black,lambda x,y:mask(x,y,5),6,1.3,2)
        panel('Eye rim',rounded(eye),white,lambda x,y:mask(x,y,8.5),4,1.25,2)
        if side<0:
            ridge=[(354,209,71),(370,200,94),(394,201,101),(418,209,105),(432,217,101)]
        else:
            brow=[(468,103,-13),(467,136,27),(458,155,56),(447,174,79),(443,186,90)]
            radii=[2,8,10,9,4]
            ridge=[(437,216,100),(447,207,92),(462,201,83),(471,203,68)]
        if side<0:
            brow=[(318,103,23),(339,122,53),(363,137,70),(392,154,88),(410,167,96),(422,186,101)]
            radii=[1,13,16,16,12,5]
        tube('Brow',brow,radii,blue,6,18)
        tube('Cheek ridge',ridge,[2.8]*len(ridge),blue,5,11)
    loft('Near sideburn',[(165,8,13,352,36),(186,14,24,350,44),(211,12,22,348,49),
         (238,10,19,341,54),(257,8,16,337,57),(276,2,6,343,64)],blue,n=36,k=5)
    loft('Far sideburn',[(169,6,16,470,18),(200,6,16,467,21),(247,4,9,462,27),(263,1,3,458,28)],blue)
    loft('Yellow bridge',[(134,1,1,417,41),(145,14,8,419,53),(154,17,9,425,65),(168,12,11,431,75),(184,6,7,432,88),
        (191,6,10,433,93),(200,8,11,434,98),(216,4,7,435,106),(221,1,3,435,109)],yellow,n=28,k=5)
    def arch(x,y):return x,y,84-.004*(x-395)**2+.007*(y-245)**2
    opening=[(352,264),(357,235),(365,214),(375,210),(404,219),(432,224),(451,217),(463,211),
             (457,230),(453,253),(459,275),(446,280),(400,288),(370,277)]
    panel('Throat',opening,mouth,arch,15,1.3,3)
    tube('Far cheek',[(468,201,57),(465,218,65),(460,245,65),(459,263,71),(459,276,83)],
         [6,7,8,7,4],skin,5,16)
    tube('Malar plane',[(361,206,69),(354,224,75),(347,253,75),(353,271,79),(364,281,85)],
         [10,10,9,10,7],skin,5,16)
    tube('Side trim',[(347,189,62),(343,205,72),(339,233,74),(336,255,73),(343,273,72)],
         [9,9,8,7,2],blue,5,14)
    tube('Gingiva',[(369,212,90),(389,214,99),(420,223,99),(442,221,92),(462,210,75)],4.6,gum,4,10)
    teeth=[(386,219,98),(396,221,100),(407,224,102),(418,226,101),(429,227,99),(439,226,96),(448,223,91),(454,219,86)]
    for x,y,d in teeth:
        oval('Incisor',(x,y,d),(6,6.1,5.6),ivory,(0,(x-404)*.53,(430-x)*.29),22,12,.69)
    for x,d in [(378,97),(460,82)]:
        loft('Canine',[(207,4,4,x,d),(214,7,6,x,d+2),(222,5,5,x+1,d+3),(229,1,2,x+2,d+4)],ivory,n=20)
    tube('Cheek',[(355,213,65),(352,235,70),(345,258,75),(356,273,78)],[9,9,8,6],skin,5,16)
    tube('Snarl',[(349,266,82),(354,236,88),(363,212,96),(377,207,101),(397,212,106),
         (430,221,108),(443,219,103),(464,207,86),(464,219,75),(456,251,73)],
         [6,5.2,4,3.8,3.2,3.4,3.4,3.4,4.2,4],skin,5,16)
    group('Jaw',(-350,0,96))
    loft('Chin',[(249,44,28,396,28),(266,56,40,400,38),(284,64,51,408,52),
         (296,62,53,412,60),(313,53,51,417,69),(329,44,46,423,75),(337,33,38,426,76),
         (340,14,16,427,80)],skin,n=60,k=5,power=.7)
    oval('Lower mouth',(407,265,87),(49,20,19),mouth,power=.73)
    loft('Tongue',[(246,6,5,400,89),(248,18,11,400,93),(256,29,14,402,97),
          (268,34,15,408,103),(281,27,11,414,103)],tongue,n=42,k=4,power=.95)
    tube('Tongue crease',[(400,248,96),(406,256,111),(412,270,118)],[.15,.3,.12],gum)
    tube('Gums',[(358,262,102),(368,276,114),(397,288,125),(430,284,120),(456,279,105),(453,258,95)],5.4,gum,4,14)
    for j,(x,y) in enumerate([(372,269),(379,275),(388,279),(398,281),(408,281),(418,280),(428,279),(438,278),(446,276)]):
        oval('Tooth',(x,y,124-.008*(x-409)**2),(6.1,6.35,6.8),ivory,(0,(x-396)*.4,27 if x<390 else -4),20,12,.7)
    for x,d in [(367,110),(454,103)]:
        loft('Fang',[(249,1,1,x-3,d),(256,4,4,x-2,d+1),(265,6,7,x,d),(275,6,6,x+1,d-1)],ivory,n=18)
    tube('Lower lip',[(354,231,80),(349,269,96),(366,284,114),(395,297,128),(423,292,125),
         (448,289,118),(468,295,101),(463,272,95),(455,247,82)],
         [1.5,6,7,7,7,7,5,5,2.4],skin,5,16)
    tube('Lip contour',[(354,278,96),(372,295,117),(397,306,126),(422,300,122),(449,296,114),(470,301,98)],
         [.3,1.4,2,1.7,1.3,.15],shadow,4)
    for j in range(13):
        x=416+j*3.6
        y=320+2*sin(j*1.9)-max(0,x-437)*.3
        d=121-.008*(x-423)**2
        tube('Whisker',[(x,y+7,d-.4),(x+(2 if x<440 else -2),y+2,d+1),(x+(2.6 if x<440 else -2.6),y-2,d+.6)],[.08,.39,.1],shadow,3,6)

def chest():
    group('Spine')
    loft('Trunk',[(147,38,43,9,-10),(164,80,62,5,-12),(190,110,78,2,-10),(232,111,85,0,-6),
        (264,96,74),(301,76,56),(330,66,53),(344,59,49)],yellow,n=52,k=4,power=.9)
    group('Chest')
    loft('Neck',[(148,46,51,24,34),(169,60,54,22,29),(217,64,59,28,36),(245,49,43,24,38)],black)
    for s in (-1,1):
        oval('Pectoral',(s*48,223,45),(56,46,37),yellow,(0,0,s*13),32,16)
        def rib(angle,y):
            w,h=sample([(164,80,62),(190,110,78),(232,111,85),(264,96,74),(301,76,56),(330,66,53)],y)
            return s*(w+3)*positive(cos(angle/80),.9),y,(h+3)*positive(sin(angle/80),.9)-max(0,(264-y)*.15)
        for j in range(3):
            y=242+j*22
            panel('Tiger stripe',[(-114,y-32),(-53,y-22),(4,y-4),(75,y+19),(7,y+9),(-58,y-4)],black,rib,4,.65,5,normal=(s,0,0))
        panel('Shoulder flash',[(14,154),(55,187),(65,208),(33,290),(31,243)],black,
             lambda x,y:(s*x,y,51+37*sqrt(max(.08,1-((x-48)/58)**2-((y-224)/52)**2))+4),7,.8,4)
    group('Hips')
    loft('Briefs',[(304,63,51),(326,73,56),(347,66,57),(371,41,41),(379,19,21)],blue,n=36)
    loft('Belt',[(309,72,56),(321,76,59),(339,74,60),(347,70,56)],red,n=44,fn=lambda x,y,d:(x,y+.133*x-.0014*x*x,d))
    box('Clasp',(0,335,61),(32,19,9),black,4)
    for sign in (-1,1):box('X',(0,335,66),(26,4,3),red,1,(0,0,sign*33))

def leg(s,k):
    a=(s*47,349,0);b=(s*(93 if s<0 else 81),392,16);c=(s*(123 if s<0 else 85),441,-5)
    group('Thigh_'+k)
    tube('Quadricep',[a,(s*62,363,6),(s*(84 if s<0 else 75),379,11),b],[28,34,33,26],yellow,4,26)
    oval('Vastus',(s*(76 if s<0 else 68),371,18),(39,23,21),yellow,(0,0,s*29),28,16)
    oval('Knee',b,(27,26,28),yellow)
    group('Shin_'+k)
    sleeve('Boot',b,c,[(.06,24),(.2,28),(.34,25),(.7,21),(1,20),(1.2,19)],blue,28)
    cuff(b,c,.28,31,black,.092)
    if s<0:tube('Spur',[(s*116,411,4),(s*121,393,9),(s*124,371,9)],[7,6,1],black)
    group('Foot_'+k,(s*(123 if s<0 else 85),441,-5))
    loft('Shoe',[(-16,18,20),(-4,22,28,0,7),(4,25,42,0,15),(12,27,51,0,24),(21,27,52,0,25)],blue,power=.79)
    loft('Sole',[(19,27,52,0,25),(22,28,53,0,25),(28,27,52,0,25),(29,26,51,0,25)],black,k=2,power=.76)
    tube('Toe line',[(0,-9,25),(0,1,51),(0,10,73),(0,19,76)],4,black,4,8)
    for x in (-9,9):
        tube('Trim',[(x,-7,22),(x,2,51),(x,10,71),(x,18,75)],.65,navy)

# Each edge is a swept forged blade with its own knuckle socket.
blades={
 -1:[[(110,250),(105,199),(106,137),(119,105),(134,85)],
     [(137,263),(141,195),(151,127),(167,94),(184,71)],
     [(170,275),(179,215),(193,160),(205,132),(221,110)]],
 1:[[(649,237),(667,201),(672,169),(669,146),(664,128)],
    [(642,250),(653,200),(651,133),(641,98),(627,71)],
    [(634,275),(631,205),(620,151),(606,122),(585,92)]]}
def socket(s,j):
    x,y=blades[s][j][0]
    return (x-350,y,211+11*j if s<0 else 177+14*j)
def arm(s,k):
    a,b,c=arms[s]
    group('UpperArm_'+k)
    tube('Arm',[a,(s*140,244,22),(s*160,276,40),b],[44,54,46,34],skin,4,36)
    oval('Biceps',(s*149,263,51),(45,60,44),skin,(0,0,-s*27),38,22)
    oval('Triceps',(s*152,256,15),(49,66,42),skin,(0,0,-s*23),32,18)
    for j in range(10):
        x=101+j*3.5;y=254+(j*7)%16
        d=51+44*sqrt(max(.1,1-((x-149)/48)**2-((y-263)/58)**2))
        tube('Hair',[(s*x,y,d),(s*(x+3),y+4,d+1.6),(s*(x+6),y+10,d-.4)],[.1,.69,.09],shadow,2,6)
    group('Chest')
    # An inclined bottom rim cuts across the biceps instead of a round shoulder ball.
    loft('Pauldron',[(142,1,1,107,24),(147,20,27,107,24),(159,37,44,111,24),(183,56,61,119,24),
          (212,63,69,119,24),(227,65,68,119,24),(231,60,65,119,24),(233,47,51,119,24)],
          blue,n=48,k=4,fn=lambda x,y,d:(s*x,y+.67*(119-x)*max(0,min(1,(y-158)/66))+(16 if s>0 else 0),d))
    for j in range(3 if s<0 else 0):
        x0=130-j*4
        tube('Scratch',[(s*(x0+u),201-j*7+.18*u,93-j*2.23-.008*(u+6)**2) for u in (-8,2,14)],[.15,1.05,.14],navy)
    group('Forearm_'+k)
    sleeve('Glove cuff',b,c,[(-.29,18),(-.21,34),(-.03,42),(.28,50),(.65,51),(.9,47),(1.2,38)],blue,40)
    cuff(b,c,.33,50.7,navy,.013,40)
    group('Hand_'+k)
    x0=-185 if s<0 else 245
    v=247 if s<0 else 236
    oval('Glove',(x0,v,151),(55,64,46),blue,(0,0,s*16),40,24,.84)
    for j in range(4):
        y=v-53+j*23;u=x0+(7,14,18,16)[j] if s<0 else x0-(4,0,-3,4)[j]
        oval('Finger',(u,y,179 if s<0 else 177),(37,18,29),blue,(0,0,s*18),32,16,.72)
        if j<3:
            tube('Fold',[(u+s*(t-12),y+13+.30*t,(206 if s<0 else 204)-.013*t*t) for t in [-17,-5,9,24]],[.16,1.12,1.17,.4],navy,4)
    oval('Thumb',(x0-s*39,v-17,140),(21,34,25),blue,(0,0,-s*37),28,16,.78)
    for j in range(3):
        x,y,d=socket(s,j)
        tube('Channel',[(x,y+5,d-23),(x,y+7,d-9),(x,y+12,d)],[12,10,7],navy,4,12)
        sleeve('Socket',(x,y+19,d-5),(x,y-8,d),[(0,4),(.17,7),(.56,8.5),(.92,8.4),(1,8.8)],steel,24)
        for t in [.5,.94]:cuff((x,y+19,d-5),(x,y-8,d),t,9.3,edge,.035)
        group('Fan%d_'%j+k)
        rows=[]
        for i in range(41):
            t=i/40
            q,v=curve(blades[s][j],4*t)
            width=(6.6+6.4*sin(pi*t))*(1-.98*t**7)
            if s==1 and j==0:width*=.76
            depth=d+36*t+27*t*t
            rows.append([(q-350+width*u,v,depth+width*z) for u,z in
                         [(-1,0),(-.78,.27),(-.17,.56),(.55,.41),(.96,.14),(1,0),(.14,-.5),(-.6,-.33)]])
        grid('Arc',rows,steel,sharp=32)
        tube('Specular edge',[row[0] for row in rows],[.63*(1-i/41) for i in range(41)],edge,1,5)
        group('Hand_'+k)

arms={-1:((-112,205,4),(-162,308,56),(-181,286,132)),1:((112,205,4),(207,298,48),(241,267,122))}
def model(f):
    palette()
    B=f.bone
    B('Root',(0,470,0),(0,440,0))
    B('Hips',(0,343,0),(0,313,0),'Root')
    B('Spine',(0,313,0),(0,263,0),'Hips')
    B('Chest',(0,263,0),(0,184,0),'Spine')
    B('Head',(48,192,96),(48,133,96),'Chest')
    B('Jaw',(47,224,142),(62,317,187),'Head')
    face()
    fuse('Head',blue,1.22,17)
    fuse('Head',yellow,1.43,9)
    fuse('Jaw',skin,1.23,9)
    chest()
    for s,k in [(-1,'R'),(1,'L')]:
        B('Thigh_'+k,(s*47,349,0),(s*(93 if s<0 else 81),392,16),'Hips')
        B('Shin_'+k,(s*(93 if s<0 else 81),392,16),(s*(123 if s<0 else 85),441,-5),'Thigh_'+k)
        B('Foot_'+k,(s*(123 if s<0 else 85),441,-5),(s*(123 if s<0 else 85),469,-5),'Shin_'+k)
        a,b,c=arms[s]
        B('UpperArm_'+k,a,b,'Chest')
        B('Forearm_'+k,b,c,'UpperArm_'+k)
        B('Hand_'+k,c,(c[0]+s*12,220,151),'Forearm_'+k)
        for j in range(3):
            x,y,d=socket(s,j)
            B('Fan%d_'%j+k,(x,y,d),(x,y-112,d),'Hand_'+k)
            f.elastic['Fan%d_'%j+k]=(1,{'Victory':[(0,1),(8,.01),(14,.01),(18+j,1),(49,1)]})
        arm(s,k);leg(s,k)
        fuse('Thigh_'+k,yellow,1.55,13)
    return [(blue,.26,False),(yellow,.4,True),(red,.4,False),(steel,.08,False)]

def actions(f):
    clips=original.actions(f)
    for clip in clips:
        for pose in clip.keys.values():
            for joint,dz in [('Head',-16),('Hand_R',6),('Hand_L',-10),('Foot_L',19),('Foot_R',-4)]:
                x,y,z=pose[joint]
                pose[joint]=(x,y,z+dz)
    return clips

def build():
    fig=Figure('Wolverine','knight_v2','cc-246',470,1.66,.35,1.22,1.403)
    fig.version='v2'
    return fig.run(model,actions)
