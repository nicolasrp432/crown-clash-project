"""CC-241. Point colours and packed seamless tangent-space microrelief for both renderers."""
import bpy
import numpy as np

def texture(name,dermis):
    n=256
    v,u=np.mgrid[0:n,0:n]/n
    rng=np.random.default_rng(42)
    if dermis:
        from math import tau
        h=np.zeros_like(u)
        for k in (8,16,32,64):
            phase=rng.random()*tau
            h+=np.cos(tau*k*u+phase+np.cos(tau*5*v)*3)*np.sin(tau*k*v+4*np.sin(tau*7*u))/k*1.1
        h+=rng.normal(0,.034,h.shape)
    else:
        a,b=2*np.pi*32*(u+v),2*np.pi*32*(u-v)
        h=.026*(np.cos(2*a)+np.cos(2*b)+1.4*np.sin(a)*np.sin(b))+rng.normal(0,.009,u.shape)
    m=np.stack([np.roll(h,1,i)-np.roll(h,-1,i) for i in [1,0]]+[np.ones_like(u)],axis=-1)
    tex=bpy.data.images.new(name,n,n,alpha=False)
    tex.colorspace_settings.name='Non-Color'
    rgba=np.ones((n,n,4),dtype='f')
    rgba[:,:,:3]=.5+.5*m/np.linalg.norm(m,axis=-1,keepdims=True)
    tex.pixels.foreach_set(rgba.ravel());tex.update();tex.pack()
    return tex

def finish(body):
    mesh=body.data
    xyz=np.empty((len(mesh.vertices),3),'f')
    mesh.vertices.foreach_get('co',xyz.ravel())
    x,d,z=xyz.T*1000
    x=np.abs(x);v=902-z
    def g(a,b,w,h):
        return np.exp(-((x-a)/w)**2-((v-b)/h)**2)*(d>0)
    li=np.empty(len(mesh.loops),'i');mesh.loops.foreach_get('vertex_index',li)
    mat=np.empty(len(mesh.polygons),'i');mesh.polygons.foreach_get('material_index',mat)
    mid=np.zeros(len(v),'i');mid[li]=mat.repeat(3)
    rgba=np.ones((len(v),4),'f')
    def glaze(key,weight,r,g,b):
        ids=mid==mesh.materials.find(key)
        rgba[ids,:3]*=1+weight[ids,None]*(np.array([r,g,b])-1)
    glaze('CC_Skin',g(65,326,32,19)+g(119,283,15,28),1,.66,.68)
    glaze('CC_Skin',g(0,331,11,7),1,.62,.56)
    glaze('CC_Skin',g(0,354,19,3),1,.62,.67)
    glaze('CC_Skin',g(48,303,56,13)+g(0,307,18,8),.78,.65,.6)
    shadow=g(54,263-.13*(x-54),46,13)
    glaze('CC_Skin',shadow,.25,.19,.15)
    glaze('Off white',shadow,.22,.21,.23)
    glaze('Off white',g(54,276,40,9),.77,.75,.73)
    glaze('Amber',g(52,271,24,17),.21,.18,.16)
    glaze('CC_Armor',g(0,260,92,58),.68,.7,.76)
    tinted=['CC_Skin','Off white','Amber','CC_Armor']
    for name in tinted:
        shader=mesh.materials[name].node_tree.nodes['Principled BSDF']
        rgba[mid==mesh.materials.find(name)]*=np.array(shader.inputs['Base Color'].default_value)
    attr=mesh.color_attributes.new(name='Glaze',type='BYTE_COLOR',domain='POINT')
    attr.data.foreach_set('color',rgba.ravel());mesh.color_attributes.active_color_index=0
    # Box mapping per triangle avoids stretching where axes change on the curved parts.
    normals=np.empty((len(mat),3),'f');mesh.polygons.foreach_get('normal',normals.ravel())
    axes=np.argmax(np.abs(normals),axis=1).repeat(3)
    uv=np.column_stack([xyz[li,(axes+i)%3] for i in (1,2)]).astype('f')*13
    mesh.uv_layers.new(name='Grain').data.foreach_set('uv',uv.ravel())
    hide=texture('Pebbled leather',True);fabric=texture('Twill',False)
    for ma in mesh.materials:
        nodes=ma.node_tree.nodes;link=ma.node_tree.links.new
        shader=nodes.get('Principled BSDF')
        if ma.name in tinted:
            color=nodes.new('ShaderNodeVertexColor');color.layer_name='Glaze';color.location=(-740,360)
            link(color.outputs[0],shader.inputs['Base Color'])
        strength={'CC_Armor':.2,'CC_Leather':.65,'Dark leather':.75,'Burnished leather':.8,'CC_Cloth':.65,'Scarlet':.7,'Binding':.5}.get(ma.name)
        if strength:
            tex=nodes.new('ShaderNodeTexImage');tex.location=(-790,-90)
            tex.image=hide if 'leather' in ma.name.lower() or ma.name=='CC_Armor' else fabric
            normal=nodes.new('ShaderNodeNormalMap');normal.location=(-460,-90)
            normal.inputs['Strength'].default_value=strength
            link(tex.outputs[0],normal.inputs['Color']);link(normal.outputs[0],shader.inputs['Normal'])

def check_disk(body,rig):
    """Sample vertices inside the shield shell. Excludes its own mesh and the loops."""
    actor=np.array([body.vertex_groups[v.groups[0].group].name for v in body.data.vertices])
    check=actor!='Shield_L'
    owner=actor[check]
    coords=np.empty((len(actor),3),'f')
    rig.animation_data.action=bpy.data.actions['Victory']
    for track in rig.animation_data.nla_tracks:track.mute=True
    collisions=[]
    for f in range(79):
        bpy.context.scene.frame_set(f)
        skin=body.evaluated_get(bpy.context.evaluated_depsgraph_get())
        skin.data.vertices.foreach_get('co',coords.ravel())
        b=rig.pose.bones['Shield_L']
        m=b.matrix@b.bone.matrix_local.inverted()
        p=np.array(m@b.bone.head_local)
        n=np.array(m.to_3x3().col[1])
        vec=(p-coords[check])*1000
        axial=np.sum(vec*n,axis=1)
        rr=np.sum(vec**2,axis=1)-axial**2
        t=axial+25*rr/134**2
        hits=(rr<136**2)&(t>24)&(t<34)
        if hits.any():collisions.append((f,np.unique(owner[hits]).tolist(),int(hits.sum())))
    print('SHIELD_CHECK',collisions)
    rig.animation_data.action=None
    for track in rig.animation_data.nla_tracks:track.mute=False
    return collisions
