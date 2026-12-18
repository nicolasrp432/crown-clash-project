"""CC-252. Sue Storm. Local review only, based on the user's frontal still."""
from atelier import *
import prisma

def palette():
    global skin, blush, lip, lashes, brow, sclera, iris, ice, pupil, gleam
    global wheat, honey, flax, root, thread, navy, ocean, shell, piping, silver, blue, boot, rubber
    skin=material('CC_Skin','ffcfaf',0,.56)
    blush=material('Blush','db9076',0,.57)
    lip=material('Rose','b75554',0,.53)
    lashes=material('Liner','422526',0,.46)
    brow=material('Brow','896043',0,.62)
    sclera=material('Sclera','fff9f4',0,.29,.12)
    iris=material('Cornflower','497f9d',.08,.24,.34)
    ice=material('Iris fibres','9fe5ee',.15,.22,.46)
    pupil=material('Limbus','152339',0,.23,.33)
    gleam=lamp('Glint','fffff8',.7)
    root=material('Dark gold','9b734b',0,.51)
    honey=material('Sable blonde','c59b67',0,.46,.07)
    wheat=material('Champagne blonde','e4c28d',0,.41,.09)
    flax=material('Flax','f7dcac',0,.43,.07)
    thread=material('Silk highlights','fff0c8',0,.36,.15)
    navy=material('Navy braid','1b3453',0,.63)
    ocean=material('CC_Cloth','41678a',0,.62)
    shell=material('Shell','416f97',0,.56)
    piping=material('CC_Trim','f6f1e7',0,.58)
    silver=material('Brushed nickel','c4cbd0',.83,.29,.16)
    blue=material('Stitch','527897',0,.59)
    boot=material('CC_Armor','edeff2',.025,.42,.12)
    rubber=material('Rubber','192330',0,.65)

def portrait():
    group('Head')
    rings=[(87,5,8),(106,69,67),(141,119,107),(196,151,134),(249,156,142),
           (297,149,140),(342,141,129),(376,121,119),(405,85,101),(419,48,72),(425,3,32)]
    def shape(x,y,d):
        if d<0:return x,y,d
        g=lambda x,y:exp(-x*x-y*y)
        d+=15*g(x/13,(y-345)/9)+9*g(x/10,(y-332)/23)+4*g((abs(x)-11)/7,(y-348)/5)
        d+=7*g((abs(x)-76)/38,(y-341)/23)+10*g(x/47,(y-376)/16)
        d-=9*g((abs(x)-68)/34,(y-297)/29)+3*g(x/31,(y-376)/3)
        return x,y,d
    def front(x,y):
        w,d=sample(rings,y)
        return shape(x,y,d*sqrt(max(.001,1-(x/w)**2)))[2]
    loft('Malar plane',rings,skin,n=172,k=10,fn=shape)
    for s in (-1,1):
        oval('Ear',(s*144,311,0),(24,38,19),skin,n=30,h=18)
        oval('Concha',(s*151,311,16),(13,24,7),blush)
        tube('Helix',[(s*x,y,d) for x,y,d in [(147,333,13),(163,304,16),(155,286,13),(144,298,19)]],[2,4,4,1],skin,6,9)
        oval('Stud',(s*149,337,17),(5,5,5),silver)
        ring('Huggie',[(s*(150+7*sin(a)),343+10*cos(a),17+3*sin(a)) for a in angles(24)],1.9,silver)
        oval('Nostril',(s*8,350,front(s*8,350)+.25),(2.3,.85,.85),blush,n=14,h=7)
        def lid(x):return 297-.098*(x-70)
        def eye(x,y):return front(x,y)+3+13*max(0,1-((x-69)/36)**2-((y-lid(x))/27)**2)
        def lens(cx,cy,w,h,ma,z,lift=False):
            def pt(t,a):
                x=cx+w*t*cos(a)
                y=(lid(x) if lift else cy)+h*t*sin(a)*(1-.18*cos(a)**2 if lift else 1)
                return s*x,y,eye(x,y)+z
            grid('Eyes',[[pt(t,a) for a in angles(48)] for t in [.001,.18,.35,.55,.72,.86,.96,1]],
                 ma,caps=False,front=(0,0,1),thick=1)
        lens(69,297,36,27,sclera,0,True)
        lens(65,296,23.5,26,pupil,1.15)
        lens(65,297,21.2,23.4,iris,2)
        for i in range(32):
            a=.11+i*.093
            tube('Iris fibre',[(s*(65+r*cos(a)),297+r*sin(a),eye(65+r*cos(a),297+r*sin(a))+2.7) for r in (13,18,21)],[.18,.74,.15],ice,2,6)
        lens(65,294,15.2,17.4,pupil,3.2)
        for x,y,r in [(65+s*8,285,4.7),(65-s*8,291,2.1),(63,312,1.15)]:
            oval('Catchlight',(s*x,y,eye(x,y)+4),(r,r,2.1),gleam,n=16,h=9)
        line=[(69+36*cos(a),lid(69+36*cos(a))-26*sin(a)*(1-.18*cos(a)**2)) for a in [pi*i/22 for i in range(23)]]
        tube('Upper lid',[(s*x,y,eye(x,y)+1.55) for x,y in line],[.85+3.4*(1-i/23)**.5 for i in range(23)],lashes,2,10)
        for i in range(3):
            tube('Lash',[(s*x,y,front(x,y)+5) for x,y in [(98-i*4,280-i*3),(106-i*5,278-i*4),(114-i*6,271-i*5)]],[3,2,.15],lashes)
        tube('Arch',[(s*x,y,front(x,y)+1.8) for x,y in [(25,253),(41,251),(67,247),(87,246),(108,253)]],[2,5.6,6,4,.48],brow,7,12)
    def contour(points,r,m):
        tube('Cupid bow',[(x,y,front(x,y)+1.2) for x,y in points],r,m,6,9)
    contour([(-23,375),(-11,372),(0,373),(10,372),(23,375)],[.4,2.5,1.9,2.5,.4],lip)
    contour([(-21,376),(0,379),(21,376)],[.3,3,.3],blush)
    contour([(-24,375),(0,375),(24,375)],[.32,1.15,.32],lashes)

