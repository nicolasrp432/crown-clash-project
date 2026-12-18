import { describe, expect, it } from 'vitest';
import { ARMY_PACK_IDS, ARMY_PACKS, UPCOMING_PACKS, armyPack, assetFor, factionOf, isArmyPackId } from '../src/packs/registry';
import { armyIdFor, defaultSettings, factionNameFor, parseSettings } from '../src/settings';
import { clipMarker, framingFor, impactTime } from '../src/scene/characters/registry';

const ALL_PIECES = ['p', 'k', 'q', 'b', 'n', 'r'] as const;

describe('Modular ArmyPack registry & Mix-and-Match (CC-200..238)', () => {
  it('registers the original and additional playable packs with 6 validated character manifests each', () => {
    expect(ARMY_PACK_IDS).toEqual(expect.arrayContaining([
      'chunky',
      'chunky_orbital',
      'chunky_infernal',
      'chunky_monumental',
      'legends',
      'doomsday',
      'medieval',
      'orbital',
      'infernal',
      'monumental',
    ]));
    expect(UPCOMING_PACKS.length).toBeGreaterThanOrEqual(2);

    for (const id of ARMY_PACK_IDS) {
      const pack = armyPack(id);
      expect(['toy3d', 'classic']).toContain(pack.collection);
      expect(pack.factions.w.name).not.toBe(pack.factions.b.name);
      expect(pack.factions.w.arcaneLight).toMatch(/^#/);
      expect(pack.factions.b.arcaneLight).toMatch(/^#/);

      for (const color of ['w', 'b'] as const) {
        for (const piece of ALL_PIECES) {
          const asset = assetFor(id, piece, color);
          expect(asset).toBeDefined();
          if (asset?.special) expect(asset.manifest.clips[asset.special.clip]).toBeDefined();
          expect(asset!.manifest.triangles).toBeGreaterThan(500);
          expect(asset!.manifest.triangles).toBeLessThanOrEqual(8000);
          expect(asset!.manifest.clips.Idle).toBeDefined();
          expect(asset!.manifest.clips.Move).toBeDefined();
          expect(asset!.manifest.clips.Attack?.impactTime).toBeGreaterThan(0);
          expect(asset!.manifest.clips.Block?.impactTime).toBeGreaterThan(0);
          expect(asset!.manifest.clips.Defeat).toBeDefined();
          expect(asset!.manifest.clips.Victory).toBeDefined();
          expect(impactTime(piece, id, color)).toBeGreaterThan(0);
          expect(clipMarker(piece, 'Block', 'impact', id, color)).toBeGreaterThan(0);
          expect(framingFor(piece, id, color).distance).toBeGreaterThanOrEqual(1.6);
        }
      }
    }
    // Preserved originals & new chunky packs coexist cleanly with distinct URLs!
    expect(assetFor('chunky', 'k', 'w')?.url).toContain('chunky-kingdom');
    expect(assetFor('medieval', 'k', 'w')?.url).toBe('/models/king.glb');
    expect(assetFor('chunky_orbital', 'k', 'w')?.url).toContain('chunky-orbital');
    expect(assetFor('chunky_infernal', 'k', 'w')?.url).toContain('chunky-infernal');
    expect(assetFor('chunky_monumental', 'k', 'w')?.url).toContain('chunky-monumental');
    // Asymmetric check: Doomsday White uses Hero models and Black uses Doom Legion models!
    expect(assetFor('doomsday', 'k', 'w')?.url).toContain('doomsday-heroes');
    expect(assetFor('doomsday', 'k', 'b')?.url).toContain('doomsday-legion');
    expect(assetFor('doomsday', 'q', 'w')?.manifest.asset).toBe('HeroQueen');
    expect(assetFor('doomsday', 'q', 'b')?.manifest.asset).toBe('LegionQueen');
  });

  it('equips twelve dedicated figures for both armies of Leyendas', () => {
    const expected: Record<string, string> = { wp: 'Captain', wn: 'Wolverine', wr: 'Thor', wb: 'Strange', wq: 'Sue', wk: 'Iron', bp: 'Doombot', bn: 'Lancer', bb: 'Oracle', br: 'Bastion', bq: 'Scarlet', bk: 'Doom' };
    for (const side of ['w', 'b'] as const) for (const piece of ALL_PIECES) {
      const current = assetFor('legends', piece, side)!;
      const name = expected[side + piece];
      expect(name).toBeDefined();
      expect(current.manifest.triangles).toBeLessThanOrEqual(8000);
      expect(current.manifest.asset).toBe(name);
      expect(current.url).toMatch(/^\/models\/legends\//);
      expect(current.manifest.materials).toHaveLength(3);
      if (piece === 'k') expect(current.manifest.clips.Check).toBeDefined();
    }
    for (const [piece, clip, attack, special, bones] of [
      ['n','Cleave',12,16,['LanceTip','Mane']],
      ['b','Cast',19,28,['Orb','Cape11']],
      ['r','Bash',14,18,['Core_R','Core_L']],
    ] as const) {
      const m = assetFor('legends', piece, 'b')!.manifest;
      expect(m.bones).toEqual(expect.arrayContaining([...bones]));
      expect(Object.keys(m.clips).sort()).toEqual(['Idle','Move','Attack','Block','Hit','Defeat','Victory',clip].sort());
      for (const [key, frame] of [['Attack',attack], [clip,special], ['Block',9]] as const) {
        expect(clipMarker(piece, key, 'impact', 'legends', 'b')).toBeCloseTo(frame/24);
      }
    }
    expect(clipMarker('b', 'Attack', 'release', 'legends', 'b')).toBeCloseTo(12/24);
    expect(clipMarker('b', 'Cast', 'release', 'legends', 'b')).toBeCloseTo(18/24);
    const bot = assetFor('legends', 'p', 'b')!.manifest;
    expect(bot.triangles).toBeLessThanOrEqual(8000);
    expect(bot.bones).toEqual(expect.arrayContaining(['Jet_R','Jet_L','BootJet_R','BootJet_L','Bolt_R','Bolt_L','Medal_L','Medal_R']));
    expect(Object.keys(bot.clips).sort()).toEqual(['Attack','Bash','Block','Defeat','Hit','Idle','Move','Throw','Victory']);
    for (const [clip, release, impact] of [['Attack',16,23],['Throw',18,26]] as const) {
      expect(clipMarker('p', clip, 'release', 'legends', 'b')).toBeCloseTo(release / 24);
      expect(clipMarker('p', clip, 'impact', 'legends', 'b')).toBeCloseTo(impact / 24);
    }
    expect(clipMarker('p', 'Block', 'impact', 'legends', 'b')).toBeCloseTo(12 / 24);
    expect(clipMarker('p', 'Bash', 'impact', 'legends', 'b')).toBeCloseTo(14 / 24);
    const scarlet = assetFor('legends', 'q', 'b')!.manifest;
    expect(scarlet.triangles).toBeLessThanOrEqual(8000);
    expect(scarlet.bones).toEqual(expect.arrayContaining(['Hex_L','Hex_R','Sigil','Ward','Bolt','Lock04','Cape10']));
    expect(Object.keys(scarlet.clips).sort()).toEqual(['Attack','Block','Cast','Defeat','Hit','Idle','Move','Throw','Victory']);
    for (const [clip, release, impact] of [['Attack',12,18],['Cast',22,34],['Throw',20,26]] as const) {
      expect(clipMarker('q', clip, 'release', 'legends', 'b')).toBeCloseTo(release / 24);
      expect(clipMarker('q', clip, 'impact', 'legends', 'b')).toBeCloseTo(impact / 24);
    }
    expect(clipMarker('q', 'Block', 'impact', 'legends', 'b')).toBeCloseTo(10 / 24);
    const queen = assetFor('legends', 'q', 'w')!.manifest;
    expect(queen.triangles).toBeLessThanOrEqual(8000);
    expect(Object.keys(queen.clips).sort()).toEqual(['Attack','Block','Cast','Defeat','Hit','Idle','Move','Promote','Victory']);
    for (const [clip, release, impact] of [['Attack',12,18],['Cast',13,20],['Promote',52,60]] as const) {
      expect(clipMarker('q', clip, 'release', 'legends', 'w')).toBeCloseTo(release / 24);
      expect(clipMarker('q', clip, 'impact', 'legends', 'w')).toBeCloseTo(impact / 24);
    }
    const bishop = assetFor('legends', 'b', 'w')!.manifest;
    expect(Object.keys(bishop.clips).sort()).toEqual(['Attack', 'Block', 'Cast', 'Defeat', 'Hit', 'Idle', 'Move', 'Victory']);
    expect(clipMarker('b', 'Attack', 'release', 'legends', 'w')).toBeCloseTo(11 / 24);
    expect(impactTime('b', 'legends', 'w')).toBeCloseTo(17 / 24);
    expect(clipMarker('b', 'Cast', 'release', 'legends', 'w')).toBeCloseTo(17 / 24);
    expect(clipMarker('b', 'Cast', 'impact', 'legends', 'w')).toBeCloseTo(26 / 24);
    expect(impactTime('k', 'legends', 'b')).toBeCloseTo(14 / 24);
    expect(impactTime('k', 'legends', 'w')).toBeCloseTo(12 / 24);
    expect(clipMarker('r', 'Throw', 'grab', 'legends', 'w')).toBeCloseTo(26 / 24);
  });

  it('supports independent White and Black army settings (Mix & Match) with safe fallback', () => {
    const base = defaultSettings(false);
    expect(base.whiteArmy).toBe('chunky');
    expect(base.blackArmy).toBe('chunky');

    const mixed = parseSettings(JSON.stringify({ whiteArmy: 'chunky_orbital', blackArmy: 'infernal' }), base);
    expect(mixed.whiteArmy).toBe('chunky_orbital');
    expect(mixed.blackArmy).toBe('infernal');
    expect(armyIdFor('w', mixed)).toBe('chunky_orbital');
    expect(armyIdFor('b', mixed)).toBe('infernal');
    expect(factionNameFor('w', mixed)).toBe('Cadetes Estelares');
    expect(factionNameFor('b', mixed)).toBe('Horda Espectral');
    expect(factionOf('orbital', 'w').name).toBe('Vanguardia Solar');
    expect(factionOf('chunky_infernal', 'w').name).toBe('Calaveras Brasa');
    expect(factionOf('chunky_monumental', 'b').name).toBe('Obsidiana Glacial');
    expect(factionOf('monumental', 'w').name).toBe('Mármol Blanco');

    // Invalid pack ids fall back safely to default.
    const corrupt = parseSettings(JSON.stringify({ whiteArmy: 'unknown-pack', blackArmy: 123 }), base);
    expect(corrupt.whiteArmy).toBe('chunky');
    expect(corrupt.blackArmy).toBe('chunky');
    for (const id of ARMY_PACK_IDS) expect(isArmyPackId(id)).toBe(true);
    expect(isArmyPackId('unknown')).toBe(false);
    expect(Object.keys(ARMY_PACKS)).toEqual([...ARMY_PACK_IDS]);
  });
});
