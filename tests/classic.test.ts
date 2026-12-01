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
