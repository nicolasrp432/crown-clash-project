import { describe, expect, it } from 'vitest';
import { buildCueSchedule, CHOREOGRAPHIES, choreographyFor, CAMERA_RETURN } from '../src/combat/choreography';

describe('battle choreography schedule', () => {
  it('maps every attacker type to a family', () => {
    expect(choreographyFor('p').id).toBe('light-melee');
    expect(choreographyFor('k').id).toBe('light-melee');
    expect(choreographyFor('r').id).toBe('heavy-smash');
    expect(choreographyFor('n').id).toBe('mounted-charge');
    expect(choreographyFor('b').id).toBe('arcane');
    expect(choreographyFor('q').id).toBe('queen-finisher');
  });

  it.each(Object.values(CHOREOGRAPHIES))('$id emits each cue exactly once, in order', spec => {
    const schedule = buildCueSchedule(spec, 0.5);
    expect(schedule.map(c => c.cue)).toEqual(['windup', 'attack', 'impact', 'reaction', 'despawn', 'complete']);
    for (let i = 1; i < schedule.length; i++) expect(schedule[i].at).toBeGreaterThan(schedule[i - 1].at);
    expect(schedule[0].at).toBe(0.5);
    expect(schedule.at(-1)!.at - schedule.at(-2)!.at).toBeCloseTo(CAMERA_RETURN);
  });

  it('compresses with a time scale (fast battles) and never starts before zero', () => {
    const spec = CHOREOGRAPHIES['queen-finisher'];
    const fast = buildCueSchedule(spec, -1, 0.5);
    expect(fast[0].at).toBe(0);
    expect(fast.find(c => c.cue === 'impact')!.at).toBeCloseTo(0.425);
  });

  it('can hold despawn so a Defeat clip lands before the fade', () => {
    const spec = CHOREOGRAPHIES['light-melee'];
    const s = buildCueSchedule(spec, 0.4, 1, 1.0);
    const at = Object.fromEntries(s.map(c => [c.cue, c.at]));
    expect(at.despawn - at.impact).toBeCloseTo(1.0);
    expect(at.complete - at.despawn).toBeCloseTo(CAMERA_RETURN);
    expect(s.map(c => c.cue)).toEqual(['windup', 'attack', 'impact', 'reaction', 'despawn', 'complete']);
  });
});
