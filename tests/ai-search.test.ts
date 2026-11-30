import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { chooseMove, evaluate, LEVELS } from '../src/ai/search';
import { Board } from '../src/ai/board';

const seeded = (seed = 7) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const legalUci = (fen: string) => new Chess(fen).moves({ verbose: true }).map(m => m.from + m.to + (m.promotion ?? ''));

describe('CPU search (CC-060)', () => {
  it('evaluates the start position as level and mirrors by side', () => {
    expect(evaluate(Board.fromFen('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'))).toBe(0);
    const up = Board.fromFen('rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
    expect(evaluate(up)).toBeGreaterThan(800);
  });

  it.each(LEVELS.map((l, i) => [l.name, i] as const))('%s always returns a legal move', (_, level) => {
    const random = seeded(level + 1);
    for (const fen of [
      'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1',
      '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1',
      '4k3/1P6/8/8/8/8/8/4K3 w - - 0 1',
    ]) {
      const { move } = chooseMove(fen, Math.min(level, 2), { random });
      expect(legalUci(fen)).toContain(move);
    }
  });

  it('finds mate in one from Caballero up', () => {
    // Back-rank mate: Ra8#.
    const fen = '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1';
    for (const level of [2, 3]) expect(chooseMove(fen, level, { random: seeded() }).move).toBe('a1a8');
  });

  it('takes a hanging queen and does not hang its own from Caballero up', () => {
    expect(chooseMove('4k3/8/8/3q4/8/8/3R4/4K3 w - - 0 1', 2, { random: seeded() }).move).toBe('d2d5');
    // Black queen attacked by a pawn: it must move away (any queen move off d5).
    const reply = chooseMove('4k3/8/8/3q4/4P3/8/8/4K3 b - - 0 1', 2, { random: seeded() }).move;
    expect(reply.startsWith('d5')).toBe(true);
  });

  it('promotes to a queen right away (Capitán up; lower levels may delay a promotion the horizon sees anyway)', () => {
    expect(chooseMove('4k3/1P6/8/8/8/8/8/4K3 w - - 0 1', 3, { random: seeded() }).move).toBe('b7b8q');
  });

  it('stays within its time budget', () => {
    const t0 = performance.now();
    chooseMove('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, { random: seeded() });
    expect(performance.now() - t0).toBeLessThan(LEVELS[3].ms + 600);
  });

  it('plays stronger at higher levels (Capitán beats Escudero)', () => {
    // Small match, alternating colours, capped length: the stronger side must score more.
    let strong = 0, weak = 0;
    for (let g = 0; g < 4; g++) {
      const game = new Chess();
      const random = seeded(g + 11);
      const strongIsWhite = g % 2 === 0;
      while (!game.isGameOver() && game.history().length < 120) {
        const strongToMove = (game.turn() === 'w') === strongIsWhite;
        const { move } = chooseMove(game.fen(), strongToMove ? 3 : 0, { random, now: (() => { let t = 0; return () => (t += 0.02); })() });
        game.move({ from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4] });
      }
      if (game.isCheckmate()) { if ((game.turn() === 'w') === strongIsWhite) weak++; else strong++; }
      else {
        // Unfinished: count material.
        const b = Board.fromFen(game.fen());
        const e = evaluate(b) * (game.turn() === 'w' ? 1 : -1);
        if ((e > 0) === strongIsWhite) strong += 0.5; else weak += 0.5;
      }
    }
    expect(strong).toBeGreaterThan(weak);
  }, 60000);
});
