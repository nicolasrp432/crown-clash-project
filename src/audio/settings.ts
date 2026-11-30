import { create } from 'zustand';

/** Player audio settings, remembered in this browser (CC-080). */
export type AudioPrefs = { volume: number; muted: boolean };

const KEY = 'crown-clash.audio';
export const DEFAULT_PREFS: AudioPrefs = { volume: 0.7, muted: false };

/** Reads stored settings; anything missing, malformed or out of range falls back to the defaults. */
export function parsePrefs(raw: string | null): AudioPrefs {
  if (!raw) return { ...DEFAULT_PREFS };
  try {
    const data = JSON.parse(raw) as Partial<AudioPrefs>;
    const volume = typeof data.volume === 'number' && Number.isFinite(data.volume) ? Math.min(1, Math.max(0, data.volume)) : DEFAULT_PREFS.volume;
    return { volume, muted: typeof data.muted === 'boolean' ? data.muted : DEFAULT_PREFS.muted };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

function load(): AudioPrefs {
  try { return parsePrefs(globalThis.localStorage?.getItem(KEY) ?? null); } catch { return { ...DEFAULT_PREFS }; }
}

function save(prefs: AudioPrefs) {
  // Private windows and blocked storage: the setting still works for this session.
  try { globalThis.localStorage?.setItem(KEY, JSON.stringify(prefs)); } catch { /* not persisted */ }
}

type AudioSettings = AudioPrefs & {
  setVolume: (volume: number) => void;
  toggleMute: () => void;
};

export const useAudioSettings = create<AudioSettings>((set, get) => ({
  ...load(),
  setVolume(volume) {
    const v = Math.min(1, Math.max(0, volume));
    // Raising the volume from silence also unmutes.
    set({ volume: v, muted: v > 0 ? false : get().muted });
    save({ volume: get().volume, muted: get().muted });
  },
  toggleMute() {
    set({ muted: !get().muted });
    save({ volume: get().volume, muted: get().muted });
  },
}));
