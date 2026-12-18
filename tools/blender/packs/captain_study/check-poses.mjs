// Test the sampled GLB joint tracks independently of textures and the viewer.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { InterpolateDiscrete, QuaternionKeyframeTrack, VectorKeyframeTrack } from 'three'

for (const path of process.argv.slice(2)) {
  const b = readFileSync(path)
  const base = 20 + b.readUInt32LE(12)
  const gltf = JSON.parse(b.subarray(20, base))
  const manifestPath = path.replace('public/models/', 'src/scene/characters/').replace(/\.glb$/, '.manifest.json')
  const manifest = JSON.parse(readFileSync(manifestPath))
  function data(index) {
    const acc = gltf.accessors[index]
    const view = gltf.bufferViews[acc.bufferView]
    const offset = base + 8 + (view.byteOffset || 0) + (acc.byteOffset || 0)
    const dim = { SCALAR: 1, VEC3: 3, VEC4: 4 }[acc.type]
    assert.equal(acc.componentType, 5126)
    return Array.from({length: dim * acc.count}, (_, i) =>
      b.readFloatLE(offset + Math.floor(i / dim) * (view.byteStride || dim * 4) + (i % dim) * 4))
  }
  const cap = manifest.asset === 'Captain' && !manifest.boardScale
  const poster = cap ? 'Victory' : 'Idle'
  const snapshots = {}
  for (const clip of gltf.animations) {
    let moves = false
    const frames = Math.round(manifest.clips[clip.name].duration * manifest.fps)
    const start = {}
    snapshots[clip.name] = start
    for (const {target, sampler} of clip.channels) {
      const node = gltf.nodes[target.node]
      const key = node.name + '.' + target.path
      const {input, output, interpolation} = clip.samplers[sampler]
      assert(['LINEAR', 'STEP'].includes(interpolation || 'LINEAR'))
      const Track = target.path === 'rotation' ? QuaternionKeyframeTrack : VectorKeyframeTrack
      const track = new Track(key, data(input), data(output), interpolation === 'STEP' ? InterpolateDiscrete : undefined).createInterpolant()
      start[key] = [...track.evaluate(0)]
      if (clip.name === poster) {
        const sample = track.evaluate(cap ? 2.25 : 0)
        const rest = node[target.path] ?? ({translation:[0,0,0], rotation:[0,0,0,1], scale:[1,1,1]})[target.path]
        assert(sample.every((v,i) => Math.abs(v-rest[i]) < 0.0001), key)
      }
      for (let frame=1; frame<=frames; ++frame) {
        const pose = track.evaluate(frame / manifest.fps)
        assert(pose.every(Number.isFinite), key)
        if (pose.some((v,i) => Math.abs(v-start[key][i]) > 0.001)) moves = true
      }
    }
    assert(moves, clip.name)
    console.log(manifest.asset, clip.name, frames+1, 'poses OK')
  }
  if (cap) {
    for (const [key, values] of Object.entries(snapshots.Idle)) {
      assert(values.every((v,i)=>Math.abs(v-snapshots.Victory[key][i]) < 0.0001),key)
    }
    console.log('Idle → Victory OK')
  }
}
