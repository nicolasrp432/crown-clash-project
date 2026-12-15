import { create } from 'zustand';
import type { PieceSymbol } from 'chess.js';
import type { Outcome } from './chess/outcome';
import type { GameMode } from './chess/store';

/**
 * Player profiles (F11 + CC-221), kept on this device. Several people can share a browser, each
 * with their own name, crest, settings, saved game, career stats, streaks, medals and match replay
 * history. Nobody signed in plays as the guest, whose data lives under the original keys.
 */
export type Crest = PieceSymbol;
export type Record3 = { won: number; lost: number; drawn: number };

export type MatchRecord = {
  id: string;
  at: number;
  mode: GameMode;
  result: 'won' | 'lost' | 'drawn' | 'local';
  variant: 'standard' | 'portals';
  plies: number;
  army: string;
  history: string[];
};

export type MatchMeta = {
  variant?: 'standard' | 'portals';
  plies?: number;
  army?: string;
  history?: string[];
};

export type ProfileStats = {
  /** Against the CPU, per level (0–4). */
  cpu: Record3[];
  /** Two-player games finished at this device. */
  local: number;
  /** Current and best win streaks against the CPU. */
  streak?: number;
  bestStreak?: number;
  /** Wins in Portal Chess mode. */
  portalWins?: number;
  /** Fast checkmates/wins achieved in <= 20 plies. */
  quickWins?: number;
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
  /** Last 12 finished matches (newest first) for profile history & 3D replay. */
  recent?: MatchRecord[];
};

type Directory = { v: 1; profiles: Profile[]; active: string | null };

export const MAX_PROFILES = 8;
export const NAME_MAX = 18;
export const CRESTS: readonly Crest[] = ['k', 'q', 'r', 'b', 'n', 'p'];
export const PROFILE_COLORS: readonly string[] = ['#d9a85b', '#5fc9cf', '#c2645a', '#8bbf6a', '#a98bd8', '#e3d6bd'];
const LEVELS = 5;
const KEEP_COUNTED = 30;
const KEEP_RECENT = 12;
const KEY = 'crown-clash.profiles';

const emptyStats = (): ProfileStats => ({
  cpu: Array.from({ length: LEVELS }, () => ({ won: 0, lost: 0, drawn: 0 })),
  local: 0,
  streak: 0,
  bestStreak: 0,
  portalWins: 0,
  quickWins: 0,
});
const count = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);

/** Trims and collapses spaces; null when nothing usable is left. */
export function cleanName(raw: string): string | null {
  const name = raw.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX).trim();
  return name ? name : null;
}

