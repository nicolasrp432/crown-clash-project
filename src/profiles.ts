import { create } from 'zustand';
import type { PieceSymbol } from 'chess.js';
import type { Outcome } from './chess/outcome';
import type { GameMode } from './chess/store';

/**
 * Player profiles (F11), kept on this device. Several people can share a browser, each with their
 * own name and crest, settings, game in progress and record. Nobody signed in plays as the guest,
 * whose data lives under the original keys (so games saved before profiles existed are the guest's).
 *
 * This is not an account: there is no password and nothing leaves the browser. Profiles that follow
 * you across devices need the online service of F8 (docs/ONLINE_PLAN.md); this shape is what would
 * migrate there.
 */
export type Crest = PieceSymbol;
export type Record3 = { won: number; lost: number; drawn: number };
export type ProfileStats = {
  /** Against the CPU, per level (0–4). */
  cpu: Record3[];
  /** Two-player games finished at this device. */
  local: number;
};
export type Profile = {
  id: string;
  name: string;
  crest: Crest;
  /** Index into PROFILE_COLORS. */
  color: number;
  createdAt: number;
  stats: ProfileStats;
  /** Games already counted (newest last), so an ending is recorded once. */
  counted: string[];
};
type Directory = { v: 1; profiles: Profile[]; active: string | null };

export const MAX_PROFILES = 8;
export const NAME_MAX = 18;
export const CRESTS: readonly Crest[] = ['k', 'q', 'r', 'b', 'n', 'p'];
export const PROFILE_COLORS: readonly string[] = ['#d9a85b', '#5fc9cf', '#c2645a', '#8bbf6a', '#a98bd8', '#e3d6bd'];
const LEVELS = 5;
const KEEP_COUNTED = 30;
const KEY = 'crown-clash.profiles';

const emptyStats = (): ProfileStats => ({ cpu: Array.from({ length: LEVELS }, () => ({ won: 0, lost: 0, drawn: 0 })), local: 0 });
const count = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);

/** Trims and collapses spaces; null when nothing usable is left. */
export function cleanName(raw: string): string | null {
  const name = raw.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX).trim();
  return name ? name : null;
}

/** Parses the stored directory; anything malformed is dropped, never thrown. */
export function parseDirectory(raw: string | null): Directory {
  const empty: Directory = { v: 1, profiles: [], active: null };
  if (!raw) return empty;
  try {
    const data = JSON.parse(raw) as Partial<Directory>;
    if (!Array.isArray(data.profiles)) return empty;
    const profiles: Profile[] = [];
    for (const p of data.profiles as Partial<Profile>[]) {
      const name = typeof p?.name === 'string' ? cleanName(p.name) : null;
      if (!name || typeof p.id !== 'string' || !/^[a-z0-9]{4,16}$/.test(p.id) || profiles.some(o => o.id === p.id)) continue;
      const stats = emptyStats();
      const cpu = Array.isArray(p.stats?.cpu) ? p.stats.cpu : [];
      stats.cpu.forEach((r, i) => { r.won = count(cpu[i]?.won); r.lost = count(cpu[i]?.lost); r.drawn = count(cpu[i]?.drawn); });
      stats.local = count(p.stats?.local);
      profiles.push({
        id: p.id, name,
        crest: CRESTS.includes(p.crest as Crest) ? p.crest as Crest : 'k',
        color: Number.isInteger(p.color) && (p.color as number) >= 0 && (p.color as number) < PROFILE_COLORS.length ? p.color as number : 0,
        createdAt: count(p.createdAt), stats,
        counted: Array.isArray(p.counted) ? p.counted.filter((c): c is string => typeof c === 'string').slice(-KEEP_COUNTED) : [],
      });
      if (profiles.length === MAX_PROFILES) break;
    }
    const active = profiles.some(p => p.id === data.active) ? data.active as string : null;
    return { v: 1, profiles, active };
  } catch {
    return empty;
  }
}

/** The storage key for `base` under a profile; the guest keeps the original key. */
export function scopedKey(base: string, profileId: string | null): string {
  return profileId ? `${base}@${profileId}` : base;
}

/** What a finished game counts as for the player of this device, or null if it is not counted. */
export function resultFor(outcome: Outcome, mode: GameMode): { level: number; result: keyof Record3 } | { local: true } {
  if (mode.kind === 'local') return { local: true };
  if (outcome.kind === 'draw') return { level: mode.level, result: 'drawn' };
  return { level: mode.level, result: outcome.winner === mode.human ? 'won' : 'lost' };
}

