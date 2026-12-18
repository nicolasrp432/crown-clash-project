"""CC-243. View-space drawing units relative to x=375 of the supplied 736x960 reference.
Local depth is positive towards the viewer. Geometry has a back and no photo projections.
"""
from math import sin,cos,pi,tau,sqrt,exp
import bpy
from mathutils import Vector as V
from sculpt import (grid,mesh,group,oval,panel,box,loft,tube,angles,rad,material,
                    sample,curve,interpolate,positive)

def palette():
    global plate,chrome,iron,black,shade,lining,green,moss,velvet,piping,thread,gold,brass,belt,hide,seam,gaze,light,spark
    plate=material('CC_Armor','a1a29e',.84,.32,.11)
    chrome=material('Polished edge','d3d1c9',.91,.236,.13)
    iron=material('Gunmetal','55565a',.79,.38)
    black=material('Recess','19191c',.48,.46)
    shade=material('Visor','100e0d',.02,.86)
    lining=material('Lining','0a2117',.01,.92)
    green=material('CC_Cloth','204723',0,.82)
    moss=material('Mantle','25512a',0,.8)
    velvet=material('Deep folds','143920',0,.8)
    piping=material('Selvedge','36633e',0,.74)
    thread=material('Thread','708353',0,.76)
    gold=material('CC_Trim','dfac59',.84,.29,.12)
    brass=material('Antique gold','96652b',.81,.36)
    belt=material('CC_Leather','291c18',.01,.59)
    hide=material('Saddle','583024',0,.51)
    seam=material('Waxed cord','aa7b51',0,.63)
    def glow(name,col,energy):
        ma=material(name,col,.03,.35)
        bs=ma.node_tree.nodes.get('Principled BSDF').inputs
        bs['Emission Color'].default_value=bs['Base Color'].default_value
        bs['Emission Strength'].default_value=energy
        return ma
    gaze=glow('Ivory gaze','dedbd0',.26)
    light=glow('Emerald','16ee79',2.45)
    spark=glow('Corona','bcffd2',4.2)

def stroke(name,pts,r,ma,k=3,n=8):
    return tube(name,pts,r,ma,k,n)
def loop(name,pts,r,ma,n=7):
    stroke(name,pts+[pts[0]],r,ma,1,n)
def stitch(pts,ma,r=.4):
    for a,b in zip(pts,pts[1:]):stroke('Stitch',[a,V(a).lerp(V(b),.57)],r,ma,1,5)

