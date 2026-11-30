import { useEffect } from 'react';
import { gsap } from 'gsap';
import type { ActorSnapshot } from '../chess/actors';
import { outcomeOf } from '../chess/outcome';
import { replayGame, useGameStore } from '../chess/store';
import { actorRegistry, camera, prefersReducedMotion, type ActorHandle, type Vec3 } from '../scene/sceneBus';
import { framingFor } from '../scene/characters/registry';
import { fadeActors, OCCLUDER_OPACITY } from './BattleDirector';

/** A low three-quarter front close-up of an actor (actors face -Z at rotation.y = 0). */
function portrait(h: ActorHandle, side: 1 | -1, scale = 1): { position: Vec3; target: Vec3 } {
  const { y, distance } = framingFor(h.actor.type);
  const ry = h.root.rotation.y;
  const fx = -Math.sin(ry), fz = -Math.cos(ry);           // the actor's front
  const a = Math.atan2(fx, fz) + side * 0.6;               // three-quarter
  const d = distance * scale;
  const { x, z } = h.root.position;
  return { position: [x + Math.sin(a) * d * 0.94, y + d * 0.32, z + Math.cos(a) * d * 0.94], target: [x, y * 0.95, z] };
}

/** Pieces between the lens and the subject (or right against the lens). */
function blockers(shot: { position: Vec3; target: Vec3 }, subject: ActorHandle): ActorHandle[] {
  const [px, , pz] = shot.position, [tx, , tz] = shot.target;
  const abx = tx - px, abz = tz - pz, len2 = abx * abx + abz * abz || 1;
  return actorRegistry.all().filter(h => {
    if (h === subject) return false;
    const { x, z } = h.root.position;
    const t = Math.max(0, Math.min(1, ((x - px) * abx + (z - pz) * abz) / len2));
    return t < 0.92 && Math.hypot(px + abx * t - x, pz + abz * t - z) < 0.45;
  });
}

/** The three-quarter portrait (left or right of the face) with fewer pieces in the way. */
function bestPortrait(h: ActorHandle, scale = 1, prefer: 1 | -1 = 1) {
  const a = portrait(h, prefer, scale), b = portrait(h, -prefer as 1 | -1, scale);
  return blockers(b, h).length < blockers(a, h).length ? b : a;
}

/**
 * Checkmate and draws (CC-044). Once the last move has fully played (phase idle), the mated king
 * surrenders on camera (his Defeat clip), the mating piece celebrates and its army follows; then
 * the ending is announced and the camera goes back to the player. Undo or reset mid-way cancels it
 * and stands the king back up.
 */
export function GameOverDirector({ snapshot }: { snapshot: ActorSnapshot }) {
  const history = useGameStore(s => s.history);
  const phase = useGameStore(s => s.phase);
  const ending = useGameStore(s => s.ending);
  const settled = phase === 'idle';

  useEffect(() => {
    if (!settled || ending) return;
    const outcome = outcomeOf(replayGame(history));
    if (!outcome) return;
    const store = useGameStore.getState;
    const reduced = prefersReducedMotion();
    const tl = gsap.timeline();
    let cameraTaken = false;
    let king: ActorHandle | undefined;
    // Pieces faded out of a portrait; restored when the camera moves on.
    let faded: ActorHandle[] = [];
    const unfade = () => { if (faded.length) { fadeActors(faded, 1, 0.45); faded = []; } };

    if (outcome.kind === 'checkmate') {
      const loser = outcome.winner === 'w' ? 'b' : 'w';
      const kingActor = snapshot.actors.find(a => a.type === 'k' && a.color === loser);
      king = kingActor ? actorRegistry.get(kingActor.id) : undefined;
      const winner = snapshot.lastPly ? actorRegistry.get(snapshot.lastPly.moverId) : undefined;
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
        tl.call(() => shoot(bestPortrait(k, 1, 1), k, 1.0), [], 0)
          .call(() => k.anim?.play('Defeat', { fade: 0.25 }), [], reduced ? 0 : 0.75);   // the surrender
      }
      if (winner) {
        const w = winner;
        tl.call(() => shoot(bestPortrait(w, 1.1, -1), w, 0.9), [], king ? 2.7 : 0)
          .call(() => w.anim?.play('Victory', { fade: 0.2 }), [], king ? 3.1 : 0.3);
      }
      // The rest of the victorious army joins in, a little out of step.
      army.forEach(h => tl.call(() => { if (h.anim?.current === h.anim?.rest) h.anim?.play('Victory', { fade: 0.25 }); }, [], 3.3 + Math.random() * 0.7));
      tl.call(() => {
        store().announceEnding();
        unfade();
        if (cameraTaken) { cameraTaken = false; camera.setShot({ kind: 'strategic' }, 1.1); }
      }, [], reduced ? 1.4 : 4.6);
    } else {
      tl.call(() => store().announceEnding(), [], 0.6);
    }

    return () => {
      tl.kill();
      unfade();
      if (cameraTaken) camera.setShot({ kind: 'strategic' }, 0.6);
      // Undo/reset during or after the ceremony: the king stands up again.
      const anim = king?.anim;
      if (anim && anim.current === 'Defeat') anim.play(anim.rest, { fade: 0.3 });
    };
  }, [history, settled]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}
