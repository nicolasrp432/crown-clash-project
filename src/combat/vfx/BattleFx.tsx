import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, Mesh, MeshBasicMaterial, Quaternion, Vector3,
  type Group, type Object3D, type Sprite, type SpriteMaterial,
} from 'three';
import { createCrackTexture, createGlowTexture, createRingTexture, createRuneTexture, createShaftTexture } from '../../scene/textures';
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
  /** F9 — a sustained beam from a moving origin to a moving target, flickering, for `duration` s. */
  ray: (from: () => Vector3, to: () => Vector3, color: string, duration: number) => void;
  /** F9 — a rune circle drawn on the stone under `at`, turning, for `duration` s. */
  runes: (at: Vector3, color: string, duration: number) => void;
  /** F9 — a pillar of light erupting from the stone at `at`. */
  pillar: (at: Vector3, color: string) => void;
  /** F9 — a glowing fissure racing over the stone from `from` to `to` in `duration` s, throwing up dust. */
  fissure: (from: Vector3, to: Vector3, color: string, duration: number) => void;
  /**
   * CC-116 — a boulder held at `hold()` (the golem's fist) for `holdFor` s, then thrown on an arc to
   * `to` in `flight` s, where it bursts into stone dust.
   */
  boulder: (hold: () => Vector3, holdFor: number, to: Vector3, flight: number) => void;
  /** Drops a held or flying boulder (a skipped or cancelled duel). */
  stopBoulder: () => void;
  /** Phase B (CC-171) — arcane ward dome flashing around a blocking defender before shattering. */
  ward: (at: Vector3, color: string, duration?: number) => void;
  /** Phase B (CC-171) — dual-colour steel/magic spark shower at the parry clash point. */
  clashBurst: (at: Vector3, colorA: string, colorB: string) => void;
  /** Phase G (CC-223) — glowing 3D crescent blade-slash arc sweeping through the strike zone. */
  slashArc: (at: Vector3, heading: number, color: string, tilt?: number) => void;
  /** Phase G (CC-223) — high-energy additive shockwave ring expanding across the board. */
  shockwave: (at: Vector3, color: string, scale?: number) => void;
  /** Phase G (CC-223) — pack-aware defeat shatter burst (stone shards, fire ash, plasma derez, steel). */
  shatter: (at: Vector3, tone: 'steel' | 'plasma' | 'fire' | 'stone' | 'toxic', color: string) => void;
};

/** The mounted FX, for scenes outside a duel (the promotion's transformation). */
export const sceneFx: { current: BattleFxApi | null } = { current: null };

const POOL = 84;
const TRAIL_SAMPLES = 14;
const now = () => performance.now() / 1000;