function parseRecent(raw: unknown): MatchRecord[] {
  if (!Array.isArray(raw)) return [];
  const out: MatchRecord[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Partial<MatchRecord>;
    if (typeof r.id !== 'string' || !r.mode || (r.mode.kind !== 'local' && r.mode.kind !== 'cpu')) continue;
    const res = r.result === 'won' || r.result === 'lost' || r.result === 'drawn' || r.result === 'local' ? r.result : 'local';
    out.push({
      id: r.id,
      at: count(r.at),
      mode: r.mode,
      result: res,
      variant: r.variant === 'portals' ? 'portals' : 'standard',
      plies: count(r.plies),
      army: typeof r.army === 'string' ? r.army : 'medieval',
      history: Array.isArray(r.history) ? r.history.filter((h): h is string => typeof h === 'string').slice(0, 300) : [],
    });
    if (out.length >= KEEP_RECENT) break;
  }
  return out;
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
      stats.streak = count(p.stats?.streak);
      stats.bestStreak = count(p.stats?.bestStreak);
      stats.portalWins = count(p.stats?.portalWins);
      stats.quickWins = count(p.stats?.quickWins);
      profiles.push({
        id: p.id, name,
        crest: CRESTS.includes(p.crest as Crest) ? p.crest as Crest : 'k',
        color: Number.isInteger(p.color) && (p.color as number) >= 0 && (p.color as number) < PROFILE_COLORS.length ? p.color as number : 0,
        createdAt: count(p.createdAt), stats,
        counted: Array.isArray(p.counted) ? p.counted.filter((c): c is string => typeof c === 'string').slice(-KEEP_COUNTED) : [],
        recent: parseRecent(p.recent),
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

/** What a finished game counts as for the player of this device. */
export function resultFor(outcome: Outcome, mode: GameMode): { level: number; result: keyof Record3 } | { local: true } {
  if (mode.kind === 'local') return { local: true };
  if (outcome.kind === 'draw') return { level: mode.level, result: 'drawn' };
  return { level: mode.level, result: outcome.winner === mode.human ? 'won' : 'lost' };
}

/** Adds one finished game to the stats (pure). */
export function addResult(stats: ProfileStats, outcome: Outcome, mode: GameMode, meta?: MatchMeta): ProfileStats {
  const r = resultFor(outcome, mode);
  if ('local' in r) {
    return {
      ...stats,
      local: stats.local + 1,
      portalWins: (stats.portalWins ?? 0) + (meta?.variant === 'portals' ? 1 : 0),
    };
  }
  const cpu = stats.cpu.map((row, i) => (i === r.level ? { ...row, [r.result]: row[r.result] + 1 } : row));
  const won = r.result === 'won';
  const streak = won ? (stats.streak ?? 0) + 1 : 0;
  const bestStreak = Math.max(stats.bestStreak ?? 0, streak);
  const portalWins = (stats.portalWins ?? 0) + (won && meta?.variant === 'portals' ? 1 : 0);
  const quickWins = (stats.quickWins ?? 0) + (won && meta?.plies !== undefined && meta.plies > 0 && meta.plies <= 20 ? 1 : 0);
  return { ...stats, cpu, streak, bestStreak, portalWins, quickWins };
}

/** Totals against the CPU, and the strongest level beaten (−1 if none). */
export function summary(stats: ProfileStats): Record3 & { best: number; local: number; totalGames: number; winRate: number; streak: number; bestStreak: number } {
  const total = stats.cpu.reduce((t, r) => ({ won: t.won + r.won, lost: t.lost + r.lost, drawn: t.drawn + r.drawn }), { won: 0, lost: 0, drawn: 0 });
  let best = -1;
  stats.cpu.forEach((r, i) => { if (r.won > 0) best = i; });
  const cpuGames = total.won + total.lost + total.drawn;
  const winRate = cpuGames > 0 ? Math.round((total.won / cpuGames) * 100) : 0;
  return {
    ...total,
    best,
    local: stats.local,
    totalGames: cpuGames + stats.local,
    winRate,
    streak: stats.streak ?? 0,
    bestStreak: stats.bestStreak ?? 0,
  };
}

export type PlayerRank = { level: number; title: string; xp: number; nextXp: number | null; progress: number };

const RANKS: readonly { title: string; minXp: number }[] = [
  { title: 'Aprendiz', minXp: 0 },
  { title: 'Escudero', minXp: 100 },
  { title: 'Caballero', minXp: 300 },
  { title: 'Campeón', minXp: 650 },
  { title: 'Gran Maestre', minXp: 1100 },
  { title: 'Leyenda', minXp: 1750 },
];

export function rankOf(stats: ProfileStats, solvedPuzzles = 0): PlayerRank {
  const s = summary(stats);
  const xp = s.won * 100 + s.drawn * 35 + s.local * 45 + solvedPuzzles * 30;
  let idx = 0;
  for (let i = RANKS.length - 1; i >= 0; i--) {
    if (xp >= RANKS[i].minXp) { idx = i; break; }
  }
  const cur = RANKS[idx];
  const next = RANKS[idx + 1] ?? null;
  const progress = next ? Math.min(100, Math.round(((xp - cur.minXp) / (next.minXp - cur.minXp)) * 100)) : 100;
  return { level: idx + 1, title: cur.title, xp, nextXp: next?.minXp ?? null, progress };
}

export type Achievement = { id: string; title: string; detail: string; unlocked: boolean };

export function achievementsOf(profile: Profile, solvedPuzzles = 0): Achievement[] {
  const s = summary(profile.stats);
  return [
    { id: 'first-win', title: 'Primera Victoria', detail: 'Gana tu primera partida', unlocked: s.won >= 1 || s.local >= 1 },
    { id: 'streak-3', title: 'Racha Imparable', detail: '3 victorias seguidas vs IA', unlocked: s.bestStreak >= 3 },
    { id: 'portal-master', title: 'Señor de Portales', detail: 'Vence en Ajedrez de Portales', unlocked: (profile.stats.portalWins ?? 0) >= 1 },
    { id: 'tactician', title: 'Estratega', detail: 'Resuelve 5 retos tácticos', unlocked: solvedPuzzles >= 5 },
    { id: 'kingslayer', title: 'Asesino de Reyes', detail: 'Derrota a Capitán o superior', unlocked: s.best >= 3 },
    { id: 'quick-mate', title: 'Golpe Relámpago', detail: 'Gana en 20 jugadas o menos', unlocked: (profile.stats.quickWins ?? 0) >= 1 },
    { id: 'veteran', title: 'Veterano', detail: 'Completa 10 partidas', unlocked: s.totalGames >= 10 },
    { id: 'grandmaster', title: 'Corona Suprema', detail: 'Vence al Gran Maestre', unlocked: s.best >= 4 },
  ];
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
  record: (gameId: string, outcome: Outcome, mode: GameMode, meta?: MatchMeta) => void;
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
      const profile: Profile = { id: newId(), name, crest, color, createdAt: Date.now(), stats: emptyStats(), counted: [], recent: [] };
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
    record(gameId, outcome, mode, meta) {
      const { active, profiles } = get();
      const me = profiles.find(p => p.id === active);
      if (!me || me.counted.includes(gameId)) return;
      const r = resultFor(outcome, mode);
      const entry: MatchRecord = {
        id: gameId,
        at: Date.now(),
        mode,
        result: 'local' in r ? 'local' : r.result,
        variant: meta?.variant ?? 'standard',
        plies: meta?.plies ?? meta?.history?.length ?? 0,
        army: meta?.army ?? 'medieval',
        history: (meta?.history ?? []).slice(0, 300),
      };
      const next: Profile = {
        ...me,
        stats: addResult(me.stats, outcome, mode, meta),
        counted: [...me.counted, gameId].slice(-KEEP_COUNTED),
        recent: [entry, ...(me.recent ?? [])].slice(0, KEEP_RECENT),
      };
      set({ profiles: profiles.map(p => (p.id === me.id ? next : p)) });
      save();
    },
  };
});

/** The signed-in profile, or null for the guest. */
export const activeProfile = (s: Pick<ProfileStore, 'profiles' | 'active'> = useProfiles.getState()) =>
  s.profiles.find(p => p.id === s.active) ?? null;
