import { describe, expect, it } from 'vitest';
import { capturesIn, pickVariant, slowMotionFor, VARIANTS, variantsOf, type CaptureFacts } from '../src/combat/variants';
import { CHOREOGRAPHIES } from '../src/combat/choreography';

const cap = (ply: number, attacker: CaptureFacts['attacker'], from = 'e4', to = 'd5', enPassant = false): CaptureFacts =>
  ({ ply, san: `${attacker}x${to}`, from, to, attacker, enPassant });

describe('duel variants (CC-110)', () => {
  it('every family has at least two random variants and ids are unique', () => {
    for (const family of Object.keys(CHOREOGRAPHIES)) expect(variantsOf(family as never).length).toBeGreaterThanOrEqual(2);
    for (const piece of ['p', 'n', 'b', 'r', 'q', 'k'] as const) expect(variantsOf(CHOREOGRAPHIES[({ p: 'light-melee', k: 'light-melee', n: 'mounted-charge', b: 'arcane', r: 'heavy-smash', q: 'queen-finisher' } as const)[piece]].id, piece).length).toBeGreaterThanOrEqual(2);
    // The shield bash is the pawn's, the cleave the king's.
    expect(variantsOf('light-melee', 'k').map(v => v.id)).not.toContain('shield-bash');
    expect(variantsOf('light-melee', 'p').map(v => v.id)).not.toContain('royal-cleave');
    expect(new Set(VARIANTS.map(v => v.id)).size).toBe(VARIANTS.length);
  });

  it('is deterministic: the same capture in the same game gets the same variant', () => {
    const earlier = [cap(3, 'b', 'c4', 'f7')];
    const c = cap(9, 'b', 'g5', 'f6');
    expect(pickVariant(c, earlier).id).toBe(pickVariant(c, earlier).id);
  });

  it('never repeats the previous variant of the same piece type', () => {
    const captures: CaptureFacts[] = [];
    const squares = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    for (let ply = 0; ply < 60; ply++) captures.push(cap(ply, (['p', 'b', 'n', 'r', 'q', 'k'] as const)[ply % 6], `${squares[ply % 8]}2`, `${squares[(ply * 3) % 8]}${(ply % 6) + 2}`));
    const lastOf = new Map<string, string>();
    const seen = new Map<string, Set<string>>();
    captures.forEach((c, i) => {
      const v = pickVariant(c, captures.slice(0, i));
      expect(lastOf.get(c.attacker)).not.toBe(v.id);
      expect(!v.pieces || v.pieces.includes(c.attacker)).toBe(true);
      lastOf.set(c.attacker, v.id);
      seen.set(c.attacker, (seen.get(c.attacker) ?? new Set()).add(v.id));
    });
    // Over a long game every random variant of every piece shows up.
    for (const [piece, ids] of seen) {
      const family = VARIANTS.find(v => ids.has(v.id))!.family;
      expect(ids.size).toBe(variantsOf(family, piece as never).length);
    }
  });

  it('en passant is always the ambush', () => {
    expect(pickVariant(cap(4, 'p', 'e5', 'd6', true), []).id).toBe('ambush');
  });

  it('reads captures from a game, en passant included', () => {
    const facts = capturesIn(['e4', 'a6', 'e5', 'd5', 'exd6', 'cxd6', 'Bxa6']);
    expect(facts.map(f => [f.ply, f.attacker, f.enPassant])).toEqual([[4, 'p', true], [5, 'p', false], [6, 'b', false]]);
  });

  it('slows the impact of a capture that checks or mates', () => {
    expect(slowMotionFor('Qxf7#')).toBeLessThan(slowMotionFor('Bxf7+'));
    expect(slowMotionFor('Bxf7+')).toBeLessThan(1);
    expect(slowMotionFor('exd5')).toBe(1);
  });
});
