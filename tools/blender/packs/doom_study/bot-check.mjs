// CC-256. Test the exported armature in the same coordinate system as the review player.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {AnimationMixer,LoopOnce,Vector3} from 'three'

const buffer=Uint8Array.from(readFileSync(process.argv[2])).buffer
const loader=new GLTFLoader()
loader.register(parser=>({
  name:'DoombotReview',
  beforeRoot(){
    // Node does not decode browser textures. Check the packed maps before testing the skeleton.
    const g=parser.json
    if(g.materials.length===3){
      const armour=g.materials.find(m=>m.name==='CC_Armor')
      assert(Number.isInteger(armour.emissiveTexture?.index))
      assert(Number.isInteger(armour.pbrMetallicRoughness.baseColorTexture?.index))
      assert(Number.isInteger(armour.pbrMetallicRoughness.metallicRoughnessTexture?.index))
      assert(g.images.every(img=>Number.isInteger(img.bufferView)))
      assert.equal(g.skins[0].joints.length,35)
      g.materials=g.materials.map(()=>({}))
    }
  }
}))
const {scene,animations}=await loader.parseAsync(buffer,'')
const mixer=new AnimationMixer(scene)
const clips=Object.fromEntries(animations.map(c=>[c.name,c]))
assert.deepEqual(Object.keys(clips).sort(),['Attack','Bash','Block','Defeat','Hit','Idle','Move','Throw','Victory'])
const bone=name=>scene.getObjectByName(name)
const p=name=>bone(name).getWorldPosition(new Vector3())
function at(name,f){
  mixer.stopAllAction()
  const action=mixer.clipAction(clips[name]).setLoop(LoopOnce,1).reset().play()
  action.clampWhenFinished=true
  mixer.update(f/24)
  scene.updateMatrixWorld(true)
}
for (const name in clips){
  at(name,0)
  for(const key of ['Bolt_R','Bolt_L','Jet_R','Jet_L','BootJet_R','BootJet_L'])assert(bone(key).scale.x<.001)
}
at('Idle',0)
assert(p('Hand_R').x>0 && p('Hand_L').x<0)
const hip=p('Hips'),cover=p('Medal_L')
at('Move',19)
assert(p('Hips').y-hip.y>.14)
for(const k of ['L','R']){
  assert(p('Jet_'+k).z>0 && bone('Jet_'+k).scale.x>.95)
  assert(bone('BootJet_'+k).scale.x>.9)
}
for(const [clip,a,b] of [['Attack',16,23],['Throw',18,26]]){
  for(const k of ['R','L']){
    at(clip,a)
    const key='Bolt_'+k,source=p(key)
    if(clip==='Attack' && k==='L'){
      assert(bone(key).scale.x<.001)
      continue
    }
    assert(bone(key).scale.x>.95 && source.distanceTo(p('Hand_'+k))<.12)
    at(clip,b)
    const delta=p(key).sub(source)
    assert(delta.z<-.4 && Math.abs(delta.x)<.02 && Math.abs(delta.y)<.02)
    at(clip,b+3)
    assert(bone(key).scale.x<.001)
  }
}
at('Defeat',45)
assert(p('Medal_L').distanceTo(cover)>.5)
assert(p('Medal_L').y-p('Foot_L').y<-.03)
console.log('Doombot OK · flight, four jets, single and double plasma, forward axis and disassembly')
