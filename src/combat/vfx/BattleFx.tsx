import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, MeshBasicMaterial, Quaternion, Vector3,
  type Group, type Object3D, type Sprite, type SpriteMaterial,
} from 'three';
import { createGlowTexture, createRingTexture } from '../../scene/textures';
import type { BurstKind } from '../families';

/**
 * Duel VFX (CC-042): impact flash, particle bursts (sparks, arcane motes, stone dust), the bishop's
 * arcane bolt, the golem's dust ring and weapon trails. One component, pooled objects, one frame
 * loop; mounted once for the whole game and driven imperatively by the battle director. No
 * full-screen flashes (art direction).
 */
export type BattleFxApi = {
  flash: (at: Vector3, color: string, scale: number) => void;
  burst: (at: Vector3, kind: BurstKind, dir: [number, number], color?: string) => void;
  /** A bolt from a moving origin (the orb) that lands on `to` after `duration` seconds. */
  bolt: (from: () => Vector3, to: Vector3, color: string, duration: number) => void;
  dust: (at: Vector3, color?: string) => void;
  /** Trails along bone segments (local Y from..to) until `stopTrails`. */
  trail: (segments: { bone: Object3D; from: number; to: number }[], color: string, strength: number) => void;
  stopTrails: () => void;
  /** Slow motes rising from a fading defender. */
  motes: (at: Vector3, color: string) => void;
};

const POOL = 36;
const TRAIL_SAMPLES = 14;
const now = () => performance.now() / 1000;

type Particle = { sprite: Sprite | null; born: number; life: number; p0: Vector3; v: Vector3; g: number; s0: number; s1: number };

function makeTrailMesh(): Mesh {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(TRAIL_SAMPLES * 2 * 3), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(TRAIL_SAMPLES * 2 * 3), 3));
  const index: number[] = [];
  for (let i = 0; i < TRAIL_SAMPLES - 1; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    index.push(a, b, c, b, d, c);
  }
  geometry.setIndex(index);
  const mesh = new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, toneMapped: false }));
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = 9;
  return mesh;
}

