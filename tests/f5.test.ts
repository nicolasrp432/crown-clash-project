import { beforeEach, describe, expect, it } from 'vitest';
import { isCpuTurn, useGameStore } from '../src/chess/store';
import { parseSaved, resumable } from '../src/chess/persist';
import { parseSettings, defaultSettings } from '../src/settings';
import { capturedBy } from '../src/ui/MoveHistory';

const store = useGameStore.getState;

describe('playing against the CPU (CC-061)', () => {
  beforeEach(() => store().newGame({ kind: 'cpu', human: 'w', level: 2 }));

  it('knows whose turn belongs to the CPU', () => {
    expect(isCpuTurn(store().mode, [])).toBe(false);
    expect(isCpuTurn(store().mode, ['e4'])).toBe(true);
    expect(isCpuTurn({ kind: 'local' }, ['e4'])).toBe(false);
  });

  it("does not let the player move the CPU's pieces, nor the CPU move out of turn", () => {
    store().loadGame(['e4'], store().mode);
    store().select('e7');
    expect(store().selected).toBeNull();
    store().cpuPlay('e7', 'e5');
    expect(store().history).toEqual(['e4', 'e5']);
    store().cpuPlay('d2', 'd4');                       // White is the player: ignored
    expect(store().history).toEqual(['e4', 'e5']);
  });

  it('undoes the reply and the move together, so the player is to move again', () => {
    store().loadGame(['e4', 'e5', 'Nf3', 'Nc6'], store().mode);
    store().undo();
    expect(store().history).toEqual(['e4', 'e5']);
    // While the CPU is thinking (its turn), undo takes back only the player's move.
    store().loadGame(['e4', 'e5', 'Nf3'], store().mode);
    store().undo();
    expect(store().history).toEqual(['e4', 'e5']);
  });

  it('clamps the level and keeps two-player games untouched', () => {
    store().setLevel(9);
    expect(store().mode).toMatchObject({ level: 4 });
    store().setLevel(-3);
    expect(store().mode).toMatchObject({ level: 0 });
    store().newGame({ kind: 'local' });
    store().setLevel(3);
    expect(store().mode).toEqual({ kind: 'local' });
  });
});

describe('saved game (CC-021)', () => {
  const save = (history: unknown, mode: unknown = { kind: 'local' }) => JSON.stringify({ v: 1, history, mode, savedAt: 1 });

  it('restores a valid game', () => {
    const saved = parseSaved(save(['e4', 'e5', 'Nf3'], { kind: 'cpu', human: 'b', level: 3 }));
    expect(saved?.history).toEqual(['e4', 'e5', 'Nf3']);
    expect(saved?.mode).toEqual({ kind: 'cpu', human: 'b', level: 3 });
    expect(resumable(saved)).toBe(true);
  });

  it('keeps only the legal prefix of a tampered history', () => {
    expect(parseSaved(save(['e4', 'e5', 'Ke3', 'Nf3']))?.history).toEqual(['e4', 'e5']);
    expect(parseSaved(save(['e4', 42, 'e5']))?.history).toEqual(['e4']);
  });

  it('rejects broken saves and does not offer finished games', () => {
    expect(parseSaved('{oops')).toBeNull();
    expect(parseSaved(save(['e4'], { kind: 'online' }))).toBeNull();
    expect(parseSaved(JSON.stringify({ v: 2, history: [], mode: { kind: 'local' } }))).toBeNull();
    expect(resumable(parseSaved(save([])))).toBe(false);
    expect(resumable(parseSaved(save(['f3', 'e5', 'g4', 'Qh4#'])))).toBe(false);
  });
});

describe('settings and captures (CC-020)', () => {
  it('parses settings with safe fallbacks', () => {
    expect(parseSettings(null)).toEqual(defaultSettings(false));
    expect(parseSettings('{"battles":"quick","quality":"low"}')).toEqual({ ...defaultSettings(false), battles: 'quick', quality: 'low' });
    // F10 toggles: booleans only, older saves get the defaults.
    expect(parseSettings('{"hints":false,"rotate":true,"haptics":"yes"}')).toMatchObject({ hints: false, rotate: true, haptics: true, coordinates: true, cameraLock: false });
    expect(parseSettings('{"cameraLock":true}')).toMatchObject({ cameraLock: true });
    expect(parseSettings('{"battles":"fast","quality":"ultra"}')).toEqual(defaultSettings(false));
    expect(parseSettings('{"scene":"cripta"}').scene).toBe('cripta');
    expect(parseSettings('{"scene":"santuario"}').scene).toBe('santuario');
    expect(parseSettings('{"scene":"orbital"}').scene).toBe('orbital');
    expect(defaultSettings(true).quality).toBe('balanced');
    expect(defaultSettings(true).cameraLock).toBe(true);
    expect(defaultSettings(false).cameraLock).toBe(false);
  });

  it('lists what each side has taken, most valuable first', () => {
    expect(capturedBy(['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qxa2', 'Rxa2'])).toEqual({ w: ['q', 'p'], b: ['p', 'p'] });
  });
});

describe('draw offers to the CPU (CC-123)', async () => {
  const { cpuAcceptsDraw } = await import('../src/ai/drawOffer');
  it('accepts in a level position and refuses when it is clearly better', () => {
    expect(cpuAcceptsDraw(['e4', 'e5'], 'b', 2)).toBe(true);
    // White has given up the queen: Black (the CPU) is winning and keeps playing.
    expect(cpuAcceptsDraw(['e4', 'e5', 'Qh5', 'Nc6', 'Qxf7+', 'Kxf7'], 'b', 2)).toBe(false);
    // The same position from White's side (CPU losing): it takes the draw.
    expect(cpuAcceptsDraw(['e4', 'e5', 'Qh5', 'Nc6', 'Qxf7+', 'Kxf7'], 'w', 2)).toBe(true);
  });
});
