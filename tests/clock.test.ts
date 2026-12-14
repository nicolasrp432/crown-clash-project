import { describe, expect, it } from 'vitest';
import { formatClock, initialClock, shouldClockTick, TIME_CONTROLS } from '../src/chess/clock';

describe('chess clocks (CC-190)', () => {
  it('initializes every preset with matching white and black budgets', () => {
    for (const tc of TIME_CONTROLS) {
      expect(initialClock(tc.id)).toEqual({ w: tc.initialMs, b: tc.initialMs });
    }
  });

  it('formats minutes:seconds and tenths below 10 seconds', () => {
    expect(formatClock(600_000)).toBe('10:00');
    expect(formatClock(61_200)).toBe('1:02');
    expect(formatClock(9_450)).toBe('0:09.4');
    expect(formatClock(0)).toBe('0:00.0');
  });

  it('automatically pauses during duels, moves, promotions, menus, puzzles and replays', () => {
    const base = {
      timeControl: 'blitz-3' as const,
      plies: 2,
      phase: 'idle',
      dueling: false,
      promoting: false,
      moving: false,
      concluded: false,
      ending: false,
      menuOpen: false,
      gameOver: false,
      isPuzzle: false,
      replaying: false,
    };
    expect(shouldClockTick(base)).toBe(true);
    expect(shouldClockTick({ ...base, phase: 'selecting' })).toBe(true);
    expect(shouldClockTick({ ...base, phase: 'portaling' })).toBe(true);
    expect(shouldClockTick({ ...base, timeControl: 'none' })).toBe(false);
    expect(shouldClockTick({ ...base, plies: 0 })).toBe(false);
    expect(shouldClockTick({ ...base, dueling: true })).toBe(false);
    expect(shouldClockTick({ ...base, phase: 'battling' })).toBe(false);
    expect(shouldClockTick({ ...base, moving: true })).toBe(false);
    expect(shouldClockTick({ ...base, promoting: true })).toBe(false);
    expect(shouldClockTick({ ...base, menuOpen: true })).toBe(false);
    expect(shouldClockTick({ ...base, isPuzzle: true })).toBe(false);
    expect(shouldClockTick({ ...base, replaying: true })).toBe(false);
  });
});
