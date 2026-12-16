import { describe, expect, it } from 'vitest';
import { ARMY_PACK_IDS, ARMY_PACKS, UPCOMING_PACKS, armyPack, assetFor, factionOf, isArmyPackId } from '../src/packs/registry';
import { armyIdFor, defaultSettings, factionNameFor, parseSettings } from '../src/settings';
import { clipMarker, framingFor, impactTime } from '../src/scene/characters/registry';

const ALL_PIECES = ['p', 'k', 'q', 'b', 'n', 'r'] as const;

describe('Modular ArmyPack registry & Mix-and-Match (CC-200..238)', () => {
  it('registers all 9 playable packs (4 Chunky Toy 3D + Doomsday Vinyl + 4 preserved Original editions) with 6 validated character manifests each', () => {
    expect(ARMY_PACK_IDS).toEqual([
      'chunky',
      'chunky_orbital',
      'chunky_infernal',
      'chunky_monumental',
      'doomsday',
      'medieval',
      'orbital',
      'infernal',
      'monumental',
    ]);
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
