import { create } from 'zustand';
import { onProfileSwitch, scopedKey, useProfiles } from './profiles';
import { SCENE_IDS, type SceneId } from './scene/themes';

/**
 * Game settings (CC-020, CC-122), remembered in this browser:
 * - battles: full cinematic duels, quick ones (same staging, 1.7× faster) or none (the capture
 *   plays out on the board without the camera taking over);
 * - quality: render resolution and shadows;
 * - hints: mark the legal destinations of the selected piece;
 * - coordinates: files and ranks engraved on the frame;
 * - rotate: in a two-player game the view turns to whoever is to move;
 * - haptics: a short vibration on blows and checks (phones that support it);
 * - pieces: the animated characters, or classic turned pieces with no characters and no duels (F12);
 * - scene: where the game is played (F13, src/scene/themes.ts).
 * Each profile keeps its own settings (F11); the guest keeps the original key.
 */
export type BattleMode = 'full' | 'quick' | 'off';
export type Quality = 'high' | 'balanced' | 'low';
export type PieceStyle = 'heroes' | 'classic';
export type Settings = { battles: BattleMode; quality: Quality; hints: boolean; coordinates: boolean; rotate: boolean; haptics: boolean; pieces: PieceStyle; scene: SceneId };
const KEYS = ['battles', 'quality', 'hints', 'coordinates', 'rotate', 'haptics', 'pieces', 'scene'] as const;

const KEY = 'crown-clash.settings';

/** Phones and tablets start on balanced quality; desktops on high. */
export function defaultSettings(coarse = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches): Settings {
  return { battles: 'full', quality: coarse ? 'balanced' : 'high', hints: true, coordinates: true, rotate: false, haptics: true, pieces: 'heroes', scene: 'reino' };
}

export function parseSettings(raw: string | null, fallback: Settings = defaultSettings(false)): Settings {
  try {
    const data = raw ? JSON.parse(raw) as Partial<Settings> : {};
    const flag = (k: 'hints' | 'coordinates' | 'rotate' | 'haptics') => typeof data[k] === 'boolean' ? data[k] as boolean : fallback[k];
    return {
      battles: data.battles === 'quick' || data.battles === 'off' || data.battles === 'full' ? data.battles : fallback.battles,
      quality: data.quality === 'balanced' || data.quality === 'low' || data.quality === 'high' ? data.quality : fallback.quality,
      hints: flag('hints'), coordinates: flag('coordinates'), rotate: flag('rotate'), haptics: flag('haptics'),
      pieces: data.pieces === 'classic' || data.pieces === 'heroes' ? data.pieces : fallback.pieces,
      scene: SCENE_IDS.includes(data.scene as SceneId) ? data.scene as SceneId : fallback.scene,
    };
  } catch {
    return { ...fallback };
  }
}

/** Classic pieces have no characters: captures play on the board, never as duels. */
export function battleModeOf(s: Pick<Settings, 'battles' | 'pieces'>): BattleMode {
  return s.pieces === 'classic' ? 'off' : s.battles;
}
/** The battle mode in force right now. */
export const currentBattles = (): BattleMode => battleModeOf(useSettings.getState());
export const isClassic = (): boolean => useSettings.getState().pieces === 'classic';

/** How fast a duel plays in each battle mode. */
export const BATTLE_SPEED: Readonly<Record<BattleMode, number>> = { full: 1, quick: 1.7, off: 1 };

/** Render settings per quality level. */
export const QUALITY: Readonly<Record<Quality, { dpr: [number, number]; shadows: number; env: number }>> = {
  high: { dpr: [1, 1.75], shadows: 2048, env: 128 },
  balanced: { dpr: [1, 1.35], shadows: 1024, env: 64 },
  low: { dpr: [1, 1], shadows: 0, env: 32 },
};

const settingsKey = () => scopedKey(KEY, useProfiles.getState().active);

function load(): Settings {
  try { return parseSettings(globalThis.localStorage?.getItem(settingsKey()) ?? null, defaultSettings()); } catch { return defaultSettings(); }
}

type SettingsStore = Settings & { set: (patch: Partial<Settings>) => void };

export const useSettings = create<SettingsStore>((set, get) => ({
  ...load(),
  set(patch) {
    set(patch);
    const state = get();
    const saved = Object.fromEntries(KEYS.map(k => [k, state[k]]));
    try { globalThis.localStorage?.setItem(settingsKey(), JSON.stringify(saved)); } catch { /* not persisted */ }
  },
}));

// Signing in or out brings that player's own settings.
onProfileSwitch(() => useSettings.setState(load()));
