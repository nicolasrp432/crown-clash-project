import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {botEffects} from '../doom_study/bot-fx'
import {scarletEffects} from './scarlet-fx'
import {effects} from './prisma-fx'

async function start(){
  const $ = sel=>document.querySelector(sel)
  const data = Uint8Array.from(atob($('#asset').textContent.trim()), c=>c.charCodeAt(0))
  const {scene:figure,animations} = await new GLTFLoader().parseAsync(data.buffer,'')
  $('#asset').remove()
  const bot=!!figure.getObjectByName('Doombot_Rig')
  const scarlet = !!figure.getObjectByName('Scarlet_Rig')
  const sue = !!figure.getObjectByName('Sue_Rig')
  const canvas=$('canvas'), renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.03,10)
  const controls = new OrbitControls(camera,canvas)
  controls.enablePan=false
  controls.minDistance=.79
  controls.maxDistance=4.8
  controls.minPolarAngle=.12
  controls.maxPolarAngle=Math.PI*.58
  const studio=new RoomEnvironment()
  const pm=new T.PMREMGenerator(renderer)
  scene.environment=pm.fromScene(studio,.04).texture
  scene.environmentIntensity=scarlet ? .42 : .61
  pm.dispose()
  studio.dispose()
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.13
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  scene.add(figure,new T.HemisphereLight(0xfff8ff,0xd1bbeb,1.05))
  const key=new T.DirectionalLight(0xffe6cf,2.1)
  key.position.set(-1.3,2,-2.5)
  key.shadow.mapSize.set(1024,1024)
  Object.assign(key.shadow.camera,{left:-.87,right:.87,bottom:-.87,top:.87,near:1,far:6})
  key.shadow.normalBias=.0025
  key.castShadow=true
  scene.add(key)
  const rim=new T.DirectionalLight(scarlet ? 0xffc7ba : 0xa6eaff,3.8)
  rim.position.set(1,1.1,1.7)
  scene.add(rim)
  const mixer=new T.AnimationMixer(figure)
  const fx=(bot ? botEffects : scarlet ? scarletEffects : effects)(scene,figure)
  const actions=Object.fromEntries(animations.map(c=>[c.name,mixer.clipAction(c)]))
  const meshes=[]
  figure.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o)})
  function plinth(y,r,h,color,metalness){
    const m=new T.Mesh(new T.CylinderGeometry(r*.99,r,h,128),new T.MeshStandardMaterial({color,metalness,roughness:.3}))
    if(bot||scarlet){m.material.roughness=.61;m.material.envMapIntensity=.16}
    m.position.y=y
    m.receiveShadow=true
    scene.add(m)
  }
  if (bot) {
    plinth(-.065,.322,.032,0x0d1e21,.47)
    plinth(-.044,.315,.012,0xc4a562,.68)
    plinth(-.022,.31,.037,0x1b4037,.47)
    plinth(-.003,.295,.006,0x162722,.29)
  } else if (scarlet) {
    plinth(-.065,.322,.032,0x231325,.58)
    plinth(-.044,.315,.012,0xb05a47,.68)
    plinth(-.022,.31,.037,0x38233c,.33)
    plinth(-.003,.295,.006,0x241427,.27)
  } else {
    plinth(-.065,.322,.032,0x243450,.57)
    plinth(-.044,.315,.012,0xf7ba5a,.72)
    plinth(-.022,.31,.037,0xf9eedc,.18)
    plinth(-.003,.295,.006,0xfff4e3,.07)
  }
  const specs=bot
    ? {Idle:'Vigilancia',Move:'Propulsión',Attack:'Disparo',Throw:'Salva doble',Bash:'Golpe',Block:'Guardia',Hit:'Impacto',Victory:'Victoria',Defeat:'Desactivación'}
    : scarlet
    ? {Idle:'Reposo',Block:'Escudo',Cast:'Magia del caos',Throw:'Orbe carmesí',Attack:'Descarga',Move:'Vuelo',Hit:'Impacto',Defeat:'Derrota',Victory:'Victoria'}
    : {Idle:'Reposo',Block:'Escudo',Cast:'Cúpula',Promote:'Invisibilidad',Attack:'Impulso',Move:'Vuelo',Hit:'Impacto',Defeat:'Derrota',Victory:'Victoria'}
  let name='Idle', frame=0, playing=!matchMedia('(prefers-reduced-motion: reduce)').matches
  let duration=0,turn=false,previous=performance.now()
  const scrub=$('#frame')
  function pause(value){
    playing=!value
    $('#play').textContent=playing?'Pausa':'Reproducir'
  }
  function choose(n,f=0,play=true){
    if (!actions[n]) throw Error('Falta el clip '+n)
    mixer.stopAllAction()
    name=n
    const a=actions[n].reset().play()
    a.setLoop(T.LoopOnce,1)
    a.clampWhenFinished=true
    duration=Math.round(24*a.getClip().duration)
    scrub.max=duration
    frame=f
    document.querySelectorAll('[data-clip]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.clip===n)))
    pause(!play)
  }
  for(const [id,title] of Object.entries(specs)){
    const b=document.createElement('button')
    b.dataset.clip=id
    b.textContent=title
    b.onclick=()=>{
      choose(id)
      if(bot) {
        spin(false)
        view(({Move:2.48,Attack:1.04,Throw:.58,Bash:.75,Block:.4})[id] ?? .22)
      }
    }
    $('nav').append(b)
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio,w<600?1.25:1.75))
    renderer.setSize(w,h,false)
  }
  function view(angle=0,close=false){
    const firing=bot && !close && camera.aspect<1 && (name==='Attack'||name==='Throw')
    const dist=bot ? (close?1.12:2.71)*Math.max(1,(firing ? .945 : .86)/camera.aspect) : (scarlet ? (close ? 1.31 : 2.71) : (close?1.25:2.68))*Math.max(1,.93/camera.aspect)
    controls.target.set(0,close ? (scarlet ? .75 : .7) : bot ? .46 : .47,firing ? -.2 : 0)
    camera.position.set(Math.sin(angle)*dist,controls.target.y+dist*(scarlet ? .034 : .115),controls.target.z-Math.cos(angle)*dist)
    controls.update()
  }
  function draw(){
    const f=Math.min(frame,duration)
    const a=actions[name]
    a.time=f/24
    mixer.update(0)
    figure.updateMatrixWorld(true)
    meshes.forEach(m=>{m.castShadow=name!=='Promote'||f<9||f>61})
    fx(name,f)
    renderer.render(scene,camera)
    scrub.value=f
    $('output').textContent=Math.round(f)+' / '+duration
  }
  function tick(now){
    const dt=Math.min(.09,(now-previous)/1000)
    previous=now
    if(playing) frame=(frame+24*dt)%(duration+(name==='Idle'?0:7))
    if(turn){
      const offset=camera.position.clone().sub(controls.target).applyAxisAngle(camera.up,dt*.5)
      camera.position.copy(offset.add(controls.target))
      controls.update()
    }
    draw()
    requestAnimationFrame(tick)
  }
  function spin(value){turn=value;$('#turn').setAttribute('aria-pressed',String(turn))}
  $('#turn').onclick=()=>spin(!turn)
  $('#play').onclick=()=>pause(playing)
  $('#front').onclick=()=>{spin(false);view()}
  $('#face').onclick=()=>{spin(false);view(.16,true)}
  const compare=$('#compare')
  if(compare) compare.onclick=()=>{
    const active=$('main').classList.toggle('compare')
    compare.setAttribute('aria-pressed',String(active))
    compare.textContent=active?'Cerrar comparación':'Comparar con la referencia'
    spin(false)
    if(active)choose('Idle',0,false)
    resize()
    view()
  }
  controls.addEventListener('start',()=>spin(false))
  scrub.oninput=()=>{pause(true);frame=Number(scrub.value)}
  addEventListener('resize',()=>{resize();view()})
  resize()
  view(bot ? .29 : scarlet ? 0 : sue ? -.09 : .24)
  choose(name,0,playing)
  draw()
  $('#loading').remove()
  window.preview=(n,f,yaw=.24)=>{spin(false);choose(n,f,false);view(yaw);draw()}
  requestAnimationFrame(tick)
}
start().catch(e=>{document.querySelector('#loading').textContent='Se necesita WebGL 2 para ver la figura. También puedes abrir el render PNG de la pieza.';console.error(e)})