/** Adds one finished game to the stats (pure). */
export function addResult(stats: ProfileStats, outcome: Outcome, mode: GameMode): ProfileStats {
  const r = resultFor(outcome, mode);
  if ('local' in r) return { ...stats, local: stats.local + 1 };
  const cpu = stats.cpu.map((row, i) => (i === r.level ? { ...row, [r.result]: row[r.result] + 1 } : row));
  return { ...stats, cpu };
}

/** Totals against the CPU, and the strongest level beaten (−1 if none). */
export function summary(stats: ProfileStats): Record3 & { best: number; local: number } {
  const total = stats.cpu.reduce((t, r) => ({ won: t.won + r.won, lost: t.lost + r.lost, drawn: t.drawn + r.drawn }), { won: 0, lost: 0, drawn: 0 });
  let best = -1;
  stats.cpu.forEach((r, i) => { if (r.won > 0) best = i; });
  return { ...total, best, local: stats.local };
}

const newId = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0');

function load(): Directory {
  try { return parseDirectory(globalThis.localStorage?.getItem(KEY) ?? null); } catch { return parseDirectory(null); }
}

type ProfileStore = Directory & {
  /** Creates a profile; returns its id, or null (bad name, or the device already has the maximum). */
  create: (name: string, crest: Crest, color: number) => string | null;
  update: (id: string, patch: Partial<Pick<Profile, 'name' | 'crest' | 'color'>>) => void;
  /** Deletes the profile and everything it kept on this device. */
  remove: (id: string) => void;
  signIn: (id: string | null) => void;
  signOut: () => void;
  /** Counts a finished game for the active profile (once per game id). */
  record: (gameId: string, outcome: Outcome, mode: GameMode) => void;
};

/** Every per-profile key (kept here so removing a profile removes all its data). */
export const SCOPED_KEYS = ['crown-clash.settings', 'crown-clash.game', 'crown-clash.puzzles'] as const;

/** Called when the active identity changes (settings and the saved game are re-read for it). */
const switchListeners = new Set<(active: string | null) => void>();
export function onProfileSwitch(fn: (active: string | null) => void): () => void {
  switchListeners.add(fn);
  return () => switchListeners.delete(fn);
}

export const useProfiles = create<ProfileStore>((set, get) => {
  const save = () => {
    const { profiles, active } = get();
    try { globalThis.localStorage?.setItem(KEY, JSON.stringify({ v: 1, profiles, active })); } catch { /* not persisted */ }
  };
  const switchTo = (active: string | null) => {
    if (get().active === active) return;
    set({ active });
    save();
    switchListeners.forEach(fn => fn(active));
  };
  return {
    ...load(),
    create(raw, crest, color) {
      const name = cleanName(raw);
      if (!name || get().profiles.length >= MAX_PROFILES) return null;
      const profile: Profile = { id: newId(), name, crest, color, createdAt: Date.now(), stats: emptyStats(), counted: [] };
      set({ profiles: [...get().profiles, profile] });
      save();
      return profile.id;
    },
    update(id, patch) {
      const name = patch.name === undefined ? undefined : cleanName(patch.name);
      if (patch.name !== undefined && !name) return;
      set({ profiles: get().profiles.map(p => (p.id === id ? { ...p, ...patch, ...(name ? { name } : {}) } : p)) });
      save();
    },
    remove(id) {
      if (get().active === id) switchTo(null);
      set({ profiles: get().profiles.filter(p => p.id !== id) });
      save();
      try { SCOPED_KEYS.forEach(k => globalThis.localStorage?.removeItem(scopedKey(k, id))); } catch { /* nothing to remove */ }
    },
    signIn(id) { switchTo(id && get().profiles.some(p => p.id === id) ? id : null); },
    signOut() { switchTo(null); },
    record(gameId, outcome, mode) {
      const { active, profiles } = get();
      const me = profiles.find(p => p.id === active);
      if (!me || me.counted.includes(gameId)) return;
      const next = { ...me, stats: addResult(me.stats, outcome, mode), counted: [...me.counted, gameId].slice(-KEEP_COUNTED) };
      set({ profiles: profiles.map(p => (p.id === me.id ? next : p)) });
      save();
    },
  };
});

/** The signed-in profile, or null for the guest. */
export const activeProfile = (s: Pick<ProfileStore, 'profiles' | 'active'> = useProfiles.getState()) =>
  s.profiles.find(p => p.id === s.active) ?? null;
