#!/usr/bin/env node
/**
 * Validates a character GLB against the asset contract (docs/ASSET_CONTRACT.md) WITHOUT Blender:
 * reads the binary glTF exactly as a browser would and checks skin, bones, clips and budgets.
 *
 *   node tools/blender/validate_glb.mjs public/models/pawn.glb [--max-tris 8000]
 * Exit code 1 on any contract violation.
 */
import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';

const file = process.argv[2];
if (!file) { console.error('usage: validate_glb.mjs <file.glb> [--max-tris N]'); process.exit(2); }
const maxTris = Number(process.argv[process.argv.indexOf('--max-tris') + 1]) || 8000;
const REQUIRED_CLIPS = ['Idle', 'Move', 'Attack', 'Hit', 'Defeat', 'Victory'];
// Check (king), future Promote/Block, and the duel-variant attacks of F9 (CC-116). docs/ASSET_CONTRACT.md
const OPTIONAL_CLIPS = ['Check', 'Promote', 'Block', 'Bash', 'Cleave', 'Throw', 'Cast'];
const FACTION_MATERIALS = ['CC_Armor', 'CC_Trim', 'CC_Cloth'];

const buf = readFileSync(file);
if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error('not a GLB');
const jsonLength = buf.readUInt32LE(12);
const gltf = JSON.parse(buf.subarray(20, 20 + jsonLength).toString('utf8'));
const binStart = 20 + jsonLength + 8;
const errors = [];
const warn = [];
const ok = msg => console.log('  ✓ ' + msg);

const accessorMinMax = i => gltf.accessors[i];
const readFloats = i => {
  const a = gltf.accessors[i];
  const view = gltf.bufferViews[a.bufferView];
  const offset = binStart + (view.byteOffset ?? 0) + (a.byteOffset ?? 0);
  return new Float32Array(buf.buffer.slice(buf.byteOffset + offset, buf.byteOffset + offset + a.count * 4 * ({ SCALAR: 1, VEC3: 3, VEC4: 4 })[a.type]));
};

// Skin & bones.
const skins = gltf.skins ?? [];
if (skins.length !== 1) errors.push(`expected 1 skin, found ${skins.length}`);
const joints = skins[0]?.joints.map(j => gltf.nodes[j].name) ?? [];
const badNames = joints.filter(n => /[.:/\[\]]/.test(n));
if (badNames.length) errors.push(`bone names with reserved characters: ${badNames}`);
if (!joints.includes('Root')) errors.push('missing Root bone');
else ok(`skin with ${joints.length} joints: ${joints.join(', ')}`);

// Hierarchy: every joint reachable from Root through children.
const byName = Object.fromEntries(gltf.nodes.map((n, i) => [n.name, i]));
const reach = new Set();
(function walk(i) { reach.add(i); (gltf.nodes[i].children ?? []).forEach(walk); })(byName.Root);
const orphan = joints.filter(n => !reach.has(byName[n]));
if (orphan.length) errors.push(`joints not under Root: ${orphan}`); else ok('valid hierarchy under Root');

// Meshes, materials, triangles.
let tris = 0;
const materials = new Set();
for (const mesh of gltf.meshes) for (const p of mesh.primitives) {
  tris += (p.indices !== undefined ? gltf.accessors[p.indices].count : gltf.accessors[p.attributes.POSITION].count) / 3;
  if (p.material !== undefined) materials.add(gltf.materials[p.material].name);
  if (!p.attributes.JOINTS_0 || !p.attributes.WEIGHTS_0) errors.push(`primitive of ${mesh.name} is not skinned`);
}
const missingMats = FACTION_MATERIALS.filter(m => !materials.has(m));
if (missingMats.length) errors.push(`missing faction materials: ${missingMats}`);
ok(`${gltf.meshes.length} mesh, ${[...materials].length} materials (${[...materials].join(', ')})`);
(tris > maxTris ? errors : []).push(`triangles ${tris} > budget ${maxTris}`);
if (tris <= maxTris) ok(`${tris} triangles (budget ${maxTris})`);

// Rigid weights: each vertex has exactly one non-zero weight equal to 1.
for (const mesh of gltf.meshes) for (const p of mesh.primitives) {
  const w = readFloats(p.attributes.WEIGHTS_0);
  for (let v = 0; v < w.length; v += 4) {
    const nz = [w[v], w[v + 1], w[v + 2], w[v + 3]].filter(x => x > 1e-4);
    if (nz.length !== 1 || Math.abs(nz[0] - 1) > 1e-3) { errors.push(`non-rigid weights in ${mesh.name}: ${nz}`); break; }
  }
}
if (!errors.some(e => e.startsWith('non-rigid'))) ok('all vertices rigidly weighted (1 bone, weight 1.0)');

