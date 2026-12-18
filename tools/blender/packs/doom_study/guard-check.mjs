// CC-258. Validate the skinned sensor and weapon geometry in Three.js, not just bone names.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {AnimationMixer, Box3, LoopOnce, Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

for (const path of process.argv.slice(2)) {
  const role = path.split('/').pop().split(/[.-]/)[0]
  const [special, frame, lever] = {
    lancer: ['Cleave',12,'LanceTip'],
    oracle: ['Cast',12,'Orb'],
    bastion: ['Bash',14,'Core_R'],
  }[role]
  const loader = new GLTFLoader()
  loader.register(parser => ({
    name:'Guard',
    beforeRoot() {
      const g = parser.json
      if (g.materials.length !== 3) return
      const armor = g.materials.find(m => m.name === 'CC_Armor')
      assert(Number.isInteger(armor.emissiveTexture.index))
      assert(Number.isInteger(armor.pbrMetallicRoughness.baseColorTexture.index))
      assert(Number.isInteger(armor.pbrMetallicRoughness.metallicRoughnessTexture.index))
      assert(g.images.every(img => Number.isInteger(img.bufferView)))
      assert.equal(g.samplers.length,1)
      // No DOM texture decoder in Node. Geometry and animation data remain unchanged.
      g.materials = g.materials.map(() => ({}))
    }
  }))
  const data = Uint8Array.from(readFileSync(path))
  const {scene,animations} = await loader.parseAsync(data.buffer,'')
  const mixer = new AnimationMixer(scene)
  const clips = new Map(animations.map(a => [a.name,a]))
  assert.deepEqual([...clips.keys()].sort(),['Idle','Move','Attack','Block','Hit','Defeat','Victory',special].sort())
  const p = name => scene.getObjectByName(name).getWorldPosition(new Vector3())
  function sample(name,f) {
    mixer.stopAllAction()
    const a = mixer.clipAction(clips.get(name)).reset().setLoop(LoopOnce,1).play()
    a.clampWhenFinished = true
    mixer.update(f / 24)
    scene.updateMatrixWorld(true)
  }
  function geometry(name) {
    const box = new Box3(), point = new Vector3()
    scene.traverse(m => {
      if (!m.isSkinnedMesh) return
      const {skinIndex} = m.geometry.attributes
      const index = m.skeleton.bones.findIndex(b=>b.name===name)
      for (let i=0;i<skinIndex.count;i++) {
        if (skinIndex.getX(i)!==index) continue
        box.expandByPoint(m.localToWorld(m.getVertexPosition(i,point)))
      }
    })
    assert(!box.isEmpty(),name)
    return box
  }
  sample('Idle',0)
  assert(p('Hand_R').x>0 && p('Hand_L').x<0)
  const height = p('Hips').y, reach = p(lever).z
  const right = geometry('Foot_R'), left = geometry('Foot_L')
  assert(Math.abs(right.min.y-left.min.y)<.003,'Both feet must contact the plinth')
  for (const foot of [right,left]) assert(foot.getSize(new Vector3()).y<.149,'Detached armor on foot')
  sample('Move',{lancer:13,oracle:13,bastion:9}[role])
  assert(p('Hips').y>height+.012)
  sample('Attack',frame)
  assert(p(lever).z<reach-.046,role+' forward strike')
  const weapon = geometry(lever)
  assert(weapon.distanceToPoint(p(lever))<.02,'Weapon is detached from its socket')
  if (role==='lancer') assert(weapon.min.z<-.6,'Lance points forward')
  if (role==='oracle') {
    sample('Cast',14)
    assert(p(lever).y>p('Head').y && scene.getObjectByName(lever).scale.x>1)
  }
  if (role==='bastion') {
    sample('Bash',18)
    for (const key of ['Core_R','Core_L']) assert(p(key).y < height-.09)
  }
  sample('Defeat',40)
  assert(p('Hips').y<height-.05)
  console.log(path,'OK · stance, forward vector, socket, attack, special, fall')
}
