"""One atlas per rigid miniature. Sample the source in bind space, separately for each moving part."""
import math
import bpy
import bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import cc_rig as cc

def components(body):
    mesh=body.data
    xyz=np.empty((len(mesh.vertices),3),np.float32)
    mesh.vertices.foreach_get('co',xyz.ravel())
    triangles=np.empty((len(mesh.polygons),3),np.int32)
    mesh.loops.foreach_get('vertex_index',triangles.ravel())
    indices=np.empty(len(triangles),np.int32)
    mesh.polygons.foreach_get('material_index',indices)
    groups=[g.name for g in body.vertex_groups]
    owners=np.array([v.groups[0].group for v in mesh.vertices])
    # In doombot-v1 the opposite hip guard was grouped with the first greave.
    # Split across the empty gap between armour pieces before simplifying either.
    if 'Doombot' in body.name:
        owners[(owners==groups.index('Shin_R')) & (xyz[:,2]>.251)]=groups.index('Hips')
    # Capes are continuous surfaces. Keep them intact across the joint boundaries.
    cape=[i for i,n in enumerate(groups) if n.startswith('Cape')]
    owner=owners[triangles[:,0]]
    if cape:
        owner[np.isin(owner,cape)]=cape[0]
    # Treat a continuous strand or coat as one surface across its animated joints.
    if 'Scarlet' in body.name:
        linked=[i for i,n in enumerate(groups) if n.startswith('Lock')]
        owner[np.isin(owner,linked)]=groups.index('Hair')
    if 'Sue' in body.name:
        for main, prefix in [('Hair','Hair'),('Jacket','Hem')]:
            linked=[i for i,n in enumerate(groups) if n.startswith(prefix)]
            owner[np.isin(owner,linked)]=groups.index(main)
    for i in np.unique(owner):
        idx=owner==i
        verts,remap=np.unique(triangles[idx].ravel(),return_inverse=True)
        pigment=None
        if groups[i]=='Head' and 'Complexion' in mesh.color_attributes:
            colors=np.empty((len(xyz),4),np.float32)
            mesh.color_attributes['Complexion'].data.foreach_get('color',colors.ravel())
            pigment=colors[triangles[idx],:3].mean(axis=1)
        yield groups[i],xyz[verts],remap.reshape(-1,3),indices[idx],owners[verts],pigment

def shield():
    # Concentric rings in the shield's rest space. Preserve a round edge even in profile.
    n=36
    rings=[(.0001,36), (53,30), (99,20), (131,10), (136,8), (136,2),
           (130,-2), (93,12), (52,21), (.0001,25)]
    verts=[(r*math.cos(t)*.001,-.105-d*.001,.430+r*math.sin(t)*.001)
           for r,d in rings for t in (math.tau*i/n for i in range(n))]
    faces=[]
    for j in range(len(rings)-1):
        for i in range(n):
            a=j*n+i
            b=j*n+(i+1)%n
            faces.extend([(a,a+n,b),(b,a+n,b+n)])
    return np.array(verts),np.array(faces)

def simplify(key,xyz,faces,limit,keep_tails=False):
    if key=='Shield_L':
        return shield()
    mesh=bpy.data.meshes.new(key)
    mesh.from_pydata(xyz.tolist(),[],faces.tolist())
    ob=bpy.data.objects.new(key,mesh)
    bpy.context.scene.collection.objects.link(ob)
    fine=key.startswith(('Fan','Cape','Arc','Storm'))
    if key.startswith('Cape'):
        # Threads, bolts and edging are baked into the surface, not kept as loose shards.
        bm=bmesh.new()
        bm.from_mesh(mesh)
        islands=[]
        for start in bm.verts:
            if start.tag:continue
            start.tag=True
            stack=[start]
            island=[]
            while stack:
                v=stack.pop()
                island.append(v)
                for edge in v.link_edges:
                    other=edge.other_vert(v)
                    if not other.tag:
                        other.tag=True
                        stack.append(other)
            islands.append(island)
        def area(group):
            return sum(f.calc_area() for v in group for f in v.link_faces)
        # Scarlet also has two separate fabric panels hanging from the belt.
        discard=sorted(islands,key=area,reverse=True)[3 if keep_tails else 1:]
        bmesh.ops.delete(bm,geom=[v for part in discard for v in part],context='VERTS')
        bm.to_mesh(mesh)
        bm.free()
        mesh.update()
    if not fine:
        # Fuse overlapping plates on a single rigid joint. Small pivots get a finer grid.
        voxel=max(.0016,min(.005,np.ptp(xyz,axis=0).max()/66))
        if key=='Head':voxel=.0023
        if key=='Jacket':voxel=.0021
        m=ob.modifiers.new('Shell','REMESH')
        m.mode='VOXEL'
        m.voxel_size=voxel
        m.use_smooth_shade=True
        m=ob.modifiers.new('Fairing','SMOOTH')
        m.factor=.85
        m.iterations=4
        bpy.context.view_layer.update()
        cc._apply_modifiers(ob)
    data=ob.data
    count=sum(len(p.vertices)-2 for p in data.polygons)
    if count<4:
        raise RuntimeError('Empty shell '+key)
    if count>limit:
        mod=ob.modifiers.new('LOD','DECIMATE')
        mod.use_collapse_triangulate=True
        mod.ratio=limit/count
        bpy.context.view_layer.update()
        cc._apply_modifiers(ob)
    bm=bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.triangulate(bm,faces=list(bm.faces))
    bm.verts.index_update()
    coords=np.array([v.co[:] for v in bm.verts])
    tris=np.array([[v.index for v in f.verts] for f in bm.faces],dtype=int)
    bm.free()
    bpy.data.objects.remove(ob,do_unlink=True)
    # Preserve the extremes, notably the sole and the edge of the shield.
    coords=xyz.min(axis=0)+(coords-coords.min(axis=0))*np.ptp(xyz,axis=0)/np.maximum(1e-8,np.ptp(coords,axis=0))
    return coords,tris

