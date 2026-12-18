"""Compact closed geometry for the animated spell joints of strange-v1."""
import math
import numpy as np

def spell_meshes(rig):
    def point(r, angle, depth=0):
        return (r*math.cos(angle), depth, r*math.sin(angle))

    def band(profile, count, phase=0):
        # Revolve a closed cross-section about the axis of the palm.
        offset = len(vertices)
        for i in range(count):
            angle = phase + math.tau*i/count
            vertices.extend(point(r,angle,d) for r,d in profile)
        n = len(profile)
        for i in range(count):
            for j in range(n):
                a = offset+i*n
                b = offset+((i+1)%count)*n
                k = (j+1)%n
                triangles.extend([(a+j,b+j,a+k),(a+k,b+j,b+k)])

    def spark(angle,radius,length,width):
        i = len(vertices)
        vertices.extend([point(radius,angle-width),point(radius,angle+width),
                         point(radius+length,angle+.095),point(radius,angle,-4)])
        triangles.extend([(i,i+1,i+2),(i,i+3,i+1),(i+1,i+3,i+2),(i+2,i+3,i)])

    meshes = {}
    for key in ('Mandala','Wheel','Halo','Portal','Ray'):
        vertices, triangles = [], []
        if key == 'Mandala':
            band([(.1,5),(38,2),(38,-2),(.1,-5)],24)
            band([(54,1),(68,0),(54,-1)],24)
        elif key == 'Wheel':
            band([(37,3),(56,3),(56,-3),(37,-3)],28)
        elif key == 'Halo':
            for phase in (0, math.pi/4):
                band([(84,3),(91,0),(84,-3)],4,phase)
            band([(72,2),(76,0),(72,-2)],24)
            for i in range(16):
                spark(i*math.tau/16,80,10+11*math.sin(i)**2,.022)
        elif key == 'Portal':
            band([(323,5),(339,0),(323,-5)],56)
            for i in range(64):
                spark(i*math.tau/64,328,15+58*math.sin(i*8.46)**2,.009)
        else:
            # Compact flare at release. BattleFx traces the rest to the moving target.
            band([(.1,9),(6,2),(.1,-1)],6)
        center = np.array(rig.data.bones[key].head_local)
        xyz = center + .00108*np.array(vertices)
        # Match the outward normals to the projection direction used by the atlas.
        faces = np.array(triangles)
        a,b,c = xyz[faces].transpose(1,0,2)
        if (a*np.cross(b,c)).sum() < 0:
            faces = faces[:,::-1]
        meshes[key] = (xyz,faces)
    return meshes
