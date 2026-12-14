import { describe, expect, it } from 'vitest';
import { ARMY_PACK_IDS, ARMY_PACKS, UPCOMING_PACKS, armyPack, assetFor, factionOf, isArmyPackId } from '../src/packs/registry';
import { armyIdFor, defaultSettings, factionNameFor, parseSettings } from '../src/settings';
import { clipMarker, framingFor, impactTime } from '../src/scene/characters/registry';

const ALL_PIECES = ['p', 'k', 'q', 'b', 'n', 'r'] as const;

describe('Modular ArmyPack registry & Mix-and-Match (CC-200..202)', () => {
  it('registers all 4 playable packs (medieval, orbital, infernal, monumental) with 6 validated character manifests each', () => {
    expect(ARMY_PACK_IDS).toEqual(['medieval', 'orbital', 'infernal', 'monumental']);
    expect(UPCOMING_PACKS.length).toBeGreaterThanOrEqual(3);

    for (const id of ARMY_PACK_IDS) {
      const pack = armyPack(id);
      expect(pack.factions.w.name).not.toBe(pack.factions.b.name);
      expect(pack.factions.w.arcaneLight).toMatch(/^#/);
      expect(pack.factions.b.arcaneLight).toMatch(/^#/);

      for (const piece of ALL_PIECES) {
        const asset = assetFor(id, piece);
        expect(asset).toBeDefined();
        expect(asset!.manifest.triangles).toBeGreaterThan(500);
        expect(asset!.manifest.triangles).toBeLessThanOrEqual(8000);
        expect(asset!.manifest.clips.Idle).toBeDefined();
        expect(asset!.manifest.clips.Move).toBeDefined();
        expect(asset!.manifest.clips.Attack?.impactTime).toBeGreaterThan(0);
        expect(asset!.manifest.clips.Block?.impactTime).toBeGreaterThan(0);
        expect(asset!.manifest.clips.Defeat).toBeDefined();
        expect(asset!.manifest.clips.Victory).toBeDefined();
        expect(impactTime(piece, id)).toBeGreaterThan(0);
        expect(clipMarker(piece, 'Block', 'impact', id)).toBeGreaterThan(0);
        expect(framingFor(piece, id).distance).toBeGreaterThanOrEqual(1.6);
      }
    }
  });

  it('supports independent White and Black army settings (Mix & Match) with safe fallback', () => {
    const base = defaultSettings(false);
    expect(base.whiteArmy).toBe('medieval');
    expect(base.blackArmy).toBe('medieval');

    const mixed = parseSettings(JSON.stringify({ whiteArmy: 'infernal', blackArmy: 'monumental' }), base);
    expect(mixed.whiteArmy).toBe('infernal');
    expect(mixed.blackArmy).toBe('monumental');
    expect(armyIdFor('w', mixed)).toBe('infernal');
    expect(armyIdFor('b', mixed)).toBe('monumental');
    expect(factionNameFor('w', mixed)).toBe('Legión Brasa');
    expect(factionNameFor('b', mixed)).toBe('Basalto Negro');
    expect(factionOf('orbital', 'w').name).toBe('Vanguardia Solar');
    expect(factionOf('infernal', 'b').name).toBe('Horda Espectral');
    expect(factionOf('monumental', 'w').name).toBe('Mármol Blanco');

    // Invalid pack ids fall back safely to default.
    const corrupt = parseSettings(JSON.stringify({ whiteArmy: 'unknown-pack', blackArmy: 123 }), base);
    expect(corrupt.whiteArmy).toBe('medieval');
    expect(corrupt.blackArmy).toBe('medieval');
    expect(isArmyPackId('orbital')).toBe(true);
    expect(isArmyPackId('infernal')).toBe(true);
    expect(isArmyPackId('monumental')).toBe(true);
    expect(isArmyPackId('unknown')).toBe(false);
    expect(Object.keys(ARMY_PACKS)).toEqual([...ARMY_PACK_IDS]);
  });
});
