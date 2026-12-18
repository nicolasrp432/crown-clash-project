import { useEffect, useMemo, type RefObject } from 'react';
import { useThree } from '@react-three/fiber';
import { Color, Vector3, type Material, type Mesh, type MeshStandardMaterial } from 'three';
import { gsap } from 'gsap';
import type { ActorSnapshot } from '../chess/actors';
import { useGameStore, type Duel } from '../chess/store';
import { actorRegistry, camera, headingTowards, nearestAngle, prefersReducedMotion, type ActorHandle, type Vec3 } from '../scene/sceneBus';
import { BASE_Y, buildTravel, derez, once, topple } from '../scene/motion';
import { currentTheme } from '../scene/useTheme';
import { CAMERA_FOV } from '../scene/CameraRig';
import { basePosition, facingFor, setTravel, stopTravel } from '../scene/Actors';
import { clipMarker, impactTime } from '../scene/characters/registry';
import { buildCueSchedule, CAMERA_RETURN, choreographyFor } from './choreography';
import { GUARD } from '../scene/characters/guardEffects';
import { capturesIn, guardVariant, clashStyleFor, impactDramaFor, pickVariant, doombotVariant, scarletVariant, sueVariant, variantById, VARIANTS } from './variants';
import { useUiStore } from '../ui/uiStore';
import { CAMERA_LIFTS, planFramings, planShots, reachFor, STAGING, TRAILS, type CameraPlan, type DuelGeometry } from './families';
import type { BattleFxApi } from './vfx/BattleFx';
import { audio } from '../audio/engine';
import { QA_HOOKS } from '../debug';
import { armyIdFor, BATTLE_SPEED, currentBattles, isClassic } from '../settings';
import { armyPack, assetFor } from '../packs/registry';
import { duelSounds, WEIGHT } from '../audio/cues';
import { buzz } from '../haptics';

/** Time a defender with a Defeat clip needs between impact and fading out (recoil → kneel → slump). */
const DEFEAT_HOLD = 0.88;

type MaterialState = { material: Material; transparent: boolean; opacity: number; emissive?: Color; emissiveIntensity?: number };

