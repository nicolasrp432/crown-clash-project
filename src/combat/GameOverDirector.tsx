import { useEffect } from 'react';
import { gsap } from 'gsap';
import type { ActorSnapshot } from '../chess/actors';
import { outcomeOf } from '../chess/outcome';
import { replayGame, useGameStore } from '../chess/store';
import { actorRegistry, camera, prefersReducedMotion, type ActorHandle, type Vec3 } from '../scene/sceneBus';
import { framingFor } from '../scene/characters/registry';
import { fadeActors, OCCLUDER_OPACITY } from './BattleDirector';
import { audio } from '../audio/engine';
import { armyIdFor, isClassic } from '../settings';
import { topple } from '../scene/motion';

/** A low three-quarter front close-up of an actor (actors face -Z at rotation.y = 0). */
function portrait(h: ActorHandle, side: 1 | -1, scale = 1, lift = 0): { position: Vec3; target: Vec3 } {
  const { y, distance } = framingFor(h.actor.type, armyIdFor(h.actor.color), h.actor.color);
  const ry = h.root.rotation.y;
  const fx = -Math.sin(ry), fz = -Math.cos(ry);           // the actor's front
  const a = Math.atan2(fx, fz) + side * 0.6;               // three-quarter
  const d = distance * scale;
  const { x, z } = h.root.position;
  return { position: [x + Math.sin(a) * d * 0.94, y + d * 0.32 + lift, z + Math.cos(a) * d * 0.94], target: [x, y * 0.95, z] };
}

/** Pieces between the lens and the subject (or right against the lens), sampled at waist and head height. */
function blockers(shot: { position: Vec3; target: Vec3 }, subject: ActorHandle): ActorHandle[] {
  const [px, py, pz] = shot.position, [tx, ty, tz] = shot.target;
  const abx = tx - px, aby = ty - py, abz = tz - pz, len2 = abx * abx + aby * aby + abz * abz || 1;
  const near = (x: number, y: number, z: number) => {
    const t = Math.max(0, Math.min(1, ((x - px) * abx + (y - py) * aby + (z - pz) * abz) / len2));
    return t < 0.92 && Math.hypot(px + abx * t - x, py + aby * t - y, pz + abz * t - z) < 0.45;
  };
  return actorRegistry.all().filter(h => {
    if (h === subject) return false;
    const { x, z } = h.root.position;
    return near(x, 0.35, z) || near(x, 0.85, z);
  });
}

/**
 * The three-quarter portrait (left or right of the face, level or looking down over the ranks) with
 * the fewest pieces in the way; a raised lens costs a little, so it is only used when it helps.
 */
function bestPortrait(h: ActorHandle, scale = 1, prefer: 1 | -1 = 1) {
  let best = { shot: portrait(h, prefer, scale), score: Infinity };
  for (const lift of [0, 0.55, 1.1]) for (const side of [prefer, -prefer as 1 | -1]) {
    const shot = portrait(h, side, scale, lift);
    const score = blockers(shot, h).length + lift * 0.8 + (side === prefer ? 0 : 0.1);
    if (score < best.score) best = { shot, score };
  }
  return best.shot;
}

/**
 * Checkmate and draws (CC-044). Once the last move has fully played (phase idle), the mated king
 * surrenders on camera (his Defeat clip), the mating piece celebrates and its army follows; then
 * the ending is announced and the camera goes back to the player. Undo or reset mid-way cancels it
 * and stands the king back up.
 */
