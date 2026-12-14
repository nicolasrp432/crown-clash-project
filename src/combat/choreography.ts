import type { PieceSymbol } from 'chess.js';
import type { BattleCue } from '../chess/store';

export type ChoreographyId = 'light-melee' | 'heavy-smash' | 'mounted-charge' | 'arcane' | 'queen-finisher';

export type ChoreographySpec = {
  id: ChoreographyId;
  /** Cue times in seconds from `windup` (the approach walk happens before). */
  cues: Readonly<Record<Exclude<BattleCue, 'complete'>, number>>;
  /** Distance kept from the defender when the attacker stops to fight. */
  standoff: number;
};

// Timings from docs/GAME_DESIGN.md (ms → s). Tuned per family in F3.
export const CHOREOGRAPHIES: Readonly<Record<ChoreographyId, ChoreographySpec>> = {
  'light-melee': { id: 'light-melee', standoff: 0.8, cues: { windup: 0, attack: 0.2, impact: 0.48, reaction: 0.56, despawn: 0.9 } },
  'heavy-smash': { id: 'heavy-smash', standoff: 0.72, cues: { windup: 0, attack: 0.3, impact: 0.73, reaction: 0.85, despawn: 1.2 } },
  // The mounted knight fights at lance's length: closer, the horse's head would enter the defender.
  'mounted-charge': { id: 'mounted-charge', standoff: 1.15, cues: { windup: 0, attack: 0.25, impact: 0.65, reaction: 0.76, despawn: 1.15 } },
  arcane: { id: 'arcane', standoff: 1.3, cues: { windup: 0, attack: 0.35, impact: 0.7, reaction: 0.79, despawn: 1.2 } },
  'queen-finisher': { id: 'queen-finisher', standoff: 0.66, cues: { windup: 0, attack: 0.4, impact: 0.85, reaction: 1.03, despawn: 1.35 } },
};

const FAMILY: Readonly<Record<PieceSymbol, ChoreographyId>> = {
  p: 'light-melee',
  k: 'light-melee',
  r: 'heavy-smash',
  n: 'mounted-charge',
  b: 'arcane',
  q: 'queen-finisher',
};

export function choreographyFor(attacker: PieceSymbol): ChoreographySpec {
  return CHOREOGRAPHIES[FAMILY[attacker]];
}

/** Time the camera needs to return to the strategic view after `despawn` (asymmetric: faster out than in). */
export const CAMERA_RETURN = 0.48;

export type ScheduledCue = { cue: BattleCue; at: number };

/**
 * Absolute schedule for one duel: every cue exactly once, in order, starting after the approach.
 * `complete` leaves room for the camera to return before input unlocks.
 */
export function buildCueSchedule(
  spec: ChoreographySpec,
  approachSeconds: number,
  timeScale = 1,
  /** Minimum time between `impact` and `despawn`, e.g. so a Defeat clip can land before fading. */
  despawnAfterImpact = 0,
): ScheduledCue[] {
  const order: Exclude<BattleCue, 'complete'>[] = ['windup', 'attack', 'impact', 'reaction', 'despawn'];
  const start = Math.max(0, approachSeconds);
  const cues: ScheduledCue[] = order.map(cue => ({ cue, at: start + spec.cues[cue] * timeScale }));
  const impact = cues[2].at;
  cues[4].at = Math.max(cues[4].at, impact + despawnAfterImpact * timeScale);
  const despawn = cues[cues.length - 1].at;
  cues.push({ cue: 'complete', at: despawn + CAMERA_RETURN * timeScale });
  return cues;
}
