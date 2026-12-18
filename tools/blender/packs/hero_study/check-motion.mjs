// CC-244/245. Evaluate actual GLB tracks relative to their animated parents.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { AnimationMixer, LoopOnce, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const loader = new GLTFLoader()
loader.register(parser => ({
  name: 'MotionOnly',
  beforeRoot() {
    // Node has no image decoder. Keep all geometry, bones and animation tracks.
    parser.json.materials = parser.json.materials.map(() => ({}))
  }
}))

async function sample(path) {
  const { scene, animations } = await loader.parseAsync(Uint8Array.from(readFileSync(path)).buffer, '')
  const mixer = new AnimationMixer(scene)
  return (name, frame, joint) => {
    mixer.stopAllAction()
    const action = mixer.clipAction(animations.find(a => a.name === name))
    action.clampWhenFinished = true
    action.setLoop(LoopOnce, 1).reset().play()
    mixer.update(frame / 24)
    scene.updateMatrixWorld(true)
    const bone = scene.getObjectByName(joint)
    return {
      position: bone.position.clone(), rotation: bone.quaternion.clone(),
      scale: bone.scale.x, world: bone.getWorldPosition(new Vector3())
    }
  }
}

const w = await sample(process.argv[2])
for (const hand of ['L','R']) {
  for (let i = 0; i < 3; i++) {
    const claw = 'Fan' + i + '_' + hand
    assert(w('Victory', 0, claw).scale > .99)
    assert(w('Victory', 12, claw).scale < .02)
    assert(w('Victory', 20, claw).scale > .99)
  }
}
const hip = f => w('Move', f, 'Hips').world.y
const height = hip(15) - hip(0)
assert(height > .22 && Math.abs(hip(36) - hip(0)) < .001)
assert(w('Move', 6, 'Jaw').rotation.angleTo(w('Move', 15, 'Jaw').rotation) > .1)
console.log('Wolverine · six claws, jaw and landing OK. Lift', height)

const t = await sample(process.argv[3])
const hammer = f => t('Throw', f, 'Hammer')
const release = hammer(10)
const reach = release.position.distanceTo(hammer(18).position)
assert(reach > .5)
assert(hammer(26).position.distanceTo(release.position) < .001)
assert(hammer(26).rotation.angleTo(release.rotation) < .001)
assert(t('Cast', 20, 'Storm').scale > 1 && t('Cast', 44, 'Storm').scale < .001)
assert(t('Move', 0, 'Cape09').world.distanceTo(t('Move', 14, 'Cape09').world) > .06)
console.log('Thor · return to grip, storm and cape OK. Hammer offset', reach)
