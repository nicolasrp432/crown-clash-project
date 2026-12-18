import { describe, expect, it } from 'vitest';
import type { PieceSymbol } from 'chess.js';
import { CHOREOGRAPHIES, buildCueSchedule, choreographyFor } from '../src/combat/choreography';
import { duelSounds, travelSounds, WEIGHT } from '../src/audio/cues';
import { SFX, SFX_NAMES } from '../src/audio/sfx';
import { DEFAULT_PREFS, parsePrefs } from '../src/audio/settings';

const PIECES: PieceSymbol[] = ['p', 'n', 'b', 'r', 'q', 'k'];

function timesFor(type: PieceSymbol, approach = 0.8) {
  const spec = choreographyFor(type);
  const at = Object.fromEntries(buildCueSchedule(spec, approach, 1, 1).map(c => [c.cue, c.at])) as Record<string, number>;
  return {
    spec,
    at,
    times: {
      windup: at.windup, attack: at.attack, impact: at.impact, lungeStart: Math.max(at.attack, at.impact - 0.3),
      boltLaunch: at.impact - 0.2, fall: at.impact + 0.5, fadeStart: at.despawn - 0.32, despawn: at.despawn,
    },
  };
}

describe('duel sounds (CC-080)', () => {
  it.each(PIECES)('plans a complete, ordered duel for attacker %s', type => {
    const { spec, at, times } = timesFor(type);
    const plan = duelSounds(spec.id, { type, color: 'w' }, { type: 'p', color: 'b' }, times);
    for (const s of plan) expect(SFX_NAMES).toContain(s.name);
    for (let i = 1; i < plan.length; i++) expect(plan[i].at).toBeGreaterThanOrEqual(plan[i - 1].at);
    // Nothing before the fight starts; the victor's flourish is the last thing heard.
    expect(plan[0].at).toBeGreaterThanOrEqual(at.windup);
    expect(plan.at(-1)!.name).toBe('triumph');
    // The blow and the defender's grunt land exactly on the impact cue.
    const impact = plan.filter(s => s.at === at.impact).map(s => s.name);
    expect(impact).toContain('hurt');
    expect(impact.some(n => ['clash', 'lanceHit', 'smash', 'arcaneImpact'].includes(n))).toBe(true);
    // The defender falls, then dissolves in its own colour.
    const dissolve = plan.find(s => s.name === 'dissolve')!;
    expect(dissolve.params?.color).toBe('b');
    expect(plan.find(s => s.name === 'fall')!.at).toBeLessThan(at.despawn);
  });

  it('gives every family its own voice', () => {
    const signature = Object.keys(CHOREOGRAPHIES).map(id => {
      const type = PIECES.find(p => choreographyFor(p).id === id)!;
      const { times } = timesFor(type);
      return duelSounds(choreographyFor(type).id, { type, color: 'w' }, { type: 'p', color: 'b' }, times).map(s => s.name).join(' ');
    });
    expect(new Set(signature).size).toBe(signature.length);
  });

  it('casts the arcane bolt so it lands on the impact', () => {
    const { spec, at, times } = timesFor('b');
    const plan = duelSounds(spec.id, { type: 'b', color: 'b' }, { type: 'n', color: 'w' }, times);
    const bolt = plan.find(s => s.name === 'arcaneBolt')!;
    expect(bolt.at + bolt.params!.duration!).toBeCloseTo(at.impact, 6);
    expect(plan.find(s => s.name === 'arcaneCharge')!.at).toBe(at.attack);
    expect(plan.find(s => s.name === 'arcaneImpact')!.params?.color).toBe('b');
  });

  it('weighs a falling golem heaviest', () => {
    expect(Math.max(...Object.values(WEIGHT))).toBe(WEIGHT.r);
  });

  it('schedules Beat-1 parry or ward clash sounds cleanly before the lethal impact (CC-171)', () => {
    const { spec, at, times } = timesFor('p');
    const clashAt = at.attack + 0.15;
    const parryPlan = duelSounds(spec.id, { type: 'p', color: 'w' }, { type: 'p', color: 'b' }, { ...times, clash: clashAt }, { clash: 'parry' });
    expect(parryPlan.find(s => s.name === 'parry')?.at).toBe(clashAt);
    expect(parryPlan.find(s => s.name === 'clash')?.at).toBe(at.impact);
    const wardPlan = duelSounds(spec.id, { type: 'p', color: 'w' }, { type: 'b', color: 'b' }, { ...times, clash: clashAt }, { clash: 'ward' });
    expect(wardPlan.find(s => s.name === 'ward')?.at).toBe(clashAt);
  });
});

describe('travel sounds (CC-080)', () => {
  it('puts footfalls on the landings and nothing after arrival', () => {
    const t = { anticipation: 0.1, travel: 0.6, footfalls: 3 };
    for (const type of PIECES) {
      const sounds = travelSounds(type, 'w', t);
      expect(sounds.length).toBeGreaterThan(0);
      for (const s of sounds) {
        expect(SFX_NAMES).toContain(s.name);
        expect(s.at).toBeGreaterThanOrEqual(0);
        expect(s.at).toBeLessThanOrEqual(t.anticipation + t.travel + 1e-9);
      }
    }
    expect(travelSounds('p', 'w', t).map(s => s.at)).toEqual([0.3, 0.5, 0.7].map(x => expect.closeTo(x, 9)));
    expect(travelSounds('p', 'b', { ...t, footfalls: 0, thrusters: true }).map(s => s.name)).toEqual(['dash', 'land']);
    expect(travelSounds('r', 'w', t).every(s => s.name === 'stepHeavy')).toBe(true);
    expect(travelSounds('n', 'w', t).map(s => s.name)).toEqual(['leap', 'hoof']);
  });
});

describe('sound recipes', () => {
  it('sends every recipe to the hall in a sane amount', () => {
    for (const name of SFX_NAMES) {
      expect(SFX[name].wet).toBeGreaterThanOrEqual(0);
      expect(SFX[name].wet).toBeLessThanOrEqual(0.6);
    }
  });
});

describe('audio settings', () => {
  it('falls back to defaults on missing or broken storage', () => {
    expect(parsePrefs(null)).toEqual(DEFAULT_PREFS);
    expect(parsePrefs('{not json')).toEqual(DEFAULT_PREFS);
    expect(parsePrefs('{"volume":"loud","muted":1}')).toEqual(DEFAULT_PREFS);
  });

  it('keeps stored values and clamps the volume', () => {
    expect(parsePrefs('{"volume":0.25,"muted":true}')).toEqual({ volume: 0.25, muted: true });
    expect(parsePrefs('{"volume":7}').volume).toBe(1);
    expect(parsePrefs('{"volume":-1}').volume).toBe(0);
  });
});