def locks():
    group('Hair')
    oval('Underlayer',(0,218,-62),(165,141,120),honey,n=54,h=38)
    # Swept, flattened curls with longitudinal ridges. Motion is on the free ends.
    def lock(path,widths,mat,roll=0):
        centers=interpolate(path,5)
        def ribbon(i):
            t=i/5
            w=max(.28,curve([(u,0) for u in widths],t)[0])
            v=(centers[min(len(centers)-1,i+1)]-centers[max(0,i-1)]).normalized()
            a=v.cross(V((sin(roll),0,cos(roll)))).normalized()
            b=a.cross(v).normalized()
            return lambda theta: centers[i]+w*(a*cos(theta)+b*(.61+.025*cos(9*theta+t))*sin(theta))
        rows=[ribbon(i) for i in range(len(centers))]
        grid('Wave',[[at(a) for a in angles(24)] for at in rows],mat,sharp=76)
        for j in range(3):
            strand=[at(1+j*.45+.17*sin(i*.21+j)) for i,at in enumerate(rows)]
            tube('Strand',strand,[.11+.72*sin(pi*i/(len(rows)-1)) for i in range(len(rows))],thread if j==1 else wheat,1,6)
    # Flow continuously from the part down the back, without a second fringe.
    # Set the roots below the swept locks to keep the part continuous.
    for s in (-1,1):
        for i in range(5):
            lock([(18-2*s,146-i*16,108-i*22),(18+s*15,135-i*16,113-i*21),
                  (18+s*41,117-i*10,101-i*25),(18+s*75,126-i*6,84-i*24)],
                 [2.4,11,14,4],wheat if i%2 else honey)
    for i in range(-8,9):
        a=i/8
        x=151*a
        lock([(17,97,77),(13+x*.43,65+9*a*a,9),(x*.78,78+12*a*a,-103),
              (x,142,-188+60*a*a),(x*1.04,221,-212+73*a*a),
              (x*1.05-10,307,-191+54*a*a),(x*1.03-24,392,-157+49*a*a),
              (x-42,451+15*cos(i),-163+42*a*a),(x-28,499+20*sin(i),-140+32*a*a)],
             [7,20,24,28,30,30,25,17,.4],[wheat,honey,flax,wheat][i%4],pi)
    for s in [-1,1]:
        for i in range(5):
            gust=1 if s<0 else .32
            path=[(19,142-i*15,117-i*28),(16+s*57,115-i*9,140-i*29),
                  (s*115,147-i*6,107-i*27),(s*(142+4*i),224,71-i*29),
                  (s*(157+5*i),283,42-i*29),(s*(164+i*4+32*gust),341,30-i*27),
                  (s*(144+i*6+31*gust),405,9-i*26),(s*(141+i*7+65*gust),447+10*i,-20-i*25),
                  (s*(119+i*9+94*gust),493+7*i,-34-i*18)]
            lock(path,[10,32,40,37,29,30,22,12,.3],[flax,wheat,honey,wheat,flax][i],s*i*.22)
    lock([(22,146,128),(-48,145,151),(-111,186,128),(-141,253,89),(-186,311,67),(-200,366,42),(-254,403,23)],
         [4,17,23,20,19,10,.4],wheat)
    lock([(-145,266,45),(-199,316,64),(-242,335,54),(-265,369,46)],[6,9,5,.25],flax)
    lock([(142,243,65),(134,282,59),(147,306,57),(136,363,53)],[9,9,6,.25],flax)