export const BattleFx = forwardRef<BattleFxApi>(function BattleFx(_, ref) {
  const glow = useMemo(() => createGlowTexture(64), []);
  const ringTex = useMemo(() => createRingTexture(256), []);
  const trails = useMemo(() => [makeTrailMesh(), makeTrailMesh()], []);
  useEffect(() => () => {
    glow.dispose(); ringTex.dispose();
    trails.forEach(t => { t.geometry.dispose(); (t.material as MeshBasicMaterial).dispose(); });
  }, [glow, ringTex, trails]);

  // Every FX material is hidden until the first duel, so its shader would compile mid-fight (a visible
  // hitch on the first capture). Compile them all once, up front, while nothing is on screen.
  const root = useRef<Group>(null);
  const { gl, camera, scene } = useThree();
  useEffect(() => {
    const g = root.current;
    if (!g) return;
    const hidden: Object3D[] = [];
    g.traverse(o => { if (!o.visible) { hidden.push(o); o.visible = true; } });
    try { gl.compile(g, camera, scene); } finally { hidden.forEach(o => { o.visible = false; }); }
  }, [gl, camera, scene]);

  const flashRef = useRef<Sprite>(null);
  const flashState = useRef({ born: -1, scale: 1 });
  const particles = useRef<Particle[]>(Array.from({ length: POOL }, () => ({ sprite: null, born: -1, life: 0, p0: new Vector3(), v: new Vector3(), g: 0, s0: 0, s1: 0 })));
  const boltHead = useRef<Sprite>(null);
  const boltMuzzle = useRef<Sprite>(null);
  const beam = useRef<Mesh>(null);
  const bolt = useRef({ active: false, born: 0, duration: 0.2, from: () => new Vector3(), to: new Vector3(), origin: new Vector3() });
  const ring = useRef<Mesh>(null);
  const ringState = useRef({ born: -1 });
  const trailState = useRef({ active: false, stoppedAt: -1, segments: [] as { bone: Object3D; from: number; to: number }[], samples: [[], []] as Vector3[][][], color: new Color(), strength: 0.5 });

  const spawn = (at: Vector3, count: number, make: (p: Particle, i: number) => void, color: string) => {
    const t = now();
    let spawned = 0;
    for (const p of particles.current) {
      if (spawned >= count) break;
      if (p.born > 0 && t - p.born < p.life) continue;
      p.born = t;
      p.p0.copy(at);
      make(p, spawned);
      if (p.sprite) {
        p.sprite.visible = true;
        p.sprite.position.copy(at);
        (p.sprite.material as SpriteMaterial).color.set(color);
      }
      spawned++;
    }
  };

  useImperativeHandle(ref, () => ({
    flash(at, color, scale) {
      flashState.current = { born: now(), scale };
      const f = flashRef.current;
      if (!f) return;
      f.position.copy(at);
      (f.material as SpriteMaterial).color.set(color);
    },
    burst(at, kind, [dx, dz], color) {
      if (kind === 'arcane') {
        spawn(at, 18, p => {
          const a = Math.random() * Math.PI * 2, s = 0.6 + Math.random() * 1.1;
          p.v.set(Math.cos(a) * s + dx * 0.6, (Math.random() - 0.2) * 1.4, Math.sin(a) * s + dz * 0.6);
          p.g = -0.6; p.life = 0.7 + Math.random() * 0.3; p.s0 = 0.12; p.s1 = 0.01;
        }, color ?? '#5fe3ea');
      } else if (kind === 'dust') {
        spawn(at, 22, p => {
          const a = Math.random() * Math.PI * 2, s = 0.7 + Math.random() * 1.4;
          p.v.set(Math.cos(a) * s, 0.6 + Math.random() * 1.6, Math.sin(a) * s);
          p.g = 5.5; p.life = 0.65 + Math.random() * 0.3; p.s0 = 0.09; p.s1 = 0.03;
        }, color ?? '#c9a982');
      } else {
        spawn(at, 16, p => {
          const spread = (Math.random() - 0.5) * 2.4, speed = 1.6 + Math.random() * 2.2;
          p.v.set((dx + -dz * spread) * speed * 0.6, 1.2 + Math.random() * 2.2, (dz + dx * spread) * speed * 0.6);
          p.g = 4.9; p.life = 0.75; p.s0 = 0.11; p.s1 = 0.02;
        }, color ?? '#ffc56b');
      }
    },
    bolt(from, to, color, duration) {
      bolt.current = { active: true, born: now(), duration: Math.max(0.05, duration), from, to: to.clone(), origin: from().clone() };
      for (const s of [boltHead.current, boltMuzzle.current]) if (s) (s.material as SpriteMaterial).color.set(color);
      if (beam.current) (beam.current.material as MeshBasicMaterial).color.set(color);
    },
    dust(at, color = '#8f7656') {
      ringState.current.born = now();
      const r = ring.current;
      if (!r) return;
      // Just above the miniature bases, so the ring reads on light and dark squares alike.
      r.position.set(at.x, 0.16, at.z);
      (r.material as MeshBasicMaterial).color.set(color);
    },
    trail(segments, color, strength) {
      const s = trailState.current;
      s.active = true; s.stoppedAt = -1; s.segments = segments.slice(0, trails.length);
      s.samples = s.segments.map(() => []);
      s.color.set(color);
      s.strength = strength;
    },
    stopTrails() { if (trailState.current.active) { trailState.current.active = false; trailState.current.stoppedAt = now(); } },
    motes(at, color) {
      spawn(at, 12, p => {
        const a = Math.random() * Math.PI * 2, r = 0.1 + Math.random() * 0.22;
        p.p0.set(at.x + Math.cos(a) * r, at.y + Math.random() * 0.6, at.z + Math.sin(a) * r);
        p.v.set(Math.cos(a) * 0.08, 0.35 + Math.random() * 0.4, Math.sin(a) * 0.08);
        p.g = -0.1; p.life = 0.9 + Math.random() * 0.5; p.s0 = 0.07; p.s1 = 0.0;
      }, color);
    },
  }), [trails]); // eslint-disable-line react-hooks/exhaustive-deps

  const tmp = useMemo(() => ({ a: new Vector3(), b: new Vector3(), dir: new Vector3(), up: new Vector3(0, 1, 0), q: new Quaternion() }), []);

  useFrame(() => {
    const t = now();
    // Impact flash: a quick additive bloom, never full screen.
    const f = flashRef.current, fs = flashState.current;
    if (f) {
      const k = fs.born > 0 ? (t - fs.born) / 0.32 : 1;
      f.visible = k < 1;
      if (f.visible) {
        const grow = Math.min(1, (t - fs.born) / 0.16);
        f.scale.setScalar(0.2 + (fs.scale - 0.2) * (1 - (1 - grow) ** 2));
        (f.material as SpriteMaterial).opacity = (1 - k) ** 2;
      }
    }
    // Particles.
    for (const p of particles.current) {
      if (!p.sprite) continue;
      const age = t - p.born;
      if (p.born < 0 || age >= p.life) { p.sprite.visible = false; continue; }
      const life = 1 - age / p.life;
      p.sprite.position.set(p.p0.x + p.v.x * age, p.p0.y + p.v.y * age - 0.5 * p.g * age * age, p.p0.z + p.v.z * age);
      if (p.sprite.position.y < 0.08 && p.g > 0) p.sprite.position.y = 0.08;
      p.sprite.scale.setScalar(p.s1 + (p.s0 - p.s1) * life);
      (p.sprite.material as SpriteMaterial).opacity = Math.min(1, life * 1.4);
    }
    // Arcane bolt: the head flies from the orb on a slight arc; a beam joins it back to the orb.
    const b = bolt.current, head = boltHead.current, muzzle = boltMuzzle.current, bm = beam.current;
    if (head && muzzle && bm) {
      const k = b.active ? (t - b.born) / b.duration : 2;
      const fade = k >= 1 ? Math.max(0, 1 - (k - 1) * b.duration / 0.18) : 1;
      const on = b.active && fade > 0;
      head.visible = muzzle.visible = bm.visible = on;
      if (b.active && fade <= 0) b.active = false;
      if (on) {
        const origin = tmp.a.copy(b.from());
        const e = Math.min(1, k) ** 1.3;
        const headPos = tmp.b.copy(b.origin).lerp(b.to, e);
        headPos.y += Math.sin(Math.PI * Math.min(1, k)) * 0.1;
        head.position.copy(headPos);
        head.scale.setScalar((0.22 + 0.06 * Math.sin(t * 60)) * fade);
        muzzle.position.copy(origin);
        muzzle.scale.setScalar(0.34 * (k < 1 ? 1 : fade));
        tmp.dir.copy(headPos).sub(origin);
        const len = Math.max(0.001, tmp.dir.length());
        bm.position.copy(origin).addScaledVector(tmp.dir, 0.5);
        bm.quaternion.setFromUnitVectors(tmp.up, tmp.dir.normalize());
        bm.scale.set(fade, len, fade);
        (bm.material as MeshBasicMaterial).opacity = 0.85 * fade;
      }
    }
    // Dust ring.
    const r = ring.current;
    if (r) {
      const k = ringState.current.born > 0 ? (t - ringState.current.born) / 0.6 : 1;
      r.visible = k < 1;
      if (r.visible) {
        r.scale.setScalar(0.3 + 1.5 * (1 - (1 - k) ** 3));
        (r.material as MeshBasicMaterial).opacity = 0.75 * (1 - k) ** 1.5;
      }
    }
    // Weapon trails: sample the blade each frame, fade by age, collapse after stop.
    const ts = trailState.current;
    const fading = !ts.active && ts.stoppedAt > 0 && t - ts.stoppedAt < 0.2;
    trails.forEach((mesh, i) => {
      const seg = ts.segments[i];
      if (!seg || (!ts.active && !fading)) { mesh.visible = false; return; }
      const samples = ts.samples[i];
      if (ts.active) {
        seg.bone.updateWorldMatrix(true, false);
        samples.unshift([seg.bone.localToWorld(new Vector3(0, seg.from, 0)), seg.bone.localToWorld(new Vector3(0, seg.to, 0))]);
      } else if (samples.length) {
        samples.unshift(samples[0]);
      }
      samples.length = Math.min(samples.length, TRAIL_SAMPLES);
      if (samples.length < 2) { mesh.visible = false; return; }
      mesh.visible = true;
      const pos = mesh.geometry.getAttribute('position') as BufferAttribute;
      const col = mesh.geometry.getAttribute('color') as BufferAttribute;
      const out = fading ? 1 - (t - ts.stoppedAt) / 0.2 : 1;
      for (let j = 0; j < TRAIL_SAMPLES; j++) {
        const [base, tip] = samples[Math.min(j, samples.length - 1)];
        pos.setXYZ(j * 2, base.x, base.y, base.z);
        pos.setXYZ(j * 2 + 1, tip.x, tip.y, tip.z);
        const a = j < samples.length ? (1 - j / (TRAIL_SAMPLES - 1)) ** 1.6 * ts.strength * out : 0;
        col.setXYZ(j * 2, ts.color.r * a * 0.35, ts.color.g * a * 0.35, ts.color.b * a * 0.35);
        col.setXYZ(j * 2 + 1, ts.color.r * a, ts.color.g * a, ts.color.b * a);
      }
      pos.needsUpdate = true;
      col.needsUpdate = true;
    });
  });

  const additive = { map: glow, transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false } as const;
  return (
    <group ref={root}>
      <sprite ref={flashRef} visible={false} renderOrder={10}>
        <spriteMaterial {...additive} color="#ffd892" opacity={0} />
      </sprite>
      {particles.current.map((p, i) => (
        <sprite key={i} ref={el => { p.sprite = el; }} visible={false} renderOrder={10}>
          <spriteMaterial {...additive} color="#ffc56b" />
        </sprite>
      ))}
      <sprite ref={boltHead} visible={false} renderOrder={11}><spriteMaterial {...additive} color="#5fe3ea" /></sprite>
      <sprite ref={boltMuzzle} visible={false} renderOrder={11}><spriteMaterial {...additive} color="#5fe3ea" /></sprite>
      <mesh ref={beam} visible={false} renderOrder={10} frustumCulled={false}>
        <cylinderGeometry args={[0.018, 0.018, 1, 8, 1, true]} />
        <meshBasicMaterial color="#5fe3ea" transparent opacity={0.85} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </mesh>
      <mesh ref={ring} visible={false} rotation={[-Math.PI / 2, 0, 0]} renderOrder={8}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={ringTex} color="#8f7656" transparent depthWrite={false} toneMapped={false} />
      </mesh>
      {trails.map((mesh, i) => <primitive key={i} object={mesh} />)}
    </group>
  );
});