def mask():
    group('Head')
    # A continuous dark shell carries the cutouts in the separately bevelled plates.
    skull=[(105,16,22),(118,51,59),(147,83,84),(181,93,95),(220,93,97),
           (250,89,95),(283,78,88),(305,65,78),(326,38,61),(332,19,45)]
    loft('Skull',skull,black,n=60,k=4,power=.91)
    def surface(x,y,h=0):
        w,d=sample(skull,y)
        return x,y,h+10+d*max(.015,1-abs(x/(w+4))**2.32)**.43
    def bilateral(outline):
        return outline+[(-x,y) for x,y in reversed(outline) if x]
    def face(name,outline,ma,h,th=4,b=.85,step=4):
        panel(name,outline,ma,lambda x,y:surface(x,y,h),th,b,step)
    brow=[(0,125),(23,126),(51,137),(75,158),(84,180),(80,192),(63,190),(26,203),(17,206),(0,201)]
    face('Frontal bone',bilateral(brow),plate,3,7,1.05)
    face('Forehead inset',bilateral([(0,121),(24,128),(34,139),(18,144),(0,145)]),iron,5)
    stroke('Crown lip',[surface(x,143-.008*x*x,7) for x in range(-28,29,4)],1,chrome)
    for s in (-1,1):
        def patch(label,poly,mat,h,t=4,b=.65):
            face(label,[(s*x,y) for x,y in poly],mat,h,t,b,3)
        def line(label,points,h,r,mat):
            stroke(label,[surface(s*x,y,h) for x,y in points],r,mat)
        ridge=[(12,203),(13,191),(18,181),(48,159),(61,147),(76,159),(86,179),(84,188),(64,187),(24,204),(16,205)]
        patch('Scowl joint',ridge,black,5,4)
        patch('Brow',[(14,202),(15,190),(20,181),(49,160),(62,149),(78,164),(85,185),(66,185),(27,201),(19,204)],plate,8,6,1)
        line('Brow bevel',[(13,203),(21,204),(44,196),(66,188),(81,187)],8,1.6,chrome)
        line('Temple seam',[(11,202),(12,190),(16,182),(40,165),(54,153),(62,139)],5,1.1,black)
        # Eye opening and the bevel around the aperture.
        rim=[(18,204),(55,190),(80,187),(83,224),(66,226),(22,229)]
        inner=[(25,207),(56,195),(76,194),(75,217),(26,222)]
        patch('Eye shadow',rim,shade,2)
        panel('Orbital frame',[(s*x,y) for x,y in rim],iron,lambda x,v:surface(x,v,5),
              6,.8,step=3,holes=[[(s*x,y) for x,y in inner]])
        line('Eye rim',[(77,194),(75,218),(59,219),(26,222),(23,209)],5,1.4,chrome)
        oval('Eye',surface(s*44,208,3.2),(16.3,5.6,3.7),gaze,(0,s*26,-s*12),28,12,1.14)
        # The cheek has a recessed triangular grille and stepped lip.
        cheek=[(17,206),(22,229),(62,226),(81,224),(88,242),(80,248),(65,251),
               (54,260),(47,273),(44,290),(40,296),(33,275),(29,270),(0,270),(0,213)]
        patch('Zygomatic plate',cheek,plate,3.5,6,1)
        line('Under eye',[(23,230),(45,228),(65,227),(81,225)],4,.72,black)
        patch('Cheek vent',[(43,296),(49,267),(60,252),(77,245),(83,246),(78,275)],shade,2)
        patch('Vent lip',[(44,294),(48,270),(57,255),(66,249),(81,246),(80,252),(68,254),(61,260),(54,277),(52,290)],iron,5)
        for j in range(3):
            line('Vent fin',[(55+6*j,278-j*4),(58+6*j,265-j*3),(63+5*j,257-j*2)],4,.94,iron)
        patch('Mandible',[(35,301),(56,286),(75,272),(84,247),(87,264),(78,292),(60,310),(45,319)],plate,4,6,1)
        line('Jaw seam',[(42,298),(65,281),(76,270),(82,251)],5,1,black)
        patch('Jaw link',[(32,275),(40,295),(46,303),(45,317),(32,324),(23,305),(14,294),(19,287),(33,289)],iron,6)
        for x,y,h,r in [(19,199,9,2.1),(34,163,5,1.35),(60,231,4,2),(44,233,4,1.8),
                         (31,234,4,2),(14,265,4,1.85),(28,266,4,1.45),(73,230,4,1.7),(61,287,5,1.45)]:
            oval('Countersink',surface(s*x,y,h),(r+1,r+1,1.15),iron,n=12,h=7)
            oval('Rivet',surface(s*x,y,h+1),(r,r,1.45),chrome,n=12,h=7)
    # Planar surfaces break at the bridge, the nostril edge and the underside.
    face('Bridge seat',bilateral([(0,198),(11,201),(17,222),(0,221)]),iron,5)
    rows=[]
    for y,w,edge,peak in [(203,5,111,118),(208,8,113,124),(245,22,113,143),(249,22,112,144),(255,11,109,119)]:
        rows.append([(-w,y,edge),(-3,y,peak),(3,y,peak),(w,y,edge)])
    grid('Nasal ridge',rows,chrome,closed=False,caps=False,front=(0,0,1),thick=6,bev=1.05,sharp=20)
    face('Mouth recess',bilateral([(0,270),(29,270),(36,291),(0,295)]),shade,4)
    face('Mouth bar',bilateral([(0,274),(21,274),(16,280),(20,287),(14,287),(11,283),(0,283)]),iron,8,4,.65,2)
    face('Lower lip',bilateral([(0,289),(30,289),(38,309),(30,324),(0,328)]),plate,7,6,1.0)
    face('Chin inset',bilateral([(0,299),(22,300),(33,325),(22,328),(0,329)]),black,9)
    face('Chin',bilateral([(0,301),(20,302),(30,324),(18,327),(0,327)]),chrome,13,6,1)
    face('Chin base',bilateral([(0,319),(15,319),(23,327),(0,329)]),iron,14,4,.8,3)

