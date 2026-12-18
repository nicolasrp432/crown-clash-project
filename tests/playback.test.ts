import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { AnimationMixer, LoopOnce, type Object3D } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { playbackClips } from '../src/scene/characters/restTracks';
import { ARMY_PACKS } from '../src/packs/registry';

// Feed the production loader the original binary animation data. Leave out
// mesh and texture bindings so Node can sample the rigs without a GPU.
async function rig(url: string) {
  const file = readFileSync('public' + url);
  const end = 20 + file.readUInt32LE(12);
  const doc = JSON.parse(file.toString('utf8', 20, end));
  for (const n of doc.nodes) { delete n.mesh; delete n.skin; }
  for (const key of ['meshes','textures','materials','images','skins']) delete doc[key];
  file.fill(32, 20, end);
  file.write(JSON.stringify(doc), 20);
  return new GLTFLoader().parseAsync(Uint8Array.from(file).buffer, '');
}

it('matches the source poses of every registered GLB throughout every clip', async () => {
  const urls = new Set(Object.values(ARMY_PACKS).flatMap(pack =>
    [...Object.values(pack.assets), ...Object.values(pack.blackAssets ?? {})].map(asset => asset.url)));
  let total = 0, retained = 0, samples = 0, count = 0, error = 0;
  for (const url of urls) {
    const { scene, animations } = await rig(url);
    const optimized = playbackClips(scene, animations);
    const a = scene.clone(), b = scene.clone();
    const reference = new AnimationMixer(a), playback = new AnimationMixer(b);
    const nodes = (root: Object3D) => {
      const out: Object3D[] = [];
      root.traverse(node => out.push(node));
      return out;
    };
    const left = nodes(a), right = nodes(b);
    for (const [index, original] of animations.entries()) {
      const reduced = optimized[index];
      total += original.tracks.length;
      retained += reduced.tracks.length;
      count++;
      expect(reduced.duration).toBe(original.duration);
      const actions = [reference.clipAction(original), playback.clipAction(reduced)];
      for (const action of actions) {
        action.setLoop(LoopOnce, 1);
        action.clampWhenFinished = true;
        action.play();
      }
      const frames = Math.ceil(original.duration * 24);
      for (let frame = 0; frame <= frames; frame++) {
        const t = frame * original.duration / frames;
        reference.setTime(t);
        playback.setTime(t);
        samples++;
        for (let j = 0; j < left.length; j++) {
          const ref = left[j], other = right[j];
          error = Math.max(error, ref.position.distanceTo(other.position), ref.scale.distanceTo(other.scale),
            Math.abs(ref.quaternion.x - other.quaternion.x), Math.abs(ref.quaternion.y - other.quaternion.y),
            Math.abs(ref.quaternion.z - other.quaternion.z), Math.abs(ref.quaternion.w - other.quaternion.w));
        }
      }
      for (const action of actions) action.stop();
      expect(error, url + ' ' + original.name).toBeLessThan(1e-6);
    }
  }
  expect(retained).toBeLessThan(total);
  console.log({ models: urls.size, clips: count, samples, total, retained, error });
}, 30000);