def uniform():
    group('Chest')
    loft('Neck',[(383,35,32),(437,38,33),(450,49,38)],skin)
    loft('Mock neck',[(411,41,38),(415,45,41),(436,47,45),(452,53,47)],piping,n=56)
    for a in angles(42):
        tube('Knit',[(r*sin(a),y,(r-3)*cos(a)) for r,y in [(45,415),(46,426),(49,442)]],1,piping,3)
    torso=[(432,42,38),(446,86,52),(463,95,61),(481,94,67),(506,89,72),
           (538,78,62),(562,72,54),(598,76,58)]
    def at(x,y,h=0):
        w,d=sample(torso,y)
        return x,y,d*sqrt(max(.01,1-(x/w)**2))+h
    loft('Base layer',torso,ocean,n=72,k=6,power=1)
    loft('Ivory yoke',[(435,55,49),(447,89,55),(463,97,64),(475,96,68),(477,94,67)],piping,n=64)
    for x in range(-60,61,6):
        tube('Suit rib',[at(x,y,.23) for y in range(477,577,4)],.55,blue,1,6)
    for s in (-1,1):
        tube('Inset seam',[at(s*x,y,1) for x,y in [(53,478),(43,519),(39,550),(40,578)]],.87,navy)
    # Raised roundel on the curved chest, with the open angled 4 from the photograph.
    def badge(x,y,d):
        return at(9+x+.09*y,512+y,d)
    for r,z,m in [(31,2,navy),(29.7,3,silver),(28.2,4,piping)]:
        grid('Roundel',[[badge(k*cos(a),k*sin(a),z) for a in angles(72)] for k in (.05,r*.3,r*.6,r*.8,r)],m,
             caps=False,thick=1.2,front=(0,0,1))
    ring('Inset', [badge(26*cos(a),26*sin(a),4.6) for a in angles(72)],.55,blue)
    panel('Four',[(-1,-22),(5,-22),(-11,6),(5,6),(5,-15),(11,-15),(11,6),(17,6),(17,11),(11,11),
                  (11,20),(5,20),(5,11),(-18,11),(-18,6)],navy,lambda x,y:badge(x,y,6),depth=2,step=3)
    group('Hips')
    loft('Waist',[(572,71,55),(594,79,59),(624,94,67),(652,96,66),(669,86,52),(682,58,32)],ocean,n=64,k=4)
    loft('Webbing',[(571,76,58),(575,80,61),(603,84,66),(605,82,63)],piping,n=64)
    for y,r in [(573,79),(604,84)]:
        ring('Binding',[(r*sin(a),y,(r-18)*cos(a)) for a in angles(64)],1.8,navy)
    for s in [-1,1]:
        box('Belt loop',(s*48,588,51),(12,36,9),shell,1.3,(0,s*30,0))
        tube('Pocket',[ (s*x,627-y,d) for x,y,d in [(23,0,66),(53,1,56),(77,3,38)]],1,navy)
    box('Buckle',(8,589,65),(66,34,8),silver,2)
    for x in [-9,18]:box('Enamel',(x,589,70),(21,31,5),boot,1.2)
    box('Latch',(37,589,68),(11,26,6),rubber,1)
    box('Tongue',(36,589,72),(4,16,2),silver,.7)

