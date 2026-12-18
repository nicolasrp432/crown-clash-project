"""CC-242. Articulated study based on the CC-239 helmet. Drawing units are 1 mm."""
import os, json, math as m
from pathlib import Path
import bpy
from mathutils import Matrix, Vector
import cc_rig as cc
import studio, framing
from sculpt import group, loft, tube, panel, box, grid, oval, sample, angles, S
from pawn import show

SOURCE=cc.ROOT/'assets'/'blender'/'review'
def helmet():
    global undersuit,silver,red, wine, gold, brass, seal, graphite, cyan, lamp
    with bpy.data.libraries.load(str(SOURCE/'iron-helmet-cc239.blend'),link=False) as (src,dest):
        dest.objects=list(src.objects)
    for ob in dest.objects:
        if ob.type=='MESH':
            bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.update()
    for ob in dest.objects:
        if ob.type=='MESH':
            cc._apply_modifiers(ob)
            ob.matrix_world=Matrix.Translation((0,.012,.712)) @ Matrix.Scale(.2,4) @ ob.matrix_world
            cc.PARTS.append(cc.Part(ob,'Head'))
    red,wine,gold,brass,seal,graphite,cyan,lamp=[bpy.data.materials[n] for n in
        ('Laca rubí','Bermellón oscuro','Oro champán','Latón','Junta','Grafito','Cerámica azul','Luz de visor')]

    from sculpt import material
    red.name='CC_Armor';gold.name='CC_Trim'
    undersuit=material('CC_Cloth','241f26',.05,.63)
    silver=material('Titanium','babec3',.86,.28,.14)
    # Joint lines on the back of the helmet follow the section radii of the original crown.
    group('Head',(0,190,12))
    sections=[(-142,166,169,-4),(-117,175,181,-4),(-72,180,195,-4),(-2,180,200,-4),(53,175,191,-2),(100,167,174,3),(138,154,153,9),(163,134,132,15)]
    def shell(u,y):
        w,d,c=sample(sections,y)
        return u,y,c-(d+.5)*max(.001,1-abs(u/w)**2.4)**(1/2.4)
    for s in (-1,1):
        for row in [[(0,104),(69,104),(92,91),(135,75),(159,65)],[(66,103),(78,50),(117,28),(125,-32),(119,-82),(105,-117)]]:
            tube('Panel break',[shell(s*x,y) for x,y in row],1.45,wine,4)
        for j in range(3):
            tube('Port',[shell(s*x,125+j*7) for x in range(22,67,7)],2.3,graphite)
def ring(name,x,v,d,profile,ma,axis=0):
    def pos(t,r,k):
        a,b=r*m.sin(t),r*m.cos(t)
        if axis==0:return (x+a,v+b,d+k)
        if axis==2:return (x+a,v+k,d+b)
        return (x+axis*k,v+a,d+b)
    grid(name,[[pos(t,r,k) for t in angles(48)] for r,k in profile],ma,caps=False,
         front=(0,0,1) if not axis else ((0,1,0) if axis==2 else (axis,0,0)))
def core(x,v,d,l,axis=0):
    for ma,profile in [(seal,[(37,-8),(38,1),(36,4),(30,4)]),
            (brass,[(35,2),(34,6),(32,7),(30,6),(28,3)]),
            (graphite,[(29,3),(29,6),(26,8),(24,7)]),
            (cyan,[(25,5),(25,9),(22,11),(20,9)]),
            (lamp,[(21,7),(20,10),(14,11),(.01,11.8)])]:
        ring('Energy cell',x,v,d,[(r*l,k*l) for r,k in profile],ma,axis)

