import { describe, expect, it } from 'vitest';
import { outcomeOf } from '../src/chess/outcome';
import { replayGame, useGameStore } from '../src/chess/store';

// Sam Loyd's ten-move stalemate.
const STALEMATE = ['e3', 'a5', 'Qh5', 'Ra6', 'Qxa5', 'h5', 'h4', 'Rah6', 'Qxc7', 'f6', 'Qxd7+', 'Kf7', 'Qxb7', 'Qd3', 'Qxb8', 'Qh7', 'Qxc8', 'Kg6', 'Qe6'];

describe('game outcome (CC-044)', () => {
  it('is null while the game goes on', () => {
    expect(outcomeOf(replayGame([]))).toBeNull();
    expect(outcomeOf(replayGame(['e4', 'e5', 'Qh5']))).toBeNull();
  });

  it('names the winner of a checkmate', () => {
    expect(outcomeOf(replayGame(['f3', 'e5', 'g4', 'Qh4#']))).toEqual({ kind: 'checkmate', winner: 'b' });
    expect(outcomeOf(replayGame(['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6', 'Qxf7#']))).toEqual({ kind: 'checkmate', winner: 'w' });
  });

  it('tells a stalemate from other draws', () => {
    expect(outcomeOf(replayGame(STALEMATE))).toEqual({ kind: 'draw', reason: 'stalemate' });
    const shuffle = ['Nf3', 'Nf6', 'Ng1', 'Ng8', 'Nf3', 'Nf6', 'Ng1', 'Ng8'];
    expect(outcomeOf(replayGame(shuffle))).toEqual({ kind: 'draw', reason: 'threefold' });
  });
});

describe('store ending', () => {
  const setHistory = (history: string[]) => useGameStore.setState({ history, duel: null, phase: 'idle', ending: null });

  it('announces once, with the plies and the final move', () => {
    setHistory(['f3', 'e5', 'g4', 'Qh4#']);
    useGameStore.getState().announceEnding();
    const ending = useGameStore.getState().ending;
    expect(ending).toEqual({ kind: 'checkmate', winner: 'b', plies: 4, lastMove: 'Qh4#' });
    useGameStore.getState().announceEnding();
    expect(useGameStore.getState().ending).toBe(ending);
  });

  it('stays silent for an unfinished game', () => {
    setHistory(['e4']);
    useGameStore.getState().announceEnding();
    expect(useGameStore.getState().ending).toBeNull();
  });

  it('is cleared by undo and by reset', () => {
    setHistory(['f3', 'e5', 'g4', 'Qh4#']);
    useGameStore.getState().announceEnding();
    useGameStore.getState().undo();
    expect(useGameStore.getState().ending).toBeNull();
    expect(useGameStore.getState().history).toEqual(['f3', 'e5', 'g4']);
    setHistory(['f3', 'e5', 'g4', 'Qh4#']);
    useGameStore.getState().announceEnding();
    useGameStore.getState().reset();
    expect(useGameStore.getState().ending).toBeNull();
  });
});
