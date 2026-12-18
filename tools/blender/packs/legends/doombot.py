"""CC-257. The eight black pawns share this mesh, atlas and animation set."""
import math
import numpy as np
from legends_builder import make

def make_plasma(rig):
    # Closed, tapered rings. In bind pose each boot jet is only 2.16 mm long.
    profiles={
        'Jet':[(0,22),(25,29),(72,20),(155,1)],
        'BootJet':[(0,17),(.5,19),(2.16,1)],
        'Bolt':[(-130,1),(-30,17),(0,21),(32,16),(54,1)]
    }
    meshes={}
    for kind,profile in profiles.items():
        n=9 if kind=='Bolt' else 7
        vertices=[]
        faces=[]
        for row,(distance,radius) in enumerate(profile):
            for i in range(n):
                theta=i*math.tau/n
                vertices.append((radius*math.cos(theta),radius*math.sin(theta),-distance))
                if row:
                    j=(row-1)*n+i
                    k=(row-1)*n+(i+1)%n
                    faces.extend([(j,j+n,k),(k,j+n,k+n)])
        last=(len(profile)-1)*n
        for i in range(1,n-1):
            faces.extend([(0,i,i+1),(last,last+i+1,last+i)])
        for side in 'LR':
            key=kind+'_'+side
            origin=np.array(rig.data.bones[key].head_local)
            meshes[key]=(origin+np.array(vertices)*.001044,np.array(faces))
    return meshes

def build():
    return make('doombot')
