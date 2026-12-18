// CC-254. Verify named joints, effect timing and local movement on the exported asset.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {AnimationMixer,LoopOnce,Vector3} from 'three'

const loader=new GLTFLoader()
loader.register(parser=>({
  name:'Review',
  beforeRoot(){
    const g=parser.json
    if(g.materials.length===3){
      const atlas=g.materials.find(m=>m.name==='CC_Armor')
      assert(Number.isInteger(atlas.pbrMetallicRoughness.baseColorTexture?.index))
      assert(Number.isInteger(atlas.emissiveTexture?.index))
      assert(g.images.every(img=>Number.isInteger(img.bufferView)))
    }else{
      const skin=g.meshes[0].primitives.find(p=>g.materials[p.material].name==='CC_Skin')
      assert(Number.isInteger(skin.attributes.COLOR_0))
      assert(g.materials.filter(m=>m.emissiveFactor?.some(v=>v>0)).length>=3)
    }
    assert.equal(g.skins[0].joints.length,47)
    g.materials=g.materials.map(()=>({}))
  }
}))
const {scene,animations}=await loader.parseAsync(Uint8Array.from(readFileSync(process.argv[2])).buffer,'')
const mixer=new AnimationMixer(scene)
function at(name,frame){
  mixer.stopAllAction()
  const a=mixer.clipAction(animations.find(c=>c.name===name))
  a.setLoop(LoopOnce,1).reset().play()
  a.clampWhenFinished=true
  mixer.update(frame/24)
  scene.updateMatrixWorld(true)
  return Object.fromEntries(['Hex_R','Hex_L','Hand_L','Hand_R','Head','Cape10','Digit1_L','Lock04','Sigil','Ward','Bolt','Foot_L','Foot_R'].map(key=>{
    const b=scene.getObjectByName(key)
    return [key,{p:b.getWorldPosition(new Vector3()),q:b.quaternion.clone(),s:b.scale.x}]
  }))
}
const first=at('Idle',0)
assert(first.Hex_R.p.x>.15 && first.Hex_L.p.x<-.15)
assert(first.Hex_L.p.y>first.Hex_R.p.y && first.Hex_L.p.z<-.16)
assert(first.Hex_R.q.angleTo(at('Idle',15).Hex_R.q)>1)
assert(first.Digit1_L.q.angleTo(at('Cast',10).Digit1_L.q)>.25)
assert(first.Cape10.q.angleTo(at('Move',17).Cape10.q)>.005)
assert(first.Lock04.q.angleTo(at('Cast',30).Lock04.q)>.001)
for (const k of ['Foot_L','Foot_R']) {
  assert(at('Move',15)[k].p.y>first[k].p.y+.06)
  assert(at('Move',40)[k].p.distanceTo(first[k].p)<.001)
}
assert(at('Block',11).Ward.s>.9 && first.Ward.s<.001)
assert(at('Cast',30).Sigil.s>1 && first.Sigil.s<.001)
assert(at('Victory',25).Sigil.s>.7)
assert(at('Defeat',40).Hex_L.s<.001)
for (const [name,launch,impact] of [['Attack',12,18],['Throw',20,26]]) {
  const a=at(name,launch), b=at(name,impact)
  assert(a.Bolt.s>.99 && b.Bolt.s>.25)
  assert(b.Bolt.p.z<a.Bolt.p.z-.15)
  assert(b.Bolt.p.distanceTo(b.Hand_R.p)>.28)
}
console.log('Scarlet OK: skin, hands, orientation, flight, flowing cloth and hair, projectiles, ward and sigil')
