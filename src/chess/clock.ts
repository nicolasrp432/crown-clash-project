import type { Color } from 'chess.js';

/**
 * Chess clocks / time controls (CC-190).
 * Golden rule of Crown & Clash: the clock pauses automatically while a duel, travel animation,
 * promotion choice or start menu is active, so visual spectacles never cost a player on time.
 */
export type TimeControlId = 'none' | 'bullet-1' | 'bullet-2' | 'blitz-3' | 'blitz-5' | 'rapid-10' | 'rapid-15';

export type TimeControl = {
  id: TimeControlId;
  label: string;
  short: string;
  initialMs: number;
  incrementMs: number;
};

export const TIME_CONTROLS: readonly TimeControl[] = [
  { id: 'none', label: 'Sin reloj', short: '∞', initialMs: 0, incrementMs: 0 },
  { id: 'bullet-1', label: 'Bala · 1+0', short: '1+0', initialMs: 60_000, incrementMs: 0 },
  { id: 'bullet-2', label: 'Bala · 2+1', short: '2+1', initialMs: 120_000, incrementMs: 1_000 },
  { id: 'blitz-3', label: 'Blitz · 3+2', short: '3+2', initialMs: 180_000, incrementMs: 2_000 },
  { id: 'blitz-5', label: 'Blitz · 5+0', short: '5+0', initialMs: 300_000, incrementMs: 0 },
  { id: 'rapid-10', label: 'Rápida · 10+0', short: '10+0', initialMs: 600_000, incrementMs: 0 },
  { id: 'rapid-15', label: 'Rápida · 15+10', short: '15+10', initialMs: 900_000, incrementMs: 10_000 },
];

export const TIME_CONTROL_IDS: readonly TimeControlId[] = TIME_CONTROLS.map(t => t.id);

export function timeControlById(id: TimeControlId): TimeControl {
  return TIME_CONTROLS.find(t => t.id === id) ?? TIME_CONTROLS[0];
}

export type ClockState = Record<Color, number>;

export function initialClock(id: TimeControlId): ClockState {
  const tc = timeControlById(id);
  return { w: tc.initialMs, b: tc.initialMs };
}

/** Formats remaining milliseconds: `MM:SS`, switching to `0:09.4` under 10 seconds. */
export function formatClock(ms: number): string {
  const clamped = Math.max(0, ms);
  if (clamped < 10_000) {
    const secs = Math.floor(clamped / 1000);
    const tenths = Math.floor((clamped % 1000) / 100);
    return `0:0${secs}.${tenths}`;
  }
  const totalSec = Math.ceil(clamped / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export type ClockTickGuard = {
  timeControl: TimeControlId;
  plies: number;
  phase: string;
  dueling: boolean;
  promoting: boolean;
  moving: boolean;
  concluded: boolean;
  ending: boolean;
  menuOpen: boolean;
  gameOver: boolean;
  isPuzzle: boolean;
  replaying: boolean;
};

/** True only when a player is actively thinking on their turn (never during duels or animations). */
export function shouldClockTick(g: ClockTickGuard): boolean {
  if (g.timeControl === 'none' || g.isPuzzle || g.replaying) return false;
  if (g.plies === 0 || g.concluded || g.ending || g.menuOpen || g.gameOver) return false;
  if (g.dueling || g.promoting || g.moving) return false;
  return g.phase === 'idle' || g.phase === 'selecting' || g.phase === 'portaling';
}
