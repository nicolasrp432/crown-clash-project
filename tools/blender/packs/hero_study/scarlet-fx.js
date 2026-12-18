// CC-254. Additional soft light and travelling embers. The vortex geometry and timing live in Blender.
import * as T from 'three'

export function scarletEffects(scene,figure) {
  const anchors=['Hex_R','Hex_L','Bolt','Sigil','Ward'].map(n=>figure.getObjectByName(n))
  const flame = new T.Color(0xff163d)
  const lights=anchors.slice(0,3).map(()=>{
    const light=new T.PointLight(flame,0,.32,1.8)
    scene.add(light)
    return light
  })
  const n=68,xyz=new Float32Array(anchors.length*n*3)
  const geo=new T.BufferGeometry()
  const positions=new T.BufferAttribute(xyz,3).setUsage(T.DynamicDrawUsage)
  const sizes=new T.BufferAttribute(new Float32Array(n*anchors.length),1).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position',positions)
  geo.setAttribute('intensity',sizes)
  const motes=new T.Points(geo,new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      attribute float intensity;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=clamp(intensity*16./gl_Position.w,0.,32.);
      }`,
    fragmentShader:`
      void main(){
        vec2 st=gl_PointCoord-.5;
        float z=dot(st,st);
        gl_FragColor=vec4(1.,.18+.4*exp(-z*80.),.36,exp(-z*18.));
      }`
  }))
  motes.frustumCulled=false
  scene.add(motes)
  const radii=[.063,.063,.036,.332,.235]
  const p=new T.Vector3(),v=new T.Vector3()
  const halos=anchors.map((_,j)=>{
    const glow=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
      depthWrite:false,transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending,
      uniforms:{power:{value:0},ring:{value:j===2?0.:1.}},
      vertexShader:`
        varying vec2 coord;
        void main(){
          coord=uv-.5;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec2 coord;
        uniform float power,ring;
        void main(){
          float r=length(coord);
          float d=r-.265*ring;
          float a=.34*exp(-d*d*138.)+.15*exp(-d*d*49.);
          if(ring<.5) a+=.82*exp(-r*r*35.);
          gl_FragColor=vec4(1.,.045,.14,power*a*(1.-smoothstep(.41,.5,r)));
        }`
    }))
    scene.add(glow)
    return glow
  })
  return (name,frame)=>{
    const progress=frame/24
    for(const [j,bone] of anchors.entries()){
      const scale=bone.getWorldScale(v).x
      const radius=radii[j]*scale
      const halo=halos[j]
      halo.visible=scale>.002
      bone.getWorldPosition(halo.position)
      bone.getWorldQuaternion(halo.quaternion)
      halo.scale.setScalar(3.75*radius)
      halo.material.uniforms.power.value=(j===3 ? .62 : 1)*(.94+.06*Math.sin(frame*.73+j))
      if(j<3){
        lights[j].position.copy(halo.position)
        lights[j].intensity=(j===2 ? .016 : .007)*scale
      }
      for(let i=0;i<n;i++){
        const a=i*2.39996+progress*(.46+(i%5)/8)
        const t=(i*.618034+progress*.62)%1
        const r=radii[j]*(.87+.65*t*t)
        p.set(Math.cos(a)*r,Math.sin(a)*r,radii[j]*(.23-t*.41)*Math.sin(i*7))
        p.applyMatrix4(bone.matrixWorld)
        positions.setXYZ(j*n+i,p.x,p.y,p.z)
        sizes.setX(j*n+i,Math.min(1.4,scale)*Math.sin(Math.PI*t)*(.32+.83*(i%3)/2))
      }
    }
    sizes.needsUpdate=positions.needsUpdate=true
  }
}
