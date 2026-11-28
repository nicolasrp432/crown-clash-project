import { beforeEach, describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { replayGame, useGameStore } from '../src/chess/store';

type Sq = import('chess.js').Square;
/** Plays a move and, like the scene would, finishes its quiet-move animation. */
function play(from: string, to: string) {
  useGameStore.getState().select(from as Sq);
  useGameStore.getState().select(to as Sq);
  const { motion } = useGameStore.getState();
  if (motion) useGameStore.getState().completeMotion(motion.id);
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

describe('turn phases and battle cues', () => {
  it('locks input while a quiet move animates, then returns to idle', () => {
    const s = () => useGameStore.getState();
    s().select('e2' as Sq);
    expect(s().phase).toBe('selecting');
    s().select('e4' as Sq);
    expect(s().phase).toBe('moving');
    expect(s().history).toEqual(['e4']); // logical position already committed
    s().select('e7' as Sq);
    expect(s().selected).toBeNull(); // input ignored while moving
    s().completeMotion(s().motion!.id + 99); // stale id ignored
    expect(s().phase).toBe('moving');
    s().completeMotion(s().motion!.id);
    expect(s().phase).toBe('idle');
  });

  it('walks moving → battling → resolving → idle and commits exactly once at despawn', () => {
    const s = () => useGameStore.getState();
    play('e2', 'e4'); play('d7', 'd5'); play('e4', 'd5');
    const id = s().duel!.id;
    expect(s().phase).toBe('moving');
    s().battleCue(id, 'windup');
    expect(s().phase).toBe('battling');
    s().battleCue(id, 'impact');
    s().battleCue(id + 1, 'despawn'); // stale duel id
    expect(s().history).toEqual(['e4', 'd5']);
    s().battleCue(id, 'despawn');
    s().battleCue(id, 'despawn');
    expect(s().phase).toBe('resolving');
    expect(s().history).toEqual(['e4', 'd5', 'exd5']);
    s().select('d8' as Sq);
    expect(s().selected).toBeNull(); // still locked while resolving
    s().battleCue(id, 'complete');
    expect(s().phase).toBe('idle');
    expect(s().duel).toBeNull();
    s().finishBattle(id); // late skip after completion is a no-op
    expect(s().history).toEqual(['e4', 'd5', 'exd5']);
  });

  it('skip during resolving does not commit twice', () => {
    const s = () => useGameStore.getState();
    play('e2', 'e4'); play('d7', 'd5'); play('e4', 'd5');
    const id = s().duel!.id;
    s().battleCue(id, 'despawn');
    s().finishBattle(id);
    expect(s().history).toEqual(['e4', 'd5', 'exd5']);
    expect(s().phase).toBe('idle');
  });

  it('undo after the capture committed reverts the capture', () => {
    const s = () => useGameStore.getState();
    play('e2', 'e4'); play('d7', 'd5'); play('e4', 'd5');
    s().battleCue(s().duel!.id, 'despawn');
    s().undo();
    expect(s().history).toEqual(['e4', 'd5']);
    expect(s().duel).toBeNull();
    expect(s().phase).toBe('idle');
  });

  it('reset during a duel cancels it and ignores its late cues', () => {
    const s = () => useGameStore.getState();
    play('e2', 'e4'); play('d7', 'd5'); play('e4', 'd5');
    const id = s().duel!.id;
    s().reset();
    s().battleCue(id, 'despawn');
    s().battleCue(id, 'complete');
    expect(s().history).toEqual([]);
    expect(s().phase).toBe('idle');
  });

  it('promotion capture stages a duel with the promoted SAN', () => {
    const s = () => useGameStore.getState();
    for (const [f, t] of [['a2','a4'],['h7','h6'],['a4','a5'],['h6','h5'],['a5','a6'],['h5','h4'],['a6','b7'],['h4','h3']]) {
      play(f, t);
      const d = s().duel; if (d) s().finishBattle(d.id);
    }
    s().select('b7' as Sq); s().select('a8' as Sq);
    expect(s().phase).toBe('promoting');
    s().choosePromotion('n');
    expect(s().duel?.san).toBe('bxa8=N');
    s().finishBattle(s().duel!.id);
    expect(s().history.at(-1)).toBe('bxa8=N');
  });
});