def hood():
    group('Head')
    # Closed oval with a flared lower edge, traced in the reference plane.
    front=[(0,107,116),(32,116,113),(66,143,104),(84,171,91),(96,208,74),
           (112,250,57),(127,283,50),(124,307,47),(102,316,47),(67,313,54),(27,326,59),(0,331,60)]
    outer=[(0,66,-4),(46,73,-7),(85,100,-9),(106,136,-11),(116,182,-16),
           (128,229,-21),(144,273,-22),(141,301,-20),(119,325,-12),(76,332,-7),(30,344,0),(0,346,0)]
    def path(line):
        p=interpolate(line,5)
        return p+[(-x,y,d) for x,y,d in reversed(p[1:-1])]
    a,b=path(front),path(outer)
    def point(j,t):
        x,y,d=a[j];u,v,w=b[j]
        r=sin(t*pi/2);k=cos(t*pi/2)
        folds=(2.8*sin(j*.45+.45*t)+1.4*sin(j*.83+t))*sin(t*pi)**.7
        return x+(u-x)*r+folds,y+(v-y)*r+.6*folds,w+(d-w)*k+folds
    # Return on the inside of the hood. The black lining casts a shadow over the face.
    rows=[[(x*.79,212+(y-212)*.85,-82) for x,y,d in a],
          [(x*.92,212+(y-212)*.97,d-50) for x,y,d in a],
          [(x, y,d-12) for x,y,d in a],a]
    grid('Silk lining',rows,lining,caps=False,thick=3)
    rows=[[point(j,t/24) for j in range(len(a))] for t in range(25)]
    for i in range(1,21):
        t=i/20*pi*.498
        rows.append([(x*cos(t),207+(y-207)*cos(t),d*cos(t)**3-151*sin(t)+
                      5*sin(j*.43-1)*sin(2*t)*cos(t)**2) for j,(x,y,d) in enumerate(b)])
    grid('Cowl',rows,moss,caps=False,front=(0,0,-1),thick=4)
    loft('Shadow lining',[(110,10,12,0,-13),(152,71,35,0,-30),(218,94,55,0,-37),
        (254,110,66,0,-32),(291,120,67,0,-20),(311,113,56,0,-12),(322,66,45,0,-14)],lining,n=56,power=.91)
    oval('Cowl back',(0,208,-150),(9,9,1.4),moss)
    for s in (-1,1):
        stroke('Hood seam',[(s*x,y,d) for x,y,d in [(0,73,-46),(2,89,-82),(5,130,-126),(5,161,-145),(2,209,-152),(5,254,-142),(8,289,-119),(15,317,-85)]],1.3,green)
    stroke('Folded edge',a[-2:]+a+a[:3],4.6,green,1,10)
    loop('Overlock',[point(i,.105) for i in range(len(a))],1.45,green)
    stitch([point(i,.16) for i in range(len(a))],piping,.65)
    for s in (-1,1):
        stroke('Hood pleat',[(s*x,y,d) for x,y,d in [(112,261,53),(123,284,50),(116,306,55),(88,311,60),(63,311,63)]],[1,3,5,5,1],green)

