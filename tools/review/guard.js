import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {guardEffects} from '../../src/scene/characters/guardEffects';

const $ = sel => document.querySelector(sel);
async function start() {
  const renderer = new T.WebGLRenderer({canvas:$('canvas'),antialias:true,alpha:true});
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(29,1,.03,25);
  const controls = new OrbitControls(camera,$('canvas'));
  Object.assign(controls,{enablePan:false,minDistance:.8,maxDistance:10,maxPolarAngle:Math.PI*.56});
  const studio = new RoomEnvironment(), pm = new T.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(studio,.04).texture;
  scene.environmentIntensity = .54;
  pm.dispose();
  studio.dispose();
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.17;
  const key = new T.DirectionalLight(0xffe6cf,2.2);
  key.position.set(-1.3,2,-2.5);
  const rim = new T.DirectionalLight(0x9fe5ff,4.1);
  rim.position.set(1,1.1,1.7);
  scene.add(key,rim,new T.HemisphereLight(0xfff8ff,0xd1bbeb,1.05));
  const loader = new GLTFLoader();
  const figures = await Promise.all(JSON.parse($('#assets').textContent).map(async ({binary,manifest})=>{
    const data = Uint8Array.from(atob(binary),c=>c.charCodeAt(0));
    const {scene:model,animations} = await loader.parseAsync(data.buffer,'');
    model.scale.setScalar(manifest.boardScale ?? 1);
    if (!manifest.boardScale) {
      for (const [radius,height,y,color] of [[.33,.038,-.045,0x0c1724],[.327,.009,-.023,0xcfa665],[.32,.019,-.0095,0x143637]]) {
        const base=new T.Mesh(new T.CylinderGeometry(radius*.99,radius,height,96),new T.MeshStandardMaterial({color,metalness:.48,roughness:.36}));
        base.position.y=y;
        model.add(base);
      }
    }
    model.traverse(o=>{ if(o.isMesh)o.frustumCulled=false; });
    const mixer = new T.AnimationMixer(model), group = new T.Group();
    model.add(group);
    scene.add(model);
    return {model, mixer, manifest, fx:guardEffects(group,model,manifest),
      actions:Object.fromEntries(animations.map(c=>[c.name,mixer.clipAction(c)]))};
  }));
  $('#assets').remove();
  const titles = ['Lancero','Oráculo','Bastión','Guardia de Doom'];
  const roles = ['Caballo','Alfil','Torre','Conjunto'];
  const powers = ['Cleave','Cast','Bash'];
  const labels = ['Carga','Rayo','Puñetazo','Ataque'];
  const specials = ['Barrido','Conjuro','Terremoto','Poder'];
  let index=0, motion='Idle', duration=0, frame=0, spin=false, playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const setSpin = value=>{spin=value;$('#turn').setAttribute('aria-pressed',String(value))};
  const play = value=>{playing=value;$('#play').textContent=value?'Pausa':'Reproducir'};
  function view(yaw=.24) {
    const all=index===3;
    const h=all ? 1.03 : figures[index].manifest.height*(figures[index].manifest.boardScale ?? 1);
    const d=Math.max(2.72*h,(all?6.28:2.08)/camera.aspect);
    controls.maxDistance=Math.max(10,d*1.35);
    controls.target.set(0,h*.48,0);
    camera.position.set(Math.sin(yaw)*d,controls.target.y+d*.123,-Math.cos(yaw)*d);
    controls.update();
  }
  function choose(id) {
    motion=id;
    frame=duration=0;
    for(const [i,f] of figures.entries()){
      f.mixer.stopAllAction();
      f.model.visible=i===index || index===3;
      f.model.position.x=index===3?(1-i)*.94:0;
      if(!f.model.visible)continue;
      f.name=id==='Power'?powers[i]:id;
      f.action=f.actions[f.name].reset().setLoop(T.LoopOnce,1).play();
      f.action.clampWhenFinished=true;
      duration=Math.max(duration,Math.round(f.action.getClip().duration*24));
    }
    $('#frame').max=duration;
    for(const b of document.querySelectorAll('[data-clip]')) b.setAttribute('aria-pressed',String(b.dataset.clip===id));
  }
  function buttons(target,labels,attr,handler) {
    $(target).replaceChildren();
    for(const [key,title] of Object.entries(labels)){
      const b=document.createElement('button');
      b.dataset[attr]=key;
      b.textContent=title;
      b.onclick=()=>handler(key);
      $(target).append(b);
    }
  }
  function select(i) {
    index=Number(i);
    $('h1').textContent=titles[index];
    $('#role').textContent=index===3?'Piezas negras':'Guardia de Doom · '+roles[index];
    for(const b of document.querySelectorAll('[data-piece]'))b.setAttribute('aria-pressed',String(b.dataset.piece===String(i)));
    buttons('#clips',{Idle:'Reposo',Move:'Avance',Attack:labels[index],Power:specials[index],Block:'Guardia',Hit:'Impacto',Victory:'Victoria',Defeat:'Derrota'},'clip',id=>{choose(id);play(true)});
    choose(motion);
    view(index===3?0:.24);
  }
  function resize(){
    const w=$('canvas').clientWidth,h=$('canvas').clientHeight;
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio,w<600?1.4:1.75));
    renderer.setSize(w,h,false);
    view(index===3?0:.24);
  }
  function draw(){
    const at=Math.min(frame,duration);
    for(const f of figures)if(f.model.visible){
      // The shorter actions must remain scrubbable after the group reaches its final pose.
      f.action.paused=false;
      f.action.time=Math.min(at/24,f.action.getClip().duration);
      f.mixer.update(0);
      f.fx(f.name,at);
    }
    renderer.render(scene,camera);
    $('#frame').value=at;
    $('output').textContent=Math.round(at)+' / '+duration;
  }
  let previous=performance.now();
  function tick(now){
    const dt=Math.max(0,Math.min(.09,(now-previous)/1000));
    previous=now;
    if(playing)frame=(frame+24*dt)%(duration+(motion==='Idle'?0:7));
    if(spin){
      camera.position.sub(controls.target).applyAxisAngle(camera.up,dt*.57).add(controls.target);
      controls.update();
    }
    draw();
    requestAnimationFrame(tick);
  }
  $('#turn').onclick=()=>setSpin(!spin);
  $('#play').onclick=()=>play(!playing);
  $('#front').onclick=()=>{setSpin(false);view(0)};
  $('#frame').oninput=e=>{play(false);frame=Number(e.target.value)};
  controls.addEventListener('start',()=>setSpin(false));
  addEventListener('resize',resize);
  buttons('#pieces',roles,'piece',select);
  select(innerWidth>740?3:0);
  play(playing);
  resize();
  draw();
  $('#loading').remove();
  requestAnimationFrame(tick);
}
start().catch(e=>{ $('#loading').textContent='No se pudo cargar el visor. Se necesita WebGL 2.';console.error(e); });
