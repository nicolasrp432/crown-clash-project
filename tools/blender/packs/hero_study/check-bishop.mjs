// CC-249. Sample the exported skeleton in Three.js, independently of Blender.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { AnimationMixer, LoopOnce, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const loader = new GLTFLoader()
loader.register(parser => ({
  name: 'PoseTest',
  beforeRoot() {
    // Node lacks an image decoder. The browser test covers the actual textures.
    parser.json.materials = parser.json.materials.map(() => ({}))
  }
}))
const file = process.argv[2]
const { scene, animations } = await loader.parseAsync(Uint8Array.from(readFileSync(file)).buffer, '')
const mixer = new AnimationMixer(scene)
function at(name, frame) {
  mixer.stopAllAction()
  const a = mixer.clipAction(animations.find(c => c.name === name))
  a.clampWhenFinished = true
  a.setLoop(LoopOnce, 1).reset().play()
  mixer.update(frame / 24)
  scene.updateMatrixWorld(true)
  return Object.fromEntries(['Ray','Halo','Mandala','Wheel','Portal','Cape10','Hips','Foot_L','Foot_R','Digit2_R'].map(key=>{
    const bone = scene.getObjectByName(key)
    return [key,{point: bone.getWorldPosition(new Vector3()), size: bone.scale.clone(), q: bone.quaternion.clone()}]
  }))
}
const first = at('Idle', 0)
assert(first.Mandala.point.z < 0 && first.Mandala.point.x > 0)
assert(first.Wheel.q.angleTo(at('Idle', 16).Wheel.q) > 1.5)
assert(first.Digit2_R.q.angleTo(at('Attack', 12).Digit2_R.q) > .14)
assert(at('Block', 7).Mandala.size.x > 1.7)
assert(at('Defeat', 38).Mandala.size.x < .001)
const air = at('Move', 20)
for (const foot of ['Foot_L','Foot_R']) {
  assert(air[foot].point.y - first[foot].point.y > .09)
  assert(first[foot].point.distanceTo(at('Move', 40)[foot].point) < .001)
}
assert(air.Cape10.point.z - first.Cape10.point.z > .02)
for (const [clip,joint,peak] of [['Attack','Ray',16],['Block','Halo',7],['Cast','Portal',24]]) {
  const duration = animations.find(a=>a.name===clip).duration
  assert(at(clip, 0)[joint].size.length() < .001)
  assert(at(clip, peak)[joint].size.y > (joint==='Ray'?5:.95))
  assert(at(clip, Math.round(24*duration))[joint].size.length() < .001)
}
console.log('Mandala orientation, wheel, fingers, block, landing, cape, beam and portal OK')
