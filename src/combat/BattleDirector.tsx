import { useEffect, useMemo, type RefObject } from 'react';
import { useThree } from '@react-three/fiber';
import { Color, Vector3, type Material, type Mesh, type MeshStandardMaterial } from 'three';
import { gsap } from 'gsap';
import type { ActorSnapshot } from '../chess/actors';
import { useGameStore, type Duel } from '../chess/store';
import { actorRegistry, camera, headingTowards, nearestAngle, prefersReducedMotion, type ActorHandle, type Vec3 } from '../scene/sceneBus';
import { BASE_Y, buildTravel, once } from '../scene/motion';
import { CAMERA_FOV } from '../scene/CameraRig';
import { basePosition, facingFor, setTravel, stopTravel } from '../scene/Actors';
import { impactTime } from '../scene/characters/registry';
import { buildCueSchedule, CAMERA_RETURN, choreographyFor } from './choreography';
import { ARCANE_LIGHT, CAMERA_LIFTS, planFramings, planShots, reachFor, STAGING, TRAILS, type CameraPlan, type DuelGeometry } from './families';
import type { BattleFxApi } from './vfx/BattleFx';
import { audio } from '../audio/engine';
import { QA_HOOKS } from '../debug';
import { BATTLE_SPEED, useSettings } from '../settings';
import { duelSounds, WEIGHT } from '../audio/cues';

/** Time a defender with a Defeat clip needs between impact and fading out (recoil → kneel → slump). */
const DEFEAT_HOLD = 1.0;

type MaterialState = { material: Material; transparent: boolean; opacity: number; emissive?: Color; emissiveIntensity?: number };

function collectMaterials(handle: ActorHandle): MaterialState[] {
  const out: MaterialState[] = [];
  handle.body.traverse(obj => {
    const mesh = obj as Mesh;
    if (!mesh.isMesh) return;
    const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of list) {
      const std = material as MeshStandardMaterial;
      out.push({ material, transparent: material.transparent, opacity: material.opacity, emissive: std.emissive?.clone(), emissiveIntensity: std.emissiveIntensity });
    }
  });
  return out;
}

function restoreMaterials(states: MaterialState[]) {
  for (const s of states) {
    s.material.transparent = s.transparent;
    s.material.opacity = s.opacity;
    const std = s.material as MeshStandardMaterial;
    if (s.emissive && std.emissive) std.emissive.copy(s.emissive);
    if (s.emissiveIntensity !== undefined) { gsap.killTweensOf(std); std.emissiveIntensity = s.emissiveIntensity; }
    s.material.needsUpdate = true;
  }
}

/** The self-lit materials of a character: the bishop's orb and runes (CC_Glow). */
function glowMaterials(states: MaterialState[]): { material: MeshStandardMaterial; base: number }[] {
  return states.filter(s => s.material.name === 'CC_Glow')
    .map(s => ({ material: s.material as MeshStandardMaterial, base: s.emissiveIntensity ?? 1 }));
}

type Shot = { position: Vec3; target: Vec3 };

/** Distance from point p to segment a→b, and where along it (0..1). */
function segmentDistance(p: Vec3, a: Vec3, b: Vec3) {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const len2 = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2 || 1;
  const t = Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / len2));
  const d = Math.hypot(a[0] + ab[0] * t - p[0], a[1] + ab[1] * t - p[1], a[2] + ab[2] * t - p[2]);
  return { d, t };
}

const HALF_TAN = Math.tan((CAMERA_FOV / 2) * Math.PI / 180);

/**
 * A miniature inside the frame and well in front of the fight: it fills part of the picture with
 * a close, out-of-scale body (on a tall phone canvas the bottom of the frame covers a lot of board).
 */
function inForeground(shot: Shot, x: number, z: number, aspect: number) {
  const [px, py, pz] = shot.position, [tx, ty, tz] = shot.target;
  let fx = tx - px, fy = ty - py, fz = tz - pz;
  const fightDepth = Math.hypot(fx, fy, fz) || 1;
  fx /= fightDepth; fy /= fightDepth; fz /= fightDepth;
  // right = f × up, up' = right × f
  let rx = -fz, rz = fx;
  const rl = Math.hypot(rx, rz) || 1; rx /= rl; rz /= rl;
  const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;
  for (const y of [0.3, 0.9]) {
    const vx = x - px, vy = y - py, vz = z - pz;
    const depth = vx * fx + vy * fy + vz * fz;
    if (depth < 0.05 || depth > fightDepth * 0.72) continue;
    const nx = (vx * rx + vz * rz) / (depth * HALF_TAN * aspect);
    const ny = (vx * ux + vy * uy + vz * uz) / (depth * HALF_TAN);
    if (Math.abs(nx) < 1.05 && Math.abs(ny) < 1.1) return true;
  }
  return false;
}

