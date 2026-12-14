import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { PUZZLES } from '../src/modes/puzzles';

describe('tactical puzzles (CC-192)', () => {
  it('has 20 unique puzzles and every single solution is 100% legal in chess.js', () => {
    expect(PUZZLES.length).toBe(20);
    expect(new Set(PUZZLES.map(p => p.id)).size).toBe(20);

    for (const p of PUZZLES) {
      const game = new Chess(p.fen);
      expect(p.solution.length).toBeGreaterThanOrEqual(1);
      for (const san of p.solution) {
        const m = game.move(san);
        expect(m, `${p.id}: illegal move ${san}`).toBeTruthy();
      }
      if (p.category === 'mate-1' || p.category === 'mate-2') {
        expect(game.isCheckmate(), `${p.id}: expected checkmate after ${p.solution.join(' ')}`).toBe(true);
      }
    }
  });
});