def trunk():
    group('Hips')
    loft('Pelvis',[(881,66,50),(914,82,61),(947,80,61),(973,58,50),(989,27,32)],wine,power=.86)
    loft('Waist seal',[(888,75,60),(900,83,64),(922,82,65),(935,72,61)],graphite)
    loft('Hip yoke',[(894,79,64),(905,89,68),(921,86,67),(944,66,61)],red,power=.86)
    for s in (-1,1):
        tube('Belt joint',[(s*14,926,66),(s*49,919,59),(s*74,904,46)],2.3,wine)
        panel('Belt segment',[(40,920),(78,907),(89,923),(48,942)],red,
                lambda x,y:(s*x,y,76-.005*x*x),5,1.3,6)
    group('Spine')
    loft('Spinal suit',[(761,82,58),(795,96,72),(840,90,67),(912,72,58)],undersuit)
    for i in range(3):
        y=793+i*36;w=104-8*i
        loft('Gorget',[(y-5,w-7,71-i*3),(y+5,w,75-i*3),(y+31,w-7,72-i*3),(y+36,w-9,70-i*3)],wine,power=.87)
        path=[(0,y),(46-i*3,y-9),(48-i*3,y+22),(20,y+35),(0,y+36)]
        panel('Abdominal lamella',path+[(-x,y) for x,y in reversed(path) if x],red,
            lambda x,v:(x,v,84-i*3-.004*x*x-.003*(v-y-14)**2),6,1.3,6)
        for s in (-1,1):
            panel('Floating rib',[(44-i*2,y+2),(92-i*7,y-28),(92-i*7,y-4),(48-i*2,y+29)],gold,
                lambda x,v:(s*x,v,7+(76-i*3)*max(.05,1-(x/w)**2)**.45),7,1.5,5)
    group('Chest')
    loft('Neck',[(615,54,49),(662,60,55),(705,69,60)],undersuit)
    shape=[(665,57,51),(678,96,67),(709,123,83),(745,128,95),(777,119,90),(803,96,79),(820,78,72)]
    loft('Chest',shape,wine,n=56,power=.92)
    def plate(x,v,h=0):
        w,d=sample(shape,v)
        return x,v,h+d*max(.025,1-abs(x/w)**2.18)**.46
    chest=[(0,684),(60,668),(106,695),(124,738),(89,769),(47,796),(39,811),(0,817)]
    panel('Arc housing',chest+[(-x,y) for x,y in reversed(chest) if x],red,
          lambda x,v:plate(x,v,9+4*m.cos(x*.033)),9,1.4,6)
    core(0,746,109,1)
    for s in [-1,1]:
        tube('Cuirass seam',[plate(s*x,y,6.6) for x,y in [(98,691),(80,713),(87,727),(102,736)]],1.25,seal)
        tube('Gilded edge',[plate(s*x,y,9) for x,y in [(49,797),(72,784),(89,770),(109,755)]],2,brass)
        for k,ma in enumerate([graphite,cyan,lamp]):
            path=[(68,774),(95,756),(90,774),(78,784)]
            f=1-.23*k
            panel('Auxiliary lamp',path,ma,
                lambda x,v:plate(s*(82+(x-82)*f),770+(v-770)*f,12+2*k),3,.6,3)
        for i in range(3):
            tube('Back vent',[(s*x,y,-plate(x,y,5)[2]) for x,y in [(31,723+i*14),(56,729+i*14),(76,733+i*14)]],3.7,graphite)
        panel('Backplate',[(4,696),(41,680),(87,698),(94,771),(26,806),(4,798)],red,
                lambda x,v:(s*x,v,-plate(x,v,4)[2]),6,1,6,normal=(0,0,-1))
    for j in range(5):box('Spine lock',(0,711+j*21,-sample(shape,711+j*21)[1]-4),(22,16,10),graphite,2)