/** Actors standing between the lens and the fight. */
function occludersFor(shot: Shot, exclude: ActorHandle[], aspect: number): ActorHandle[] {
  return actorRegistry.all().filter(h => {
    if (exclude.includes(h)) return false;
    const { x, z } = h.root.position;
    if (inForeground(shot, x, z, aspect)) return true;
    const { d, t } = segmentDistance([x, 0.55, z], shot.position, shot.target);
    // Includes pieces right beside the lens (t clamps to 0): a miniature against the glass hides everything.
    if (t < 0.97 && d < 0.62) return true;
    // A miniature at about half the distance to the fight looks twice the duellists' size: a blob
    // filling a corner of the frame.
    const [cx, cy, cz] = shot.position, [tx, ty, tz] = shot.target;
    return Math.hypot(x - cx, 0.5 - cy, z - cz) < 0.55 * Math.hypot(tx - cx, ty - cy, tz - cz);
  });
}

/** Pieces near the line from `position` to `target`. */
function occludersOf(shots: { position: Vec3; target: Vec3 }[], exclude: ActorHandle[], aspect: number): ActorHandle[] {
  const set = new Set<ActorHandle>();
  for (const shot of shots) for (const h of occludersFor(shot, exclude, aspect)) set.add(h);
  return [...set];
}

/**
 * How to film the duel: which side of the attack line and how high. Fewest pieces in the way wins;
 * a raised lens costs a little (it flattens the shot) and so does filming from the far side.
 */
function pickFraming(g: Omit<DuelGeometry, 'side' | 'lift'>, plan: CameraPlan, exclude: ActorHandle[], aspect: number): { side: 1 | -1; lift: number } {
  let best = { side: 1 as 1 | -1, lift: 0, score: Infinity };
  for (const lift of CAMERA_LIFTS) for (const side of [1, -1] as const) {
    const sideZ = g.dir[0] * side;
    const score = occludersOf(planFramings(plan, { ...g, side, lift }), exclude, aspect).length + (sideZ < -0.2 ? 0.75 : 0) + lift * 0.9;
    if (score < best.score) best = { side, lift, score };
  }
  return best;
}

/**
 * Pieces still standing in a shot fade out completely and are hidden (no ghost, no shadow on the
 * board), then come back when the camera returns.
 */
export const OCCLUDER_OPACITY = 0;

/** Fades actors that stand in a shot (to < 1) or brings them back (to = 1). */
export function fadeActors(handles: ActorHandle[], to: number, duration: number) {
  for (const h of handles) {
    if (to > 0) h.root.visible = true;
    const states = collectMaterials(h);
    states.forEach((s, i) => {
      s.material.transparent = true;
      s.material.depthWrite = to >= 1;
      gsap.to(s.material, { opacity: to, duration, ease: 'power2.inOut', overwrite: true, onComplete: () => {
        if (to >= 1) { s.material.transparent = false; s.material.needsUpdate = true; }
        if (to <= 0 && i === 0) h.root.visible = false;
      } });
      s.material.needsUpdate = true;
    });
  }
}

/**
 * Battles off (CC-025): the capture plays out on the board. The attacker walks onto the square
 * with its own gait; as it arrives the defender takes the blow and dissolves. No camera, ~1 s.
 */