function collectMaterials(handle: ActorHandle): MaterialState[] {
  const out: MaterialState[] = [];
  handle.body.traverse(obj => {
    const mesh = obj as Mesh;
    if (!mesh.isMesh || mesh.userData.fieldEffect) return;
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

/** The self-lit materials of a character: dedicated glow or the masked mandala atlas. */
function glowMaterials(states: MaterialState[], masked: boolean): { material: MeshStandardMaterial; base: number }[] {
  return states.filter(s => s.material.name === 'CC_Glow' || (masked && (s.material as MeshStandardMaterial).emissiveMap))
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
export function occludersOf(shots: { position: Vec3; target: Vec3 }[], exclude: ActorHandle[], aspect: number): ActorHandle[] {
  const set = new Set<ActorHandle>();
  for (const shot of shots) for (const h of occludersFor(shot, exclude, aspect)) set.add(h);
  return [...set];
}

/**
 * How to film the duel: which side of the attack line and how high. Fewest pieces in the way wins;
 * a raised lens costs a little (it flattens the shot) and so does filming from the far side.
 */
function pickFraming(g: Omit<DuelGeometry, 'side' | 'lift'>, plan: CameraPlan, exclude: ActorHandle[], aspect: number, lifts: readonly number[] = CAMERA_LIFTS): { side: 1 | -1; lift: number } {
  let best = { side: 1 as 1 | -1, lift: 0, score: Infinity };
  for (const lift of lifts) for (const side of [1, -1] as const) {
    const sideZ = g.dir[0] * side;
    // On the caster's right the raised palm eclipses his face. Prefer the other side if clear.
    const handPenalty = plan === 'portal' && side === 1 ? 3 : 0;
    const score = handPenalty + occludersOf(planFramings(plan, { ...g, side, lift }), exclude, aspect).length + (sideZ < -0.2 ? 0.75 : 0) + lift * 0.9;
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
  const at = (): Vec3 => [D.root.position.x, 0.5, D.root.position.z];
  if (isClassic() && !reduced) {
    // Classic pieces (F12): the attacker slides in and knocks the piece over; it rolls away and fades.
    // On the orbital deck (F13) it is teleported away in a column of light instead.
    const theme = currentTheme();
    const derezzed = theme.classicCapture === 'derez';
    const hit = derezzed ? Math.max(0.12, travel.duration() * 0.45) : travel.duration() * 0.7;
    const dx = D.root.position.x - A.root.position.x, dz = D.root.position.z - A.root.position.z;
    tl.call(once(() => {
      sound.play(theme.sounds.taken, { at: at() });
      buzz('impact');
      defenderMaterials.forEach(s => { s.material.transparent = true; s.material.needsUpdate = true; });
      if (derezzed) {
        const spot = new Vector3(D.root.position.x, 0, D.root.position.z);
        const light = theme.classic[duel.defender.color].accent.emissive ?? '#3fe0ff';
        fx?.pillar(spot, light);
        fx?.motes(spot.clone().setY(0.3), light);
      }
    }), [], hit);
    if (derezzed) tl.add(derez(D, defenderMaterials), hit + 0.05);
    else {
      tl.add(topple(D, dx, dz), hit);
      const fade = { o: 1 };
      tl.to(fade, { o: 0, duration: 0.35, ease: 'power1.in', onUpdate: () => defenderMaterials.forEach(s => { s.material.opacity = s.opacity * fade.o; }) }, hit + 0.42);
    }
    tl.call(() => store().finishBattle(duel.id), [], Math.max(hit + (derezzed ? 0.65 : 0.8), travel.duration() + 0.1));
    return cleanup;
  }
  const hit = Math.max(0.15, travel.duration() * 0.5);
  tl.call(once(() => {
    sound.play('hurt', { weight: WEIGHT[duel.defender.type], at: at() });
    buzz('impact');
    sound.play('dissolve', { color: duel.defender.color, at: at() });
    if (!reduced) fx?.motes(new Vector3(D.root.position.x, 0.12, D.root.position.z), duel.defender.color === 'w' ? '#ffe2a8' : '#7fe9ef');
    defenderMaterials.forEach(s => { s.material.transparent = true; s.material.needsUpdate = true; });
  }), [], hit);
  const fade = { o: 1 };
  tl.to(fade, { o: 0, duration: 0.3, ease: 'power1.in', onUpdate: () => defenderMaterials.forEach(s => { s.material.opacity = s.opacity * fade.o; }) }, hit);
  tl.call(() => store().finishBattle(duel.id), [], Math.max(hit + 0.32, travel.duration()));
  return cleanup;
  function cleanup() {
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
  }
}

/** Seconds the quake's fissure takes to race from the golem's fists to the defender. */
const FISSURE_TIME = 0.42;
/** Seconds the golem's boulder flies. */
const BOULDER_FLIGHT = 0.42;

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
    const battles = currentBattles();
    if (battles === 'off') return captureOnBoard(duel, A, D, attackerId, defenderId, fx.current, reduced);
    // Quick battles: the same staging, played faster (timeline, camera, clips and sound alike).
    const speed = BATTLE_SPEED[battles];
    const historyLength = store().history.length;

    // F9: which of the family's stagings this capture gets (deterministic per game, never twice running).
    const history = store().history;
    const startFen = store().startFen;
    const family = choreographyFor(duel.attacker.type);
    // QA can force a variant of the right family (window.__ccForceVariant = 'beam').
    const forced = QA_HOOKS ? (window as unknown as { __ccForceVariant?: string }).__ccForceVariant : undefined;
    const sueHand = duel.attacker.type === 'q' && A.anim?.has('Promote') && A.body.getObjectByName('Sue_Rig')
      ? A.body.getObjectByName('Hand_R') : undefined;
    const hex = duel.attacker.type === 'q' ? A.body.getObjectByName('Hex_R') : undefined;
    const queenHand = hex ?? sueHand;
    const bot = duel.attacker.type === 'p' ? A.body.getObjectByName('Doombot_Rig') : undefined;
    const guardFor = (actor: ActorHandle) => {
      const type = actor.actor.type;
      if (type !== 'n' && type !== 'b' && type !== 'r') return;
      const name = type === 'n' ? 'Lancer' : type === 'b' ? 'Oracle' : 'Bastion';
      if (actor.body.getObjectByName(name + '_Rig')) return { type, name, color: GUARD[name].color } as const;
    };
    const guard = guardFor(A);
    const enemyGuard = guardFor(D);
    const enemyBot = D.body.getObjectByName('Doombot_Rig');
    const enemyHex = D.body.getObjectByName('Hex_R');
    const enemySue = D.body.getObjectByName('Sue_Rig');
    const earlier = capturesIn(history, startFen);
    const variant = guard ? guardVariant(guard.type, history.length, earlier, reduced)
      : bot ? doombotVariant(history.length, earlier, reduced, duel.capturedSquare !== duel.to)
      : hex ? scarletVariant(history.length, earlier, reduced)
      : sueHand ? sueVariant(history.length, earlier, reduced)
      : forced && VARIANTS.some(v => v.id === forced && v.family === family.id) ? variantById(forced) : pickVariant({
      ply: history.length, san: duel.san, from: duel.from, to: duel.to,
      attacker: duel.attacker.type, defender: duel.defender.type, enPassant: duel.capturedSquare !== duel.to,
    }, earlier);
    // The rig animates Mjölnir through a shorter arc than the generic boulder.
    const hammer = variant.spell === 'boulder' && A.anim?.has('Throw') && !!A.body.getObjectByName('Hammer');
    const mandala = A.body.getObjectByName('Mandala');
    const defendingSeal = D.body.getObjectByName('Mandala');
    const portal = mandala && variant.spell === 'runes' && A.anim?.has('Cast');
    useUiStore.getState().setDuelTitle(portal ? 'Portal místico' : hammer ? 'Mjölnir' : variant.name);
    // Phase B + CC-210: real back-and-forth combat exchanges (clash, 3-beat counter, flank dodge, vault-over).
    const clashStyle = reduced ? undefined : clashStyleFor(variant, duel.defender.type);
    const exchange = clashStyle ? (variant.exchange ?? 'clash') : undefined;
    const clashLead = !clashStyle ? 0 : exchange === 'counter' ? 0.96 : exchange === 'flank' || exchange === 'vault' ? 0.62 : 0.52;
    const charge = (variant.charge ?? 0) + clashLead;
    const spec = {
      ...family,
      standoff: hammer ? 1.14 : variant.standoff ?? family.standoff,
      cues: { ...family.cues, impact: family.cues.impact + charge, reaction: family.cues.reaction + charge, despawn: family.cues.despawn + charge },
    };
    const base = STAGING[family.id];
    const stageCamera: CameraPlan = portal && !reduced ? 'portal' : variant.camera ?? base.camera;
    const staging = { ...base, camera: stageCamera, runUp: variant.runUp ?? base.runUp };
    const attackerColor = duel.attacker.color;
    const defenderColor = duel.defender.color;
    const attackerPack = armyPack(armyIdFor(attackerColor));
    const defenderPack = armyPack(armyIdFor(defenderColor));
    // The return marker is not a rock pickup.
    const spell = hammer ? undefined : variant.spell ?? (base.bolt ? 'bolt' : undefined);
    const defeat = variant.defeat;
    if (QA_HOOKS) (window as unknown as { __ccVariant?: unknown }).__ccVariant = { id: variant.id, spell, clash: clashStyle, defeat, family: family.id };

    const defenderMaterials = collectMaterials(D);
    const attackerGlow = glowMaterials(collectMaterials(A), !!(guard || mandala || hex || bot));
    const defenderGlow = glowMaterials(defenderMaterials, !!(enemyGuard || defendingSeal || enemyHex || enemyBot));

    const tx = D.root.position.x, tz = D.root.position.z;
    const ax = A.root.position.x, az = A.root.position.z;
    // En passant: the pawn slips onto the square behind its victim and strikes from there.
    const [qx, , qz] = basePosition(duel.to);
    const fromX = variant.ambush ? qx : ax, fromZ = variant.ambush ? qz : az;
    const dist = Math.hypot(tx - fromX, tz - fromZ) || 1;
    const dirX = (tx - fromX) / dist, dirZ = (tz - fromZ) / dist;
    // Where the attacker stops: the fighting distance, plus the knight's charge run-up. A ranged
    // attacker already closer than its range just turns where it stands.
    const hold = variant.ambush ? spec.standoff : Math.min(spec.standoff + staging.runUp, Math.hypot(tx - ax, tz - az));
    const sx = tx - dirX * hold, sz = tz - dirZ * hold;

    const tl = gsap.timeline();
    let approach: number;
    if (Math.hypot(sx - ax, sz - az) > 0.05) {
      const travel = buildTravel(A, [sx, BASE_Y, sz], { type: duel.attacker.type, kind: 'approach', reduced, speed });
      setTravel(attackerId, travel);
      tl.add(travel, 0);
      approach = travel.duration();
      // The ambusher ends its slip facing the victim's back.
      if (variant.ambush) tl.to(A.root.rotation, { y: nearestAngle(A.root.rotation.y, headingTowards(dirX, dirZ)), duration: 0.16, ease: 'power2.out' }, approach);
      if (variant.ambush) approach += 0.16;
    } else {
      approach = 0.18;
      tl.to(A.root.rotation, { y: nearestAngle(A.root.rotation.y, headingTowards(dirX, dirZ)), duration: approach, ease: 'power2.out' }, 0);
    }

    // Blender characters drive their own bodies with clips; procedural figures use body tweens.
    const attackClips = A.anim?.has('Attack') ? A.anim : undefined;
    const defenderClips = D.anim?.has('Defeat') ? D.anim : undefined;

    const afterImpact = enemyBot && defeat === 'fall' ? 1.1 : defeat === 'launch' ? 0.8 : defeat === 'disintegrate' ? 0.78 : defenderClips ? DEFEAT_HOLD : 0;
    const schedule = buildCueSchedule(spec, approach, 1, afterImpact);
    const at = Object.fromEntries(schedule.map(c => [c.cue, c.at])) as Record<(typeof schedule)[number]['cue'], number>;
    // The moment the attacker's blow lands: on the defender, on the stone for the quake, or the
    // boulder leaving the golem's fist.
    const strikeAt = spell === 'quake' ? at.impact - FISSURE_TIME : spell === 'boulder' ? at.impact - BOULDER_FLIGHT : at.impact;
    const clashAt = clashStyle ? at.attack + 0.24 : undefined;
    const counterAt = clashStyle && exchange === 'counter' && clashAt !== undefined ? clashAt + 0.44 : undefined;
    const exchangeEnd = counterAt ?? clashAt;
    // The variant's own attack clip (shield bash, cleave, throw, cast) if this model has it.
    const clipName = variant.clip && A.anim?.has(variant.clip) ? variant.clip : 'Attack';
    const lungeStart = staging.lungeLead === null
      ? (exchangeEnd !== undefined ? Math.max(exchangeEnd + 0.14, at.attack) : at.attack)
      : Math.max(exchangeEnd !== undefined ? exchangeEnd + 0.1 : at.attack, strikeAt - staging.lungeLead);

    // Camera: the family's plan, filmed from the side of the attack line with fewer pieces in the way.
    const geometry = { stand: [sx, sz] as [number, number], defender: [tx, tz] as [number, number], dir: [dirX, dirZ] as [number, number], reach };
    // A steep view hides the veil against the white squares. Let the occluder pass clear the foreground.
    const framing = pickFraming(geometry, staging.camera, [A, D], aspect, queenHand || bot || guard?.type === 'b' ? [0] : CAMERA_LIFTS);
    const shots = planShots(staging.camera, { ...geometry, ...framing }, { approach, attack: at.attack, impact: at.impact, lungeStart });
    // Cinema multi-angle camera orbit swing during Beat-2 counter/flank/vault exchanges (CC-223).
    if (exchange && clashAt !== undefined && !reduced) {
      const mx = (sx + tx) / 2, mz = (sz + tz) / 2;
      const nx = -dirZ * framing.side, nz = dirX * framing.side;
      const swingAt = counterAt !== undefined ? Math.max(clashAt + 0.08, counterAt - 0.18) : clashAt + 0.04;
      const d = 2.65 * reach;
      const swingX = mx + (nx * 0.84 + dirX * 0.54) * d;
      const swingZ = mz + (nz * 0.84 + dirZ * 0.54) * d;
      shots.push({
        at: swingAt,
        duration: 0.42,
        shot: {
          kind: 'battle',
          position: [swingX, 1.18 + framing.lift, swingZ],
          target: [mx + dirX * 0.1, 0.54, mz + dirZ * 0.1],
        },
      });
    }
    if (variant.through) {
      // The attacker carries on past the defender: the lens swings to follow it to where it pulls up.
      const ex = tx + dirX * variant.through, ez = tz + dirZ * variant.through;
      const nx = -dirZ * framing.side, nz = dirX * framing.side;
      const mx = (tx + ex) / 2, mz = (tz + ez) / 2, d = 3.1 * reach;
      shots.push({ at: at.impact + 0.02, duration: 0.6, shot: { kind: 'battle', position: [mx + nx * d - dirX * 0.6, 1.35 + framing.lift, mz + nz * d - dirZ * 0.6], target: [mx + dirX * 0.2, 0.55, mz + dirZ * 0.2] } });
    }
    let cameraReturned = false;
    for (const { at: when, duration, shot } of shots) {
      if (when <= 0) camera.setShot(shot, duration / speed);
      else tl.call(() => { if (!cameraReturned) camera.setShot(shot, duration / speed); }, [], when);
    }
    const occluders = occludersOf(shots.map(s => s.shot as { position: Vec3; target: Vec3 }), [A, D], aspect);
    if (QA_HOOKS) (window as unknown as { __ccFraming?: unknown }).__ccFraming = { plan: staging.camera, ...framing, hidden: occluders.map(h => h.actor.square), shots: shots.map(s => s.shot.kind === 'battle' ? s.shot.position.map(v => +v.toFixed(2)) : null) };
    fadeActors(occluders, OCCLUDER_OPACITY, 0.2);
    let occludersRestored = false;
    const restoreOccluders = () => { if (!occludersRestored) { occludersRestored = true; fadeActors(occluders, 1, 0.45); } };

    // Phase B (CC-173): adjacent spectators glance toward the fight and flinch slightly on impact.
    const spectators = reduced ? [] : actorRegistry.all().filter(h =>
      h !== A && h !== D && !occluders.includes(h)
      && Math.hypot(h.root.position.x - tx, h.root.position.z - tz) < 1.85,
    );
    const spectatorState = spectators.map(h => ({ h, baseRot: facingFor(h.actor) }));
    for (const { h, baseRot } of spectatorState) {
      const look = headingTowards(tx - h.root.position.x, tz - h.root.position.z);
      const delta = Math.max(-0.34, Math.min(0.34, nearestAngle(baseRot, look) - baseRot));
      tl.to(h.root.rotation, { y: baseRot + delta, duration: 0.35, ease: 'power2.out' }, Math.max(0, approach - 0.15));
      tl.to(h.body.rotation, { x: 0.11, duration: 0.08, ease: 'power2.out' }, at.impact)
        .to(h.body.rotation, { x: 0, duration: 0.26, ease: 'power2.inOut' }, at.impact + 0.09);
      tl.to(h.root.rotation, { y: baseRot, duration: 0.38, ease: 'power2.inOut' }, at.despawn);
    }
    const restoreSpectators = (snap = false) => {
      for (const { h, baseRot } of spectatorState) {
        gsap.killTweensOf([h.root.rotation, h.body.rotation]);
        if (snap) { h.root.rotation.y = baseRot; h.body.rotation.x = 0; }
        else {
          gsap.to(h.root.rotation, { y: baseRot, duration: 0.3, ease: 'power2.out' });
          gsap.to(h.body.rotation, { x: 0, duration: 0.2, ease: 'power2.out' });
        }
      }
    };

    let completed = false;
    for (const { cue, at: time } of schedule) {
      tl.call(() => {
        if (cue === 'complete') completed = true;
        if (cue === 'despawn') { cameraReturned = true; camera.setShot({ kind: 'strategic' }, CAMERA_RETURN / speed); restoreOccluders(); }
        store().battleCue(duel.id, cue);
      }, [], time);
    }

    // Defender notices and braces — unless struck from behind, when it only spins round as it is hit.
    const notice = Math.max(0, approach - 0.35);
    if (variant.ambush) {
      tl.to(D.root.rotation, { y: nearestAngle(D.root.rotation.y, headingTowards(-dirX, -dirZ)), duration: 0.22, ease: 'power3.out' }, at.impact);
    } else {
      tl.to(D.root.rotation, { y: nearestAngle(D.root.rotation.y, headingTowards(-dirX, -dirZ)), duration: 0.3, ease: 'power2.inOut' }, notice);
      if (!defenderClips) tl.to(D.body.rotation, { x: 0.12, duration: 0.25, ease: 'power2.out' }, notice + 0.1);
    }

    // Windup → attack → impact. The lunge moves the whole miniature (the knight's whole charge, the
    // leap onto the victim); the swing is the clip's job.
    const windup = at.attack - at.windup;
    const strike = strikeAt - at.attack;
    let lunge = staging.runUp + (attackClips ? staging.lunge : Math.max(staging.lunge, 0.3));
    if (variant.hop) lunge = Math.max(lunge, hold - 0.72);
    if (spell && spell !== 'bolt') lunge = attackClips ? Math.min(lunge, 0.05) : lunge;
    const lungeTime = Math.max(0.12, strikeAt - lungeStart);
    if (lunge > 0) {
      tl.to(A.root.position, { x: sx + dirX * lunge, z: sz + dirZ * lunge, duration: lungeTime, ease: variant.hop ? 'power1.inOut' : staging.lungeEase }, lungeStart);
    }
    if (variant.hop) {
      // A leap: up and over, landing on the blow.
      tl.to(A.root.position, { y: BASE_Y + variant.hop, duration: lungeTime * 0.5, ease: 'power2.out' }, lungeStart)
        .to(A.root.position, { y: BASE_Y, duration: lungeTime * 0.5, ease: 'power2.in' }, lungeStart + lungeTime * 0.5);
    }
    if (variant.spin) {
      // The queen's blade dance: whole turns about herself as she closes in, ending on her heading.
      tl.to(A.root.rotation, { y: `+=${Math.PI * 2 * variant.spin}`, duration: lungeTime, ease: 'power1.inOut' }, lungeStart);
    }
    if (variant.through) {
      // Rides (or dances) on through the defender's square, then wheels round to face the fallen.
      tl.to(A.root.position, { x: tx + dirX * variant.through, z: tz + dirZ * variant.through, duration: 0.42, ease: 'power2.out' }, at.impact)
        .to(A.root.rotation, { y: nearestAngle(A.root.rotation.y, headingTowards(-dirX, -dirZ)), duration: 0.4, ease: 'power2.inOut' }, at.impact + 0.45);
    }
    const light = guard ? guard.color : bot ? '#21ff65' : hex ? '#ff1747' : sueHand ? '#61e5ff' : mandala ? '#ffad32' : attackerPack.factions[attackerColor].arcaneLight;
    const defenderLight = enemyGuard ? enemyGuard.color : enemyBot ? '#21ff65' : enemyHex ? '#ff1747' : enemySue ? '#61e5ff' : defendingSeal ? '#ffad32' : defenderPack.factions[defenderColor].arcaneLight;
    const trailColor = guard?.color ?? attackerPack.factions[attackerColor].trailColor;

    // Phase B + CC-210: Back-and-forth exchange choreography so both pieces truly fight!
    // Raise the shield just before impact, without inserting a second exchange.
    if (!clashStyle && !reduced && (guard || enemyGuard || enemyBot || enemyHex || (hex && enemySue)) && D.anim?.has('Block')) {
      const lead = clipMarker(duel.defender.type, 'Block', 'impact', defenderPack.id, defenderColor) ?? 0.38;
      tl.call(() => D.anim?.play('Block', { fade: 0.08, timeScale: speed }), [], Math.max(0, at.impact - lead - 0.18));
    }
    if (clashStyle && clashAt !== undefined) {
      const blockImpactD = clipMarker(duel.defender.type, 'Block', 'impact', defenderPack.id, defenderColor) ?? 0.29;
      const blockImpactA = clipMarker(duel.attacker.type, 'Block', 'impact', attackerPack.id, attackerColor) ?? 0.29;
      const counterClip = enemyBot && D.anim?.has('Bash') ? 'Bash' : 'Attack';
      const defAttackImpact = clipMarker(duel.defender.type, counterClip, 'impact', defenderPack.id, defenderColor) ?? 0.37;
      const clashSpot = new Vector3((sx + tx) * 0.5, 0.66, (sz + tz) * 0.5);

      if (exchange === 'flank' || exchange === 'vault') {
        // Defender takes the initiative and swings aggressively; attacker evades sideways or vaults right over!
        if (D.anim?.has(counterClip)) {
          tl.call(() => D.anim?.play(counterClip, { fade: 0.07, timeScale: speed * 1.2 }), [], Math.max(0, clashAt - defAttackImpact / 1.2));
        } else {
          tl.to(D.body.rotation, { x: -0.34, duration: 0.16, ease: 'power2.in' }, Math.max(0, clashAt - 0.16))
            .to(D.body.rotation, { x: 0, duration: 0.2, ease: 'power2.out' }, clashAt + 0.04);
        }
        tl.to(D.root.position, { x: tx - dirX * 0.2, z: tz - dirZ * 0.2, duration: 0.15, ease: 'power2.in' }, Math.max(0, clashAt - 0.15))
          .to(D.root.position, { x: tx, z: tz, duration: 0.22, ease: 'power2.out' }, clashAt + 0.06);

        if (exchange === 'flank') {
          // Sidestep arc around the defender's swing, then whip back in for the lethal flank strike!
          const sideSign = framing.side;
          const nx = -dirZ * sideSign, nz = dirX * sideSign;
          const flankX = sx + nx * 0.54 + dirX * 0.18, flankZ = sz + nz * 0.54 + dirZ * 0.18;
          tl.to(A.root.position, { x: flankX, z: flankZ, duration: 0.22, ease: 'power2.out' }, Math.max(0, clashAt - 0.06))
            .to(A.root.rotation, { y: nearestAngle(A.root.rotation.y, headingTowards(tx - flankX, tz - flankZ)), duration: 0.18, ease: 'power2.out' }, clashAt)
            .to(A.root.rotation, { y: nearestAngle(A.root.rotation.y, headingTowards(dirX, dirZ)), duration: 0.14, ease: 'power2.out' }, lungeStart);
          tl.call(once(() => {
            fx.current?.dust(new Vector3(sx, 0, sz));
            fx.current?.motes(new Vector3(flankX, 0.25, flankZ), light);
          }), [], clashAt);
        } else {
          // Vault: crouch and launch high over the defender's slash; lunge carries the landing strike down!
          tl.to(A.root.position, { y: BASE_Y + 0.56, duration: 0.18, ease: 'power2.out' }, Math.max(0, clashAt - 0.06))
            .to(A.root.position, { y: BASE_Y + 0.22, duration: 0.14, ease: 'sine.inOut' }, clashAt + 0.12);
          tl.call(once(() => fx.current?.dust(new Vector3(sx, 0, sz))), [], Math.max(0, clashAt - 0.05));
        }
      } else {
        // Beat 1: Attacker probes -> Defender raises Block / Ward / Beam-Lock!
        if (D.anim?.has('Block')) {
          tl.call(() => D.anim?.play('Block', { fade: 0.08, timeScale: speed }), [], Math.max(0, clashAt - blockImpactD));
        } else {
          tl.to(D.body.rotation, { x: -0.18, duration: 0.14, ease: 'power2.out' }, Math.max(0, clashAt - 0.16))
            .to(D.body.rotation, { x: 0.16, duration: 0.12, ease: 'power2.out' }, clashAt)
            .to(D.body.rotation, { x: 0, duration: 0.18, ease: 'power2.inOut' }, clashAt + 0.14);
        }
        if (!spell) {
          if (attackClips) {
            const probeImpact = impactTime(duel.attacker.type, attackerPack.id, attackerColor) ?? 0.37;
            const probeStart = Math.max(at.windup, clashAt - probeImpact / 1.28);
            tl.call(() => attackClips.play('Attack', { fade: 0.07, timeScale: speed * 1.28 }), [], probeStart);
          }
          tl.to(A.root.position, { x: sx + dirX * 0.18, z: sz + dirZ * 0.18, duration: 0.14, ease: 'power2.in' }, Math.max(at.windup, clashAt - 0.14))
            .to(A.root.position, { x: sx, z: sz, duration: 0.18, ease: 'power2.out' }, clashAt + 0.02);
        }
        tl.to(D.root.position, { x: tx + dirX * 0.08, z: tz + dirZ * 0.08, duration: 0.1, ease: 'power2.out' }, clashAt)
          .to(D.root.position, { x: tx, z: tz, duration: 0.16, ease: 'power2.inOut' }, clashAt + 0.12);

        if (clashStyle === 'beam-lock') {
          const defOrb = () => {
            const orb = defendingSeal ?? D.body.getObjectByName('Orb');
            const fb = new Vector3();
            return () => orb ? orb.getWorldPosition(fb) : fb.set(tx - dirX * 0.25, 0.96, tz - dirZ * 0.25);
          };
          tl.call(once(() => {
            fx.current?.ray(defOrb(), () => clashSpot.clone(), defenderLight, 0.28 / speed);
            fx.current?.ward(new Vector3(tx, 0.58, tz), defenderLight, 0.36 / speed);
          }), [], Math.max(0, clashAt - 0.12));
        } else if (clashStyle === 'ward') {
          tl.call(once(() => fx.current?.ward(new Vector3(tx, 0.56, tz), defenderLight, 0.46 / speed)), [], Math.max(0, clashAt - 0.1));
        }
        tl.call(once(() => {
          fx.current?.flash(clashSpot, '#ffe6ad', 1.15);
          fx.current?.clashBurst(clashSpot, light, defenderLight);
          if (clashStyle === 'brace') fx.current?.dust(new Vector3(tx, 0, tz));
          camera.shake(0.24, 0.14);
          buzz('impact');
        }), [], clashAt);

        // Beat 2 (CC-210): Defender COUNTER-ATTACKS and Attacker parries with their own Block!
        if (counterAt !== undefined) {
          if (D.anim?.has(counterClip)) {
            tl.call(() => D.anim?.play(counterClip, { fade: 0.07, timeScale: speed * 1.25 }), [], Math.max(clashAt + 0.06, counterAt - defAttackImpact / 1.25));
          } else {
            tl.to(D.body.rotation, { x: -0.35, duration: 0.14, ease: 'power2.in' }, Math.max(clashAt + 0.06, counterAt - 0.14))
              .to(D.body.rotation, { x: 0, duration: 0.18, ease: 'power2.out' }, counterAt + 0.02);
          }
          if (A.anim?.has('Block')) {
            tl.call(() => A.anim?.play('Block', { fade: 0.07, timeScale: speed * 1.1 }), [], Math.max(clashAt + 0.06, counterAt - blockImpactA / 1.1));
          }
          tl.to(D.root.position, { x: tx - dirX * 0.22, z: tz - dirZ * 0.22, duration: 0.15, ease: 'power2.in' }, Math.max(clashAt + 0.08, counterAt - 0.15))
            .to(D.root.position, { x: tx, z: tz, duration: 0.18, ease: 'power2.out' }, counterAt + 0.03);
          tl.to(A.root.position, { x: sx - dirX * 0.11, z: sz - dirZ * 0.11, duration: 0.1, ease: 'power2.out' }, counterAt)
            .to(A.root.position, { x: sx, z: sz, duration: 0.14, ease: 'power2.inOut' }, counterAt + 0.1);
          tl.call(once(() => {
            fx.current?.flash(clashSpot, defenderLight, 1.2);
            fx.current?.clashBurst(clashSpot, defenderLight, light);
            camera.shake(0.28, 0.15);
            buzz('impact');
          }), [], counterAt);
        }
      }
    }

    let releaseAt: number | undefined;
    let clipStart = exchangeEnd !== undefined ? exchangeEnd + 0.12 : at.attack;
    if (attackClips) {
      // Start the clip so its authored contact (or release) frame lands exactly on the blow.
      const contact = (clipName === 'Attack'
        ? impactTime(duel.attacker.type, attackerPack.id, attackerColor)
        : clipMarker(duel.attacker.type, clipName, spell === 'boulder' ? 'release' : 'impact', attackerPack.id, attackerColor))
        ?? attackClips.duration(clipName) * 0.4;
      const earliest = exchangeEnd !== undefined ? exchangeEnd + 0.08 : at.windup;
      const available = Math.max(0.01, strikeAt - earliest);
      const retime = guard || bot || queenHand || mandala || (duel.attacker.type === 'k' && assetFor(attackerPack.id, 'k', attackerColor)?.authored);
      const rate = retime ? Math.min(1.5, Math.max(spell === 'beam' ? 0.6 : 1, contact / available)) : 1;
      clipStart = Math.max(earliest, strikeAt - contact / rate);
      if (guard || bot || mandala || queenHand) {
        const release = clipMarker(duel.attacker.type, clipName, 'release', attackerPack.id, attackerColor);
        if (release !== undefined) releaseAt = clipStart + release / rate;
      }
      tl.call(() => attackClips.play(clipName, { fade: 0.1, timeScale: speed * rate }), [], clipStart);
    } else {
      tl.to(A.body.rotation, { x: 0.32, duration: windup, ease: 'power2.out' }, at.windup)
        .to(A.body.scale, { x: 1.05, y: 0.92, z: 1.05, duration: windup, ease: 'power2.out' }, at.windup)
        .to(A.body.rotation, { x: -0.55, duration: strike, ease: 'power3.in' }, at.attack)
        .to(A.body.scale, { x: 0.97, y: 1.07, z: 0.97, duration: strike, ease: 'power2.in' }, at.attack);
    }

    // Weapon trails on the blow itself (blades, the lance thrust, the golem's fists), never the windup.
    // (Not for the shield bash, the throw or the cast: no blade sweeps there.)
    const bladeless = !!bot || !!queenHand || clipName === 'Bash' || clipName === 'Throw' || clipName === 'Cast';
    const paths = guard?.type === 'n'
      ? [{ bone: 'LanceTip', from: -.14, to: .025, lead: .21, strength: .63 }]
      : TRAILS[duel.attacker.type] ?? [];
    const trailSpecs = attackClips && !reduced && !bladeless ? paths : [];
    if (trailSpecs.length) {
      const lead = Math.max(...trailSpecs.map(t => t.lead));
      // The blade dance trails through the whole whirl.
      const from = variant.spin ? lungeStart : Math.max(clipStart, strikeAt - lead);
      tl.call(() => {
        const segments = trailSpecs.map(t => ({ bone: A.body.getObjectByName(t.bone), from: t.from, to: t.to }))
          .filter((t): t is { bone: NonNullable<typeof t.bone>; from: number; to: number } => !!t.bone);
        fx.current?.trail(segments, trailColor, attackerPack.shaderProfile === 'orbital-tech' ? Math.max(0.55, trailSpecs[0].strength) : trailSpecs[0].strength);
      }, [], from);
      tl.call(() => fx.current?.stopTrails(), [], strikeAt + 0.1);
    }

    // Spells. Where the defender's chest is right now (it may be lifted or thrown).
    const chestNow = (out = new Vector3()) => out.set(D.root.position.x - dirX * 0.15, D.root.position.y + 0.62 - BASE_Y, D.root.position.z - dirZ * 0.15);
    const chest = chestNow();
    const orbOrigin = () => {
      const orb = (hex && spell === 'bolt' ? A.body.getObjectByName('Bolt') : undefined) ?? queenHand ?? mandala ?? A.body.getObjectByName('Orb');
      const fallback = new Vector3();
      return () => orb ? orb.getWorldPosition(fallback) : fallback.set(A.root.position.x + dirX * 0.25, 1.0, A.root.position.z + dirZ * 0.25);
    };
    const chargeOrb = (until: number) => {
      // The orb gathers light while the staff levels, flares as the spell leaves, then settles.
      for (const { material, base: b } of attackerGlow) {
        tl.to(material, { emissiveIntensity: b * (guard || mandala || hex || bot ? 1.55 : 2.8), duration: Math.max(0.1, until - at.attack), ease: 'power2.in' }, at.attack)
          .to(material, { emissiveIntensity: b, duration: 0.45, ease: 'power2.out' }, until + 0.04);
      }
    };
    if (guard && guard.type !== 'b' && !reduced) chargeOrb(strikeAt);
    // The amber pulse bridges the last centimetres between the gauntlet and the shield.
    if (guard?.type === 'r' && !spell && !reduced) {
      const core = A.body.getObjectByName('Core_R');
      const origin = new Vector3();
      if (core) tl.call(() => fx.current?.ray(() => core.getWorldPosition(origin), () => chest, light, .2 / speed), [], strikeAt - .12);
    }
    if (hammer && !reduced) {
      const hammerHead = A.body.getObjectByName('Storm') ?? A.body.getObjectByName('Hammer')!;
      tl.call(() => fx.current?.bolt(() => hammerHead.getWorldPosition(new Vector3()), chestNow(), light, 0.14 / speed), [], at.impact - 0.14);
    }
    const boltFlight = reduced ? 0.08 : releaseAt === undefined ? 0.2 : Math.max(0.05, at.impact - releaseAt);
    const beamStart = releaseAt ?? at.attack + 0.1;
    if (spell === 'bolt') {
      chargeOrb(at.impact - boltFlight);
      // Doombot's skinned rounds follow the clip clock, including slow motion and hit stop.
      if (bot) bot.userData.plasmaTarget = chest;
      else tl.call(() => fx.current?.bolt(orbOrigin(), chest, light, boltFlight / speed), [], at.impact - boltFlight);
    } else if (spell === 'beam') {
      // A held beam from the orb lifts the victim off its base; the blow unmakes it in the air.
      chargeOrb(at.impact);
      tl.call(() => { const target = new Vector3(); fx.current?.ray(orbOrigin(), () => chestNow(target), light, (at.impact - beamStart + 0.12) / speed); }, [], beamStart);
      tl.to(D.root.position, { y: BASE_Y + 0.3, duration: at.impact - beamStart, ease: 'sine.inOut' }, beamStart);
      if (defenderClips) tl.call(() => defenderClips.play('Hit', { fade: 0.08, timeScale: speed * 0.6 }), [], beamStart + 0.05);
    } else if (spell === 'runes') {
      // A rune circle drawn under the victim, then a pillar of light from it.
      chargeOrb(at.impact - 0.05);
      const openAt = releaseAt ?? at.attack;
      if ((portal || hex || guard?.type === 'b') && !reduced) {
        tl.call(() => fx.current?.ray(orbOrigin(), () => chest, light, (at.impact - openAt + 0.1) / speed), [], openAt);
      }
      tl.call(() => fx.current?.runes(new Vector3(tx, 0, tz), light, (at.impact - openAt + 0.25) / speed), [], openAt);
      tl.call(() => fx.current?.pillar(new Vector3(tx, 0, tz), light), [], at.impact);
    } else if (spell === 'boulder') {
      // A boulder torn from the ground rides the golem's fist from the grab, then flies at the defender.
      const grab = attackClips && clipName === 'Throw' ? clipStart + (clipMarker(duel.attacker.type, 'Throw', 'grab', attackerPack.id, attackerColor) ?? 0.3) : strikeAt - 0.5;
      tl.call(() => {
        const fist = A.body.getObjectByName('Hand_R');
        const p = new Vector3();
        const hold = () => fist ? fist.getWorldPosition(p) : p.set(A.root.position.x + dirX * 0.3, 1.1, A.root.position.z + dirZ * 0.3);
        if (!reduced) fx.current?.burst(new Vector3(A.root.position.x + dirX * 0.4, 0.2, A.root.position.z + dirZ * 0.4), 'dust', [dirX, dirZ]);
        fx.current?.boulder(hold, (strikeAt - grab) / speed, chestNow(), BOULDER_FLIGHT / speed);
      }, [], grab);
    } else if (spell === 'quake') {
      // The fists hit the stone; a fissure races to the defender and throws it up.
      tl.call(() => {
        const fists = new Vector3(A.root.position.x + dirX * 0.45, 0, A.root.position.z + dirZ * 0.45);
        if (guard?.type === 'r') {
          const left = A.body.getObjectByName('Core_L'), right = A.body.getObjectByName('Core_R');
          if (left && right) {
            left.getWorldPosition(fists).lerp(right.getWorldPosition(new Vector3()), .5);
            fists.y = 0;
          }
        }
        fx.current?.dust(fists);
        if (!reduced) fx.current?.burst(new Vector3(fists.x, 0.2, fists.z), 'dust', [dirX, dirZ]);
        fx.current?.fissure(fists, new Vector3(tx, 0, tz), guard?.color ?? '#ff9a4a', FISSURE_TIME / speed);
        camera.shake(0.5, 0.35);
      }, [], strikeAt);
    }

    // Impact: flash, burst, dust, shake, hit-flash on the defender.
    const ix = tx - dirX * 0.32, iz = tz - dirZ * 0.32;
    const ranged = !!spell;
    tl.call(() => {
      const hit = ranged ? chestNow() : new Vector3(ix, 0.68, iz);
      const flashColor = spell === 'boulder' ? '#ffc98a' : guard || bot || queenHand || staging.flash === 'faction' || spell === 'runes' || spell === 'beam' ? light : staging.flash;
      fx.current?.flash(hit, flashColor, reduced ? 0.9 : spell === 'runes' ? 2.2 : 1.7);
      if (!reduced) {
        const kind = spell === 'quake' || spell === 'boulder' ? 'dust' : spell ? 'arcane' : staging.burst;
        fx.current?.burst(hit, kind, [dirX, dirZ], kind === 'arcane' ? light : undefined);
        // Cinema crescent slash arc on melee blade/lance hits (CC-223).
        if (!ranged && !bladeless) {
          const tilt = variant.clip === 'Cleave' || exchange === 'vault' ? 0.65 : variant.spin ? 0.12 : 0.34;
          fx.current?.slashArc(hit, headingTowards(dirX, dirZ), trailColor, tilt);
        }
        // Cinema energy shockwave ring on heavy blows, vaults, spins, queens, rooks, knights, or check/mate.
        if (staging.dust || variant.hop || variant.spin || exchange === 'vault' || family.id === 'heavy-smash' || family.id === 'queen-finisher' || spell === 'quake' || spell === 'boulder' || duel.san.includes('+') || duel.san.includes('#')) {
          fx.current?.shockwave(new Vector3(tx - dirX * 0.12, 0, tz - dirZ * 0.12), light, family.id === 'heavy-smash' || duel.san.includes('#') ? 2.35 : 1.75);
        }
        if (staging.dust || variant.hop || spell === 'quake' || spell === 'boulder') fx.current?.dust(new Vector3(tx - dirX * 0.2, 0, tz - dirZ * 0.2));
      }
      camera.shake(staging.shake[0], staging.shake[1]);
      buzz(family.id === 'heavy-smash' ? 'heavy' : 'impact');
      if (defeat === 'disintegrate') return;   // the unmaking has its own glow
      const flashK = { k: 1 };
      gsap.to(flashK, {
        k: 0, duration: 0.28, ease: 'power2.out',
        onUpdate: () => defenderMaterials.forEach(s => {
          const std = s.material as MeshStandardMaterial;
          if (std.emissive && s.emissive) std.emissive.setRGB(s.emissive.r + flashK.k * 0.9, s.emissive.g + flashK.k * 0.75, s.emissive.b + flashK.k * 0.55);
        }),
      });
    }, [], at.impact);

    // A fallen bishop's orb gutters and goes dark as he slumps, before his motes rise.
    for (const { material, base: b } of defenderGlow) {
      // The ambient pulse must not relight the orb after the last keyframe.
      tl.call(() => { material.userData.duelGlow = duel.id; }, [], at.impact);
      tl.to(material, { keyframes: [
        { emissiveIntensity: b * 0.35, duration: 0.06 }, { emissiveIntensity: b * 1.1, duration: 0.05 },
        { emissiveIntensity: b * 0.2, duration: 0.08 }, { emissiveIntensity: b * 0.6, duration: 0.04 },
        { emissiveIntensity: 0.02, duration: 0.3, ease: 'power2.in' },
      ] }, at.impact + 0.1);
    }

    if ((enemyGuard || enemyBot || enemyHex) && defenderClips && (defeat === 'launch' || defeat === 'disintegrate')) {
      tl.call(() => defenderClips.play('Defeat', { fade: 0.08, timeScale: speed * 1.35 }), [], at.impact + 0.14);
    }
    // The defender leaves: falls (knock-back, Hit → Defeat or a topple), is thrown, or is unmade.
    const fall = at.despawn - at.reaction;
    let fadeStart: number, fadeLength: number, landing: number;
    const moteColor = defeat === 'disintegrate' ? light : defenderLight;
    if (defeat === 'launch') {
      // Thrown back and up, tumbling, gone before it comes down.
      const flight = 0.78;
      const throwX = tx + dirX * 1.5, throwZ = tz + dirZ * 1.5;
      if (defenderClips) tl.call(() => defenderClips.play('Hit', { fade: 0.04, timeScale: speed }), [], at.impact);
      tl.to(D.root.position, { x: throwX, z: throwZ, duration: flight, ease: 'power1.out' }, at.impact)
        .to(D.root.position, { y: BASE_Y + 0.95, duration: flight * 0.45, ease: 'power2.out' }, at.impact)
        .to(D.root.position, { y: BASE_Y + 0.35, duration: flight * 0.55, ease: 'power2.in' }, at.impact + flight * 0.45)
        .to(D.body.rotation, { x: 1.9, z: 0.5 * (dirX >= 0 ? 1 : -1), duration: flight, ease: 'power1.out' }, at.impact);
      fadeStart = at.impact + 0.36;
      fadeLength = 0.4;
      landing = at.impact + flight;
    } else if (defeat === 'disintegrate') {
      // Lifted off its base, it burns with the attacker's light and comes apart into motes.
      if (defenderClips && spell !== 'beam') tl.call(() => defenderClips.play('Hit', { fade: 0.05, timeScale: speed * 0.7 }), [], at.impact);
      tl.to(D.root.position, { y: `+=${spell === 'beam' ? 0.18 : 0.38}`, duration: 0.7, ease: 'power1.out' }, at.impact);
      tl.to(D.body.scale, { x: 0.55, y: 1.12, z: 0.55, duration: 0.7, ease: 'power2.in' }, at.impact + 0.05);
      const burn = { k: 0 };
      const glowColor = new Color(light);
      tl.to(burn, {
        k: 1, duration: 0.45, ease: 'power2.in',
        onUpdate: () => defenderMaterials.forEach(s => {
          const std = s.material as MeshStandardMaterial;
          if (std.emissive && s.emissive) std.emissive.copy(s.emissive).lerp(glowColor, burn.k).multiplyScalar(1 + burn.k * 0.6);
        }),
      }, at.impact);
      if (!reduced) for (const dt of [0.12, 0.3, 0.48]) tl.call(() => fx.current?.motes(new Vector3(D.root.position.x, D.root.position.y - BASE_Y + 0.15, D.root.position.z), moteColor), [], at.impact + dt);
      fadeStart = at.impact + 0.3;
      fadeLength = 0.42;
      landing = at.impact + 0.6;
    } else {
      tl.to(D.root.position, { x: tx + dirX * staging.knockback, z: tz + dirZ * staging.knockback, duration: 0.16, ease: 'power2.out' }, at.impact);
      if (defenderClips) {
        tl.call(() => defenderClips.play('Hit', { fade: 0.05, timeScale: speed }), [], at.impact)
          // Skip Defeat's own recoil: Hit already sold the blow.
          .call(() => defenderClips.play('Defeat', { fade: 0.2, from: 0.35, timeScale: speed * (enemyBot ? 1.65 : 1) }), [], at.impact + 0.2);
        fadeLength = 0.32;
        fadeStart = at.despawn - fadeLength;
        // A clip defender's knees hit the stone ~0.3 s into Defeat (started at impact + 0.2).
        landing = at.impact + 0.5;
      } else {
        tl.to(D.body.rotation, { x: 0.55, duration: 0.14, ease: 'power2.out' }, at.impact)
          .to(D.body.rotation, { x: 1.5, duration: fall * 0.6, ease: 'bounce.out' }, at.reaction)
          .to(D.body.scale, { x: 0.9, y: 0.9, z: 0.9, duration: fall, ease: 'power1.in' }, at.reaction);
        fadeStart = at.reaction + fall * 0.45;
        fadeLength = fall * 0.5;
        landing = at.reaction + fall * 0.5;
      }
    }
    const fade = { o: 1 };
    // The fallen piece shatters/dissolves according to its army's material archetype (CC-223).
    if (!reduced && defeat !== 'disintegrate') {
      tl.call(() => {
        const p = new Vector3(D.root.position.x, D.root.position.y - BASE_Y + 0.12, D.root.position.z);
        fx.current?.shatter(p, defenderPack.vfxProfile.sparkTone, moteColor);
      }, [], fadeStart);
    }
    tl.call(() => defenderMaterials.forEach(s => { s.material.transparent = true; s.material.needsUpdate = true; }), [], fadeStart)
      .to(fade, {
        o: 0, duration: fadeLength, ease: 'power1.in',
        onUpdate: () => defenderMaterials.forEach(s => { s.material.opacity = s.opacity * fade.o; }),
      }, fadeStart);

    // Ranged queens fly to the captured square at despawn. Start Scarlet's
    // victory seal during the fade so Move cannot immediately interrupt it.
    if ((bot || guard) && attackClips?.has('Victory')) {
      // The attacker starts travelling at despawn. Salute while the victim falls.
      tl.call(() => attackClips.play(reduced ? 'Idle' : 'Victory', {
        fade: .12, from: reduced ? 0 : .32, timeScale: speed * 1.55,
      }), [], at.impact + .19);
    } else if (hex && attackClips?.has('Victory')) {
      if (reduced) {
        tl.call(() => attackClips.play('Idle', { fade: 0.12 }), [], at.impact + 0.23);
      } else {
        tl.call(() => attackClips.play('Victory', { fade: 0.15, from: 7 / 24, timeScale: speed * 1.5 }), [], at.impact + 0.23);
      }
    } else if (attackClips?.has('Victory')) {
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
    const plan = duelSounds(queenHand || (bot && spell) ? 'arcane' : family.id, duel.attacker, duel.defender, {
      windup: at.windup, attack: at.attack, impact: at.impact, lungeStart,
      boltLaunch: spell === 'beam' ? beamStart : at.impact - boltFlight,
      fall: landing,
      fadeStart, despawn: at.despawn,
      strike: strikeAt,
      clash: clashAt,
      counter: counterAt,
    }, { spell, clash: clashStyle, exchange, hop: !!variant.hop, through: !!variant.through, spin: !!variant.spin, defeat });
    for (const s of plan) {
      const params = s.params?.duration ? { ...s.params, duration: s.params.duration / speed } : s.params;
      tl.call(once(() => sound.play(s.name, { ...params, gain: s.gain, at: where[s.from]() })), [], Math.max(0, s.at));
    }
    tl.timeScale(speed);

    // Context-aware combat drama (CC-195):
    // - Checkmate (#): 0.24× epic slow-mo + -4.5° FOV punch;
    // - Check (+) or Enemy Queen capture: 0.38× cinematic slow-mo + -3.5° FOV punch;
    // - Heavy/iconic finishers (full mode): 72 ms Hit-Stop + brief 0.56× impact follow-through + -2.8° FOV punch;
    // - Standard lethal blows: crisp 55 ms Hit-Stop + subtle -1.6° FOV punch;
    // - Beat-1 clash (parry/ward/beam-lock, full mode): razor-sharp 28 ms micro-freeze so steel contact rings.
    const drama = reduced ? { slow: 1, hitStopMs: 0, fovPunch: 0 } : impactDramaFor(duel.san, duel.defender.type, variant.id);
    let slowmo: gsap.core.Tween | null = null;
    let hitStop: gsap.core.Tween | null = null;
    let clashStop: gsap.core.Tween | null = null;
    const setTime = (k: number) => {
      tl.timeScale(speed * k);
      for (const h of [A, D]) if (h.anim) h.anim.mixer.timeScale = k;
    };
    if (!reduced && battles === 'full' && clashStyle && clashAt !== undefined && drama.slow >= 1 && exchange !== 'flank' && exchange !== 'vault') {
      tl.call(once(() => {
        setTime(0.18);
        clashStop = gsap.delayedCall(0.028, () => setTime(1));
      }), [], clashAt);
      if (counterAt !== undefined) {
        tl.call(once(() => {
          setTime(0.16);
          clashStop = gsap.delayedCall(0.032, () => setTime(1));
        }), [], counterAt);
      }
    }
    if (drama.slow < 1) {
      tl.call(once(() => {
        camera.fovPunch(drama.fovPunch, 0.42, 0.45);
        const k = { v: 1 };
        slowmo = gsap.to(k, { keyframes: [
          { v: drama.slow, duration: 0.09, ease: 'power3.out' },
          { v: drama.slow, duration: 0.46 },
          { v: 1, duration: 0.32, ease: 'power2.inOut' },
        ], onUpdate: () => setTime(k.v) });
      }), [], Math.max(0, at.impact - 0.13));
    } else if (!reduced) {
      tl.call(once(() => {
        camera.fovPunch(drama.fovPunch, 0.08, 0.34);
        setTime(0.08);
        hitStop = gsap.delayedCall(drama.hitStopMs / 1000, () => {
          if (drama.followSlow && battles === 'full') {
            const k = { v: drama.followSlow };
            setTime(k.v);
            slowmo = gsap.to(k, { v: 1, duration: 0.18, ease: 'power2.out', onUpdate: () => setTime(k.v) });
          } else {
            setTime(1);
          }
        });
      }), [], at.impact);
    }

    return () => {
      tl.kill();
      if (bot) delete bot.userData.plasmaTarget;
      slowmo?.kill();
      hitStop?.kill();
      clashStop?.kill();
      camera.fovPunch(0, 0, 0.25);
      for (const h of [A, D]) if (h.anim) h.anim.mixer.timeScale = 1;
      useUiStore.getState().setDuelTitle(null);
      // Skipped or cancelled: cut what is still ringing (a natural end has nothing left to cut).
      if (!completed) sound.release(0.08);
      fx.current?.stopTrails();
      fx.current?.stopBoulder();
      // The attacking bishop's orb always settles back to its own glow.
      for (const { material, base: b } of attackerGlow) gsap.to(material, { emissiveIntensity: b, duration: 0.2, overwrite: true });
      const s = store();
      const committed = s.history.length === historyLength + 1 && s.history.at(-1) === duel.san;
      for (const { material } of defenderGlow) {
        if (material.userData.duelGlow === duel.id) delete material.userData.duelGlow;
      }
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
      restoreSpectators(!completed);
    };
  }, [duel.id]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}
