// CC-251. Keep effects independent of the character's UVs, costume and skin weights.
import * as T from 'three'

const smooth = (a:number,b:number,t:number) => T.MathUtils.smoothstep(t,a,b)
const envelope = (t:number,a:number,b:number,c:number,d:number) => smooth(a,b,t)*(1-smooth(c,d,t))

export function effects(scene:T.Object3D, figure:T.Object3D, board=false) {
  const phase = {value:0}
  const cache = new Set<T.Material>()
  const body:T.SkinnedMesh[] = []
  figure.traverse(mesh => {
    if (!(mesh instanceof T.SkinnedMesh)) return
    mesh.frustumCulled = false
    const m = mesh.material as T.MeshStandardMaterial
    // The atlas covers Sue alone. The selectable plinth must never disappear.
    if (board && m.name !== 'CC_Armor') return
    body.push(mesh)
    m.needsUpdate = true
    if (cache.has(m)) return
    cache.add(m)
    // Opaque dither avoids accumulating translucent layers from the hair, eyes and armour.
    m.onBeforeCompile = shader => {
      shader.uniforms.uPhase = phase
      shader.vertexShader = 'varying vec3 vPlace;\n' + shader.vertexShader.replace(
        '#include <project_vertex>', '#include <project_vertex>\n vPlace = transformed;')
      shader.fragmentShader = 'varying vec3 vPlace; uniform float uPhase;\n' + shader.fragmentShader.replace(
        '#include <opaque_fragment>', `
          if (uPhase > 0.) {
            float wave = vPlace.y + .032*sin(21.*vPlace.x + 5.*vPlace.z) + .11*vPlace.x;
            float dist = wave - (1.42*uPhase-.17);
            float gone = 1.-smoothstep(-.046,.046,dist);
            float rim = pow(1.-abs(dot(normal,normalize(vViewPosition))),2.1);
            float seam = exp(-abs(dist)*115.);
            float stipple = fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
            if (stipple > 1.-gone*(.993-.52*rim)+seam) discard;
            outgoingLight = mix(outgoingLight,vec3(.07,.55,.88)*(.3+rim),gone)
                          + vec3(.24,1.3,1.9)*(seam*2.7+exp(-abs(dist)*21.)*.36);
          }
          #include <opaque_fragment>`)
    }
  })
  const fieldMat = () => new T.ShaderMaterial({
    transparent:true, side:T.DoubleSide, depthWrite:false, blending:T.AdditiveBlending,
    uniforms:{uPower:{value:0},uT:{value:0},uCap:{value:0}},
    vertexShader:`
      varying vec3 vN,vV,vP;
      void main(){
        vec4 mv = modelViewMatrix*vec4(position,1.);
        vV = -mv.xyz; vP = position; vN = normalMatrix*normal;
        gl_Position = projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec3 vN,vV,vP;
      uniform float uPower,uT,uCap;
      float grid(vec2 p){
        vec2 s=vec2(1.,1.73205);
        vec2 a=mod(p,s)-s*.5, b=mod(p+s*.5,s)-s*.5;
        vec2 cell=abs(dot(a,a)<dot(b,b)?a:b);
        float h=max(dot(cell,vec2(.5,.866025)),cell.x);
        return smoothstep(.47-max(.008,fwidth(h)*.6),.5,h);
      }
      void main(){
        float rim=1.-abs(dot(normalize(vN),normalize(vV)));
        float r=length(vP.xy);
        float edge=uCap*smoothstep(.949,.96,r);
        float pulse=exp(-abs(r-fract(uT*1.6))*36.);
        float net=grid(vP.xy*6.4);
        float alpha=.026+.45*pow(rim,2.4)+.44*edge+.09*pulse
                    +net*(.052+.41*pulse+.18*rim);
        vec3 tone=mix(vec3(.045,.44,1.),vec3(.47,1.,1.),min(1.,pulse+rim+edge));
        gl_FragColor=vec4(tone,alpha*uPower);
      }`
  })
  const sphere = new T.Mesh(new T.SphereGeometry(1,board?32:96,board?18:64),fieldMat())
  const capGeo = new T.SphereGeometry(1,board?32:96,board?16:44,0,Math.PI*2,0,1.30)
  capGeo.rotateX(-Math.PI/2)
  const shield = new T.Mesh(capGeo,fieldMat())
  shield.material.uniforms.uCap.value=1
  const glow = new T.PointLight(0x56eaff,0,.68)
  const pulse = new T.Mesh(new T.TorusGeometry(1,.018,board?6:8,board?32:96),
    new T.MeshBasicMaterial({color:0x84faff,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
  for (const field of [sphere,shield,pulse]) {
    field.visible = false
    field.userData.fieldEffect = true
    field.raycast = () => {}
    scene.add(field)
  }
  if (!board) scene.add(glow)
  const hand = figure.getObjectByName('Hand_R')
  const origin = new T.Vector3()
  function power(mesh:T.Mesh<T.BufferGeometry,T.ShaderMaterial>,value:number,t:number) {
    mesh.visible = value>.001
    mesh.material.uniforms.uPower.value = value
    mesh.material.uniforms.uT.value = t
  }
  return (name:string,frame:number) => {
    phase.value = name==='Promote' ? envelope(frame,3,28,43,69) : 0
    const dome = name==='Cast' ? envelope(frame,4,20,43,59) : 0
    const wall = name==='Block' ? envelope(frame,1,9,24,35) : 0
    const strike = name==='Attack' ? envelope(frame,5,12,19,27) : 0
    for (const mesh of body) mesh.castShadow = phase.value < .05
    scene.userData.phase = phase.value
    if (!dome && !wall && !strike) {
      sphere.visible = shield.visible = pulse.visible = false
      pulse.material.opacity = 1
      glow.intensity = 0
      return
    }
    hand?.getWorldPosition(origin)
    scene.worldToLocal(origin)
    power(sphere,dome,frame/24)
    sphere.position.set(0,board ? .6041 : .525,0)
    sphere.scale.setScalar(.02+dome*(.574+.006*Math.cos(frame*.53)))
    power(shield,wall+strike,frame/24)
    const release = smooth(12,24,frame)
    shield.position.set(origin.x+.025,origin.y+.055,origin.z-.065-strike*release*.52)
    const radius = .34*wall+.18*strike
    shield.scale.set(radius,radius,radius*.32)
    glow.position.set(origin.x,origin.y+.07,origin.z-.12)
    glow.intensity = .08*(dome+wall+strike)
    pulse.visible = strike>.001
    pulse.position.copy(shield.position)
    pulse.position.z -= .04
    pulse.scale.setScalar(.04+.36*release)
    pulse.material.opacity = strike*(1-release)
  }
}