def costume():
    group('Chest')
    loft('Mail collar',[(275,38,39),(298,53,52),(367,56,52)],black)
    torso=[(316,62,54),(333,93,67),(361,114,80),(389,120,84),(417,114,82),
           (449,105,73),(469,107,74),(484,100,66),(497,89,61),(504,89,59)]
    def suit(a,y):
        w,d=sample(torso,y)
        t=sin(a)
        gather=exp(-((y-477)/36)**2)
        fold=3.0*cos(9*a-.026*y)+1.85*cos(14*a+.04*y)
        u=cos(a)
        z=fold*(.4+1.6*gather)+4*exp(-((y-395)/20)**2)
        if u>0:
            z+=(-7*exp(-((y-457+90*t)/7)**2)+5*exp(-((y-466+90*t)/11)**2))*exp(-((t-.05)/.33)**2)
            z+=3.8*sin(24*a+.085*y)*gather
        z*=max(0,min(1,(484-y)/9))
        return t*(w+z),y,u*(d+z)
    grid('Tunic',[[suit(a,316+i*2) for a in angles(104)] for i in range(95)],green)
    group('Hips')
    def skirt(a,y,pad=0):
        q=(y-487)/168
        t,u=sin(a),cos(a)
        folds=(2.7*sin(12*a+q)+3.5*cos(8*a+q*.5)+1.6*sin(17*a-q))*(1.3-.42*q)
        if u>0:
            run=y-545+126*(t-.21)**2
            folds+=exp(-((t-.21)/.65)**2)*exp(-((q-.31)/.36)**2)*(5*cos(.116*run)+3.5*cos(.19*run))
            folds-=exp(-((t+.43-.26*q)/.072)**2)*6
        folds*=max(0,min(1,(y-510)/12))
        w=87+58*q-15*q*q+folds+pad
        return w*t,y+q*q*(3*cos(5*a)-6*t*t),u*(69+29*q+folds+pad)
    grid('Skirt',[[skirt(a,487+i*2.4) for a in angles(128)] for i in range(71)],green,caps=False,thick=4)
    loop('Turned hem',[skirt(a,654) for a in angles(144)],1.9,velvet)
    stitch([skirt(a,648,1) for a in angles(160)]+[skirt(0,648,1)],piping,.62)
    loft('Under tunic',[(540,70,62),(589,95,71),(622,87,68)],black)
    # Belt, hand-stitched edges, offset brass buckle and punched keeper.
    loft('Leather sash',[(477,101,77),(480,103,84),(509,103,84),(514,101,77)],belt,n=64,power=.93)
    def waist(a,y,r=0):
        return (104+r)*sin(a),y,(85+r)*cos(a)
    for v in (481,510):
        loop('Bound edge',[waist(a,v,-1) for a in angles(88)],1.45,black)
        stitch([waist(a,v+(-2 if v>490 else 2)) for a in angles(96)]+[waist(0,v)],hide,.44)
    for a in (-.33,.81,-1.62,2.4,-2.35):
        box('Belt loop',waist(a,496,1),(14,43,9),velvet,2.6,(0,57.3*a,0))
    def buckle(x,y,d=0):return (x,y,96-.0046*x*x+d)
    outline=[(18,478),(23,477),(59,477),(65,479),(66,484),(66,512),(63,517),(58,518),
             (21,518),(17,516),(16,512),(16,483),(18,478)]
    stroke('Buckle',[buckle(x,y) for x,y in outline],3.7,gold,2,10)
    stroke('Pin',[buckle(13,497,1),buckle(21,497,2),buckle(30,497,2)],2.3,gold)
    for x in (-5,28,47,80):
        a=.0097*x
        oval('Punched hole',waist(a,497,1.3),(2.6,2.4,1.6),shade,n=12,h=8)
    box('Satchel loop',(-77,500,56),(26,54,10),hide,3,(0,-27,4))
    group('Pouch',(-91,509,57))
    for k,ma in enumerate([belt,hide]):
        box('Case',(-4,49,9+k*6),(56-k*5,118-k*3,35),ma,8,(0,-17,9))
    flap=[(-26,-6),(-16,-11),(15,-9),(25,-4),(22,18),(14,36),(5,43),(-9,44),(-22,36),(-29,21)]
    def leather(x,y):return x-y*.14,y,37+.28*x-.013*x*x-.008*(y-16)**2
    panel('Flap',flap,hide,leather,7,1.5,4)
    loop('Welt',[leather(x,y) for x,y in flap],1.3,belt)
    stitch([leather(x*.79,y*.87) for x,y in interpolate(flap+[flap[0]],3)],seam,.47)
    for off in (-1,1):
        stitch([(off*21-y*.15,y,32+off*6) for y in range(14,101,6)],seam,.53)
    oval('Snap',leather(-2,27),(5.4,6.1,3.8),gold)
    # Shoulder mantle and the folded scarf beneath the hood.
    group('Chest')
    loft('Mantle',[(290,69,60),(302,97,77),(315,131,84),(328,149,81),(347,147,72),(364,132,67)],moss,n=64)
    for i,ma in enumerate((velvet,green,moss)):
        stroke('Draped collar',[(x,y-i*(8+2*sin(x*.05)),d+1.5*i) for x,y,d in [(-147,352,19),(-128,335,48),(-88,333,73),(-49,349,85),(0,362,88),(47,349,84),(85,333,76),(121,334,56),(141,356,20)]],
               [4,9,10,9,8,7,9,10,3],ma,5,12)
    # Two alternating planes keep the chain visibly interlocked at close range.
    for j in range(27):
        t=j/26;ang=rad(20 if j%2 else 78)
        v=352+19*sin(pi*t)+5*t
        cx=-26+t*112;d=97+8*sin(t*pi)-t*5
        loop('Link',[(cx+5.8*cos(a),v+3.1*sin(a)*cos(ang)+1.1*cos(a)*cos(pi*t),d+3.1*sin(a)*sin(ang)) for a in angles(14)],1.34,gold if j%2 else brass)
    for x,y,t in [(-35,351,-12),(82,356,26)]:
        for i,ma in enumerate((brass,gold,brass,gold)):
            oval('Mantle brooch',(x,y,90+i*4),(29-i*2.2,23-i*1.65,7),ma,(0,t,t),32,12)
        loop('Engraved border',[(x+25.8*cos(a),y+19*sin(a)+cos(a)*t*.19,102-.27*t*cos(a)) for a in angles(46)],1.25,gold)
        for j in range(12):
            a=pi*j/6
            oval('Bead',(x+24*cos(a),y+18.5*sin(a)+cos(a)*t*.16,102-.3*t*cos(a)),(1.3,1.45,1.2),gold,n=8,h=5)

