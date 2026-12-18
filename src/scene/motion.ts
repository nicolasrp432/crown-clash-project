import { gsap } from 'gsap';
import { Quaternion, Vector3 } from 'three';
import type { PieceSymbol } from 'chess.js';
import { audio } from '../audio/engine';
import { travelSounds } from '../audio/cues';
import { camera, headingTowards, nearestAngle, type ActorHandle } from './sceneBus';
import { assetFor } from '../packs/registry';
import { armyIdFor, isClassic } from '../settings';
import { currentTheme } from './useTheme';

/** Height of the playable surface; actors stand on it. */
export const BASE_Y = 0.06;

export type TravelKind =
  | 'move'        // a forward chess move: full personality
  | 'castle-rook' // the rook half of castling
  | 'approach'    // attacker walking into a duel (ends short of the target)
  | 'settle'      // attacker stepping into the captured square after a duel
  | 'restore';    // undo / reset / cancelled duel: quick and neutral

export type TravelOptions = {
  type: PieceSymbol;
  kind: TravelKind;
  reduced: boolean;
  /** Rotation.y to end on. Omit to keep facing the travel direction (used by approach). */
  endFacing?: number;
  /** Playback speed of the timeline that will own this travel (quick battles), for the walk clip. */
  speed?: number;
};

type Profile = {
  duration: (dist: number) => number;
  ease: string;
  /** Vertical offset at normalised progress t ∈ [0,1]. */
  arc: (t: number, dist: number) => number;
  /** Number of footfalls; used for bobbing, sway and heavy-step shakes. */
  steps: (dist: number) => number;
  lean: number;
  sway: number;
  pre: number;  // anticipation before travel (s)
  post: number; // recovery after landing (s)
};

const steps = (perSquare: number, min = 2) => (dist: number) => Math.max(min, Math.round(dist * perSquare));
const bob = (height: number, count: (d: number) => number) =>
  (t: number, dist: number) => height * Math.abs(Math.sin(Math.PI * count(dist) * t));

const PROFILES: Record<PieceSymbol, Profile> = {
  // Recluta: brisk, decisive steps.
  p: { duration: d => 0.24 + 0.075 * d, ease: 'power2.inOut', arc: bob(0.075, steps(2.2)), steps: steps(2.2), lean: -0.14, sway: 0.05, pre: 0.04, post: 0.1 },
  // Jinete: tight crouch, explosive arc leap, squash on landing.
  n: { duration: d => 0.34 + 0.04 * d, ease: 'power2.inOut', arc: (t, d) => (0.52 + 0.11 * d) * Math.sin(Math.PI * t), steps: () => 1, lean: -0.22, sway: 0, pre: 0.08, post: 0.15 },
  // Arcanista: silky levitation glide.
  b: { duration: d => 0.32 + 0.06 * d, ease: 'power2.inOut', arc: t => 0.24 * Math.min(1, Math.sin(Math.PI * t) * 2.2), steps: () => 1, lean: -0.06, sway: 0.07, pre: 0.05, post: 0.11 },
  // Guardián: heavy stomps that shake the board without dragging across long files.
  r: { duration: d => 0.36 + 0.105 * d, ease: 'power2.inOut', arc: bob(0.055, steps(1.4)), steps: steps(1.4), lean: -0.05, sway: 0.08, pre: 0.06, post: 0.13 },
  // Soberana: razor-sharp royal dash.
  q: { duration: d => 0.22 + 0.032 * d, ease: 'expo.inOut', arc: t => 0.14 * Math.sin(Math.PI * t), steps: () => 1, lean: -0.26, sway: 0, pre: 0.07, post: 0.12 },
  // Monarca: composed, weighty stride.
  k: { duration: d => 0.34 + 0.09 * d, ease: 'power2.inOut', arc: bob(0.05, steps(2)), steps: steps(2), lean: -0.04, sway: 0.06, pre: 0.04, post: 0.11 },
};

/**
 * A callback that fires only the first time. GSAP fires `call`s whenever the playhead crosses them,
 * backwards too: a finished approach nested in a duel timeline is re-rendered backwards when its last
 * tweens are killed (the attacker settling into the square), which replayed its last footfall and
 * arrival shake. Sounds and shakes happen once.
 */
export function once(fn: () => void): () => void {
  let done = false;
  return () => { if (!done) { done = true; fn(); } };
}