function captureOnBoard(duel: Duel, A: ActorHandle, D: ActorHandle, attackerId: string, defenderId: string, fx: BattleFxApi | null, reduced: boolean) {
  const store = useGameStore.getState;
  const historyLength = store().history.length;
  const defenderMaterials = collectMaterials(D);
  const sound = audio.scope();
  const tl = gsap.timeline();
  const travel = buildTravel(A, basePosition(duel.to), { type: duel.attacker.type, kind: 'move', reduced, endFacing: facingFor(A.actor) });
  setTravel(attackerId, travel);
  tl.add(travel, 0);
  const hit = Math.max(0.15, travel.duration() * 0.5);
  const at = (): Vec3 => [D.root.position.x, 0.5, D.root.position.z];
  tl.call(once(() => {
    sound.play('hurt', { weight: WEIGHT[duel.defender.type], at: at() });
    sound.play('dissolve', { color: duel.defender.color, at: at() });
    if (!reduced) fx?.motes(new Vector3(D.root.position.x, 0.12, D.root.position.z), duel.defender.color === 'w' ? '#ffe2a8' : '#7fe9ef');
    defenderMaterials.forEach(s => { s.material.transparent = true; s.material.needsUpdate = true; });
  }), [], hit);
  const fade = { o: 1 };
  tl.to(fade, { o: 0, duration: 0.3, ease: 'power1.in', onUpdate: () => defenderMaterials.forEach(s => { s.material.opacity = s.opacity * fade.o; }) }, hit);
  tl.call(() => store().finishBattle(duel.id), [], Math.max(hit + 0.32, travel.duration()));
  return () => {
    tl.kill();
    const s = store();
    if (!(s.history.length === historyLength + 1 && s.history.at(-1) === duel.san)) {
      // Undone before it landed: both back exactly where the position says.
      sound.release(0.08);
      restoreMaterials(defenderMaterials);
      for (const id of [attackerId, defenderId]) {
        const handle = actorRegistry.get(id);
        if (!handle) continue;
        gsap.killTweensOf([handle.root.position, handle.root.rotation, handle.body.position, handle.body.rotation, handle.body.scale]);
        if (handle.anim) handle.anim.play(handle.anim.rest, { fade: 0.15 });
        setTravel(id, buildTravel(handle, basePosition(handle.actor.square), { type: handle.actor.type, kind: 'restore', reduced, endFacing: facingFor(handle.actor) }));
      }
    }
  };
}

