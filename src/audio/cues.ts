import type { Color, PieceSymbol } from 'chess.js';
import type { ChoreographyId } from '../combat/choreography';
import type { SfxName, SfxParams } from './sfx';

/**
 * When each sound plays (CC-080), as pure data from the same times that drive the animation:
 * duels from the cue schedule, travel from the footfalls of the movement profile. Tested without
 * WebAudio; the battle director and the movement builder only place them on their timelines.
 */
export type SoundSource = 'attacker' | 'defender' | 'impact';
export type PlannedSound = { at: number; name: SfxName; from: SoundSource; params?: SfxParams; gain?: number };

/** How heavily each piece hits the ground (golem heaviest, the horse next). */
export const WEIGHT: Readonly<Record<PieceSymbol, number>> = { p: 0.95, b: 0.9, q: 1, k: 1.1, n: 1.35, r: 1.7 };

export type DuelTimes = {
  windup: number;
  attack: number;
  impact: number;
  /** When the root lunge (the knight's charge run) begins. */
  lungeStart: number;
  /** When the bishop's bolt leaves the orb (impact − flight). */
  boltLaunch: number;
  /** When the defender's body hits the stone. */
  fall: number;
  /** When the defender starts dissolving. */
  fadeStart: number;
  despawn: number;
  /** When the attacker's blow lands, if not on `impact` (the golem's quake hits the stone first). */
  strike?: number;
  /** Beat-1 clash/parry moment before the decisive blow (Phase B, CC-171). */
  clash?: number;
  /** Beat-2 defender counter-attack parry moment (CC-210). */
  counter?: number;
};

/** What the staging variant (F9 + Phase B + CC-210) changes in the sound plan. */
export type DuelFlavour = {
  spell?: 'bolt' | 'beam' | 'runes' | 'quake' | 'boulder';
  clash?: 'parry' | 'ward' | 'brace' | 'beam-lock';
  exchange?: 'clash' | 'counter' | 'flank' | 'vault';
  hop?: boolean;
  through?: boolean;
  spin?: boolean;
  defeat?: 'fall' | 'launch' | 'disintegrate';
};

type Fighter = { type: PieceSymbol; color: Color };