def texture(name,rgba,color):
    image=bpy.data.images.new(name,width=rgba.shape[1],height=rgba.shape[0],alpha=False)
    if not color:image.colorspace_settings.name='Non-Color'
    image.pixels.foreach_set(np.ascontiguousarray(rgba,dtype=np.float32).ravel())
    image.pack()
    return image

def materials(body):
    rows=[]
    for mat in body.data.materials:
        inputs=mat.node_tree.nodes.get('Principled BSDF').inputs
        rgb=inputs['Base Color'].default_value[:3]
        glow=inputs['Emission Strength'].default_value
        rows.append([*rgb,inputs['Roughness'].default_value,inputs['Metallic'].default_value,
                     *[min(1,x*glow) for x in inputs['Emission Color'].default_value[:3]]])
    return np.array(rows)

def atlas(body,parts,source_colors,slots):
    # Smart unwrap after simplification. Project every texel back onto the correct source
    # surface. A ray never picks up a different joint, even when fingers overlap at rest.
    mesh=body.data
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active=body
    body.select_set(True)
    mesh.uv_layers.new(name='Atlas')
    # Give the miniature's face more atlas space, without changing its final shape.
    portrait={}
    bot='Doombot' in body.name
    if bot or 'Scarlet' in body.name:
        for start,end,_,_,key,_ in parts:
            if key=='Head':
                for i in {v for f in range(start,end) for v in mesh.polygons[f].vertices}:
                    portrait[i]=mesh.vertices[i].co.copy()
                    mesh.vertices[i].co*=1.45 if bot else 1.98
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(63),island_margin=.004,margin_method='FRACTION',scale_to_bounds=True)
    bpy.ops.object.mode_set(mode='OBJECT')
    for i,co in portrait.items():
        mesh.vertices[i].co=co
    if portrait:
        mesh.update()
    side=1024
    uv=np.empty((len(mesh.loops),2),np.float32)
    mesh.uv_layers.active.data.foreach_get('uv',uv.ravel())
    uv=uv.reshape(-1,3,2)*side-.5
    col=np.zeros((side,side,8),np.float32)
    mask=np.zeros((side,side),bool)
    sorcerer='Strange' in body.name
    scarlet='Scarlet' in body.name
    oracle='Oracle' in body.name
    if sorcerer:
        palm=body.parent.data.bones['Mandala'].head_local
    for begin,end,tree,ids,key,pigment in parts:
        chaos=scarlet and key in ('Hex_L','Hex_R','Sigil','Ward','Bolt')
        plasma=bot and key.startswith(('Bolt_', 'Jet_', 'BootJet_'))
        if chaos or plasma:
            origin=body.parent.data.bones[key].head_local
        reach=.023 if key=="Head" else .012
        for index in range(begin,end):
            f=mesh.polygons[index]
            a,b,c=uv[index]
            x,y=np.maximum(0,np.ceil(uv[index].min(axis=0)).astype(int))
            u,v=np.minimum(side-1,np.floor(uv[index].max(axis=0)).astype(int))
            if x>u or y>v:continue
            e=b-a
            g=c-a
            det=e[0]*g[1]-e[1]*g[0]
            if abs(det)<1e-7:continue
            yy,xx=np.mgrid[y:v+1,x:u+1]
            t=((xx-a[0])*g[1]-(yy-a[1])*g[0])/det
            s=((yy-a[1])*e[0]-(xx-a[0])*e[1])/det
            ok=(s>=0)&(t>=0)&(t+s<=1)
            p,q,r=[mesh.vertices[i].co.copy() for i in f.vertices]
            n=f.normal.copy()
            points=np.array(p)+t[ok,None]*np.array(q-p)+s[ok,None]*np.array(r-p)
            for i,j,point in zip(yy[ok],xx[ok],points):
                loc=Vector(point)
                if plasma:
                    # Each plume gets a hot axial stripe even on the smallest silhouette.
                    angle=math.atan2(loc.y-origin.y,loc.x-origin.x)
                    band=abs(math.sin(angle*3))
                    col[i,j]=source_colors[slots['Corona' if band<.14 else 'Emerald']]
                    mask[i,j]=True
                    continue
                if chaos:
                    radial=math.hypot(loc.x-origin.x,loc.z-origin.z)/.00112
                    radius={'Hex_L':56,'Hex_R':56,'Sigil':275,'Ward':204,'Bolt':0}[key]
                    band=abs(radial-radius)
                    name='Corona' if band<2.8 or key=='Bolt' else 'Aura' if band<9 else 'Chaos'
                    col[i,j]=source_colors[slots[name]]
                    mask[i,j]=True
                    continue
                if (scarlet or bot) and key=='Head' and n.y>.39 and loc.y>.051:
                    # The eye paint crosses several facets. Project it in the source portrait plane.
                    hit,normal,face,_=tree.ray_cast(loc+Vector((0,.042,0)),Vector((0,-1,0)),.066)
                else:
                    hit,normal,face,_=tree.ray_cast(loc+n*reach,-n,reach+.012)
                if face is None:
                    hit,normal,face,_=tree.find_nearest(loc)
                if face is None:continue
                surface=ids[face]
                if oracle and key=='Hips' and loc.y>.066:
                    # Do not let the buckle beneath the front stole bleed through the velvet.
                    # Project the brocade, border and diamond in the plane of the embroidery.
                    x=abs(loc.x)/.001044
                    v=902-loc.z/.001044
                    if 554<v<747 and x<51+(v-554)*.04:
                        surface=slots['Iris lining']
                        if x>45+(v-554)*.04 or x<32*(1-abs(v-689)/78):
                            surface=slots['CC_Trim']
                        if x<20*(1-abs(v-689)/52):surface=slots['Emerald']
                if bot and key=='Head' and loc.y>.089:
                    x=abs(loc.x)/.00124236
                    y=218-(loc.z/.001044-684)/1.19
                    if 24<x<71 and 196<y<221:
                        # Keep the luminous slit continuous across the bevel of the eye socket.
                        eye=((x-44)/15.4)**2+((y-208+.22*(x-44))/5.1)**2
                        if eye<1:surface=slots['Emerald']
                        elif surface in (slots['Emerald'],slots['Corona']):surface=slots['Visor']
                if sorcerer and key in ('Mandala','Wheel','Halo','Portal','Ray'):
                    # Preserve the fine radial dividers even at the board's texel density.
                    dx,dz=loc.x-palm.x,loc.z-palm.z
                    radius=math.hypot(dx,dz)/.00108
                    name='CC_Glow'
                    if key=='Ray' or (key=='Mandala' and radius<24):
                        name='White heat'
                    elif key=='Wheel' and 39<radius<52 and abs(math.sin(6*math.atan2(dz,dx)))>.27:
                        name='Amber glass'
                    elif key=='Mandala' and (29<radius<34 or 57<radius<63):
                        name='Amber glass'
                    col[i,j]=source_colors[slots[name]]
                    mask[i,j]=True
                    continue
                # The layered winged helmet overlaps the forehead. Avoid projecting the
                # underlying skin onto the outside of its thin steel dome.
                if key=='Head' and 'Thor' in body.name and surface==slots['CC_Skin'] and point[2]>.705:
                    surface=slots['CC_Armor']
                col[i,j]=source_colors[surface]
                if pigment is not None and surface==slots['CC_Skin']:
                    col[i,j,:3]=pigment[face]
                # Preserve small recesses around plates and seams as a subtle cavity tint.
                col[i,j,:3]*=.72+.28*abs(normal.dot(n))
                mask[i,j]=True
    for _ in range(6):
        before=mask.copy()
        for axis in (0,1):
            for direction in (-1,1):
                take=np.roll(before,direction,axis)&~mask
                col[take]=np.roll(col,direction,axis)[take]
                mask[take]=True
    mat=cc.material('Paint',(1,1,1),1,1)
    mat.name='CC_Armor'
    nodes=mat.node_tree.nodes
    link=mat.node_tree.links.new
    shader=nodes.get('Principled BSDF')
    def connect(label,pixels,color,y):
        tex=nodes.new('ShaderNodeTexImage')
        tex.image=texture(label,pixels,color)
        tex.location=(-690,y)
        return tex.outputs[0]
    arr=np.ones((side,side,4),np.float32)
    arr[:,:,:3]=col[:,:,:3]**(1/2.2)
    link(connect('Paint',arr,True,300),shader.inputs['Base Color'])
    arr[:,:,0]=1
    arr[:,:,1:3]=col[:,:,3:5]
    sep=nodes.new('ShaderNodeSeparateColor')
    sep.location=(-340,-80)
    link(connect('Roughness + metal',arr,False,-70),sep.inputs[0])
    link(sep.outputs[1],shader.inputs['Roughness'])
    link(sep.outputs[2],shader.inputs['Metallic'])
    if col[:,:,5:].max()>.02:
        arr[:,:,:3]=col[:,:,5:]**(1/2.2)
        link(connect('Lights',arr,True,-450),shader.inputs['Emission Color'])
        shader.inputs['Emission Strength'].default_value=1.5
    mesh.materials.append(mat)

