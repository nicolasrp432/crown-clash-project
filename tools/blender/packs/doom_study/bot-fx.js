// Preview-only illumination and embers. Plumes and bolts are animated geometry in the GLB.
import * as T from 'three'

export function botEffects(scene,figure){
  const img=document.createElement('canvas')
  img.width=img.height=128
  const g=img.getContext('2d')
  const falloff=g.createRadialGradient(64,64,1,64,64,64)
  for(const [x,a] of [[0,1],[.22,.55],[.55,.14],[1,0]])falloff.addColorStop(x,'rgba(255,255,255,'+a+')')
  g.fillStyle=falloff
  g.fillRect(0,0,128,128)
  const map=new T.CanvasTexture(img)
  const glow=(node,w,offset,color=0x04ff52)=>{
    const mat=new T.SpriteMaterial({map,color,blending:T.AdditiveBlending,depthWrite:false,transparent:true})
    mat.toneMapped=false
    const sprite=new T.Sprite(mat)
    sprite.scale.set(w,w,1)
    scene.add(sprite)
    return strength=>{
      sprite.visible=strength>.001
      if(!sprite.visible)return
      sprite.position.copy(offset).applyMatrix4(node.matrixWorld)
      mat.opacity=strength
    }
  }
  const bones=key=>figure.getObjectByName(key)
  const zero=new T.Vector3()
  const luminous=new Map()
  figure.traverse(o=>{
    if(o.isMesh && o.material.emissive?.g>0){
      o.material.toneMapped=false
      luminous.set(o.material,o.material.emissiveIntensity)
    }
  })
  const motors=['R','L'].map(side=>{
    const pulse=bones('Bolt_'+side),thruster=bones('Jet_'+side),sole=bones('BootJet_'+side)
    const flare=glow(pulse,.23,zero)
    const tail=glow(thruster,.25,new T.Vector3(0,.044,0))
    const foot=glow(sole,.14,new T.Vector3(0,.001,0))
    const light=new T.PointLight(0x35ff71,0,.53)
    scene.add(light)
    return f=>{
      const flame=thruster.scale.x*(.86+.12*Math.sin(f*2.7))
      const charge=pulse.scale.x
      flare(.85*charge)
      tail(flame)
      foot(sole.scale.x)
      const emitting=charge>.005
      const source=emitting ? pulse : thruster
      source.getWorldPosition(light.position)
      light.position.y-=emitting?0:.1
      light.intensity=emitting ? .065*charge : .09*flame
    }
  })
  const points=new Float32Array(3*60)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(points,3))
  const sparks=new T.Points(geometry,new T.PointsMaterial({map,size:.023,color:0xffb444,transparent:true,
      depthWrite:false,blending:T.AdditiveBlending}))
  sparks.frustumCulled=false
  scene.add(sparks)
  return (name,f)=>{
    const damaged=name==='Defeat'
    const power=damaged ? Math.max(0,1-f/24)*(.55+.45*Math.cos(f*2)) : 1
    for(const [m,v] of luminous)m.emissiveIntensity=v*power
    motors.forEach(update=>update(f))
    sparks.visible=damaged && f>=15 && f<36
    if(!sparks.visible)return
    for(let i=0;i<60;i++){
      const side=i%2===0 ? -1 : 1
      const t=Math.max(0,(f-15-(i%6)*.52)/24)
      points[3*i]=side*(.166+t*(.24+.52*Math.cos(8*i)))
      points[3*i+1]=Math.max(.001,.543+t*(.4+.74*Math.sin(37*i))-2.8*t*t)
      points[3*i+2]=-.08-t*(.25+.51*Math.cos(i*13))
    }
    geometry.attributes.position.needsUpdate=true
    sparks.material.opacity=1-(f-15)/21
  }
}