/** Every sound of one duel, sorted by time. The blow always lands exactly on `impact`. */
export function duelSounds(family: ChoreographyId, attacker: Fighter, defender: Fighter, t: DuelTimes, v: DuelFlavour = {}): PlannedSound[] {
  const out: PlannedSound[] = [];
  const add = (at: number, name: SfxName, from: SoundSource, params?: SfxParams, gain?: number) => out.push({ at, name, from, ...(params ? { params } : {}), ...(gain ? { gain } : {}) });
  if (v.spell === 'beam') {
    // The orb gathers, then a held hum for as long as the beam lifts its victim.
    add(t.attack, 'arcaneCharge', 'attacker', { color: attacker.color, duration: Math.max(0.12, t.boltLaunch - t.attack) });
    add(t.boltLaunch, 'arcaneBolt', 'attacker', { color: attacker.color, duration: Math.max(0.2, t.impact - t.boltLaunch) });
    add(t.impact, 'arcaneImpact', 'impact', { color: attacker.color });
  } else if (v.spell === 'runes') {
    // The circle draws itself (a long charge), then the pillar's blast.
    add(t.attack, 'arcaneCharge', 'defender', { color: attacker.color, duration: Math.max(0.2, t.impact - t.attack) });
    add(t.impact, 'arcaneImpact', 'impact', { color: attacker.color }, 1.2);
    add(t.impact + 0.02, 'smash', 'impact', undefined, 0.35);
  } else if (v.spell === 'boulder') {
    // The rock torn from the ground, the heave, the throw's whoosh, and the crash on the defender.
    const release = t.strike ?? t.impact;
    add(t.windup, 'golemWindup', 'attacker', { duration: Math.max(0.2, release - t.windup) });
    add(release - 0.05, 'swing', 'attacker', undefined, 1.2);
    add(t.impact, 'smash', 'impact');
  } else if (v.spell === 'quake') {
    // Fists on the stone, the fissure's rumble, the ground erupting under the defender.
    const strike = t.strike ?? t.impact;
    add(t.windup, 'golemWindup', 'attacker', { duration: Math.max(0.2, strike - t.windup) });
    add(strike, 'smash', 'attacker');
    add(strike + 0.04, 'gallop', 'impact', { duration: Math.max(0.1, t.impact - strike) }, 0.7);
    add(t.impact, 'smash', 'impact', undefined, 0.8);
  } else switch (family) {
    case 'light-melee':
      add(t.impact - 0.16, 'swing', 'attacker');
      add(t.impact, 'clash', 'impact');
      break;
    case 'queen-finisher':
      // The combo: a cut, the pirouette, the lunge, and a blow that rings longer.
      add(t.attack + 0.04, 'swing', 'attacker', undefined, 0.8);
      add((t.attack + t.impact) / 2, 'swing', 'attacker', undefined, 0.7);
      add(t.impact - 0.13, 'swing', 'attacker');
      add(t.impact, 'clash', 'impact', { weight: 1.6 });
      break;
    case 'mounted-charge':
      add(t.attack, 'rear', 'attacker');
      add(t.lungeStart, 'gallop', 'attacker', { duration: Math.max(0.1, t.impact - t.lungeStart) });
      add(t.impact, 'lanceHit', 'impact');
      break;
    case 'heavy-smash':
      add(t.windup, 'golemWindup', 'attacker', { duration: Math.max(0.2, t.impact - t.windup) });
      add(t.impact, 'smash', 'impact');
      break;
    case 'arcane':
      add(t.attack, 'arcaneCharge', 'attacker', { color: attacker.color, duration: Math.max(0.12, t.boltLaunch - t.attack) });
      add(t.boltLaunch, 'arcaneBolt', 'attacker', { color: attacker.color, duration: t.impact - t.boltLaunch });
      add(t.impact, 'arcaneImpact', 'impact', { color: attacker.color });
      break;
  }
  // A leap takes off and lands on the blow; a blade dance whirls; a ride-by gallops on through.
  if (v.hop) { add(t.lungeStart, 'leap', 'attacker'); add(t.impact + 0.02, 'land', 'attacker'); }
  if (v.spin) add(t.lungeStart + 0.05, 'dash', 'attacker');
  if (v.through) add(t.impact + 0.05, 'gallop', 'attacker', { duration: 0.4 }, 0.8);
  // Beat-1 & Beat-2 back-and-forth struggle sounds (CC-171, CC-210).
  if (t.clash !== undefined && v.clash) {
    if (v.exchange === 'flank' || v.exchange === 'vault') {
      add(Math.max(0, t.clash - 0.12), 'swing', 'defender', undefined, 0.78);
      add(t.clash, v.exchange === 'vault' ? 'leap' : 'dash', 'attacker', undefined, 0.85);
    } else if (v.clash === 'ward' || v.clash === 'beam-lock') {
      add(t.clash, 'ward', 'defender', { color: defender.color }, 0.9);
    } else {
      add(Math.max(0, t.clash - 0.13), 'swing', 'attacker', undefined, 0.72);
      add(t.clash, 'parry', 'impact', { weight: v.clash === 'brace' ? 1.5 : 0.9 }, 0.88);
    }
  }
  if (t.counter !== undefined && v.exchange === 'counter') {
    add(Math.max(0, t.counter - 0.13), 'swing', 'defender', undefined, 0.8);
    add(t.counter, 'parry', 'impact', { weight: WEIGHT[attacker.type] }, 0.92);
  }
  const weight = WEIGHT[defender.type];
  add(t.impact, 'hurt', 'defender', { weight }, family === 'arcane' ? 0.6 : 1);
  // Thrown or unmade pieces vanish before they touch the stone: no thud.
  if (!v.defeat || v.defeat === 'fall') add(t.fall, 'fall', 'defender', { weight });
  add(t.fadeStart, 'dissolve', 'defender', { color: defender.color });
  add(t.despawn + 0.05, 'triumph', 'attacker', { color: attacker.color });
  return out.sort((a, b) => a.at - b.at);
}

export type TravelTimes = { anticipation: number; travel: number; footfalls: number; thrusters?: boolean };
export type TravelSound = { at: number; name: SfxName; params?: SfxParams };

/**
 * Sounds of a full-personality travel (a move, the approach to a duel, the castling rook), on the
 * landings of the movement profile's bob: footfall i touches the stone at anticipation + travel·i/n.
 */
export function travelSounds(type: PieceSymbol, color: Color, t: TravelTimes): TravelSound[] {
  const arrive = t.anticipation + t.travel;
  const footfalls = (name: SfxName) => Array.from({ length: t.footfalls }, (_, i) => ({ at: t.anticipation + t.travel * (i + 1) / t.footfalls, name }));
  switch (type) {
    case 'p':
      if (t.thrusters) return [{ at: t.anticipation, name: 'dash' }, { at: arrive, name: 'land' }];
      return footfalls('step');
    case 'k':
      return footfalls('step');
    case 'r':
      return footfalls('stepHeavy');
    case 'n':
      return [{ at: t.anticipation * 0.6, name: 'leap' }, { at: arrive - 0.02, name: 'hoof' }];
    case 'b':
      return [{ at: t.anticipation, name: 'glide', params: { color, duration: t.travel } }, { at: arrive, name: 'land' }];
    case 'q':
      return [{ at: t.anticipation, name: 'dash' }, { at: arrive, name: 'land' }];
  }
}