def arm(s,side):
    group('UpperArm_'+side,(s*132,721,0))
    oval('Shoulder bearing',(0,0,0),(50,50,53),graphite)
    loft('Upper arm',[(1,35,36),(29,43,44,s*12),(71,39,41,s*35),(99,32,34,s*48)],gold,power=.92)
    loft('Pauldron',[(-49,13,16,s*10),(-44,36,39,s*10),(-27,49,54,s*14),(2,54,56,s*18),(26,48,53,s*20),(38,42,45,s*23)],red,n=40)
    loft('Shoulder rim',[(26,49,54,s*20),(31,48,53,s*21),(35,46,51,s*22)],wine)
    for i,ma in enumerate([seal,silver,graphite,silver]):
        oval('Socket',(s*3,21,49+i*2),(23-i*4,24-i*4,8-i),ma)
    for i,ma in enumerate([seal,silver,graphite,brass]):
        oval('Front hinge',(s*44,90,35+i*2),(18-i*3,20-i*3,5),ma)
    tube('Bicep inset',[(s*14,42,40),(s*26,52,43),(s*47,67,40),(s*58,76,34)],2.3,brass)
    group('Forearm_'+side,(s*181,821,0))
    oval('Articulation',(0,0,0),(38,39,38),graphite)
    for i,ma in enumerate([seal,silver,graphite,silver]):
        oval('Pivot',(s*(24+i*4),1,0),(8,27-i*4,27-i*4),ma)
    loft('Gauntlet',[(-11,27,28),(2,40,41,s*3),(21,47,45,s*13),(55,44,42,s*30),(81,37,35,s*45),(100,31,31,s*53)],red,n=36)
    panel('Vambrace', [(-17,5),(17,-8),(39,25),(28,53),(3,43)],
          gold,lambda x,y:(s*x,y,49-.009*(x-y*.53)**2),7,1.4)
    for i in range(3):
        tube('Vent',[(s*(4+i*3),17+i*7,49),(s*(19+i*3),13+i*7,49)],1.5,graphite,k=1)
    for i,ma in enumerate([wine,red,seal]):
        v=74+i*10;w=40-i*3
        loft('Wrist ring',[(v,w,w,s*v*.54),(v+5,w+1,w,s*(v+5)*.54),(v+9,w-1,w-2,s*(v+9)*.54)],ma,k=2)
    group('Hand_'+side,(s*235,919,0))
    oval('Glove',(s*9,19,0),(40,32,34),wine,power=.75)
    oval('Knuckle plate',(s*10,10,18),(36,25,21),red,power=.72)
    core(s*10,47,0,.53,2)
    for i in range(4):
        x=s*(i*17-15)
        for j in range(2):
            box('Finger joint',(x,31+j*16-(i==3)*6,28-j*4),(16.6,15.7,23),red,4,(0,0,-s*5))
        box('Finger pad',(x,49-(i==3)*5,19),(15,12,12),wine,3)
    oval('Thumb',(-s*23,28,-1),(16,23,17),red,(0,0,s*21),power=.83)

