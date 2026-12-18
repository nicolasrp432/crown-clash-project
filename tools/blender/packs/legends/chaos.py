"""CC-255. Closed low-poly geometry around the five magic joints of scarlet-v1."""
import math
import numpy as np

def spell_meshes(rig):
    meshes = {}
    for key in ('Hex_L','Hex_R','Sigil','Ward','Bolt'):
        vertices, faces = [], []

        def point(a,r,d):
            return r*math.cos(a),d,r*math.sin(a)

        def band(n,r,w,depth,waves):
            # A triangular section wraps all the way around the hand, with a bright moving ridge.
            for i in range(n):
                a=math.tau*i/n
                k=r+math.cos(waves*a)*w*.36
                d=depth*math.sin(waves*a)
                vertices.extend([point(a,k-w,d),point(a,k+w,d),point(a,k,d+w)])
                for j in range(3):
                    a0=3*i+j
                    a1=3*i+(j+1)%3
                    b0=(a0+3)%(3*n)
                    b1=(a1+3)%(3*n)
                    faces.extend([(a0,a1,b1),(a0,b1,b0)])

        def petal(a,r,length,angle,twist):
            i=len(vertices)
            vertices.extend([point(a-angle,r,1),point(a+angle,r,1),
                             point(a+twist,r+length,3),point(a,r-length*.39,-5)])
            faces.extend([(i,i+1,i+2),(i+1,i,i+3),(i+2,i+1,i+3),(i,i+2,i+3)])

        if key.startswith('Hex'):
            band(24,56,8,9,3)
            for i in range(7):
                petal(math.tau*i/7,61,17,.24,.49 if key=='Hex_R' else -.49)
        elif key=='Sigil':
            band(40,275,5,0,1)
            for i in range(12):
                a=math.tau*i/12
                petal(a,296,49,.09,0)
                petal(a+math.pi/12,277,-38,-.095,.15)
        elif key=='Ward':
            band(36,204,8,12,6)
        else:
            # Compact core, animated from the hand. The game bridges the remaining distance.
            for i in range(10):
                a=math.tau*i/10
                vertices.append(point(a,31,0))
                faces.extend([(i,(i+1)%10,10),((i+1)%10,i,11)])
            vertices.extend([(0,50,0),(0,-55,0)])
        origin=np.array(rig.data.bones[key].head_local)
        xyz=np.array(vertices)*.00112
        tris=np.array(faces)
        a,b,c=xyz[tris].transpose(1,0,2)
        if (a*np.cross(b,c)).sum()<0:
            tris=tris[:,::-1]
        meshes[key]=(xyz+origin,tris)
    return meshes