def mantle():
    group('Cape00')
    # The panels open from the shoulder yoke toward the hem. Wind ripples in depth
    # and the sloped train preserve the asymmetry in the original silhouette.
    def cloth(t,q,shift=0):
        a=t*1.48
        width=139+94*(q*q*(3-2*q))
        x=width*sin(a)-8*q+5*sin(q*5+t*4)
        y=321+q*(486+12*cos(5*a)+6*sin(9*a)-10*t)+q**3*16*(t<-.8)*max(0,(-t-.8)*5)
        z=-(104+105*q)*cos(a)-(15+42*q)*sin(a)**2+15
        pleat=(11*sin(16*a+q*1.5)+6*sin(24*a-2*q)+7*cos(9*a-q*3))*(.45+.7*q)
        return x+sin(a)*(pleat+shift),y,z-cos(a)*(pleat+shift)
    train=grid('Train',[[cloth(t/72,q/64) for t in range(-72,73)] for q in range(65)],
         moss,closed=False,caps=False,front=(0,0,-1),thick=5.5)
    train.data.materials.append(lining)
    # Inner return is dark green wool. Solidify leaves the original outer faces first.
    for face in list(train.data.polygons)[64*144:2*64*144]:
        face.material_index=1
    for s in (-1,1):
        stroke('Mantle border',[cloth(s,i/84) for i in range(85)],3.25,green,1)
        stitch([cloth(s*.971,i/90,1) for i in range(91)],piping,.75)
    stroke('Hem',[cloth(i/92,1) for i in range(-92,93)],2.6,green,1)
    stitch([cloth(i/88,.983,1.15) for i in range(-88,89)],piping,.72)

def sleeve(name,a,b,profile,ma,n=32,p=.98):
    a=V(a);b=V(b);axis=(b-a).normalized()
    right=V((1,0,0));right=(right-axis*right.dot(axis)).normalized()
    front=right.cross(axis).normalized()
    grid(name,[[a.lerp(b,t)+r*(positive(cos(u),p)*right+positive(sin(u),p)*front)
               for u in angles(n)] for t,r in profile],ma,sharp=45)
def cuff(a,b,t,r,ma,width=.038,n=28):
    sleeve('Edge',a,b,[(t-width,r-2),(t-.7*width,r),(t,r+.7),(t+.7*width,r),(t+width,r-2)],ma,n)

