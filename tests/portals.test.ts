import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { activePortals, applyStep, formatPortalStep, legalPortalDestinations, parseStep, pickCpuPortalDestination } from '../src/chess/portals';

describe('Portal Chess (CC-191)', () => {
  it('spawns two distinct empty central portals deterministically and shifts across rounds', () => {
    const p0 = activePortals([]);
    expect(p0).toHaveLength(2);
    expect(p0[0]).not.toBe(p0[1]);
    expect(activePortals([])).toEqual(p0);
    // Same round (1 ply) keeps the same epoch; next full round (2 plies) shifts portals.
    const p2 = activePortals(['e4', 'e5']);
    expect(p2).toHaveLength(2);
    expect(p2).not.toEqual(p0);
    // Every spawned portal must be on an empty central square (ranks 3–6).
    const game = new Chess();
    game.move('e4'); game.move('e5');
    for (const sq of p2) {
      expect(game.get(sq)).toBeUndefined();
      expect(Number(sq[1])).toBeGreaterThanOrEqual(3);
      expect(Number(sq[1])).toBeLessThanOrEqual(6);
    }
  });

  it('parses and applies portal warp steps cleanly with chess.js authority', () => {
    expect(parseStep('Nf3')).toEqual({ san: 'Nf3' });
    expect(parseStep('Nf3@c6')).toEqual({ san: 'Nf3', warpTo: 'c6' });
    expect(formatPortalStep('Nf3', 'c6')).toBe('Nf3@c6');

    const game = new Chess();
    const res = applyStep(game, 'Nf3@c6');
    expect(res.warpTo).toBe('c6');
    expect(game.get('f3')).toBeUndefined();
    expect(game.get('c6')).toEqual({ type: 'n', color: 'w' });
    expect(game.turn()).toBe('b');
  });

  it('forbids warping a pawn to rank 1/8 and forbids leaving your own king in check', () => {
    const game = new Chess();
    game.move('e4');
    const pawnDests = legalPortalDestinations(game, 'e4', 'w');
    expect(pawnDests.every(sq => sq[1] !== '1' && sq[1] !== '8')).toBe(true);
    expect(pawnDests.every(sq => !game.get(sq))).toBe(true);

    // Pinned queen on e2 shielding Ke1 from Re8: moving Qe3 stays on e-file, and warping off e-file exposes Ke1!
    const pinned = new Chess('4r1k1/8/8/8/8/8/4Q3/4K3 w - - 0 1');
    pinned.move('Qe3');
    const safeDests = legalPortalDestinations(pinned, 'e3', 'w');
    // Only squares on the e-file between e1 and e8 (e2, e4, e5, e6, e7) keep Ke1 shielded!
    expect(safeDests.every(sq => sq[0] === 'e')).toBe(true);
    expect(safeDests).not.toContain('a5');
  });

  it('picks a valid tactical destination for the CPU when entering a portal', () => {
    const game = new Chess();
    game.move('Nf3');
    const pick = pickCpuPortalDestination(game, 'f3', 'w');
    expect(pick).toBeTruthy();
    const dests = legalPortalDestinations(game, 'f3', 'w');
    expect(dests).toContain(pick!);
  });
});