function neutralBody(handle: ActorHandle, tl: gsap.core.Timeline, at: number | string, duration: number) {
  const { body } = handle;
  tl.to(body.rotation, { x: 0, y: 0, z: 0, duration, ease: 'power2.out' }, at)
    .to(body.scale, { x: 1, y: 1, z: 1, duration, ease: 'back.out(2)' }, at)
    .to(body.position, { x: 0, y: 0, z: 0, duration, ease: 'power2.out' }, at);
}

/**
 * A classic piece moved by an unseen hand (F12): lifted a little, carried straight over the board
 * (the knight hops over whoever is in the way), set down with a wooden knock. No turning, no gait.
 */
function classicTravel(handle: ActorHandle, to: [number, number, number], options: TravelOptions): gsap.core.Timeline {
  const { root, body } = handle;
  const from = { x: root.position.x, y: root.position.y, z: root.position.z };
  const dx = to[0] - from.x, dz = to[2] - from.z;
  const dist = Math.hypot(dx, dz);
  const knight = options.type === 'n';
  const duration = knight ? 0.32 + 0.03 * dist : 0.2 + 0.05 * Math.min(dist, 6);
  const lift = knight ? 0.44 : 0.1 + 0.015 * Math.min(dist, 6);
  const tl = gsap.timeline();
  tl.data = { arriveAt: duration };
  const ease = gsap.parseEase('power2.inOut');
  const proxy = { t: 0 };
  tl.to(proxy, {
    t: 1, duration, ease: 'none',
    onUpdate: () => {
      const e = ease(proxy.t);
      // A flat-topped carry for most pieces; a true arc for the knight's hop.
      const h = knight ? Math.sin(Math.PI * proxy.t) : Math.pow(Math.sin(Math.PI * proxy.t), 0.55);
      root.position.set(from.x + dx * e, to[1] + (from.y - to[1]) * (1 - e) + lift * h, from.z + dz * e);
    },
  }, 0);
  if (options.endFacing !== undefined) tl.to(root.rotation, { y: nearestAngle(root.rotation.y, options.endFacing), duration, ease: 'power2.inOut' }, 0);
  neutralBody(handle, tl, 0, Math.min(0.2, duration));
  if (dist > 0.05) {
    tl.call(once(() => audio.play(currentTheme().sounds.place, { at: [root.position.x, 0.2, root.position.z] })), [], duration)
      .to(body.scale, { y: 0.975, duration: 0.05, ease: 'power2.out' }, duration)
      .to(body.scale, { y: 1, duration: 0.12, ease: 'power2.out' }, duration + 0.05);
  }
  return tl;
}

/**
 * Builds (but does not own) a travel timeline from the actor's CURRENT visual position to `to`.
 * Starting from the current position makes every travel interruption-safe.
 */
