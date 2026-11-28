import { beforeEach, describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { replayGame, useGameStore } from '../src/chess/store';

function play(from: string, to: string) {
  useGameStore.getState().select(from as import('chess.js').Square);
  useGameStore.getState().select(to as import('chess.js').Square);
}

beforeEach(() => useGameStore.getState().reset());

describe('rules engine and game state', () => {
  it('starts with the white queen on d1 and black queen on d8', () => {
    const game = replayGame([]);
    expect(game.get('d1')?.type).toBe('q');
    expect(game.get('d1')?.color).toBe('w');
    expect(game.get('d8')?.color).toBe('b');
  });
  it('commits ordinary legal moves', () => {
    play('e2', 'e4');
    expect(useGameStore.getState().history).toEqual(['e4']);
    expect(replayGame(useGameStore.getState().history).turn()).toBe('b');
  });
  it('stages a capture until the correct battle finishes', () => {
    play('e2', 'e4');
    play('d7', 'd5');
    play('e4', 'd5');
    const staged = useGameStore.getState();
    expect(staged.duel?.san).toBe('exd5');
    expect(staged.history).toEqual(['e4', 'd5']);
    staged.finishBattle((staged.duel?.id ?? 0) + 1);
    expect(useGameStore.getState().history).toHaveLength(2);
    staged.finishBattle(staged.duel?.id);
    staged.finishBattle(staged.duel?.id);
    expect(useGameStore.getState().history).toEqual(['e4', 'd5', 'exd5']);
  });
  it('undo during battle cancels it instead of committing', () => {
    play('e2', 'e4'); play('d7', 'd5'); play('e4', 'd5');
    useGameStore.getState().undo();
    expect(useGameStore.getState().duel).toBeNull();
    expect(useGameStore.getState().history).toEqual(['e4', 'd5']);
  });
  it('recognizes en passant correctly, including captured square', () => {
    const game = replayGame(['e4', 'a6', 'e5', 'd5']);
    expect(game.moves({ square: 'e5', verbose: true }).find(m => m.to === 'd6')?.isEnPassant()).toBe(true);
    game.move('exd6');
    expect(game.get('d5')).toBeUndefined();
    expect(game.get('d6')?.color).toBe('w');
  });
  it('supports castling and checkmate', () => {
    const castle = replayGame(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'O-O']);
    expect(castle.get('g1')?.type).toBe('k');
    expect(castle.get('f1')?.type).toBe('r');
    expect(replayGame(['f3', 'e5', 'g4', 'Qh4#']).isCheckmate()).toBe(true);
  });
  it('preserves repetition history', () => {
    const game = replayGame(['Nf3', 'Nf6', 'Ng1', 'Ng8', 'Nf3', 'Nf6', 'Ng1', 'Ng8']);
    expect(game.isThreefoldRepetition()).toBe(true);
  });
  it('promotes to the chosen piece on a legal promotion', () => {
    const game = new Chess('4k3/P7/8/8/8/8/8/4K3 w - - 0 1');
    const moves = game.moves({ square: 'a7', verbose: true }).filter(m => m.to === 'a8');
    expect(moves.map(m => m.promotion).sort()).toEqual(['b', 'n', 'q', 'r']);
    game.move({ from: 'a7', to: 'a8', promotion: 'n' });
    expect(game.get('a8')?.type).toBe('n');
  });
});