// Bounds: feet on the floor, fits the square, faces -Z after Y-up conversion.
const pos = gltf.meshes[0].primitives.map(p => accessorMinMax(p.attributes.POSITION));
const min = [0, 1, 2].map(k => Math.min(...pos.map(a => a.min[k])));
const max = [0, 1, 2].map(k => Math.max(...pos.map(a => a.max[k])));
ok(`bounds x ${min[0].toFixed(3)}..${max[0].toFixed(3)}  y ${min[1].toFixed(3)}..${max[1].toFixed(3)}  z ${min[2].toFixed(3)}..${max[2].toFixed(3)}`);
if (Math.abs(min[1]) > 0.002) errors.push(`model does not rest on the floor (min y ${min[1]})`);
if (Math.max(-min[0], max[0], -min[2], max[2]) > 0.5) warn.push('rest pose exceeds the square footprint (±0.5)');

// Clips.
const anims = Object.fromEntries((gltf.animations ?? []).map(a => [a.name, a]));
for (const name of [...REQUIRED_CLIPS, ...OPTIONAL_CLIPS]) {
  const a = anims[name];
  if (!a) { if (REQUIRED_CLIPS.includes(name)) errors.push(`missing clip ${name}`); continue; }
  const duration = Math.max(...a.samplers.map(s => gltf.accessors[s.input].max[0]));
  const targets = new Set(a.channels.map(c => gltf.nodes[c.target.node].name));
  if (!(duration > 0)) errors.push(`clip ${name} has zero duration`);
  if (!a.channels.length) errors.push(`clip ${name} has no channels`);
  if (targets.has('Root') && a.channels.some(c => gltf.nodes[c.target.node].name === 'Root' && c.target.path === 'translation')) {
    // Root translation only allowed if constant (exporter may emit rest keys).
    const ch = a.channels.find(c => gltf.nodes[c.target.node].name === 'Root' && c.target.path === 'translation');
    const values = readFloats(a.samplers[ch.sampler].output);
    const moving = values.some((v, i) => Math.abs(v - values[i % 3]) > 1e-5);
    if (moving) errors.push(`clip ${name} has root motion`);
  }
  ok(`clip ${name.padEnd(8)} ${duration.toFixed(3)}s, ${a.channels.length} channels, ${targets.size} bones`);
}
const extra = Object.keys(anims).filter(n => !REQUIRED_CLIPS.includes(n) && !OPTIONAL_CLIPS.includes(n));
if (extra.length) errors.push(`non-canonical clips: ${extra}`);

// Canonical fingerprint: Blender's glTF exporter may emit triangles in a different ORDER between
// identical builds. Hash the sorted triangle set (winding kept) + animation data instead of bytes.
{
  const tris = [];
  for (const p of gltf.meshes[0].primitives) {
    const pa = gltf.accessors[p.attributes.POSITION], pv = gltf.bufferViews[pa.bufferView];
    const ia = gltf.accessors[p.indices], iv = gltf.bufferViews[ia.bufferView];
    const P = i => [0, 1, 2].map(k => buf.readFloatLE(binStart + (pv.byteOffset ?? 0) + (pa.byteOffset ?? 0) + i * 12 + k * 4).toFixed(5)).join(',');
    const I = ia.componentType === 5123 ? i => buf.readUInt16LE(binStart + (iv.byteOffset ?? 0) + i * 2) : i => buf.readUInt32LE(binStart + (iv.byteOffset ?? 0) + i * 4);
    for (let t = 0; t < ia.count; t += 3) {
      const v = [P(I(t)), P(I(t + 1)), P(I(t + 2))];
      const r = v.indexOf([...v].sort()[0]);
      tris.push(`${gltf.materials[p.material]?.name}|${v[r]}|${v[(r + 1) % 3]}|${v[(r + 2) % 3]}`);
    }
  }
  const h = createHash('sha256').update(tris.sort().join('\n'));
  for (const a of gltf.animations ?? []) for (const s of a.samplers) h.update(readFloats(s.input)).update(readFloats(s.output));
  ok(`fingerprint ${h.digest('hex').slice(0, 16)} (order-independent)`);
}

const kib = statSync(file).size / 1024;
ok(`${kib.toFixed(0)} KiB`);
warn.forEach(w => console.log('  ! ' + w));
if (errors.length) { console.error('\nCONTRACT VIOLATIONS:\n  ✗ ' + errors.join('\n  ✗ ')); process.exit(1); }
console.log(`\n${file}: OK`);