def legs(s,k):
    hip=(s*63,600,s*-7);knee=(s*77,709,-s*12+15);ankle=(s*88,824,-s*13)
    group('Thigh_'+k)
    sleeve('Cuisses',hip,knee,[(0,30),(.21,32),(.39,36),(.55,45),(.7,46),(1,39)],plate,40)
    for i in [-1,1]:
        stroke('Cuisses seam',[(hip[0]+i*16,655,38+hip[2]),(hip[0]+i*18,661,49+hip[2]),(knee[0]+i*18,689,39+knee[2])],1.2,iron)
    group('Shin_'+k)
    oval('Knee bearing',knee,(47,45,43),black)
    sleeve('Greave',knee,ankle,[(-.07,36),(.06,43),(.23,43),(.54,39),(.8,33),(1,32),(1.08,33)],plate,40,p=.89)
    for i in (-1,1):
        for j,ma in enumerate([iron,chrome,iron]):
            oval('Side boss',(knee[0]+i*(40+j*3),705,knee[2]),(8,29-j*4,24-j*3),ma)
        for t in [.37,.76]:
            x,y,d=V(knee).lerp(V(ankle),t)
            box('Buckle tab',(x+i*(38-6*t),y,d+8),(8,9,23),iron,2,(0,0,-s*5))
            oval('Bolt',(x+i*(42-6*t),y,d+13),(2.8,3.2,3.2),chrome,n=12,h=8)
        stroke('Greave inlay',[(knee[0]+i*35,732,knee[2]+26),(s*82+i*31,773,ankle[2]+27),(s*86+i*28,810,ankle[2]+19)],1.04,iron)
    for j,ma in enumerate([iron,chrome,plate]):
        oval('Poleyn',(knee[0],708,knee[2]+28+j*4),(44-j*2.7,37-j*2,19),ma,(0,0,-s*13),32,18,.89)
    cuff(knee,ankle,.96,36,black)
    cuff(knee,ankle,.92,37,chrome,.026)
    group('Foot_'+k,(ankle[0],824,ankle[2]))
    # Sculpted instep, flared toe, welt, articulated lames and dark sole.
    def foot(prof,ma):
        loft('Sabatons',prof,ma,n=40,power=.82)
    foot([(-18,27,29),(-5,32,34),(8,35,42,0,5),(21,38,61,0,19),(38,41,79,0,36),(55,42,82,0,38),(65,42,83,0,39)],plate)
    foot([(61,42,83,0,39),(64,43,84,0,39),(66,43,84,0,39),(69,41,82,0,39)],iron)
    foot([(68,41,82,0,39),(71,42,82,0,39),(77,41,81,0,39),(78,40,80,0,39)],black)
    foot([(22,12,10,0,61),(27,27,22,0,69),(37,38,34,0,80),(52,41,42,0,81),(63,42,43,0,81)],plate)
    for i in (0,1):
        pts=[(x,10+19*i+17*(x/38)**2,47+43*i-22*(x/38)**2) for x in range(-38,39,4)]
        stroke('Instep',pts,2.1,iron,2)
        stroke('Instep rim',[(x,v-2,d) for x,v,d in pts],1.3,chrome,2)
    stroke('Toe crest',[(0,24,71),(0,31,103),(0,46,122),(0,62,124)],[.45,1.6,1.4,.4],chrome)
    for i in (-1,1):
        for d in [48,82]:
            oval('Stud',(i*39,57,d),(2.5,2.5,2.5),chrome,n=10,h=6)

joints={'R':((-120,372,5),(-165,412,105),(-186,335,196)),
        'L':((111,373,0),(140,478,13),(172,553,39))}
digits=[
    [(-211,287,223),(-211,259,222),(-210,240,230),(-204,224,234)],
    [(-194,281,226),(-192,257,227),(-187,237,230),(-179,223,236)],
    [(-176,284,225),(-170,265,231),(-165,251,238),(-155,241,245)],
    [(-162,294,219),(-153,281,224),(-146,270,231),(-139,262,236)],
    [(-209,310,203),(-219,292,211),(-224,277,218),(-221,261,223)]]