export function buildTravel(handle: ActorHandle, to: [number, number, number], options: TravelOptions): gsap.core.Timeline {
  const { root, body } = handle;
  const from = { x: root.position.x, y: root.position.y, z: root.position.z };
  const dx = to[0] - from.x;
  const dz = to[2] - from.z;
  const dist = Math.hypot(dx, dz);
  const tl = gsap.timeline();
  const heading = dist > 0.01 ? headingTowards(dx, dz) : root.rotation.y;
  const finalFacing = options.endFacing;
  if (isClassic() && !options.reduced && options.kind !== 'restore' && dist > 0.05) return classicTravel(handle, to, options);

  // A settle is a short step onto the won square; after a ride-by or a blade dance that carried the
  // attacker past it, it walks back with its own gait instead of sliding.
  const simple = options.reduced || options.kind === 'restore' || (options.kind === 'settle' && dist < 0.6);
  if (simple) {
    const duration = options.reduced ? 0.16 : options.kind === 'settle' ? 0.22 : 0.24;
    const lift = options.reduced || options.kind === 'settle' ? 0 : 0.14;
    const moveEase = options.kind === 'restore' ? 'power3.out' : 'power2.inOut';
    const proxy = { t: 0 };
    tl.to(proxy, {
      t: 1, duration, ease: moveEase,
      onUpdate: () => {
        root.position.set(from.x + dx * proxy.t, to[1] + (from.y - to[1]) * (1 - proxy.t) + lift * Math.sin(Math.PI * proxy.t), from.z + dz * proxy.t);
      },
    }, 0);
    if (finalFacing !== undefined) tl.to(root.rotation, { y: nearestAngle(root.rotation.y, finalFacing), duration, ease: moveEase }, 0);
    neutralBody(handle, tl, 0, duration);
    tl.data = { arriveAt: duration };
    // Undo/reset travel silently (the rewind sound covers it); a settle or a reduced move just lands.
    if (options.kind !== 'restore' && dist > 0.05) {
      const name = options.type === 'r' ? 'stepHeavy' : options.kind === 'settle' || options.type === 'b' || options.type === 'q' ? 'land' : 'step';
      tl.call(once(() => audio.play(name, { at: [root.position.x, 0.3, root.position.z] })), [], duration);
    }
    return tl;
  }

  // The rig lifts off independently. Keep the magnetic base level under the jets.
  const powered = options.type === 'p' && !!body.getObjectByName('Doombot_Rig');
  const p: Profile = powered ? {
    duration: d => options.kind === 'move' ? .48 + .105 * d : .30 + .085 * d,
    ease: 'sine.inOut', arc: () => 0, steps: () => 0, lean: 0, sway: 0, pre: .08, post: .08,
  } : PROFILES[options.type];
  // Characters with clips walk with their own legs: no procedural lean/sway (it would tilt the base).
  const clips = handle.anim?.has('Move') ? handle.anim : undefined;
  const lean = clips ? 0 : p.lean;
  const sway = clips ? 0 : p.sway;
  const travel = p.duration(dist);
  const footfalls = p.steps(dist);
  const turnDuration = Math.min(0.18, 0.06 + Math.abs(nearestAngle(root.rotation.y, heading) - root.rotation.y) * 0.08);

  // 1. Turn to face the travel direction + anticipation.
  tl.to(root.rotation, { y: nearestAngle(root.rotation.y, heading), duration: turnDuration, ease: 'power2.out' }, 0);
  const anticipation = Math.max(p.pre, turnDuration * 0.6);
  if (options.type === 'n') {
    tl.to(body.scale, { x: 1.1, y: 0.8, z: 1.1, duration: anticipation, ease: 'power2.out' }, 0);
  } else if (options.type === 'q') {
    tl.to(body.rotation, { x: 0.16, duration: anticipation, ease: 'power2.out' }, 0);
  } else {
    tl.to(body.rotation, { x: lean * 0.5, duration: anticipation, ease: 'power1.out' }, 0);
  }
  if (clips) {
    // A long leap or powered flight needs to reach its landing pose within this move.
    const windowSeconds = travel + anticipation * 0.5;
    const rate = assetFor(armyIdFor(handle.actor.color), handle.actor.type, handle.actor.color)?.authored
      ? Math.max(1.25, clips.duration('Move') / windowSeconds) : 1.25;
    tl.call(() => clips.play('Move', { fade: 0.12, timeScale: rate * (options.speed ?? 1) }), [], anticipation * 0.5);
  }

  // 2. Travel. A single proxy drives position so arcs and easing stay coherent.
  const proxy = { t: 0 };
  let lastStep = 0;
  const heavy = options.type === 'r';
  const ease = gsap.parseEase(p.ease);
  tl.to(proxy, {
    t: 1, duration: travel, ease: 'none',
    onUpdate: () => {
      const e = ease(proxy.t);
      const y = to[1] + (from.y - to[1]) * (1 - e) + p.arc(proxy.t, dist);
      root.position.set(from.x + dx * e, y, from.z + dz * e);
      if (sway) body.rotation.z = sway * Math.sin(Math.PI * footfalls * proxy.t);
      if (heavy && !options.reduced) {
        // On each landing of the bob (the last one is the arrival shake below).
        const step = Math.min(footfalls - 1, Math.floor(proxy.t * footfalls));
        if (step !== lastStep && step > 0) { lastStep = step; camera.shake(0.045, 0.16); }
      }
    },
  }, anticipation);
  if (options.type === 'n') {
    tl.to(body.scale, { x: 0.94, y: 1.12, z: 0.94, duration: travel * 0.35, ease: 'power2.out' }, anticipation)
      .to(body.rotation, { x: p.lean, duration: travel * 0.5, ease: 'sine.inOut' }, anticipation)
      .to(body.scale, { x: 1.14, y: 0.82, z: 1.14, duration: 0.07, ease: 'power2.in' }, anticipation + travel - 0.04);
  } else {
    tl.to(body.rotation, { x: lean, duration: travel * 0.4, ease: 'power2.out' }, anticipation);
  }

  const arrive = anticipation + travel;
  // Footfalls, hooves, the glide and the dash, timed on the same profile (src/audio/cues.ts).
  for (const sound of travelSounds(options.type, handle.actor.color, { anticipation, travel, footfalls, thrusters: powered })) {
    tl.call(once(() => audio.play(sound.name, { ...sound.params, at: [root.position.x, 0.3, root.position.z] })), [], sound.at);
  }
  if (clips) tl.call(() => { if (clips.current === 'Move') clips.play(clips.rest, { fade: 0.2 }); }, [], arrive);
  if (options.type === 'n' && !options.reduced) tl.call(once(() => camera.shake(0.06, 0.16)), [], arrive - 0.02);
  if (heavy && !options.reduced) tl.call(once(() => camera.shake(0.08, 0.2)), [], arrive);

  // Subtle physical grounding squash on landing for tactile weight (knight already squashes harder above).
  const squashOnLanding = !powered && options.type !== 'n' && !options.reduced && dist > 0.4;
  if (squashOnLanding) {
    const squash = heavy ? 0.91 : 0.95;
    const widen = heavy ? 1.05 : 1.025;
    tl.to(body.scale, { x: widen, y: squash, z: widen, duration: 0.055, ease: 'power2.out' }, arrive);
  }

  // 3. Recovery and turning back to face the enemy (unlocks input right on arrival for snappy play).
  tl.data = { arriveAt: arrive };
  neutralBody(handle, tl, squashOnLanding ? arrive + 0.055 : arrive, p.post + 0.05);
  if (finalFacing !== undefined) {
    tl.to(root.rotation, { y: nearestAngle(heading, finalFacing), duration: p.post + 0.08, ease: 'power3.out' }, arrive + 0.02);
  }
  return tl;
}

