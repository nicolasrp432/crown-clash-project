import { describe, expect, it } from 'vitest';
import { capturesIn, clashStyleFor, impactDramaFor, pickVariant, slowMotionFor, variantById, VARIANTS, variantsOf, type CaptureFacts } from '../src/combat/variants';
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
    for (let ply = 0; ply < 120; ply++) captures.push(cap(ply, (['p', 'b', 'n', 'r', 'q', 'k'] as const)[ply % 6], `${squares[ply % 8]}2`, `${squares[(ply * 3) % 8]}${(ply % 6) + 2}`));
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

  it('slows the impact of a capture that checks, mates, or slays the enemy Queen (CC-195)', () => {
    expect(slowMotionFor('Qxf7#')).toBeLessThan(slowMotionFor('Bxf7+'));
    expect(slowMotionFor('Bxf7+')).toBeLessThan(1);
    expect(slowMotionFor('Nxd5', 'q')).toBeLessThan(1);
    expect(slowMotionFor('exd5', 'p')).toBe(1);
    // Impact drama scales hit-stop, heavy follow-through and FOV punch with stakes.
    const mate = impactDramaFor('Qxf7#', 'p', 'combo');
    const queen = impactDramaFor('Nxd5', 'q', 'charge');
    const heavy = impactDramaFor('Rxd5', 'r', 'hammer');
    const std = impactDramaFor('exd5', 'p', 'strike');
    expect(mate.fovPunch).toBeLessThan(queen.fovPunch);
    expect(heavy.hitStopMs).toBeGreaterThan(std.hitStopMs);
    expect(heavy.followSlow).toBeLessThan(1);
    expect(std.followSlow).toBeUndefined();
  });

  it('picks matchup-specific clash variants and adapts clash style to the defender (CC-171/172)', () => {
    // Bishop vs Bishop triggers the arcane beam-lock clash; Knight vs Knight triggers the joust.
    expect(pickVariant({ ...cap(6, 'b', 'c4', 'f7'), defender: 'b' }, []).id).toBe('spell-clash');
    expect(pickVariant({ ...cap(6, 'n', 'c3', 'd5'), defender: 'n' }, []).id).toBe('joust');
    expect(pickVariant({ ...cap(6, 'p', 'e4', 'd5'), defender: 'r' }, []).id).toBe('giant-slayer');
    // Clash style adapts dynamically to defender archetype; en-passant ambush stays a surprise strike.
    expect(clashStyleFor(variantById('strike'), 'p')).toBe('parry');
    expect(clashStyleFor(variantById('strike'), 'b')).toBe('ward');
    expect(clashStyleFor(variantById('strike'), 'r')).toBe('brace');
    expect(clashStyleFor(variantById('spell-clash'), 'b')).toBe('beam-lock');
    expect(clashStyleFor(variantById('ambush'), 'p')).toBeUndefined();
  });

  it('gives Pawn, Queen, King and Knight true 2-way struggle exchanges (CC-210)', () => {
    for (const [piece, family] of [['p', 'light-melee'], ['k', 'light-melee'], ['q', 'queen-finisher'], ['n', 'mounted-charge']] as const) {
      const pool = variantsOf(family, piece);
      expect(pool.length).toBeGreaterThanOrEqual(4);
      const exchanges = new Set(pool.map(v => v.exchange).filter(Boolean));
      expect(exchanges.has('counter')).toBe(true);
      expect(exchanges.has('flank') || exchanges.has('vault')).toBe(true);
    }
    expect(variantById('pawn-vault').exchange).toBe('vault');
    expect(variantById('queen-phantom').exchange).toBe('flank');
    expect(variantById('knight-vault').exchange).toBe('vault');
    expect(variantById('royal-clash').exchange).toBe('counter');
  });
});
