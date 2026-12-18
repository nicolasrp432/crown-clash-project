"""CC-241. Geometry in frontal drawing coordinates (horizontal, down, toward camera).
The origin in XY is between the feet. No photo textures or image planes.
"""
import math as m
import bpy, bmesh
from mathutils import Vector as V, geometry, Euler, Matrix
import cc_rig as cc

S=.001
def P(x,v,d): return V((-x,d,902-v))
def xyz(p):return V((-p[0],p[2],-p[1]))
def positive(t,p):return m.copysign(abs(t)**p,t)
def rad(x):return m.radians(x)
def material(key,color,metal=0,rough=.52,coat=0):
    a=cc.material(key,tuple((int(color[j:j+2],16)/255)**2.2 for j in (0,2,4)),metal,rough)
    inputs=a.node_tree.nodes.get('Principled BSDF').inputs
    inputs['Coat Weight'].default_value=coat
    inputs['Coat Roughness'].default_value=.22
    return a
def colors():
    global blue,navy,hem,shine,red,crimson,steel,silver,white,leather,hide,stitch,sole,shadow,skin,rose,lip,iris,coffee,black,glint,strap
    blue=material('CC_Armor','1c395e',.20,.44,.10)
    navy=material('CC_Cloth','1b304e',.03,.62)
    hem=material('Binding','102441',.14,.42)
    shine=material('Woven blue','365986',.18,.43)
    red=material('Enamel','b31e33',.35,.33,.32)
    crimson=material('Scarlet','931931',.08,.54)
    steel=material('Steel','8795a7',.68,.37)
    silver=material('CC_Trim','e0e5eb',.67,.27,.12)
    white=material('Off white','e9e4dc',.04,.47)
    leather=material('CC_Leather','493023',.02,.57)
    hide=material('Burnished leather','604434',.06,.52)
    strap=material('Dark leather','35221b',.02,.49)
    stitch=material('Saddle stitch','b98b64',0,.6)
    sole=material('Rubber','252631',.03,.56)
    shadow=material('Liner','0d1323',.01,.54)
    skin=material('CC_Skin','ffbf9d',0,.54)
    rose=material('Warmth','e89478',0,.58)
    lip=material('Smile','884736',0,.5)
    iris=material('Amber','a45a29',.02,.26,.38)
    coffee=material('Espresso','311b15',0,.33,.22)
    black=material('Pupils','140d12',0,.21,.23)
    black.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value=.24
    glint=material('Catchlight','ffffff',0,.2)
    a=glint.node_tree.nodes.get('Principled BSDF').inputs
    a['Emission Color'].default_value=(1,1,1,1);a['Emission Strength'].default_value=.55

bone='Head'
origin=(0,0,0)
def group(name,at=(0,0,0)):
    global bone,origin
    bone=name;origin=at
def mesh(name,pts,faces,mat,sharp=53,thick=0,bev=0,front=None):
    data=bpy.data.meshes.new(name)
    if bone=='Shield_L':
        pts=[(-x,y,-d) for x,y,d in pts]
        if front:front=(-front[0],front[1],-front[2])
    data.from_pydata([P(*(V(q)+V(origin)))*S for q in pts],[],faces)
    ob=bpy.data.objects.new(name,data);bpy.context.scene.collection.objects.link(ob)
    data.materials.append(mat)
    bm=bmesh.new();bm.from_mesh(data);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.normal_update()
    if front and (max(bm.faces,key=lambda f:f.calc_center_median().y).normal.y if name=='Cowl' else sum(f.normal.dot(xyz(front)) for f in bm.faces))<0:
        bmesh.ops.reverse_faces(bm,faces=list(bm.faces))
    for f in bm.faces:f.smooth=True
    for e in bm.edges:
        if e.is_manifold and e.calc_face_angle(0)>rad(sharp):e.smooth=False
    bm.to_mesh(data);bm.free()
    if thick:
        a=ob.modifiers.new('Depth','SOLIDIFY');a.thickness=thick*S;a.offset=-1;a.use_quality_normals=True
    if bev:
        a=ob.modifiers.new('Edge','BEVEL');a.segments=2;a.width=bev*S;a.limit_method='ANGLE';a.angle_limit=rad(35);a.harden_normals=True
    if thick or bev:cc._apply_modifiers(ob)
    cc.PARTS.append(cc.Part(ob,bone))
    return ob
def grid(name,rows,mat,closed=True,caps=True,**kw):
    n=len(rows[0]);f=[]
    for i in range(len(rows)-1):
        for j in range(n if closed else n-1):
            a=i*n+j;b=i*n+(j+1)%n;f.append((a,b,b+n,a+n))
    if caps:f.extend([tuple(range(n)),tuple(range((len(rows)-1)*n,len(rows)*n))])
    return mesh(name,[p for row in rows for p in row],f,mat,**kw)