function createSlashTexture(size = 256): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const half = size / 2;
  ctx.clearRect(0, 0, size, size);
  // Sweeping tapered crescent blade flash (bright white core + soft energy outer halo).
  for (let i = 0; i < 42; i++) {
    const t = i / 41;
    const a0 = -Math.PI * 0.65 + t * Math.PI * 1.25;
    const a1 = a0 + 0.12;
    const taper = Math.sin(t * Math.PI);
    const width = (4 + 26 * taper) * (size / 256);
    const r = half * (0.64 + 0.08 * taper);
    ctx.strokeStyle = `rgba(255,255,255,${0.28 * taper})`;
    ctx.lineWidth = width * 2.1;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(half, half, r, a0, a1); ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${0.92 * taper})`;
    ctx.lineWidth = width * 0.65;
    ctx.beginPath(); ctx.arc(half, half, r, a0, a1); ctx.stroke();
  }
  const tex = new CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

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
  const runeTex = useMemo(() => createRuneTexture(512), []);
  const crackTex = useMemo(() => createCrackTexture(512, 64), []);
  const shaftTex = useMemo(() => createShaftTexture(64, 256), []);
  const slashTex = useMemo(() => createSlashTexture(256), []);
  useEffect(() => () => {
    glow.dispose(); ringTex.dispose(); runeTex.dispose(); crackTex.dispose(); shaftTex.dispose(); slashTex.dispose();
    trails.forEach(t => { t.geometry.dispose(); (t.material as MeshBasicMaterial).dispose(); });
  }, [glow, ringTex, slashTex, trails]);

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
  const rayCore = useRef<Mesh>(null);
  const rayHalo = useRef<Mesh>(null);
  const rayEnd = useRef<Sprite>(null);
  const rayState = useRef({ born: -1, duration: 0, from: () => new Vector3(), to: () => new Vector3() });
  const runeDisc = useRef<Mesh>(null);
  const runeState = useRef({ born: -1, duration: 0 });
  const pillarInner = useRef<Mesh>(null);
  const pillarOuter = useRef<Mesh>(null);
  const pillarState = useRef({ born: -1 });
  const crack = useRef<Mesh>(null);
  const crackState = useRef({ born: -1, duration: 0, from: new Vector3(), to: new Vector3(), lastPuff: 0, color: '#ff9a4a' });
  const rock = useRef<Mesh>(null);
  const rockState = useRef({ born: -1, holdFor: 0, flight: 0.4, hold: () => new Vector3(), from: new Vector3(), to: new Vector3(), landed: true });
  const wardShell = useRef<Mesh>(null);
  const wardWire = useRef<Mesh>(null);
  const wardState = useRef({ born: -1, duration: 0.45 });
  const slashRef = useRef<Mesh>(null);
  const slashState = useRef({ born: -1, heading: 0, tilt: 0.25 });
  const shockRef = useRef<Mesh>(null);
  const shockState = useRef({ born: -1, scale: 1.9 });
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

  useImperativeHandle(ref, () => (sceneFx.current = {
    flash(at, color, scale) {
      // A bloom right in front of a low lens would swallow the frame: shrink it when the camera is close.
      const near = Math.min(1, Math.max(0.4, camera.position.distanceTo(at) / 3.4));
      flashState.current = { born: now(), scale: scale * near };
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
    ray(from, to, color, duration) {
      rayState.current = { born: now(), duration: Math.max(0.1, duration), from, to };
      for (const m of [rayCore.current, rayHalo.current]) if (m) (m.material as MeshBasicMaterial).color.set(color);
      if (rayEnd.current) (rayEnd.current.material as SpriteMaterial).color.set(color);
    },
    runes(at, color, duration) {
      runeState.current = { born: now(), duration: Math.max(0.2, duration) };
      const d = runeDisc.current;
      if (!d) return;
      d.position.set(at.x, 0.165, at.z);
      (d.material as MeshBasicMaterial).color.set(color);
    },
    pillar(at, color) {
      pillarState.current = { born: now() };
      for (const m of [pillarInner.current, pillarOuter.current]) {
        if (!m) continue;
        m.position.set(at.x, 0.15, at.z);
        (m.material as MeshBasicMaterial).color.set(color);
      }
    },
    boulder(hold, holdFor, to, flight) {
      rockState.current = { born: now(), holdFor: Math.max(0, holdFor), flight: Math.max(0.1, flight), hold, from: new Vector3(), to: to.clone(), landed: false };
    },
    stopBoulder() { rockState.current.landed = true; if (rock.current) rock.current.visible = false; },
    ward(at, color, duration = 0.45) {
      wardState.current = { born: now(), duration: Math.max(0.15, duration) };
      for (const m of [wardShell.current, wardWire.current]) {
        if (!m) continue;
        m.position.copy(at);
        (m.material as MeshBasicMaterial).color.set(color);
      }
    },
    clashBurst(at, colorA, colorB) {
      const emit = (color: string, count: number, sign: number) => spawn(at, count, p => {
        const a = Math.random() * Math.PI * 2, sp = 1.4 + Math.random() * 2.2;
        p.v.set(Math.cos(a) * sp, 0.9 + Math.random() * 2.1, Math.sin(a) * sp + sign * 0.35);
        p.g = 4.6; p.life = 0.48 + Math.random() * 0.22; p.s0 = 0.11; p.s1 = 0.015;
      }, color);
      emit(colorA, 11, 1);
      emit(colorB, 11, -1);
    },
    fissure(from, to, color, duration) {
      crackState.current = { born: now(), duration: Math.max(0.1, duration), from: from.clone().setY(0.163), to: to.clone().setY(0.163), lastPuff: 0, color };
      const c = crack.current;
      if (c) (c.material as MeshBasicMaterial).color.set(color);
    },
    slashArc(at, heading, color, tilt = 0.28) {
      slashState.current = { born: now(), heading, tilt };
      const s = slashRef.current;
      if (!s) return;
      s.position.copy(at);
      (s.material as MeshBasicMaterial).color.set(color);
    },
    shockwave(at, color, scale = 1.9) {
      shockState.current = { born: now(), scale };
      const sw = shockRef.current;
      if (!sw) return;
      sw.position.set(at.x, 0.172, at.z);
      (sw.material as MeshBasicMaterial).color.set(color);
    },
    shatter(at, tone, color) {
      if (tone === 'stone') {
        spawn(at, 22, p => {
          const a = Math.random() * Math.PI * 2, sp = 0.9 + Math.random() * 1.9;
          p.p0.set(at.x + Math.cos(a) * 0.12, at.y + 0.1 + Math.random() * 0.55, at.z + Math.sin(a) * 0.12);
          p.v.set(Math.cos(a) * sp, 1.3 + Math.random() * 2.0, Math.sin(a) * sp);
          p.g = 6.8; p.life = 0.65 + Math.random() * 0.35; p.s0 = 0.12; p.s1 = 0.04;
        }, '#cfc6b8');
        spawn(at, 10, p => {
          const a = Math.random() * Math.PI * 2, sp = 0.5 + Math.random() * 1.1;
          p.v.set(Math.cos(a) * sp, 0.8 + Math.random() * 1.4, Math.sin(a) * sp);
          p.g = -0.35; p.life = 0.85; p.s0 = 0.09; p.s1 = 0.01;
        }, color);
      } else if (tone === 'fire') {
        spawn(at, 24, p => {
          const a = Math.random() * Math.PI * 2, sp = 0.6 + Math.random() * 1.5;
          p.p0.set(at.x + Math.cos(a) * 0.14, at.y + 0.05 + Math.random() * 0.5, at.z + Math.sin(a) * 0.14);
          p.v.set(Math.cos(a) * sp, 1.2 + Math.random() * 1.9, Math.sin(a) * sp);
          p.g = -0.8; p.life = 0.7 + Math.random() * 0.45; p.s0 = 0.13; p.s1 = 0.01;
        }, color);
      } else if (tone === 'plasma') {
        spawn(at, 22, p => {
          const a = Math.random() * Math.PI * 2, sp = 1.2 + Math.random() * 2.0;
          p.p0.set(at.x + Math.cos(a) * 0.1, at.y + 0.15 + Math.random() * 0.55, at.z + Math.sin(a) * 0.1);
          p.v.set(Math.cos(a) * sp, 0.4 + Math.random() * 1.6, Math.sin(a) * sp);
          p.g = 1.2; p.life = 0.5 + Math.random() * 0.35; p.s0 = 0.11; p.s1 = 0.005;
        }, color);
      } else {
        spawn(at, 18, p => {
          const a = Math.random() * Math.PI * 2, sp = 0.45 + Math.random() * 0.9;
          p.p0.set(at.x + Math.cos(a) * 0.14, at.y + 0.1 + Math.random() * 0.5, at.z + Math.sin(a) * 0.14);
          p.v.set(Math.cos(a) * sp, 0.7 + Math.random() * 1.0, Math.sin(a) * sp);
          p.g = -0.25; p.life = 0.8 + Math.random() * 0.4; p.s0 = 0.09; p.s1 = 0.0;
        }, color);
      }
    },
  }), [trails]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { sceneFx.current = null; }, []);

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
    // Sustained ray: core and halo cylinders between the two moving ends, flickering; fades out.
    const rs = rayState.current, core = rayCore.current, halo = rayHalo.current, end = rayEnd.current;
    if (core && halo && end) {
      const age = rs.born > 0 ? t - rs.born : Infinity;
      const fade = age < rs.duration ? 1 : Math.max(0, 1 - (age - rs.duration) / 0.2);
      const on = fade > 0 && age < Infinity;
      core.visible = halo.visible = end.visible = on;
      if (on) {
        const grow = Math.min(1, age / 0.08);
        const a = tmp.a.copy(rs.from()), b = tmp.b.copy(rs.to());
        b.lerpVectors(a, b, grow);
        tmp.dir.copy(b).sub(a);
        const len = Math.max(0.001, tmp.dir.length());
        const flicker = 0.8 + 0.2 * Math.sin(t * 73) + 0.12 * Math.sin(t * 131);
        for (const [m, w] of [[core, 1], [halo, 1]] as const) {
          m.position.copy(a).addScaledVector(tmp.dir, 0.5);
          m.quaternion.setFromUnitVectors(tmp.up, tmp.dir.clone().normalize());
          m.scale.set(w * fade * flicker, len, w * fade * flicker);
        }
        (core.material as MeshBasicMaterial).opacity = 0.95 * fade;
        (halo.material as MeshBasicMaterial).opacity = 0.32 * fade * flicker;
        end.position.copy(b);
        end.scale.setScalar((0.42 + 0.1 * Math.sin(t * 47)) * fade);
      }
    }
    // Rune circle: draws itself in (scale + opacity), turns, pulses, then fades.
    const rd = runeDisc.current, rn = runeState.current;
    if (rd) {
      const age = rn.born > 0 ? t - rn.born : Infinity;
      const out = age < rn.duration ? 1 : Math.max(0, 1 - (age - rn.duration) / 0.35);
      rd.visible = out > 0 && age < Infinity;
      if (rd.visible) {
        const grow = 1 - (1 - Math.min(1, age / 0.35)) ** 3;
        rd.scale.setScalar(0.4 + 1.25 * grow);
        rd.rotation.z = age * 0.9;
        (rd.material as MeshBasicMaterial).opacity = (0.55 + 0.25 * Math.sin(age * 14)) * grow * out;
      }
    }
    // Pillar of light: shoots up, holds, narrows and fades.
    const pi = pillarInner.current, po = pillarOuter.current, ps = pillarState.current;
    if (pi && po) {
      const age = ps.born > 0 ? t - ps.born : Infinity;
      const on = age < 0.85;
      pi.visible = po.visible = on;
      if (on) {
        const rise = 1 - (1 - Math.min(1, age / 0.12)) ** 2;
        const narrow = age < 0.3 ? 1 : Math.max(0.05, 1 - (age - 0.3) / 0.55);
        pi.scale.set(narrow, rise, narrow);
        po.scale.set(1.35 * narrow + 0.3 * (1 - narrow), rise * 0.92, 1.35 * narrow + 0.3 * (1 - narrow));
        pi.rotation.y = age * 4; po.rotation.y = -age * 2.5;
        // The cylinders are centred: keep their base on the stone as they grow.
        pi.position.y = 0.15 + 1.6 * rise; po.position.y = 0.15 + 1.3 * rise * 0.92;
        (pi.material as MeshBasicMaterial).opacity = 0.9 * narrow;
        (po.material as MeshBasicMaterial).opacity = 0.4 * narrow;
      }
    }
    // Fissure: the crack's front races to the target (texture revealed, not stretched), dust kicked
    // up along the front; it glows for a moment, then cools and fades.
    const ck = crack.current, cs = crackState.current;
    if (ck) {
      const age = cs.born > 0 ? t - cs.born : Infinity;
      const k = Math.min(1, age / cs.duration);
      const fade = age < cs.duration + 0.35 ? 1 : Math.max(0, 1 - (age - cs.duration - 0.35) / 0.5);
      ck.visible = fade > 0 && age < Infinity;
      if (ck.visible) {
        tmp.dir.copy(cs.to).sub(cs.from);
        const len = Math.max(0.001, tmp.dir.length());
        const reveal = Math.max(0.001, k);
        ck.position.copy(cs.from).addScaledVector(tmp.dir, reveal * 0.5);
        ck.rotation.set(-Math.PI / 2, 0, -Math.atan2(tmp.dir.z, tmp.dir.x));
        ck.scale.set(len * reveal, 1, 1);
        crackTex.repeat.set(reveal, 1);
        (ck.material as MeshBasicMaterial).opacity = fade;
        if (k < 1 && t - cs.lastPuff > 0.055) {
          cs.lastPuff = t;
          const front = tmp.a.copy(cs.from).addScaledVector(tmp.dir, k);
          spawn(front, 3, p => {
            const a = Math.random() * Math.PI * 2, sp = 0.3 + Math.random() * 0.5;
            p.v.set(Math.cos(a) * sp, 0.9 + Math.random() * 1.2, Math.sin(a) * sp);
            p.g = 5; p.life = 0.5 + Math.random() * 0.25; p.s0 = 0.1; p.s1 = 0.03;
          }, '#b89a74');
        }
      }
    }
    // Boulder: rides the fist, then flies on an arc and bursts where it lands.
    const rk = rock.current, rks = rockState.current;
    if (rk) {
      const age = rks.born > 0 ? t - rks.born : -1;
      rk.visible = !rks.landed && age >= 0;
      if (rk.visible) {
        if (age < rks.holdFor) {
          rk.position.copy(rks.hold());
          rks.from.copy(rk.position);
        } else {
          const k = Math.min(1, (age - rks.holdFor) / rks.flight);
          rk.position.lerpVectors(rks.from, rks.to, k);
          rk.position.y += Math.sin(Math.PI * k) * (0.5 + 0.25 * rks.from.distanceTo(rks.to));
          rk.rotation.x += 0.25; rk.rotation.z += 0.17;
          if (k >= 1) {
            rks.landed = true;
            rk.visible = false;
            spawn(rks.to, 14, p => {
              const a = Math.random() * Math.PI * 2, sp = 0.6 + Math.random() * 1.3;
              p.v.set(Math.cos(a) * sp, 0.8 + Math.random() * 1.6, Math.sin(a) * sp);
              p.g = 5.5; p.life = 0.6 + Math.random() * 0.3; p.s0 = 0.1; p.s1 = 0.03;
            }, '#a08868');
          }
        }
      }
    }
    // Ward dome: expands around the blocking defender, pulses on impact, then shatters/fades.
    const ws = wardShell.current, ww = wardWire.current, wst = wardState.current;
    if (ws && ww) {
      const age = wst.born > 0 ? t - wst.born : Infinity;
      const k = age / wst.duration;
      const on = k < 1 && age >= 0;
      ws.visible = ww.visible = on;
      if (on) {
        const pop = 1 - (1 - Math.min(1, k / 0.25)) ** 3;
        const fade = k < 0.65 ? 1 : 1 - (k - 0.65) / 0.35;
        const s = (0.48 + 0.14 * pop) * (1 + (1 - fade) * 0.22);
        ws.scale.setScalar(s);
        ww.scale.setScalar(s * 1.03);
        ww.rotation.y = age * 2.8;
        ww.rotation.x = age * 1.1;
        (ws.material as MeshBasicMaterial).opacity = 0.22 * fade;
        (ww.material as MeshBasicMaterial).opacity = 0.72 * fade;
      }
    }
    // Cinema crescent blade-slash arc (CC-223).
    const sl = slashRef.current, sls = slashState.current;
    if (sl) {
      const k = sls.born > 0 ? (t - sls.born) / 0.28 : 1;
      sl.visible = k < 1;
      if (sl.visible) {
        const ease = 1 - (1 - k) ** 3;
        sl.rotation.set(Math.PI / 2 - sls.tilt, sls.heading, -0.75 + ease * 1.65);
        sl.scale.setScalar(0.65 + 1.05 * ease);
        (sl.material as MeshBasicMaterial).opacity = (1 - k) ** 1.45 * 0.95;
      }
    }
    // Cinema additive energy shockwave ring (CC-223).
    const sw = shockRef.current, sws = shockState.current;
    if (sw) {
      const k = sws.born > 0 ? (t - sws.born) / 0.44 : 1;
      sw.visible = k < 1;
      if (sw.visible) {
        sw.scale.setScalar(0.35 + sws.scale * (1 - (1 - k) ** 3));
        (sw.material as MeshBasicMaterial).opacity = 0.88 * (1 - k) ** 1.6;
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
      <mesh ref={rayCore} visible={false} renderOrder={11} frustumCulled={false}>
        <cylinderGeometry args={[0.032, 0.032, 1, 10, 1, true]} />
        <meshBasicMaterial color="#5fe3ea" transparent opacity={0.95} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </mesh>
      <mesh ref={rayHalo} visible={false} renderOrder={10} frustumCulled={false}>
        <cylinderGeometry args={[0.1, 0.1, 1, 12, 1, true]} />
        <meshBasicMaterial color="#5fe3ea" transparent opacity={0.3} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </mesh>
      <sprite ref={rayEnd} visible={false} renderOrder={11}><spriteMaterial {...additive} color="#5fe3ea" /></sprite>
      <mesh ref={runeDisc} visible={false} rotation={[-Math.PI / 2, 0, 0]} renderOrder={8}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={runeTex} color="#5fe3ea" transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </mesh>
      <mesh ref={pillarInner} visible={false} renderOrder={10} frustumCulled={false}>
        <cylinderGeometry args={[0.3, 0.38, 3.2, 20, 1, true]} />
        <meshBasicMaterial map={shaftTex} color="#5fe3ea" transparent depthWrite={false} blending={AdditiveBlending} side={DoubleSide} toneMapped={false} />
      </mesh>
      <mesh ref={pillarOuter} visible={false} renderOrder={10} frustumCulled={false}>
        <cylinderGeometry args={[0.3, 0.5, 2.6, 20, 1, true]} />
        <meshBasicMaterial map={shaftTex} color="#5fe3ea" transparent depthWrite={false} blending={AdditiveBlending} side={DoubleSide} toneMapped={false} />
      </mesh>
      <mesh ref={rock} visible={false} castShadow>
        <dodecahedronGeometry args={[0.15, 0]} />
        <meshStandardMaterial color="#8a7c68" roughness={0.95} flatShading />
      </mesh>
      <mesh ref={crack} visible={false} renderOrder={8}>
        <planeGeometry args={[1, 0.42]} />
        <meshBasicMaterial map={crackTex} color="#ff9a4a" transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </mesh>
      <mesh ref={wardShell} visible={false} renderOrder={9}>
        <icosahedronGeometry args={[1, 1]} />
        <meshBasicMaterial color="#5fe3ea" transparent opacity={0.2} depthWrite={false} blending={AdditiveBlending} side={DoubleSide} toneMapped={false} />
      </mesh>
      <mesh ref={wardWire} visible={false} renderOrder={10}>
        <icosahedronGeometry args={[1, 1]} />
        <meshBasicMaterial color="#5fe3ea" wireframe transparent opacity={0.7} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </mesh>
      <mesh ref={slashRef} visible={false} renderOrder={12}>
        <planeGeometry args={[1.15, 1.15]} />
        <meshBasicMaterial map={slashTex} color="#ffe3a8" transparent depthWrite={false} blending={AdditiveBlending} side={DoubleSide} toneMapped={false} />
      </mesh>
      <mesh ref={shockRef} visible={false} rotation={[-Math.PI / 2, 0, 0]} renderOrder={9}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={ringTex} color="#ffd892" transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </mesh>
    </group>
  );
});