def jacket():
    # Open shell. Each panel starts on the zipper and wraps around to the centre back.
    group('Jacket')
    profile=[(399,33,45,68,46),(423,65,56,94,68),(447,48,67,113,80),(468,39,73,125,87),
        (489,45,76,128,88),(523,62,70,126,87),(563,94,62,144,99),
        (603,142,55,169,117),(634,178,38,186,128)]
    for s in [-1,1]:
        def edge(v,u):
            x,d,w,h=sample(profile,v)
            t=(v-399)/235
            flare=max(0,(t-.41)/.59)
            x*=1+(-.12 if s>0 else .19)*flare
            u0=1.28*u
            a=pi*u0
            if u<.39:
                k=sin(a)
                z=d*cos(a)+(17-24*flare)*sin(2*a)+4*sin(5*a+3*t)*sin(a)
                r=x+(max(x+6,w)-x)*k
            else:
                a=(u-.39)/.61*pi/2
                r=max(x+6,w)*cos(a)
                z=-h*sin(a)
            ripple=sin(pi*u)*sin(21*u+3*t)*(1+6*t)
            return s*r,v+s*13*flare*(1-u)+3*t*sin(12*u),z+ripple
        # Share the borders of the contrasting woven stripes with the blue panels.
        rows=[]
        for lo,hi,n,m in [(399,436,10,shell),(436,461,7,piping),(461,476,5,navy),(476,634,42,shell)]:
            def patch(v,u):
                offset=(6*cos(14*u)-1)*max(0,min(1,(v-399)/32,(526-v)/49))
                return edge(v+offset,u)
            band=[[patch(lo+(hi-lo)*i/n,j/52) for j in range(53)] for i in range(n+1)]
            grid('Windbreaker',band,m,False,False,thick=3.5,front=(0,0,1))
            rows.extend(band[1:] if rows else band)
        tube('Zipper facing',[(x-1.9*s,y,z+3.1) for x,y,z in (r[0] for r in rows)],4.05,piping,2,12)
        tube('Hem',rows[-1],3.1,piping,2,10)
        tube('Collar piping',rows[0],3,piping,2,9)
        for v in range(416,633,4):
            x,y,z=edge(v,0)
            box('Zipper tooth',(x-s*2,y,z+2.5),(2.6,1.6,2.4),silver,.3)
        if s>0:
            x,y,z=edge(630,0)
            box('Slider',(x,y,z+1),(9,12,8),silver,1.5)
            ring('Pull tab',[(x+4*sin(a),y+9+7*cos(a),z+7) for a in angles(16)],1.25,silver)

def leg(f,s,k):
    # The foreground leg crosses the other, whose boot sits farther back in depth.
    right=s<0
    hip=(s*47,645,12 if right else -12)
    knee=(1 if right else 12,750,50 if right else -49)
    ankle=(55 if right else -49,862,82 if right else -66)
    f.bone('Thigh_'+k,hip,knee,'Hips')
    f.bone('Shin_'+k,knee,ankle,'Thigh_'+k)
    f.bone('Foot_'+k,ankle,(ankle[0],891,ankle[2]),'Shin_'+k)
    group('Thigh_'+k)
    sleeve('Pant',hip,knee,[(-.23,31),(-.07,44),(.13,49),(.35,46),(.69,39),(.98,32),(1.05,29)],ocean,44)
    for a in (0,pi):
        at=axis(hip,knee)
        tube('Outside seam',[at(t,a,r) for t,r in [(0,46),(.13,49),(.35,46),(.69,39),(.98,32)]],1,blue,5)
    group('Shin_'+k)
    oval('Knee',knee,(32,31,32),ocean,n=32,h=16)
    sleeve('Calf',knee,ankle,[(0,31),(.16,31),(.38,29),(.65,25),(.96,21)],ocean,36)
    for t in (.04,.105,.17):cuff(knee,ankle,t,32,blue,.018)
    at=axis(knee,ankle)
    for a in angles(28):
        tube('Twill channels',[at(t,a,r) for t,r in [(.22,31),(.4,29),(.43,29)]],.56,blue,3,6)
    sleeve('Spat',knee,ankle,[(.44,29),(.52,30),(.78,24),(.89,23),(1.04,25)],boot,40)
    cuff(knee,ankle,.44,31,rubber,.043,40)
    cuff(knee,ankle,.53,30,boot,.014,40)
    cuff(knee,ankle,.94,25,boot,.02,40)
    group('Foot_'+k,ankle)
    loft('Ankle boot',[(-13,21,24),(0,25,28),(10,28,40,2,10),(19,31,48,5,18),(31,31,49,6,19)],boot,n=40,power=.82)
    loft('Tread',[(29,31,50,6,19),(31,32,51,6,19),(36,32,51,6,19),(37,31,50,6,19)],rubber,n=40,power=.8)
    for j in range(3):
        oval('Eyelet',(-23+j*7,4+j*1.35,20+j*4.2),(1.55,1.55,1.2),silver,n=12,h=8)
    tube('Toe welt',[(6+30*sin(a),26,18+48*cos(a)) for a in angles(44)],1.2,boot,2,8)

