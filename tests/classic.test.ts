import { describe, expect, it } from 'vitest';
import { battleModeOf, defaultSettings, parseSettings } from '../src/settings';

describe('classic pieces (F12)', () => {
  it('start with the characters, and remember the choice', () => {
    expect(defaultSettings(false).pieces).toBe('heroes');
    expect(parseSettings(JSON.stringify({ pieces: 'classic' })).pieces).toBe('classic');
    expect(parseSettings(JSON.stringify({ pieces: 'robots' })).pieces).toBe('heroes');
  });

  it('never stage duels: captures play on the board whatever the battle setting says', () => {
    expect(battleModeOf({ pieces: 'classic', battles: 'full' })).toBe('off');
    expect(battleModeOf({ pieces: 'heroes', battles: 'quick' })).toBe('quick');
  });
});

describe('scenes (F13)', () => {
  it('start in the stone hall, remember the station, and ignore unknown scenes', async () => {
    const { SCENES, SCENE_IDS } = await import('../src/scene/themes');
    expect(defaultSettings(false).scene).toBe('reino');
    expect(parseSettings(JSON.stringify({ scene: 'orbital' })).scene).toBe('orbital');
    expect(parseSettings(JSON.stringify({ scene: 'luna' })).scene).toBe('reino');
    for (const id of SCENE_IDS) {
      const s = SCENES[id];
      expect(s.id).toBe(id);
      // Every scene dresses both armies of the classic set and names its sounds.
      expect(s.classic.w.body.color).toMatch(/^#/);
      expect(s.classic.b.accent.color).toMatch(/^#/);
      expect(['place', 'dock']).toContain(s.sounds.place);
    }
  });
});