export function GameOverDirector({ snapshot }: { snapshot: ActorSnapshot }) {
  const history = useGameStore(s => s.history);
  const startFen = useGameStore(s => s.startFen);
  const phase = useGameStore(s => s.phase);
  const ending = useGameStore(s => s.ending);
  const concluded = useGameStore(s => s.concluded);
  const replayPly = useGameStore(s => s.replayPly);
  const settled = phase === 'idle';

  useEffect(() => {
    if (!settled || ending || replayPly !== null) return;
    // A resignation, timeout or agreed draw ends the game here; otherwise the rules decide.
    const outcome = concluded ?? outcomeOf(replayGame(history, startFen));
    if (!outcome) return;
    const store = useGameStore.getState;
    const reduced = prefersReducedMotion();
    const tl = gsap.timeline();
    const sound = audio.scope();
    let announced = false;
    const spot = (h: ActorHandle): Vec3 => [h.root.position.x, 0.6, h.root.position.z];
    let cameraTaken = false;
    let king: ActorHandle | undefined;
    let toppled: ActorHandle | undefined;
    // Pieces faded out of a portrait; restored when the camera moves on.
    let faded: ActorHandle[] = [];
    const unfade = () => { if (faded.length) { fadeActors(faded, 1, 0.45); faded = []; } };

    if (outcome.kind === 'checkmate' || outcome.kind === 'resign' || outcome.kind === 'timeout') {
      const loser = outcome.winner === 'w' ? 'b' : 'w';
      const kingActor = snapshot.actors.find(a => a.type === 'k' && a.color === loser);
      king = kingActor ? actorRegistry.get(kingActor.id) : undefined;
      // Mate: the piece that dealt it takes a bow. A resignation has no finishing blow.
      const winner = outcome.kind === 'checkmate' && snapshot.lastPly ? actorRegistry.get(snapshot.lastPly.moverId) : undefined;
      const army = actorRegistry.all().filter(h => h.actor.color === outcome.winner && h !== winner);
      const shoot = (shot: { position: Vec3; target: Vec3 }, subject: ActorHandle, duration: number) => {
        if (reduced) return;
        cameraTaken = true;
        camera.setShot({ kind: 'battle', ...shot }, duration);
        unfade();
        faded = blockers(shot, subject);
        fadeActors(faded, OCCLUDER_OPACITY, 0.35);
      };
      if (king) {
        const k = king;
        const surrender = reduced ? 0 : 0.75;
        tl.call(() => shoot(bestPortrait(k, 1, 1), k, 1.0), [], 0)
          .call(() => { k.anim?.play('Defeat', { fade: 0.25 }); sound.play('toll', { at: spot(k) }); }, [], surrender)   // the surrender
          .call(() => sound.play(isClassic() ? 'topple' : 'fall', { weight: 1.1, gain: 0.7, at: spot(k) }), [], surrender + 0.85);
        // A classic king (F12) is tipped over, the old sign of resignation: he falls to his side.
        if (isClassic()) {
          tl.add(topple(k, Math.cos(k.root.rotation.y), -Math.sin(k.root.rotation.y), { angle: 1.25, radius: 0.32, duration: 0.6 }), surrender + 0.3);
          toppled = k;
        }
      }
      if (winner) {
        const w = winner;
        tl.call(() => shoot(bestPortrait(w, 1.1, -1), w, 0.9), [], king ? 2.7 : 0)
          .call(() => { w.anim?.play('Victory', { fade: 0.2 }); sound.play('fanfare', { color: outcome.winner, at: spot(w) }); }, [], king ? 3.1 : 0.3);
      }
      // The rest of the victorious army joins in, a little out of step.
      const cheer = winner ? 3.3 : 2.4;
      if (!winner) tl.call(() => sound.play('fanfare', { color: outcome.winner }), [], cheer);
      army.forEach(h => tl.call(() => { if (h.anim?.current === h.anim?.rest) h.anim?.play('Victory', { fade: 0.25 }); }, [], cheer + Math.random() * 0.7));
      tl.call(() => {
        announced = true;
        store().announceEnding();
        unfade();
        if (cameraTaken) { cameraTaken = false; camera.setShot({ kind: 'strategic' }, 1.1); }
      }, [], reduced ? 1.4 : winner ? 4.6 : 3.6);
    } else {
      tl.call(() => { announced = true; sound.play('draw'); store().announceEnding(); }, [], 0.6);
    }

    return () => {
      tl.kill();
      // Undo or a new game silences the bell and the fanfare (quickly mid-ceremony, gently after).
      sound.release(announced ? 0.4 : 0.12);
      unfade();
      if (cameraTaken) camera.setShot({ kind: 'strategic' }, 0.6);
      // Undo/reset during or after the ceremony: the king stands up again.
      const anim = king?.anim;
      if (anim && anim.current === 'Defeat') anim.play(anim.rest, { fade: 0.3 });
      if (toppled) {
        const { body } = toppled;
        gsap.to(body.rotation, { x: 0, y: 0, z: 0, duration: 0.35, ease: 'power2.out' });
        gsap.to(body.position, { x: 0, y: 0, z: 0, duration: 0.35, ease: 'power2.out' });
      }
    };
  }, [history, startFen, settled, concluded, replayPly]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}