def arm(f,s,k):
    extended=s<0
    a=(s*99,466,0)
    b=(-157,508,93) if extended else (153,551,6)
    c=(-204,485,210) if extended else (212,636,55)
    f.bone('UpperArm_'+k,a,b,'Chest')
    f.bone('Forearm_'+k,b,c,'UpperArm_'+k)
    f.bone('Hand_'+k,c,tuple(V(c)+V((s*10,s*35,12))),'Forearm_'+k)
    group('UpperArm_'+k)
    oval('Shoulder',a,(42,37,43),shell,n=36,h=21)
    sleeve('Upper sleeve',a,b,[(-.16,31),(.04,44),(.25,44),(.48,38),(.73,34),(.89,35),(1.07,29)],shell,40)
    cuff(a,b,.12,45,navy,.046,40)
    cuff(a,b,.22,45,piping,.03,40)
    for t,r in [(.48,39),(.73,35),(.8,35),(.94,34)]:cuff(a,b,t,r,shell,.023,36)
    group('Forearm_'+k)
    oval('Elbow',b,(32,31,32),shell,n=34,h=18)
    sleeve('Folded sleeve',b,c,[(-.1,27),(.04,32),(.24,36),(.45,34),(.79,29),(.95,30),(1,29)],shell,38)
    for t,r in [(.13,36),(.2,37),(.44,35),(.68,32)]:cuff(b,c,t,r,shell,.025,36)
    cuff(b,c,.78,31,navy,.066,36)
    cuff(b,c,.98,32,shell,.064,36)
    cuff(b,c,1.03,26,navy,.02,36)
    group('Hand_'+k,c)
    if extended:
        oval('White glove',(-7,-23,14),(33,38,19),boot,(0,0,-24),38,22)
        oval('Thenar',(10,-16,26),(16,25,11),boot,(0,0,20))
        tube('Thumb',[(10,-11,19),(21,-18,24),(38,-30,29),(47,-31,31)],[14,12,9,2],boot,6,14)
        tube('Palm seam',[(-27,-36,26),(-14,-29,32),(-5,-16,34),(-1,-5,32)],[.45,.75,.66,.28],piping,5)
        starts=[(-31,-24,15),(-26,-39,15),(-11,-49,14),(5,-46,17)]
        tips=[(-75,-51,22),(-66,-79,21),(-39,-103,23),(-6,-102,26)]
    else:
        oval('Glove',(12,20,7),(22,32,14),boot,(0,0,-25),32,18)
        oval('Grip',(20,25,17),(14,22,6),rubber,(0,0,-25))
        tube('Thumb',[(-3,12,12),(-2,29,25),(3,39,23),(5,40,22)],[9,9,7,2],boot,5,12)
        starts=[(4+j*9,33-j*2,11) for j in range(4)]
        tips=[(5+j*7,67-j*2,24) for j in range(4)]
    for j,(u,v) in enumerate(zip(starts,tips)):
        joint='Digit%d_'%j+k
        f.bone(joint,tuple(V(c)+V(u)),tuple(V(c)+V(v)),'Hand_'+k)
        group(joint,c)
        start,end=V(u),V(v)
        offset=V((0,0,-2) if extended else (8,0,1))
        mid=start.lerp(end,.48)+offset
        tip=end+(end-mid).normalized()*5
        r=7.45 if extended else 5
        tube('Digit',[start,mid,end,tip],[r*1.14,r,r*.86,.8],boot,5,12)
        cuff(start,mid,.78,r*1.06,boot,.052,16)
        if not extended:
            tube('Grip',[p+V((-2,0,3.8)) for p in (start,mid,end)],[3.3,3.2,2],rubber,5,9)