/**
 * Tips a classic piece over (F12): it pivots on the rim of its foot, falling along the world
 * direction (dx, dz), and comes to rest on its side. Rotations and offsets are in the body's frame.
 */
export function topple(handle: ActorHandle, dx: number, dz: number, { angle = 1.42, radius = 0.3, duration = 0.34 } = {}): gsap.core.Timeline {
  const { root, body } = handle;
  const len = Math.hypot(dx, dz) || 1;
  const wx = dx / len, wz = dz / len;
  const a = root.rotation.y;
  // The fall direction in the body's frame (the root turns the piece to face its enemy).
  const lx = wx * Math.cos(a) - wz * Math.sin(a), lz = wx * Math.sin(a) + wz * Math.cos(a);
  const axis = new Vector3(lz, 0, -lx);
  const q = new Quaternion();
  const proxy = { t: 0 };
  const tl = gsap.timeline();
  tl.to(proxy, {
    t: 1, duration, ease: 'power2.in',
    onUpdate: () => {
      const th = angle * proxy.t;
      body.quaternion.copy(q.setFromAxisAngle(axis, th));
      const out = radius * (1 - Math.cos(th));
      body.position.set(lx * out, radius * Math.sin(th), lz * out);
    },
  });
  // A small rock back as it lands.
  tl.to(proxy, { t: 0.93, duration: 0.09, ease: 'power1.out' }).to(proxy, { t: 1, duration: 0.12, ease: 'power1.in' });
  return tl;
}

/**
 * Teleports a classic piece off the orbital deck (F13): it flickers, is drawn up into a thin column of
 * light and is gone. Drives the body's scale and the given materials' opacity.
 */
export function derez(handle: ActorHandle, materials: { material: { opacity: number }; opacity: number }[], duration = 0.55): gsap.core.Timeline {
  const { body } = handle;
  const proxy = { t: 0 };
  const tl = gsap.timeline();
  tl.to(proxy, {
    t: 1, duration, ease: 'power2.in',
    onUpdate: () => {
      const t = proxy.t;
      // Scanline flicker that gets worse as it goes.
      const flicker = Math.sin(t * 90) > 0.2 - t ? 1 : 0.35;
      const o = (1 - t) * flicker;
      materials.forEach(s => { s.material.opacity = s.opacity * o; });
      body.scale.set(1 - 0.75 * t, 1 + 0.9 * t * t, 1 - 0.75 * t);
      body.position.y = 0.25 * t * t;
    },
  });
  return tl;
}

/** Pop an actor back into existence (undo of a capture). Never starts from literal scale(0). */
export function buildAppear(handle: ActorHandle, reduced: boolean): gsap.core.Timeline {
  const tl = gsap.timeline();
  handle.body.scale.setScalar(reduced ? 0.92 : 0.72);
  tl.to(handle.body.scale, { x: 1, y: 1, z: 1, duration: reduced ? 0.12 : 0.28, ease: reduced ? 'power2.out' : 'back.out(2)' });
  return tl;
}