def leg(s,side):
    group('Thigh_'+side,(s*64,940,0))
    loft('Thigh',[(-30,20,19),(-17,42,44),(9,52,51,s*6),(44,48,52,s*19),(86,40,43,s*31),(108,34,41,s*35)],gold,n=36,power=.84)
    loft('Hip plate',[(-34,28,34),(-18,50,47),(1,54,54,s*4),(17,49,51,s*7)],red,n=36)
    panel('Femur',[(1,5),(40,-4),(58,29),(60,75),(36,87),(26,48)],red,
            lambda x,y:(s*x,y,62-.009*(x-y*.35)**2),8,1.25,5)
    tube('Thigh groove',[(s*x,y,z) for x,y,z in [(0,33,51),(13,56,52),(17,76,47)]],1.8,brass)
    for j in range(2):
        tube('Lateral inlay',[(s*45,15+j*8,50),(s*48,28+j*8,51),(s*51,33+j*8,53)],1.2,wine)
    group('Shin_'+side,(s*99,1040,0))
    oval('Knee joint',(0,0,0),(43,38,43),graphite)
    loft('Greave',[(-10,36,40),(7,45,46),(29,46,45,s*7),(61,40,39,s*19),(97,36,37,s*31),(111,33,35,s*33)],red,n=36)
    for i,ma in enumerate([brass,red]):
        f=1-i*.125
        panel('Kneecap',[(-36,-16),(-20,-32),(14,-34),(37,-12),(33,22),(8,38),(-22,26)],ma,
              lambda x,y:(s*x*f,y*f,59+5*i-.014*x*x-.01*y*y),10,1.8,5)
    for j in range(3):
        tube('Boot groove',[(s*(8+j*4),42+j*11,45-j*2),(s*(28+j*4),50+j*11,43-j*2),(s*(44+j*4),41+j*11,32-j*2)],1.6,wine)
    for j in range(2):
        tube('Rear boot',[(s*7,48+j*16,-40),(s*18,53+j*16,-42),(s*39,47+j*16,-37)],2,wine)
    group('Foot_'+side,(s*131,1136,0))
    loft('Boot',[(-20,31,36),(-5,40,46,s*4,5),(11,49,66,s*9,19),(28,57,78,s*14,28),(40,58,79,s*15,29)],red,n=40,power=.8)
    loft('Sole',[(36,57,79,s*15,29),(39,60,81,s*15,29),(46,60,81,s*15,29),(48,57,79,s*15,29)],wine,power=.78)
    oval('Toe',(s*25,27,66),(49,18,44),red,power=.78)
    tube('Toe crease',[(s*x,y,z) for x,y,z in [(-17,22,89),(0,13,86),(32,11,82),(61,20,85)]],1.5,seal)
    for h in range(2):
        tube('Inset',[(s*x,v+11*h,d+10*h) for x,v,d in [(-28,3,33),(-4,-5,50),(21,-4,45),(47,4,27)]],3,brass)

def bones():
    specs=[]
    def add(name,x,v,w,parent=None):
        specs.append(cc.BoneSpec(name,(-x*S,0,(1184-v)*S),(-x*S,0,(1184-w)*S),parent))
    add('Root',0,1184,1150)
    add('Hips',0,940,901,'Root')
    add('Spine',0,901,803,'Hips')
    add('Chest',0,803,690,'Spine')
    add('Head',0,681,430,'Chest')
    for s,k in [(1,'L'),(-1,'R')]:
        add('UpperArm_'+k,s*132,721,821,'Chest')
        add('Forearm_'+k,s*181,821,919,'UpperArm_'+k)
        add('Hand_'+k,s*235,919,967,'Forearm_'+k)
        add('Thigh_'+k,s*64,940,1040,'Hips')
        add('Shin_'+k,s*99,1040,1136,'Thigh_'+k)
        add('Foot_'+k,s*131,1136,1184,'Shin_'+k)
    return specs

def animations():
    def pose(nod=0,turn=0,l=0,r=0,el=0,er=0,spread=0,lean=0,twist=0):
        return dict(Chest=(lean,0,twist),Head=(nod-lean*.55,0,turn-twist*.5),
                    UpperArm_L=(l,spread,0),UpperArm_R=(r,-spread,0),
                    Forearm_L=(el,0,0),Forearm_R=(er,0,0))
    rest=pose()
    idle=cc.Clip('Idle',{0:rest,15:pose(0,-6,0,2,2,4,1),30:pose(2,0,3,1,1,0,2,2),46:pose(0,6,0,-1,3,2,1),60:rest},loop=True)
    repulsor=pose(-3,-8,50,-14,43,9,-11,-4,-20)
    attack=cc.Clip('Attack',{0:rest,6:pose(-3,-9,12,-2,49,12,4,4,8),12:repulsor,
        14:pose(4,-8,43,-17,53,8,-11,5,-12),18:repulsor,30:rest},markers={'impact':12})
    check=cc.Clip('Check',{0:rest,6:pose(-8,-15,2,18,14,55,-7,-5,9),16:pose(-5,17,14,12,48,46,-7,-5,-5),26:rest})
    hit=cc.Clip('Hit',{0:rest,4:pose(12,-11,-15,-19,8,7,9,13,7),12:pose(-9,6,7,8,11,6,2,-9),21:rest})
    down=pose(-19,0,19,23,2,1,-9,-18)
    defeat=cc.Clip('Defeat',{0:rest,5:pose(8,3,-16,-11,3,6,7,9),18:down,31:down})
    up=pose(8,0,-15,-15,8,8,12,3)
    move=cc.Clip('Move',{0:rest,6:pose(-9,0,6,6,8,8,3,-6),12:up,21:pose(3,0,-19,-19,8,8,9,-4),28:rest},
        {0:{},6:{},12:{'Hips':(0,0,.087)},21:{'Hips':(0,0,.076)},28:{}})
    victory=cc.Clip('Victory',{0:rest,8:pose(-6,0,19,19,23,23,-7,-6),15:up,30:up,40:pose(-6,0,4,4,14,14,1,-3),48:rest},
        {0:{},8:{},15:{'Hips':(0,0,.107)},30:{'Hips':(0,0,.093)},40:{},48:{}})
    return [idle,move,attack,check,hit,defeat,victory]