def finish(body,f):
    verts=body.data.vertices
    xyz=np.empty((len(verts),3),'f')
    verts.foreach_get('co',xyz.ravel())
    x,d,y=(xyz/(S*f.scale)).T
    y=f.floor-y
    warm=(.32*np.exp(-(x/19)**2-((y-345)/13)**2)+.32*np.exp(-((abs(x)-86)/36)**2-((y-347)/24)**2))*(d>60)
    rgba=np.ones((len(verts),4),'f')
    shader=skin.node_tree.nodes.get('Principled BSDF')
    rgba[:,:3]=np.array(shader.inputs['Base Color'].default_value[:3])*(1-warm[:,None]*[0,1.18,1.29])
    attr=body.data.color_attributes.new(name='Complexion',type='FLOAT_COLOR',domain='POINT')
    attr.data.foreach_set('color',rgba.ravel())
    node=skin.node_tree.nodes.new('ShaderNodeVertexColor')
    node.layer_name='Complexion'
    skin.node_tree.links.new(node.outputs[0],shader.inputs['Base Color'])
    # Assign only the hanging ends, leaving the hairline, face and upper seams fixed.
    for source,stem,start,step in [('Hair','Hair',337,38),('Jacket','Hem',518,26)]:
        src=body.vertex_groups[source]
        lists=[[] for _ in range(4)]
        for v in verts:
            if v.groups[0].group==src.index and y[v.index]>start:
                lists[min(3,int((y[v.index]-start)/step))].append(v.index)
        for i,ids in enumerate(lists):
            if ids:
                src.remove(ids)
                body.vertex_groups.new(name=stem+str(i)).add(ids,1,'REPLACE')

def model(f):
    palette()
    B=f.bone
    B('Root',(0,899,0),(0,849,0))
    B('Hips',(0,636,0),(0,593,0),'Root')
    B('Chest',(0,593,0),(0,433,0),'Hips')
    B('Head',(0,421,0),(0,202,0),'Chest')
    B('Hair',(0,213,-142),(0,337,-58),'Head')
    B('Jacket',(0,453,-76),(0,518,-76),'Chest')
    for i in range(4):
        B('Hair'+str(i),(0,337+i*38,-58),(0,375+i*38,-58),'Hair' if not i else 'Hair'+str(i-1))
        B('Hem'+str(i),(0,518+i*26,-90),(0,544+i*26,-90),'Jacket' if not i else 'Hem'+str(i-1))
    portrait()
    locks()
    uniform()
    jacket()
    for s,k in [(-1,'R'),(1,'L')]:
        leg(f,s,k)
        arm(f,s,k)
    return [(shell,.38,True),(ocean,.29,True),(navy,.36,True),(piping,.26,True),
            (boot,.23,False),(wheat,.085,False),(flax,.075,False)]

def actions(f):
    # Reuse the approved effect timings. Tailor the motion to the longer coat and stance.
    clips=prisma.actions(f)
    for clip in clips:
        end=max(clip.keys)
        for t,pose in clip.keys.items():
            amp=1 if clip.name=='Idle' else 2.45
            for i in range(4):
                wind=sin(t*tau/end-.44*i)-sin(-.44*i)
                pose['Hair'+str(i)]=(amp*wind*.23,amp*wind*.13,-amp*wind*.09)
                pose['Hem'+str(i)]=(amp*wind*.21,0,amp*wind*.11)
            if clip.name in ('Move','Promote') and 'Thigh_L' in pose:
                pose.update(Thigh_L=(-8,0,0),Shin_L=(-23,0,0),Thigh_R=(12,0,0),Shin_R=(-8,0,0))
    return clips

def build():
    return Figure('Sue','sue','cc-252',899,1.08,.46,1.10,.86).run(model,actions,finish)