def reduce_mesh(body,budget):
    slots={m.name:i for i,m in enumerate(body.data.materials)}
    colors=materials(body)
    groups=[g.name for g in body.vertex_groups]
    raw=list(components(body))
    effects={}
    scarlet='Scarlet' in body.name
    if 'Doombot' in body.name:
        from doombot import make_plasma
        effects=make_plasma(body.parent)
        budget=7420-sum(len(fs) for _,fs in effects.values())
    if scarlet:
        from chaos import spell_meshes
        effects=spell_meshes(body.parent)
        budget=7500-sum(len(fs) for _,fs in effects.values())
    if 'Strange' in body.name:
        from mandala import spell_meshes
        effects=spell_meshes(body.parent)
        budget=7470-sum(len(fs) for _,fs in effects.values())
    for mat in body.data.materials:mat.name='Study '+mat.name
    body.modifiers.clear()
    points=[]
    faces=[]
    parts=[]
    owners=[]
    sizes=[]
    for key,xyz,*_ in raw:
        if key in effects:
            sizes.append(0)
            continue
        dims=np.sort(np.ptp(xyz,axis=0))
        if 'Doombot' in body.name:
            # Thin details of the fingers bake well. Spend the spare facets on the mask and cannons.
            factor=2.15 if key=='Head' else 1.28 if key.startswith(('Forearm','Chest')) else .42 if key.startswith(('Finger','Thumb')) else 1
            sizes.append((dims[2]*dims[1])**.72*factor)
            continue
        sizes.append((dims[2]*dims[1])**.72*(1.95 if key=='Head' else .56 if key.startswith('Cape') else .31 if key.startswith('Fan') else 1))
    for (key,xyz,tri,ids,bones,pigment),weight in zip(raw,sizes):
        target=28+int((budget-28*(len(raw)-len(effects)))*weight/sum(sizes))
        if key in ['Arc','Storm']:target=220
        vs,fs=effects[key] if key in effects else simplify(key,xyz,tri,target,keep_tails=scarlet)
        tree=BVHTree.FromPolygons(xyz.tolist(),tri.tolist(),all_triangles=True)
        print('LOD',key,len(fs),target,flush=True)
        parts.append((len(faces),len(faces)+len(fs),tree,ids,key,pigment))
        faces.extend((fs+len(points)).tolist())
        points.extend(vs.tolist())
        if key.startswith('Cape') or (scarlet and key=='Hair') or (key in ('Hair','Jacket') and 'Sue' in body.name):
            owners.extend([int(bones[tri[tree.find_nearest(Vector(p))[2],0]]) for p in vs])
        else:
            owners.extend([groups.index(key)]*len(vs))
    print('TOTAL',len(faces),flush=True)
    old=body.data
    mesh=bpy.data.meshes.new('Game')
    mesh.from_pydata(points,[],faces)
    body.data=mesh
    bpy.data.meshes.remove(old)
    for i,name in enumerate(groups):
        verts=np.flatnonzero(np.asarray(owners)==i).tolist()
        if verts:
            group=body.vertex_groups.get(name) or body.vertex_groups.new(name=name)
            group.add(verts,1,'REPLACE')
    cc._shade(body,63)
    atlas(body,parts,colors,slots)