def build(version="v1"):
    cc.reset_scene()
    bpy.context.preferences.filepaths.save_version=0
    out=Path(os.environ.get('CC_REVIEW_DIR',cc.ROOT/'qa-shots'/('cc-247' if version=='v2' else 'cc-242'))).resolve()
    out.mkdir(parents=True,exist_ok=True)
    rig=cc.build_armature('Iron',bones())
    helmet()
    trunk()
    for s,k in [(1,'L'),(-1,'R')]:
        arm(s,k);leg(s,k)
    # Keep the helmet seated on the same neck pivot, including its rear detail.
    pivot=rig.data.bones['Head'].head_local
    resize=Matrix.Translation(pivot) @ Matrix.Scale(.80,4) @ Matrix.Translation(-pivot)
    for p in cc.PARTS:
        if p.bone!='Head':p.obj.location.z+=.282
        elif version=='v2':p.obj.matrix_world=resize @ p.obj.matrix_world
    body=cc.bind_parts('Iron',rig)
    body.data.validate()
    if body.data.validate():raise ValueError('Mesh failed validation')
    clips=animations()
    cc.author_clips(rig,clips)
    studio.setup(1000)
    studio.aim((0,4,.46),(0,0,.46),1.05)
    if os.environ.get('CC_DRAFT'):
        for label,anim,frame,pos in [('pose','Idle',0,(0,4,.46)),('shot','Attack',12,(-2,4,1)),('back','Idle',0,(2,-4,1))]:
            show(rig,anim,frame);studio.aim(pos,(0,0,.46),1.05);studio.shoot(out/(label+'.png'))
        return dict(asset='Iron',triangles=len(body.data.polygons),glbBytes=0,bones=rig.data.bones,clips={})
    if cc.clearance(rig,body,clips,0):raise RuntimeError('Ground penetration')
    blend=SOURCE/f'iron-{version}.blend'
    dest=out/f'iron-{version}.glb';manifest=out/f'iron-{version}.manifest.json'
    result=cc.export('Iron',rig,body,clips,blend,dest,manifest)
    framing.set_poster(dest,'Idle',0)
    result['glbBytes']=dest.stat().st_size
    result['generator']='tools/blender/packs/captain_study/'+('king_v2.py' if version=='v2' else 'king.py')
    manifest.write_text(json.dumps(result,indent=2)+'\n')
    show(rig,'Idle',0)
    sc=bpy.context.scene
    sc.frame_start=0;sc.frame_end=60
    bpy.ops.object.select_all(action='DESELECT')
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            v=area.spaces.active;v.region_3d.view_distance=1.48;v.region_3d.view_location=(0,0,.46)
            v.region_3d.view_rotation=sc.camera.rotation_euler.to_quaternion()
            v.region_3d.view_perspective='ORTHO';v.overlay.show_overlays=False;v.shading.color_type='MATERIAL'
    bpy.ops.wm.save_as_mainfile(filepath=str(blend),compress=True)
    return result