leftdigits=[[(155+11*j,581,54-j*3),(158+11*j,601,58-j*3),(153+10*j,616,65-j*3),(147+9*j,613,73-j*3)] for j in range(4)]
leftdigits.append([(165,564,61),(159,575,68),(155,589,76),(151,600,74)])
def arms(k):
    s=1 if k=='L' else -1
    a,b,c=joints[k]
    group('UpperArm_'+k)
    oval('Rotor',a,(42,47,44),iron)
    sleeve('Rerebrace',a,b,[(0,39),(.1,42),(.38,36),(.74,30),(.89,30),(1,27)],plate)
    for t in [.12,.21,.76,.83,.9,.98]:
        cuff(a,b,t,42 if t<.25 else 32,iron if t<.85 else black)
    group('Chest')
    x=a[0]+s*4
    oval('Pauldron',(x,372,11),(42,47,49),plate,(0,0,-s*24),32,16,.91)
    oval('Inset',(x+s*3,390,2),(39,34,40),iron,(0,0,-s*24),28,14,.91)
    stroke('Rolled rim',[(x+s*u,v,d) for u,v,d in [(-30,349,24),(-20,380,54),(-5,400,51),(15,412,34),(31,403,19)]],3.1,chrome)
    group('Forearm_'+k)
    oval('Couter',b,(38,37,41),iron)
    for j in range(4):cuff(a,b,1.005-j*.046,33+j%2,black if j%2==0 else iron,.023)
    for j,ma in enumerate([black,chrome,iron,plate]):
        oval('Hinge',(b[0]+(32+j*2),b[1],b[2]),(8,26-j*2.4,26-j*2.4),ma)
    sleeve('Gauntlet',b,c,[(0,32),(.1,36),(.23,42),(.32,41),(.49,36),(.8,29),(.95,27),(1,26)],plate,40)
    for t,r,ma in [(.21,43,black),(.24,44,chrome),(.29,42,iron),(.89,29,iron),(.955,29,chrome),(.99,27,iron)]:
        cuff(b,c,t,r,ma,.023)
    axis=(V(c)-V(b)).normalized()
    radial=V((s*.48,.6 if k=='R' else 0,1))
    normal=(radial-axis*axis.dot(radial)).normalized()
    for t,r in ((.37,39),(.79,29)):
        oval('Pin',V(b).lerp(V(c),t)+normal*r,(2.5,2.5,2.5),chrome,n=12,h=6)
    group('Hand_'+k)
    if k=='R':
        oval('Wrist socket',(-186,337,196),(25,21,24),iron)
        loft('Palm',[(276,18,14,-188,217),(280,34,21,-188,217),(292,35,22,-188,213),
            (315,29,20,-187,204),(331,27,25,-186,201),(342,24,20,-186,193)],plate,n=32,power=.79)
        for j in range(3):
            stroke('Tendon',[(-204+j*15,287+j*2,239),(-200+j*13,304,231),(-196+j*9,326,218)],[1.3,.85,.23],iron)
    else:
        oval('Fist',(174,572,43),(26,32,26),plate,(0,0,-18),power=.79)
        sleeve('Thumb plate',(170,554,43),(181,587,41),[(0,25),(.6,27),(1,26)],chrome)
    for j,path in enumerate(digits if k=='R' else leftdigits):
        r=(8.55 if j<3 else 7.7) if k=='R' else 6.85
        group('Finger%d_'%j+k)
        for i,(p,q) in enumerate(zip(path,path[1:])):
            u=r*(1-.12*i)
            oval('Flexure',p,(u,u,u),black,n=14,h=8)
            sleeve('Phalanx',p,q,[(.06,u*.82),(.17,u*1.03),(.4,u),(.78,u*.91),(.89,u*.79),(.96,u*.63 if i==2 else u*.76)],plate,14,.82)
            cuff(p,q,.18,u*1.02,chrome,.055,14)
            if i<2:cuff(p,q,.82,u*.92,iron,.04,14)
        oval('Tip',q,(u*.63,u*.58,u*.68),chrome,n=12,h=7)
        x,y,d=path[0]
        oval('Knuckle',(x,y+5,d+7),(r*.86,r,r*.44),chrome,n=14,h=8,power=.8)

def magic():
    group('Arc',(0,0,0))
    x0,v0,d=-203,183,269
    for r,w,ma in [(33,1.4,light),(27,.64,spark),(18,1,light)]:
        loop('Halo',[(x0+r*cos(a),v0+r*sin(a),d) for a in angles(48)],w,ma)
    for j,a in enumerate(angles(12)):
        def polar(a,r,z=0):return (x0+r*cos(a),v0+r*sin(a),d+z)
        stroke('Sigil',[polar(a-.16,37),polar(a,44),polar(a+.14,34)],.94,light,k=1)
        if j%2:stroke('Rune',[polar(a,27),polar(a,16),polar(a+.8,7)],.82,spark)
        oval('Mote',polar(a,46+j%3*6,j%4*3),(1.7,2.1,1.5),light,n=8,h=6)
    oval('Core',(x0,v0,d),(8,8,8),spark)
    for i in range(3):
        loop('Orbit',[(x0+22*sin(a),v0+22*cos(a)*cos(i*2),d+22*cos(a)*sin(i*2)) for a in angles(36)],.8,light)

def body():
    costume();mantle()
    for s,k in [(-1,'R'),(1,'L')]:
        legs(s,k);arms(k)
    magic()