export function BattleDirector({ duel, snapshot, fx }: { duel: Duel; snapshot: ActorSnapshot; fx: RefObject<BattleFxApi | null> }) {
  const size = useThree(s => s.size);
  const aspect = size.width / Math.max(1, size.height);
  const reach = reachFor(aspect);
  // Identities are captured once per duel, from the pre-capture position.
  const ids = useMemo(() => ({
    attacker: snapshot.bySquare.get(duel.from),
    defender: snapshot.bySquare.get(duel.capturedSquare),
  }), [duel.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const store = useGameStore.getState;
    const A = ids.attacker ? actorRegistry.get(ids.attacker) : undefined;
    const D = ids.defender ? actorRegistry.get(ids.defender) : undefined;
    if (!A || !D || !ids.attacker || !ids.defender) {
      // Visual layer can't stage this duel: commit safely instead of blocking the game.
      store().finishBattle(duel.id);
      return;
    }
    const attackerId = ids.attacker, defenderId = ids.defender;
    stopTravel(attackerId);
    stopTravel(defenderId);

    const reduced = prefersReducedMotion();
    const battles = useSettings.getState().battles;
    if (battles === 'off') return captureOnBoard(duel, A, D, attackerId, defenderId, fx.current, reduced);
    // Quick battles: the same staging, played faster (timeline, camera, clips and sound alike).
    const speed = BATTLE_SPEED[battles];
    const spec = choreographyFor(duel.attacker.type);
    const historyLength = store().history.length;
    const defenderMaterials = collectMaterials(D);
    const attackerGlow = glowMaterials(collectMaterials(A));
    const defenderGlow = glowMaterials(defenderMaterials);

    const staging = STAGING[spec.id];
    const tx = D.root.position.x, tz = D.root.position.z;
    const ax = A.root.position.x, az = A.root.position.z;
    const dist = Math.hypot(tx - ax, tz - az) || 1;
    const dirX = (tx - ax) / dist, dirZ = (tz - az) / dist;
    // Where the attacker stops: the fighting distance, plus the knight's charge run-up.
    const hold = spec.standoff + staging.runUp;
    const sx = tx - dirX * hold, sz = tz - dirZ * hold;

    const tl = gsap.timeline();
    let approach: number;
    if (dist > hold + 0.05) {
      const travel = buildTravel(A, [sx, BASE_Y, sz], { type: duel.attacker.type, kind: 'approach', reduced, speed });
      setTravel(attackerId, travel);
      tl.add(travel, 0);
      approach = travel.duration();
    } else {
      approach = 0.18;
      tl.to(A.root.rotation, { y: nearestAngle(A.root.rotation.y, headingTowards(dirX, dirZ)), duration: approach, ease: 'power2.out' }, 0);
    }

    // Blender characters drive their own bodies with clips; procedural figures use body tweens.
    const attackClips = A.anim?.has('Attack') ? A.anim : undefined;
    const defenderClips = D.anim?.has('Defeat') ? D.anim : undefined;

    const schedule = buildCueSchedule(spec, approach, 1, defenderClips ? DEFEAT_HOLD : 0);
    const at = Object.fromEntries(schedule.map(c => [c.cue, c.at])) as Record<(typeof schedule)[number]['cue'], number>;
    const lungeStart = staging.lungeLead === null ? at.attack : Math.max(at.attack, at.impact - staging.lungeLead);

    // Camera: the family's plan, filmed from the side of the attack line with fewer pieces in the way.
    const geometry = { stand: [sx, sz] as [number, number], defender: [tx, tz] as [number, number], dir: [dirX, dirZ] as [number, number], reach };
    const framing = pickFraming(geometry, staging.camera, [A, D], aspect);
    const shots = planShots(staging.camera, { ...geometry, ...framing }, { approach, attack: at.attack, impact: at.impact, lungeStart });
    let cameraReturned = false;
    for (const { at: when, duration, shot } of shots) {
      if (when <= 0) camera.setShot(shot, duration / speed);
      else tl.call(() => { if (!cameraReturned) camera.setShot(shot, duration / speed); }, [], when);
    }
    const occluders = occludersOf(shots.map(s => s.shot as { position: Vec3; target: Vec3 }), [A, D], aspect);
    if (QA_HOOKS) (window as unknown as { __ccFraming?: unknown }).__ccFraming = { plan: staging.camera, ...framing, hidden: occluders.map(h => h.actor.square), shots: shots.map(s => s.shot.kind === 'battle' ? s.shot.position.map(v => +v.toFixed(2)) : null) };
    fadeActors(occluders, OCCLUDER_OPACITY, 0.35);
    let occludersRestored = false;
    const restoreOccluders = () => { if (!occludersRestored) { occludersRestored = true; fadeActors(occluders, 1, 0.45); } };

    let completed = false;
    for (const { cue, at: time } of schedule) {
      tl.call(() => {
        if (cue === 'complete') completed = true;
        if (cue === 'despawn') { cameraReturned = true; camera.setShot({ kind: 'strategic' }, CAMERA_RETURN / speed); restoreOccluders(); }
        store().battleCue(duel.id, cue);
      }, [], time);
    }

    // Defender notices and braces.
    const notice = Math.max(0, approach - 0.35);
    tl.to(D.root.rotation, { y: nearestAngle(D.root.rotation.y, headingTowards(-dirX, -dirZ)), duration: 0.3, ease: 'power2.inOut' }, notice);
    if (!defenderClips) tl.to(D.body.rotation, { x: 0.12, duration: 0.25, ease: 'power2.out' }, notice + 0.1);

    // Windup → attack → impact. The lunge moves the whole miniature (the knight's whole charge);
    // the swing is the clip's job.
    const windup = at.attack - at.windup;
    const strike = at.impact - at.attack;
    const lunge = staging.runUp + (attackClips ? staging.lunge : Math.max(staging.lunge, 0.3));
    if (lunge > 0) {
      tl.to(A.root.position, { x: sx + dirX * lunge, z: sz + dirZ * lunge, duration: at.impact - lungeStart, ease: staging.lungeEase }, lungeStart);
    }
    const attackerColor = duel.attacker.color;
    const light = ARCANE_LIGHT[attackerColor];
    let clipStart = at.attack;
    if (attackClips) {
      // Start Attack so its authored contact frame lands exactly on the impact cue.
      const contact = impactTime(duel.attacker.type) ?? attackClips.duration('Attack') * 0.4;
      clipStart = Math.max(at.windup, at.impact - contact);
      tl.call(() => attackClips.play('Attack', { fade: 0.1, timeScale: speed }), [], clipStart);
    } else {
      tl.to(A.body.rotation, { x: 0.32, duration: windup, ease: 'power2.out' }, at.windup)
        .to(A.body.scale, { x: 1.05, y: 0.92, z: 1.05, duration: windup, ease: 'power2.out' }, at.windup)
        .to(A.body.rotation, { x: -0.55, duration: strike, ease: 'power3.in' }, at.attack)
        .to(A.body.scale, { x: 0.97, y: 1.07, z: 0.97, duration: strike, ease: 'power2.in' }, at.attack);
    }

    // Weapon trails on the blow itself (blades, the lance thrust, the golem's fists), never the windup.
    const trailSpecs = attackClips && !reduced ? TRAILS[duel.attacker.type] ?? [] : [];
    if (trailSpecs.length) {
      const lead = Math.max(...trailSpecs.map(t => t.lead));
      tl.call(() => {
        const segments = trailSpecs.map(t => ({ bone: A.body.getObjectByName(t.bone), from: t.from, to: t.to }))
          .filter((t): t is { bone: NonNullable<typeof t.bone>; from: number; to: number } => !!t.bone);
        fx.current?.trail(segments, trailSpecs[0].color, trailSpecs[0].strength);
      }, [], Math.max(clipStart, at.impact - lead));
      tl.call(() => fx.current?.stopTrails(), [], at.impact + 0.1);
    }

    // The bishop's bolt: from the orb (or above the staff hand of a procedural figure) to the defender's chest.
    const chest = new Vector3(tx - dirX * 0.15, 0.62, tz - dirZ * 0.15);
    if (staging.bolt) {
      const flight = reduced ? 0.08 : 0.2;
      // The orb gathers light while the staff levels, flares as the bolt leaves, then settles.
      for (const { material, base } of attackerGlow) {
        tl.to(material, { emissiveIntensity: base * 2.8, duration: Math.max(0.1, at.impact - flight - at.attack), ease: 'power2.in' }, at.attack)
          .to(material, { emissiveIntensity: base, duration: 0.45, ease: 'power2.out' }, at.impact - flight + 0.04);
      }
      tl.call(() => {
        const orb = A.body.getObjectByName('Orb');
        const fallback = new Vector3();
        const origin = () => orb ? orb.getWorldPosition(fallback) : fallback.set(A.root.position.x + dirX * 0.25, 1.0, A.root.position.z + dirZ * 0.25);
        fx.current?.bolt(origin, chest, light, flight / speed);
      }, [], at.impact - flight);
    }

    // Impact: flash, burst, dust, shake, hit-flash on the defender.
    const ix = tx - dirX * 0.32, iz = tz - dirZ * 0.32;
    tl.call(() => {
      const hit = new Vector3(ix, 0.68, iz);
      const flashColor = staging.flash === 'faction' ? light : staging.flash;
      fx.current?.flash(hit, flashColor, reduced ? 0.9 : 1.7);
      if (!reduced) {
        fx.current?.burst(staging.bolt ? chest : hit, staging.burst, [dirX, dirZ], staging.burst === 'arcane' ? light : undefined);
        if (staging.dust) fx.current?.dust(new Vector3(tx - dirX * 0.2, 0, tz - dirZ * 0.2));
      }
      camera.shake(staging.shake[0], staging.shake[1]);
      const flashK = { k: 1 };
      gsap.to(flashK, {
        k: 0, duration: 0.28, ease: 'power2.out',
        onUpdate: () => defenderMaterials.forEach(s => {
          const std = s.material as MeshStandardMaterial;
          if (std.emissive && s.emissive) std.emissive.setRGB(s.emissive.r + flashK.k * 0.9, s.emissive.g + flashK.k * 0.75, s.emissive.b + flashK.k * 0.55);
        }),
      });
    }, [], at.impact);

    // Knock-back, then Hit → Defeat clips (or a procedural topple), then fade.
    const fall = at.despawn - at.reaction;
    tl.to(D.root.position, { x: tx + dirX * staging.knockback, z: tz + dirZ * staging.knockback, duration: 0.16, ease: 'power2.out' }, at.impact);
    let fadeStart: number, fadeLength: number;
    // A fallen bishop's orb gutters and goes dark as he slumps, before his motes rise.
    for (const { material, base } of defenderGlow) {
      tl.to(material, { keyframes: [
        { emissiveIntensity: base * 0.35, duration: 0.06 }, { emissiveIntensity: base * 1.1, duration: 0.05 },
        { emissiveIntensity: base * 0.2, duration: 0.08 }, { emissiveIntensity: base * 0.6, duration: 0.04 },
        { emissiveIntensity: 0.02, duration: 0.3, ease: 'power2.in' },
      ] }, at.impact + 0.1);
    }
    if (defenderClips) {
      tl.call(() => defenderClips.play('Hit', { fade: 0.05, timeScale: speed }), [], at.impact)
        // Skip Defeat's own recoil: Hit already sold the blow.
        .call(() => defenderClips.play('Defeat', { fade: 0.2, from: 0.35, timeScale: speed }), [], at.impact + 0.2);
      fadeLength = 0.32;
      fadeStart = at.despawn - fadeLength;
    } else {
      tl.to(D.body.rotation, { x: 0.55, duration: 0.14, ease: 'power2.out' }, at.impact)
        .to(D.body.rotation, { x: 1.5, duration: fall * 0.6, ease: 'bounce.out' }, at.reaction)
        .to(D.body.scale, { x: 0.9, y: 0.9, z: 0.9, duration: fall, ease: 'power1.in' }, at.reaction);
      fadeStart = at.reaction + fall * 0.45;
      fadeLength = fall * 0.5;
    }
    const fade = { o: 1 };
    // The fallen piece dissolves into a few motes of its own colour.
    if (!reduced) tl.call(() => fx.current?.motes(new Vector3(D.root.position.x, 0.12, D.root.position.z), duel.defender.color === 'w' ? '#ffe2a8' : '#7fe9ef'), [], fadeStart);
    tl.call(() => defenderMaterials.forEach(s => { s.material.transparent = true; s.material.needsUpdate = true; }), [], fadeStart)
      .to(fade, {
        o: 0, duration: fadeLength, ease: 'power1.in',
        onUpdate: () => defenderMaterials.forEach(s => { s.material.opacity = s.opacity * fade.o; }),
      }, fadeStart);

    // Attacker: Victory clip once the defeated is gone, or a small procedural hop.
    if (attackClips?.has('Victory')) {
      tl.call(() => attackClips.play('Victory', { fade: 0.15 }), [], at.despawn + 0.05);
    } else {
      tl.to(A.body.rotation, { x: 0, duration: 0.3, ease: 'power2.out' }, at.impact + 0.12)
        .to(A.body.scale, { x: 1, y: 1, z: 1, duration: 0.3, ease: 'back.out(2)' }, at.impact + 0.12)
        .to(A.body.position, { y: 0.13, duration: 0.13, ease: 'power2.out', yoyo: true, repeat: 1 }, at.reaction + 0.12);
    }

    // Sound (CC-080): the family's plan on this same timeline, placed where each thing happens.
    const sound = audio.scope();
    const where = {
      attacker: (): Vec3 => [A.root.position.x, 0.5, A.root.position.z],
      defender: (): Vec3 => [D.root.position.x, 0.5, D.root.position.z],
      impact: (): Vec3 => [ix, 0.6, iz],
    };
    const plan = duelSounds(spec.id, duel.attacker, duel.defender, {
      windup: at.windup, attack: at.attack, impact: at.impact, lungeStart,
      boltLaunch: at.impact - (reduced ? 0.08 : 0.2),
      // A clip defender's knees hit the stone ~0.3 s into Defeat (started at impact + 0.2).
      fall: defenderClips ? at.impact + 0.5 : at.reaction + fall * 0.5,
      fadeStart, despawn: at.despawn,
    });
    for (const s of plan) {
      const params = s.params?.duration ? { ...s.params, duration: s.params.duration / speed } : s.params;
      tl.call(once(() => sound.play(s.name, { ...params, gain: s.gain, at: where[s.from]() })), [], Math.max(0, s.at));
    }
    tl.timeScale(speed);

    return () => {
      tl.kill();
      // Skipped or cancelled: cut what is still ringing (a natural end has nothing left to cut).
      if (!completed) sound.release(0.08);
      fx.current?.stopTrails();
      // The attacking bishop's orb always settles back to its own glow.
      for (const { material, base } of attackerGlow) gsap.to(material, { emissiveIntensity: base, duration: 0.2, overwrite: true });
      const s = store();
      const committed = s.history.length === historyLength + 1 && s.history.at(-1) === duel.san;
      if (!committed) {
        // Cancelled (undo/reset): put both actors back exactly where the committed position says.
        restoreMaterials(defenderMaterials);
        for (const id of [attackerId, defenderId]) {
          const handle = actorRegistry.get(id);
          if (!handle) continue;
          gsap.killTweensOf([handle.root.position, handle.root.rotation, handle.body.position, handle.body.rotation, handle.body.scale]);
          if (handle.anim) handle.anim.play(handle.anim.rest, { fade: 0.15 });
          setTravel(id, buildTravel(handle, basePosition(handle.actor.square), {
            type: handle.actor.type, kind: 'restore', reduced, endFacing: facingFor(handle.actor),
          }));
        }
      }
      if (!cameraReturned) camera.setShot({ kind: 'strategic' }, CAMERA_RETURN);
      restoreOccluders();
    };
  }, [duel.id]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}
