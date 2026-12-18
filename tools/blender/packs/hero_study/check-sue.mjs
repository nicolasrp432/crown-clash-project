// CC-252. Sample the study and its effect anchors in Three.js, independently of Blender.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { AnimationMixer, LoopOnce, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const loader = new GLTFLoader()
loader.register(parser => ({
  name: 'PoseTest',
  beforeRoot() {
    const g = parser.json
    const skin = g.meshes.flatMap(m => m.primitives).find(p => g.materials[p.material].name === 'CC_Skin')
    if (g.materials.length === 3) {
      const atlas = g.materials.find(m => m.name === 'CC_Armor')
      assert(Number.isInteger(atlas?.pbrMetallicRoughness.baseColorTexture?.index), 'Missing board atlas')
      assert.equal(g.skins[0].joints.length, 34)
    } else assert(skin && Number.isInteger(skin.attributes.COLOR_0), 'Missing vertex blush')
    g.materials = g.materials.map(() => ({})) // Node lacks a browser image decoder.
  }
}))
const { scene, animations } = await loader.parseAsync(Uint8Array.from(readFileSync(process.argv[2])).buffer, '')
const mixer = new AnimationMixer(scene)
function at(name, frame) {
  mixer.stopAllAction()
  const a = mixer.clipAction(animations.find(c => c.name === name))
  a.clampWhenFinished = true
  a.setLoop(LoopOnce, 1).reset().play()
  mixer.update(frame / 24)
  scene.updateMatrixWorld(true)
  return Object.fromEntries(['Hand_R','Head','Hair3','Hem3','Foot_L','Foot_R','Digit2_R'].map(key=>{
    const bone = scene.getObjectByName(key)
    return [key,{point: bone.getWorldPosition(new Vector3()), q: bone.quaternion.clone()}]
  }))
}
const first = at('Idle', 0)
assert(first.Hand_R.point.x > .17 && first.Hand_R.point.z < -.19)
assert(first.Foot_R.point.x < first.Foot_L.point.x && first.Foot_R.point.z < first.Foot_L.point.z)
assert(first.Digit2_R.q.angleTo(at('Attack', 7).Digit2_R.q) > .3)
assert(at('Block',10).Hand_R.point.z < -.09)
for (const k of ['Hair3','Hem3']) assert(first[k].q.angleTo(at('Cast',33)[k].q) > .001)
for (const [clip,peak,last] of [['Move',13,38],['Cast',33,60],['Promote',27,72]]) {
  const high = at(clip,peak), landed = at(clip,last)
  for (const foot of ['Foot_L','Foot_R']) {
    assert(high[foot].point.y > first[foot].point.y+.05,clip)
    assert(first[foot].point.distanceTo(landed[foot].point) < .001,clip)
  }
}
console.log('Sue: front, materials, hand, crossed feet, coat, hair, levitation and landing OK')
