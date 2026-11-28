import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, Color, type Group, type Material, type Mesh, type MeshStandardMaterial, type Sprite, type SpriteMaterial } from 'three';
import { gsap } from 'gsap';
import type { ActorSnapshot } from '../chess/actors';
import { useGameStore, type Duel } from '../chess/store';
import { actorRegistry, camera, headingTowards, nearestAngle, prefersReducedMotion, type ActorHandle } from '../scene/sceneBus';
import { BASE_Y, buildTravel } from '../scene/motion';
import { basePosition, facingFor, setTravel, stopTravel } from '../scene/Actors';
import { createGlowTexture } from '../scene/textures';
import { impactTime } from '../scene/characters/registry';
import { buildCueSchedule, CAMERA_RETURN, choreographyFor } from './choreography';

/** Time a defender with a Defeat clip needs between impact and fading out (recoil → kneel → slump). */
const DEFEAT_HOLD = 1.0;

const SPARKS = 16;

type MaterialState = { material: Material; transparent: boolean; opacity: number; emissive?: Color };

function collectMaterials(handle: ActorHandle): MaterialState[] {
  const out: MaterialState[] = [];
  handle.body.traverse(obj => {
    const mesh = obj as Mesh;
    if (!mesh.isMesh) return;
    const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of list) {
      const std = material as MeshStandardMaterial;
      out.push({ material, transparent: material.transparent, opacity: material.opacity, emissive: std.emissive?.clone() });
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
    s.material.needsUpdate = true;
  }
}

type Vec3 = [number, number, number];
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

/** Actors standing between the lens and the fight. */
function occludersFor(shot: Shot, exclude: ActorHandle[]): ActorHandle[] {
  return actorRegistry.all().filter(h => {
    if (exclude.includes(h)) return false;
    const { d, t } = segmentDistance([h.root.position.x, 0.55, h.root.position.z], shot.position, shot.target);
    return t > 0.04 && t < 0.97 && d < 0.62;
  });
}

/**
 * Low over-the-shoulder shot. Tries both sides of the attack line and keeps the one with
 * fewer pieces in the way (slight preference for the player's side of the board).
 */
function battleShot(sx: number, sz: number, tx: number, tz: number, dirX: number, dirZ: number, exclude: ActorHandle[]): Shot {
  const mx = (sx + tx) / 2, mz = (sz + tz) / 2;
  const target: Vec3 = [mx + dirX * 0.1, 0.55, mz + dirZ * 0.1];
  const candidates = [1, -1].map(sign => {
    const sideX = -dirZ * sign, sideZ = dirX * sign;
    const shot: Shot = { position: [mx + sideX * 3.3 - dirX * 1.3, 1.9, mz + sideZ * 3.3 - dirZ * 1.3], target };
    const score = occludersFor(shot, exclude).length + (sideZ < -0.2 ? 0.75 : 0);
    return { shot, score };
  });
  candidates.sort((a, b) => a.score - b.score);
  return candidates[0].shot;
}

function fadeActors(handles: ActorHandle[], to: number, duration: number) {
  for (const h of handles) {
    const states = collectMaterials(h);
    for (const s of states) {
      s.material.transparent = true;
      s.material.depthWrite = to >= 1;
      gsap.to(s.material, { opacity: to, duration, ease: 'power2.inOut', overwrite: true, onComplete: () => {
        if (to >= 1) { s.material.transparent = false; s.material.needsUpdate = true; }
      } });
      s.material.needsUpdate = true;
    }
  }
}

export function BattleDirector({ duel, snapshot }: { duel: Duel; snapshot: ActorSnapshot }) {
  // Identities are captured once per duel, from the pre-capture position.
  const ids = useMemo(() => ({
    attacker: snapshot.bySquare.get(duel.from),
    defender: snapshot.bySquare.get(duel.capturedSquare),
  }), [duel.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const glow = useMemo(() => createGlowTexture(64), []);
  useEffect(() => () => glow.dispose(), [glow]);
  const fx = useRef<Group>(null);
  const flash = useRef<Sprite>(null);
  const sparks = useRef<(Sprite | null)[]>([]);
  const sim = useRef({ start: -1, velocities: [] as [number, number, number][] });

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
    const spec = choreographyFor(duel.attacker.type);
    const historyLength = store().history.length;
    const defenderMaterials = collectMaterials(D);

    const tx = D.root.position.x, tz = D.root.position.z;
    const ax = A.root.position.x, az = A.root.position.z;
    const dist = Math.hypot(tx - ax, tz - az) || 1;
    const dirX = (tx - ax) / dist, dirZ = (tz - az) / dist;
    const sx = tx - dirX * spec.standoff, sz = tz - dirZ * spec.standoff;

    const tl = gsap.timeline();
    let approach: number;
    if (dist > spec.standoff + 0.05) {
      const travel = buildTravel(A, [sx, BASE_Y, sz], { type: duel.attacker.type, kind: 'approach', reduced });
      setTravel(attackerId, travel);
      tl.add(travel, 0);
      approach = travel.duration();
    } else {
      approach = 0.18;
      tl.to(A.root.rotation, { y: nearestAngle(A.root.rotation.y, headingTowards(dirX, dirZ)), duration: approach, ease: 'power2.out' }, 0);
    }

    const shot = battleShot(sx, sz, tx, tz, dirX, dirZ, [A, D]);
    camera.setShot({ kind: 'battle', ...shot }, Math.min(0.9, Math.max(0.55, approach + 0.2)));
    let cameraReturned = false;
    const occluders = occludersFor(shot, [A, D]);
    fadeActors(occluders, 0.16, 0.35);
    let occludersRestored = false;
    const restoreOccluders = () => { if (!occludersRestored) { occludersRestored = true; fadeActors(occluders, 1, 0.45); } };

    // Blender characters drive their own bodies with clips; procedural figures use body tweens.
    const attackClips = A.anim?.has('Attack') ? A.anim : undefined;
    const defenderClips = D.anim?.has('Defeat') ? D.anim : undefined;

    const schedule = buildCueSchedule(spec, approach, 1, defenderClips ? DEFEAT_HOLD : 0);
    const at = Object.fromEntries(schedule.map(c => [c.cue, c.at])) as Record<(typeof schedule)[number]['cue'], number>;
    for (const { cue, at: time } of schedule) {
      tl.call(() => {
        if (cue === 'despawn') { cameraReturned = true; camera.setShot({ kind: 'strategic' }, CAMERA_RETURN); restoreOccluders(); }
        store().battleCue(duel.id, cue);
      }, [], time);
    }

    // Defender notices and braces.
    const notice = Math.max(0, approach - 0.35);
    tl.to(D.root.rotation, { y: nearestAngle(D.root.rotation.y, headingTowards(-dirX, -dirZ)), duration: 0.3, ease: 'power2.inOut' }, notice);
    if (!defenderClips) tl.to(D.body.rotation, { x: 0.12, duration: 0.25, ease: 'power2.out' }, notice + 0.1);

    // Windup → attack → impact. The lunge moves the whole miniature; the swing is the clip's job.
    const windup = at.attack - at.windup;
    const strike = at.impact - at.attack;
    // Clips already push the hips into the blow, so the miniature itself lunges less.
    const lunge = attackClips ? 0.08 : 0.3;
    tl.to(A.root.position, { x: sx + dirX * lunge, z: sz + dirZ * lunge, duration: strike, ease: 'power3.in' }, at.attack);
    if (attackClips) {
      // Start Attack so its authored contact frame lands exactly on the impact cue.
      const contact = impactTime(duel.attacker.type) ?? attackClips.duration('Attack') * 0.4;
      tl.call(() => attackClips.play('Attack', { fade: 0.1 }), [], Math.max(at.windup, at.impact - contact));
    } else {
      tl.to(A.body.rotation, { x: 0.32, duration: windup, ease: 'power2.out' }, at.windup)
        .to(A.body.scale, { x: 1.05, y: 0.92, z: 1.05, duration: windup, ease: 'power2.out' }, at.windup)
        .to(A.body.rotation, { x: -0.55, duration: strike, ease: 'power3.in' }, at.attack)
        .to(A.body.scale, { x: 0.97, y: 1.07, z: 0.97, duration: strike, ease: 'power2.in' }, at.attack);
    }

    // Impact: flash, sparks, shake, hit-flash on the defender.
    const ix = tx - dirX * 0.32, iz = tz - dirZ * 0.32;
    tl.call(() => {
      if (fx.current) fx.current.position.set(ix, 0.68, iz);
      if (flash.current) {
        const m = flash.current.material as SpriteMaterial;
        gsap.fromTo(flash.current.scale, { x: 0.2, y: 0.2 }, { x: reduced ? 0.9 : 1.7, y: reduced ? 0.9 : 1.7, duration: 0.16, ease: 'power2.out' });
        gsap.fromTo(m, { opacity: reduced ? 0.5 : 1 }, { opacity: 0, duration: 0.32, ease: 'power2.in' });
      }
      if (!reduced) {
        sim.current.start = performance.now() / 1000;
        sim.current.velocities = Array.from({ length: SPARKS }, () => {
          const spread = (Math.random() - 0.5) * 2.4;
          const speed = 1.6 + Math.random() * 2.2;
          return [(dirX + -dirZ * spread) * speed * 0.6, 1.2 + Math.random() * 2.2, (dirZ + dirX * spread) * speed * 0.6];
        });
      }
      camera.shake(0.45, 0.3);
      const hit = { k: 1 };
      gsap.to(hit, {
        k: 0, duration: 0.28, ease: 'power2.out',
        onUpdate: () => defenderMaterials.forEach(s => {
          const std = s.material as MeshStandardMaterial;
          if (std.emissive && s.emissive) std.emissive.setRGB(s.emissive.r + hit.k * 0.9, s.emissive.g + hit.k * 0.75, s.emissive.b + hit.k * 0.55);
        }),
      });
    }, [], at.impact);

    // Knock-back, then Hit → Defeat clips (or a procedural topple), then fade.
    const fall = at.despawn - at.reaction;
    tl.to(D.root.position, { x: tx + dirX * 0.3, z: tz + dirZ * 0.3, duration: 0.16, ease: 'power2.out' }, at.impact);
    let fadeStart: number, fadeLength: number;
    if (defenderClips) {
      tl.call(() => defenderClips.play('Hit', { fade: 0.05 }), [], at.impact)
        // Skip Defeat's own recoil: Hit already sold the blow.
        .call(() => defenderClips.play('Defeat', { fade: 0.2, from: 0.35 }), [], at.impact + 0.2);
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

    return () => {
      tl.kill();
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

  useFrame(() => {
    const { start, velocities } = sim.current;
    const t = performance.now() / 1000 - start;
    const active = start > 0 && t < 0.75;
    sparks.current.forEach((sprite, i) => {
      if (!sprite) return;
      sprite.visible = active;
      if (!active) return;
      const v = velocities[i];
      sprite.position.set(v[0] * t, v[1] * t - 4.9 * t * t, v[2] * t);
      const life = 1 - t / 0.75;
      sprite.scale.setScalar(0.09 * life + 0.02);
      (sprite.material as SpriteMaterial).opacity = life;
    });
  });

  return (
    <group ref={fx}>
      <sprite ref={flash} scale={0.01} renderOrder={10}>
        <spriteMaterial map={glow} color="#ffd892" transparent opacity={0} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </sprite>
      {Array.from({ length: SPARKS }, (_, i) => (
        <sprite key={i} ref={el => { sparks.current[i] = el; }} visible={false} renderOrder={10}>
          <spriteMaterial map={glow} color={i % 3 ? '#ffc56b' : '#fff2cf'} transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
        </sprite>
      ))}
    </group>
  );
}