def curve(pt,t):
    i=max(0,min(len(pt)-2,int(t)));u=t-i
    a,b,c,d=[V(pt[min(max(0,k),len(pt)-1)]) for k in (i-1,i,i+1,i+2)]
    return b+((c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3)*.5
def interpolate(pts,n):
    if n==1:return pts
    return [curve(pts,i/n) for i in range((len(pts)-1)*n+1)]
def angles(n):return [m.tau*i/n for i in range(n)]
def tube(name,points,r,ma,k=3,n=7):
    points=[V(p) for p in points]
    pts=interpolate(points,k);rows=[];u=None
    for i,p in enumerate(pts):
        tangent=(pts[min(len(pts)-1,i+1)]-pts[max(i-1,0)]).normalized()
        if u is None:u=tangent.orthogonal().normalized()
        v=tangent.cross(u).normalized();u=v.cross(tangent).normalized()
        size=r if isinstance(r,(int,float)) else curve([(x,0) for x in r],i/k)[0]
        rows.append([p+size*(m.sin(a)*u+m.cos(a)*v) for a in angles(n)])
    return grid(name,rows,ma,sharp=70)
def oval(name,c,r,ma,rot=(0,0,0),n=20,h=12,power=1):
    M=Euler([rad(v) for v in rot]).to_matrix()
    rows=[]
    for i in range(h+1):
        v=(i/h-.5)*(m.pi-.009)
        rows.append([V(c)+M@V(tuple(positive(a,power)*b for a,b in zip((m.sin(u)*m.cos(v),m.sin(v),m.cos(u)*m.cos(v)),r))) for u in angles(n)])
    return grid(name,rows,ma,sharp=70)
def box(name,c,size,ma,b=1.5,rot=(0,0,0)):
    M=Euler([rad(v) for v in rot]).to_matrix()
    pts=[V(c)+M@V(tuple((.5 if i&(1<<k) else -.5)*x for k,x in enumerate(size))) for i in range(8)]
    return mesh(name,pts,[(0,1,3,2),(4,5,7,6),(0,1,5,4),(1,3,7,5),(3,2,6,7),(2,0,4,6)],ma,bev=b)
def loft(name,profile,ma,n=32,k=3,power=1,fn=None):
    rows=[]
    # Each control ring gives height, width, depth radius, centre horizontally and in depth.
    profiles=[tuple(p)+(0,)*(5-len(p)) for p in profile]
    for a in [(*b,*c) for b,c in zip(interpolate([p[:3] for p in profiles],k),interpolate([p[3:] for p in profiles],k))]:
        v,w,h,c,d=a
        row=[(c+w*positive(m.sin(t),power),v,d+h*positive(m.cos(t),power)) for t in angles(n)]
        rows.append([fn(*p) for p in row] if fn else row)
    return grid(name,rows,ma)
def sample(table,t):
    i=next((k for k in range(len(table)-1) if table[k+1][0]>t),len(table)-2)
    s=max(0,min(1,(t-table[i][0])/(table[i+1][0]-table[i][0])))
    # Monotone height, Hermite interpolation for each of the other channels.
    a,b=table[i:i+2];u=table[max(i-1,0)];v=table[min(i+2,len(table)-1)]
    return tuple((1-3*s*s+2*s**3)*x+(3*s*s-2*s**3)*y+(b[0]-a[0])*s*(1-s)*(
        (1-s)*(y-u[j])/(b[0]-u[0])-s*(v[j]-x)/(v[0]-a[0])) for j,(x,y) in enumerate(zip(a,b)) if j)
def inside(p,path):
    x,y=p;yes=False
    for (a,b),(c,d) in zip(path,path[1:]+path[:1]):
        if (b>y)!=(d>y) and x<(c-a)*(y-b)/(d-b)+a:yes=not yes
    return yes
def panel(name,path,ma,fun,depth=2,bev=.45,step=5,holes=(),normal=(0,0,1)):
    pts=[];edges=[]
    for loop in [path,*holes]:
        start=len(pts)
        for a,b in zip(loop,loop[1:]+loop[:1]):
            n=max(1,round(m.dist(a,b)/step))
            for j in range(n):pts.append(V(a).lerp(V(b),j/n))
        edges.extend((j,j+1 if j+1<len(pts) else start) for j in range(start,len(pts)))
    def keep(p):return inside(p,path) and not any(inside(p,h) for h in holes)
    border=pts[:]
    for v in range(int(min(p[1] for p in path)),int(max(p[1] for p in path)),step):
        for x in range(int(min(p[0] for p in path)),int(max(p[0] for p in path)),step):
            p=V((x,v))
            if keep(p) and all((p-u).length>step*.65 for u in border):pts.append(p)
    verts,_,fs,*_=geometry.delaunay_2d_cdt(pts,edges,[],0,1e-5)
    faces=[f for f in fs if keep(sum((verts[i] for i in f),V((0,0)))/len(f))]
    return mesh(name,[fun(x,v) for x,v in verts],faces,ma,thick=depth,bev=bev,front=normal)
def mirror(path):return [(-x,v) for x,v in reversed(path) if x]+path
def star(name,at,r,d,ma,under):
    loop=[(m.sin(i*m.pi/5)*j,-m.cos(i*m.pi/5)*j) for i in range(10) for j in [r*(.46 if i%2 else 1)]]
    x,y,z=at
    def layer(rad,dep,tip,color):
        pts=[(x+u*rad,y+v*rad,z+dep) for u,v in loop]+[(x,y,z+dep+tip)]
        pts.extend([(a,b,z-5) for a,b,_ in pts[:10]])
        faces=[(i,(i+1)%10,10) for i in range(10)]+[(i,(i+1)%10,11+(i+1)%10,11+i) for i in range(10)]+[tuple(range(11,21))]
        mesh(name,pts,faces,color,sharp=8,bev=.45)
    layer(1.13,-2,.6,under);layer(1,0,d,ma)

def portrait():
    group('Head')
    face=[(128,18,18),(157,79,80),(207,108,105),(258,112,112),(288,108,112),(313,103,109),(333,97,103),(352,84,93),(367,63,79),(379,34,53),(384,5,8)]
    def expression(x,v,d):
        if d<0:return x,v,d
        g=lambda dx,dy:m.exp(-dx*dx-dy*dy)
        z=11*g(x/12,(v-328)/8)+5*g(x/10,(v-318)/15)+3*g((abs(x)-8)/6,(v-331)/4)
        z+=5*g((abs(x)-59)/29,(v-325)/19)+6*g(x/38,(v-353)/15)
        z-=5*g((abs(x)-52)/34,(v-284)/24)+2*g(x/25,(v-351)/2)
        return x,v,d+z
    def faceD(x,v):
        w,d=sample(face,v)
        return expression(x,v,d*m.sqrt(max(.01,1-(x/w)**2)))[2]
    loft('Cheeks and nose',face,skin,n=200,k=12,fn=expression)
    tube('Smile',[(x,351.8-3.6*(x/27)**2,faceD(x,351.8-3.6*(x/27)**2)+1) for x in range(-27,28,3)],
         [.3,.9,1,1,1,.95,.9,.85,.85,.85,.85,.85,.9,.95,1,1,1,.9,.3],lip,k=1,n=9)
    tube('Lip',[(x,354-3*(x/21)**2,faceD(x,354-3*(x/21)**2)+.55) for x in range(-21,22,7)],[.15,.85,1.25,1.45,1.25,.85,.15],rose,n=8)
    for s in (-1,1):
        oval('Dimple',(s*26,348,faceD(26,348)+.6),(1.6,1.3,1),lip,n=10,h=6)
        oval('Nostril',(s*6,333,faceD(6,333)+.18),(1.45,.65,.56),rose,n=12,h=6)
        oval('Ear',(s*118,284,2),(19,40,17),skin,(0,0,s*17),28,16)
        oval('Ear shell',(s*122,281,14),(11,24,4),rose,(0,0,s*16))
        tube('Helix',[(s*x,y,d) for x,y,d in [(112,302,17),(126,292,16),(135,268,13),(130,254,13),(120,257,17),(114,268,18)]],[3,4,4,5,4,2],skin,4,10)
        tube('Ear fold',[(s*x,y,d) for x,y,d in [(127,286,19),(122,277,19),(116,278,18)]],[1,3,3],skin)
        # Eye surface follows the curvature of the face. The iris is a nested corneal dome.
        # Follow the outer canthus up toward the temple. The upper lid cuts into the iris.
        def line(x):return 284-.115*(x-54)
        def sclera(x,v):
            u=(x-54)/34;t=(v-line(x))/24
            return faceD(x,v)+3.6+10.2*max(0,1-u*u-t*t)
        def irisD(x,v):return sclera(x,v)+.9+2.7*max(0,1-((x-51)/17.8)**2-((v-282)/19.6)**2)
        def lens(key,x0,y0,rx,ry,fn,mat,offset=0):
            def at(j,a):
                x=x0+rx*j*m.cos(a)
                v=y0+ry*j*m.sin(a)
                if key=='Eye':
                    v=line(x)+ry*j*m.sin(a)*(1-.19*m.cos(a)**2)
                return s*x,v,fn(x,v)+offset
            # A single central vertex prevents a pinhole or a separate specular spot.
            rings=[.1,.2,.3,.4,.5,.61,.72,.84,.93,1]
            n=48
            pts=[at(0,0)]+[at(j,a) for j in rings for a in angles(n)]
            faces=[(0,i+1,(i+1)%n+1) for i in range(n)]
            for j in range(len(rings)-1):
                for i in range(n):
                    a=1+j*n+i;b=1+j*n+(i+1)%n
                    faces.append((a,b,b+n,a+n))
            mesh(key,pts,faces,mat,front=(0,0,1),thick=1)
        lens('Eye',54,284,34,23,sclera,white)
        lens('Limbus',51,282,17.8,19.6,irisD,coffee)
        lens('Iris',51,282,15.5,17.4,irisD,iris,.45)
        for i in range(31):
            a=m.pi*i/30
            tube('Iris fibre',[(s*(51+f*m.cos(a)),282+f*1.1*m.sin(a),irisD(51+f*m.cos(a),282+f*1.1*m.sin(a))+.63) for f in (10,12,15)],[.034,.14,.05],coffee,k=1,n=5)
        lens('Pupil',51,280,12.2,13.3,irisD,black,.98)
        for x,v,r in [(51+s*5.2,274,2.7),(51-s*6,286,.98)]:
            oval('Glint',(s*x,v,irisD(x,v)+2.4),(r,r,.95),glint,n=16,h=9)
        for top in (True,False):
            arc=[]
            for j in range(25):
                a=j*m.pi/24;x=54+34*m.cos(a)
                arc.append((x,line(x)+(-23 if top else 22)*m.sin(a)*(1-.19*m.cos(a)**2)))
            tube('Eyelid',[(s*x,y,sclera(x,y)+.75) for x,y in arc],4.1 if top else 2.6,skin,k=2,n=10)
            if top:
                tube('Lash',[(s*x,y+1.9,sclera(x,y)+4.65) for x,y in arc],[.6+2.2*m.sin(m.pi*(j/24)**.7) for j in range(25)],coffee,2,9)
        tube('Chin strap',[(s*x,y,d) for x,y,d in [(111,298,25),(98,330,35),(84,351,46),(54,373,53),(18,386,56),(0,388,56)]],5,strap,k=4,n=10)
        box('Chin fitting',(s*89,348,45),(12,17,10),steel,2,(0,0,s*35))
    oval('Chin guard',(0,386,58),(29,7,12),leather,power=.72)
    # Helmet panels in cylindrical coordinates. U is arc length on a 124-unit radius.
    dome=[(62,.4,.4),(65,36,37),(77,71,75),(94,98,100),(116,115,116),(151,127,128),(191,130,132),(230,127,130),(263,120,125),(285,115,122),(310,109,117),(331,101,110),(355,81,91)]
    def helmet(u,v,h=0):
        w,d=sample(dome,v);a=u/124
        return (w+h)*m.sin(a),v,(d+h)*m.cos(a)
    grid('Crown',[[helmet(a*124,v) for a in angles(120)] for v in [62,62.5,63,64]+list(range(65,234,3))],blue,caps=True)
    aperture=[(21,275),(30,268),(49,261),(67,257),(83,257),(96,262),(105,270),(108,282),(104,294),(93,303),(79,308),(61,309),(43,308),(29,306),(21,302),(17,294),(16,284)]
    border=[(0,305),(12,308),(24,314),(46,318),(71,323),(90,326),(106,325),(123,318),(139,308),(152,290),(160,264),(167,250),(177,245),(189,244),(201,250),(216,263),(229,288),(244,310),(263,321),(311,339),(350,344),(390,346)]
    band=mirror(border)+[(390,230),(-390,230)]
    panel('Cowl',band,blue,lambda u,v:helmet(u,v,.08),4,.3,step=4,holes=[aperture,[(-x,y) for x,y in aperture]])
    tube('Cowl piping',[helmet(u,v,-.55) for u,v in mirror(border)],2.1,hem,k=3,n=8)
    for s in (-1,1):
        tube('Socket trim',[helmet(s*u,v,-.7) for u,v in aperture+[aperture[0]]],2.35,hem,k=3,n=9)
        def line(off):return [helmet(s*(86+off+max(0,202-v)*.15),v,.03) for v in range(77,260,7)]
        tube('Helmet seam',line(0),1.22,hem,k=2,n=7)
        tube('Helmet welt',line(-3.6),.82,shine,k=2,n=6)
        seam=line(-6.3)
        for a,b in zip(seam,seam[1:]):tube('Top stitch',[a,V(a).lerp(V(b),.52)],.53,shine,k=1,n=5)
        wing=[(130,237),(130,174),(196,124),(184,153),(150,181),(149,192),(181,168),(174,189),(149,208),(149,217),(168,204),(158,226),(140,239),(136,257)]
        panel('Temple wing',wing,steel,lambda u,v:helmet(s*u,v,2.4),3,.7,step=5,normal=(s,0,.2))
        oval('Rivet',helmet(s*144,233,2.7),(1.7,2,2),silver,n=12,h=6)

    emblem=[(-44,236),(-14,153),(14,153),(44,236),(21,236),(16,220),(-16,220),(-21,236)]
    panel('A',emblem,silver,lambda u,v:helmet(u,v,4),5,.85,step=4,holes=[[(0,174),(-10,204),(10,204)]])

def torso():
    group('Chest')
    for y,r,d,ma in [(485,40,-65,strap),(485,33,-78,steel),(485,26,-89,shadow),(485,22,-103,steel),(485,17,-116,strap),(485,12,-129,steel)]:
        oval('Back clasp',(0,y,d),(r,r,9),ma,power=.8)
    loft('Neck',[(333,35,33),(373,40,37),(396,41,38)],skin)
    group('Spine')
    loft('Underlayer',[(453,58,39),(477,78,52),(503,78,56),(527,78,58),(562,77,59),(575,69,54)],hem)
    # Interlocking red and ivory abdominal plates wrap around the ribcage.
    for i in range(-4,5):
        ma=crimson if not i%2 else white
        for top in (True,False):
            a=31*i
            path=[(-14,474),(14,474),(14,513),(10,517),(-10,517),(-14,513)] if top else [(-10,519),(10,519),(14,524),(14,556),(-14,556),(-14,524)]
            def wrap(x,y):
                u=(a+x)/86;w=81+(550-y)*.155
                return w*m.sin(u),y+abs(i)*1.5,(w*.765+1.55*(1-(x/15)**2))*m.cos(u)
            panel('Abdominal panel',path,ma,wrap,4,.85,6,normal=(m.sin(a/86),0,m.cos(a/86)))
            if i%2 and abs(i)<3:
                tube('Panel edge',[wrap(11,y) for y in ([482,502,512] if top else [524,545,551])],.68,steel,n=5)
    group('Chest')
    chest=[(377,46,43),(394,90,58),(414,106,65),(443,103,71),(471,96,70),(491,87,65),(504,78,61)]
    loft('Breastplate',chest,navy,n=52,k=4,power=.91)
    def suit(x,y,d=0):
        w,h=sample(chest,y)
        return x,y,d+h*max(.025,1-abs(x/w)**2.2)**(1/2.2)
    loft('Collar',[(373,49,44),(380,54,49),(398,57,51),(405,53,49)],hem,power=.85)
    for s in (-1,1):
        def patch(label,path,ma,z,depth=3):
            panel(label,path,ma,lambda x,y:suit(x*s,y,z),depth,.6,5)
        patch('Chest seam',[(2,407),(65,399),(92,420),(87,465),(80,487),(63,501),(27,480),(0,466)],hem,2.4)
        patch('Plating',[(4,411),(61,404),(89,423),(85,462),(79,483),(64,497),(28,478),(3,463)],blue,5.25)
        patch('Collar',[(11,400),(52,382),(67,402),(48,415),(10,410)],navy,8,7)
        patch('Chevron',[(25,431),(54,417),(81,409),(82,417),(48,430)],crimson,8.5)
        patch('Inlay',[(22,445),(51,427),(85,416),(85,422),(54,431),(28,450),(31,475),(26,474)],steel,8.3)
        tube('Trim',[suit(s*x,y,6) for x,y in [(51,483),(56,478),(75,474),(85,465)]],.88,shine,n=6)
        # Harness over the shoulders and all the way down the back.
        profile=[(497,82,28),(473,83,50),(434,77,63),(396,68,58),(378,64,39),(371,62,7),(382,63,-34),(404,64,-53),(451,66,-61),(509,73,-46),(543,77,-14)]
        def band(u,v,off=0):
            p=curve(profile,v);a=curve(profile,min(10,v+.05))-curve(profile,max(0,v-.05))
            along=V((a[0],a[2])).normalized()
            return s*(p[1]+u),p[0]-along[1]*off,p[2]+along[0]*off
        rows=[]
        for i in range(51):
            rows.append([band(x,i/5,-(4.8-.013*x*x)) for x in (-12,-10,-6,0,6,10,12)])
        grid('Harness',rows,leather,False,False,front=(0,-1,0),thick=4,bev=.65)
        for x in [-10,10]:
            tube('Rolled edge',[band(x,i/5,-4) for i in range(51)],1.05,strap,1,7)
            for i in range(13,67,2):
                tube('Thread',[band(x*.78,j/20,-4.45) for j in (i,i+1)],.44,stitch,1,5)
        for y in (404,418):box('Harness buckle',(s*73+(y-411)*.17,y,69),(27,3,5),silver,1,(0,0,-s*10))
        for x in (-12,12):box('Harness buckle',(s*(73+x),411-x*.17,69),(3,17,5),silver,1,(0,0,-s*10))
        tube('Reinforcement',[(s*75,450,64),(s*83,462,56),(s*89,468,49)],1.25,hide)
    star('Insignia',(0,446,78),28,5,silver,hem)
    group('Hips')
    loft('Trousers',[(550,68,52),(571,79,59),(600,91,64),(621,92,62),(641,74,55),(651,29,39),(652,2,12)],navy,n=44,power=.87)
    tube('Fly',[(0,570,59),(1,605,64),(1,626,61),(3,642,55)],1.55,hem)
    for s in [-1,1]:
        tube('Fold',[(s*x,y,d) for x,y,d in [(10,639,54),(25,630,59),(47,625,55),(68,611,47)]],[.5,2.6,2.2,.35],navy)
        tube('Pocket',[(s*x,y,d) for x,y,d in [(48,568,48),(61,600,51),(84,616,30)]],1.7,hem)
    loft('Belt',[(546,79,61),(548,84,66),(571,85,67),(575,81,62)],leather,n=44,k=2,power=.83)
    for y in [549,571]:loft('Piping',[(y-1,84,66),(y,85,67),(y+1,84,66)],strap,n=44,k=1,power=.83)
    box('Buckle',(0,560,68),(41,31,9),silver,2.2)
    box('Buckle tab',(0,560,74),(4,25,2.2),steel,.7)
    for s in [-1,1]:
        box('Belt tip',(s*29,560,67),(25,20,7),leather,1.1,(0,-s*12,0))
        box('Keeper',(s*45,560,61),(7,32,8),strap,1.5,(0,-s*23,0))
    for angle in [42,71,-67,130,-130]:
        a=rad(angle);rc=(0,angle,0)
        def loc(v,d):return ((86+d)*m.sin(a),v,(67+d)*m.cos(a))
        box('Pouch',loc(558,6),(29,40,18),strap,3,rc)
        box('Pouch front',loc(561,14),(27,29,5),hide,2,rc)
        box('Pouch flap',loc(549,16),(29,22,6),leather,2.3,rc)
        box('Pouch stud',loc(558,20),(8,7,3),steel,1.2,rc)

def legs(s,side):
    group('Thigh_'+side,(s*47,603,0))
    loft('Trouser leg',[(-27,15,28),(-10,37,48),(16,47,51),(40,47,49),(67,44,45),(97,43,43),(130,40,40),(154,31,32),(164,12,15)],navy,n=32,k=3)
    for x in [17,22]:
        tube('Outside seam',[(s*x,y,z) for y,z in [(0,44),(37,46),(83,40),(115,37),(133,34)]],1.45,hem,n=6)
    panel('Thigh inset',[(27,35),(36,17),(42,22),(41,74),(27,61)],crimson,
          lambda x,y:(s*x,y,1+m.sqrt(max(1,(52-y*.075)**2-(x*1.03)**2))),4,.8,step=5)
    for y in (75,92):
        tube('Crease',[(s*x,y+v,z) for x,v,z in [(-40,9,16),(-18,3,39),(0,0,43),(22,-3,37)]],[1,3.8,2.7,.3],navy,n=8)
    group('Shin_'+side,(s*47,738,0))
    loft('Shin',[(-33,23,26),(-14,39,39),(9,40,39),(26,42,42),(36,41,40),(49,38,38),(105,30,30),(119,19,21)],navy)
    for k,color in enumerate([hem,navy,blue]):
        size=1-k*.12
        knee=[(0,-42),(21,-34),(32,-9),(30,14),(16,29),(0,34)]
        panel('Knee',knee+[(-x,y) for x,y in reversed(knee) if x],color,
              lambda x,y:(x*size,y*size,45+k*2.7-.011*x*x-.005*y*y),6,.7,step=5)
    for sign in (-1,1):
        tube('Knee binding',[(sign*x,y,48.6-.011*x*x-.005*y*y) for x,y in [(0,-36),(17,-30),(27,-10),(26,11),(13,24),(0,29)]],1.3,hem,n=6)
    tube('Knee ridge',[(0,-26,44),(0,-5,49),(0,19,46)],1.3,shine)
    loft('Calf guard',[(37,37,39),(40,41,42),(52,40,40),(80,34,36),(110,32,35)],strap,power=.85)
    loft('Cuff',[(39,40,41),(41,42,43),(53,41,42),(55,39,41)],hide,power=.85)
    box('Shin inset',(0,66,39),(35,20,5),sole,1.5)
    for x in [-21,21]:box('Boot panel',(x,67,36),(5,30,6),hide,1.2)
    loft('Gaiter',[(74,37,40),(76,39,41),(96,35,38),(104,34,36)],leather,power=.86)
    group('Foot_'+side,(s*47,850,0))
    # Forward toe, outside heel, two-piece sole and recessed tread grooves.
    loft('Boot',[(-24,28,30,0,0),(-11,34,41,0,7),(4,37,60,0,21),(11,40,75,0,34),(23,41,80,0,38),(36,41,81,0,39)],leather,power=.8)
    loft('Toe',[(6,21,19,0,73),(11,31,32,0,77),(21,39,36,0,82),(35,40,39,0,82)],sole,power=.77)
    loft('Heel counter',[(9,32,28,0,-12),(20,38,33,0,-10),(36,39,35,0,-9)],sole,power=.72)
    loft('Sole',[(30,41,81,0,39),(33,42,83,0,39),(45,42,83,0,39),(48,40,81,0,39)],sole,k=2,power=.76)
    loft('Boot strap',[(-14,35,43,0,9),(-10,36,49,0,13),(-4,37,52,0,16),(2,36,51,0,17)],hide,power=.85)
    tube('Toe seam',[(x,17,112-.018*x*x) for x in range(-30,31,5)],1.25,shadow,n=6)
    for x in range(-24,25,12):
        box('Notch',(x,44,122-.011*x*x),(4,7,5),shadow,.65)
    for z in range(-30,117,13):
        box('Tread',(0,48,z),(66 if -9<z<97 else 49,8,9),shadow,1.3)
    for x in [-1,1]:
        tube('Vamp',[(x*u,y,d) for u,y,d in [(35,18,16),(31,5,39),(20,-1,51),(0,-3,54)]],1.65,strap,n=6)
        tube('Toe welt',[(x*u,y,d) for u,y,d in [(40,31,56),(36,31,99),(22,31,117),(0,31,122)]],1.3,shadow,n=6)

def arms(s,side):
    group('UpperArm_'+side,(s*98,427,0))
    loft('Sleeve',[(-37,5,5),(-30,25,27),(-14,36,38),(6,37,39),(31,35,35),(57,33,33),(81,31,31),(104,25,25),(114,10,10)],navy)
    loft('Shoulder armour',[(-37,5,5),(-31,26,26),(-17,38,39),(1,40,41),(17,38,39),(21,36,37)],blue,k=3)
    for j,ma in enumerate([hem,steel]):
        path=[(-35,14),(-6,2),(34,15),(34,27),(-6,17),(-35,27)]
        panel('Pauldron stripe',path,ma,lambda u,y:(s*(42+j-y*.13)*m.sin(u/37),y-j*2,(42+j-y*.13)*m.cos(u/37)),3,.65,step=4)
    loft('Sleeve stripe',[(30,35,35),(31,36,36),(48,35,35),(50,34,34)],crimson,k=2)
    tube('Sleeve fold',[(s*x,y,z) for x,y,z in [(-25,58,18),(1,64,31),(24,75,22)]],[.35,3.5,.4],blue)
    group('Forearm_'+side,(s*98,529,0))
    loft('Elbow',[(-28,12,12),(-16,29,30),(4,35,34),(25,33,33),(40,30,30),(73,24,24),(90,21,21)],navy)
    loft('Bracer',[(25,32,33),(30,35,35),(38,34,33),(70,28,28),(78,26,26)],blue)
    loft('Wrist binding',[(69,29,29),(73,30,30),(83,28,28),(86,26,26)],hem,k=2)
    panel('Elbow tab',[(-18,-5),(19,-6),(23,17),(12,26),(-16,21)],leather,
          lambda x,y:(x,y,-35+.016*x*x),5,1,step=4,normal=(0,0,-1))
    group('Hand_'+side,(s*98,615,0))
    loft('Glove',[(-11,21,21),(-5,25,24),(7,26,23),(24,28,21),(40,28,20),(50,24,17),(55,12,11)],leather,n=28,power=.84)
    loft('Glove hem',[(-10,26,25),(-7,28,27),(-3,28,27),(-1,26,25)],strap,k=2)
    for v in (0,3):
        tube('Rolled cuff',[(27*m.sin(t),v,24.5*m.cos(t)) for t in angles(24)+[0]],.95,hide,k=1)
    if s==1:
        # The fingertips close across the palm in the salute. The four pivots
        # open progressively on release and close in reverse order on the catch.
        for j in range(4):
            h=9+12.6*j
            group('Digit%d_L'%j,(115,615+h,7))
            w=[20,26,28,26][j];z=11-abs(j-1.6)
            tube('Curl',[(4,0,-12),(6,0,0),(3,0,z),(-6,0,z+4),(-w*.68,0,z+5),(-w,1,z+2),(-w-3,1,z-4),(-w-3,1,z-7)],
                 [5.4,7,7.4,7.2,6.8,6.8,5.2,1.8],leather,k=4,n=14)
            tube('Gusset',[(-w*.49,-5,z+9),(-w*.51,0,z+11.7),(-w*.54,4,z+10)],[.18,.54,.2],strap,n=6)
            for a in [4,10,16]:
                tube('Saddle stitch',[(-a,-3,z+11.1),(-a-3,-3,z+11.1)],.32,hide,k=1,n=5)
            tube('Piping',[(-w+1,-3,z+7),(-w*.7,-4,z+10),(-w*.46,-4,z+10),(0,-4,z+8)],[.22,.55,.5,.2],hide,n=6)
    else:
        for j in range(4):
            x=-19+j*12.7;h=[37,47,50,45][j]
            group('Digit%d_R'%j,(-98+x,641,10))
            tube('Knuckle',[(0,-14,1),(0,0,8),(0,h-27,10),(-1,h-20,6),(-2,h-17,-2),(-2,h-18,-10),(-2,h-21,-16)],
                 [5.6,7.1,7.4,7,6.7,6.7,2],leather,k=3,n=14)
            tube('Bend',[(-5,h-33,14),(0,h-34,17),(5,h-33,14)],[.2,.6,.2],strap)
            tube('Welt',[(-4,-9,12),(-4,1,14),(-4,h-29,16),(-4,h-22,14)],[.18,.61,.5,.15],hide)
    group('Thumb_'+side,(s*98,669,8))
    if s==1:
        tube('Thenar',[(-13,-12,0),(-12,-9,0),(-11,-5,0),(-9,0,0)],[7,12,12,9],leather,4,16)
        tube('Thumb',[(-13,-12,0),(-10,1,1),(-9,13,2),(-10,23,2),(-12,29,1),(-13,32,1),(-13,33.6,1)],
             [11,10.4,9.3,9.8,8.1,5.7,1.6],leather,4,18)
        tube('Thumb seam',[(-18,10,3),(-14,11,10),(-9,11,11),(-3,10,9)],[.1,.64,.65,.2],strap)
        tube('Side welt',[(-18,3,6),(-17,15,7),(-17,26,9),(-14,31,7)],[.2,.56,.52,.2],hide)
    else:
        tube('Thumb',[(17,-16,-4),(18,-8,-6),(19,1,-2),(17,8,2),(11,12,5),(8,13,6)],[11,11,10,9,7,2],leather,4,14)

def shield():
    group('Shield_L',(0,472,-105))
    def ring(name,profile,ma):
        grid(name,[[(r*m.sin(a),r*m.cos(a),d) for a in angles(72)] for r,d in profile],ma,caps=False,front=(0,0,-1 if ma==strap else 1))
    depth=lambda r:34-25*(r/134)**2
    ring('Rim',[(.1,26),(52,22),(93,13),(130,-1),(134,0),(136,3),(136,8),(134,10),(131,10)],steel)
    ring('Lining',[(.01,25),(52,21),(93,12),(130,-2),(131,0)],strap)
    for r1,r2,ma in [(0.01,53,blue),(53,80,red),(80,106,silver),(106,134,red)]:
        rr=[r1+(r2-r1)*i/6 for i in range(7)]
        ring('Concentric enamel',[(r1,depth(r1)-1.2)]+[(r,depth(r)) for r in rr]+[(r2,depth(r2)-1.2)],ma)
        if r1>1:ring('Etched rim',[(r1-.7,depth(r1)-.2),(r1,depth(r1)+.3),(r1+.7,depth(r1)-.5)],steel)
    star('Shield insignia',(0,0,35),48,3,silver,hem)
    for s in (-1,1):
        for v in [-30,30]:
            box('Loop anchor',(s*35,v,19),(23,16,6),steel,2)
            oval('Stud',(s*35,v,15),(3,3,2),silver,n=10,h=6)
        tube('Handle',[(35*s,v,d) for v,d in [(-30,18),(-33,4),(-25,-14),(0,-18),(25,-14),(33,4),(30,18)]],6,leather,k=3,n=9)
def model():
    colors();portrait();torso()
    for s,side in [(1,'L'),(-1,'R')]:
        legs(s,side);arms(s,side)
    shield()
