import { Chess } from 'chess.js';
import { useGameStore, type GameMode } from './store';
import { onProfileSwitch, scopedKey, useProfiles } from '../profiles';
import { useSettings } from '../settings';
import { applyStep, formatPortalStep, type GameVariant } from './portals';
import { TIME_CONTROL_IDS, type TimeControlId } from './clock';

/**
 * Local save of the game in progress (CC-021): history (SAN or Portal Chess steps) and mode,
 * written after every committed move. Loading replays the history with chess.js and keeps only the
 * legal prefix, so a corrupted or hand-edited save can never put an illegal position on the board.
 */
export type SavedGame = {
  v: 1; history: string[]; mode: GameMode; savedAt: number;
  /** Resigned, timed out or drawn by agreement: not offered to continue. */
  concluded?: boolean;
  /** The game's id, so continuing it never counts its result twice (F11). */
  gameId?: string;
  /** Ruleset variant (CC-191). */
  variant?: GameVariant;
  /** Time control preset (CC-190). */
  timeControl?: TimeControlId;
};

const KEY = 'crown-clash.game';
/** Each profile keeps its own game in progress (F11); the guest keeps the original key. */
const gameKey = () => scopedKey(KEY, useProfiles.getState().active);

function validMode(m: unknown): GameMode | null {
  const mode = m as Partial<{ kind: string; human: string; level: number }> | null;
  if (mode?.kind === 'local') return { kind: 'local' };
  if (mode?.kind === 'cpu' && (mode.human === 'w' || mode.human === 'b') && typeof mode.level === 'number' && Number.isFinite(mode.level)) {
    return { kind: 'cpu', human: mode.human, level: Math.max(0, Math.min(4, Math.round(mode.level))) };
  }
  return null;
}

/** Parses a stored save; returns null when unusable. Illegal moves cut the history there. */
export function parseSaved(raw: string | null): SavedGame | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<SavedGame>;
    const mode = validMode(data.mode);
    if (data.v !== 1 || !mode || !Array.isArray(data.history)) return null;
    const game = new Chess();
    const history: string[] = [];
    for (const step of data.history) {
      if (typeof step !== 'string') break;
      try {
        const { move, warpTo } = applyStep(game, step);
        history.push(formatPortalStep(move.san, warpTo));
      } catch { break; }
    }
    return {
      v: 1, history, mode, savedAt: typeof data.savedAt === 'number' ? data.savedAt : 0,
      ...(data.concluded === true ? { concluded: true } : {}),
      ...(typeof data.gameId === 'string' && /^[a-z0-9]{4,24}$/.test(data.gameId) ? { gameId: data.gameId } : {}),
      ...(data.variant === 'portals' ? { variant: 'portals' as const } : {}),
      ...(TIME_CONTROL_IDS.includes(data.timeControl as TimeControlId) && data.timeControl !== 'none' ? { timeControl: data.timeControl as TimeControlId } : {}),
    };
  } catch {
    return null;
  }
}

export function loadSaved(): SavedGame | null {
  try { return parseSaved(globalThis.localStorage?.getItem(gameKey()) ?? null); } catch { return null; }
}

/** A save worth offering: started and not finished. */
export function resumable(saved: SavedGame | null): saved is SavedGame {
  if (!saved || !saved.history.length || saved.concluded) return false;
  const game = new Chess();
  for (const step of saved.history) applyStep(game, step);
  return !game.isGameOver();
}

/**
 * Saves after every committed change of history or mode, and counts every finished game for the
 * signed-in profile. When the profile changes, the board is cleared for the newcomer (the game being
 * played is already saved for whoever was playing it). Call once at startup.
 */
export function startPersistence(): () => void {
  let paused = false;
  const stopSaving = useGameStore.subscribe((s, prev) => {
    if (s.ending && s.ending !== prev.ending && !s.puzzle) {
      const st = useSettings.getState();
      const army = s.mode.kind === 'cpu' && s.mode.human === 'b' ? st.blackArmy : st.whiteArmy;
      useProfiles.getState().record(s.gameId, s.ending, s.mode, {
        variant: s.variant,
        plies: s.history.length,
        army,
        history: s.history,
      });
    }
    if (paused || s.puzzle || s.startFen || (s.history === prev.history && s.mode === prev.mode && s.concluded === prev.concluded && s.variant === prev.variant && s.timeControl === prev.timeControl)) return;
    const save: SavedGame = {
      v: 1, history: s.history, mode: s.mode, savedAt: Date.now(), gameId: s.gameId,
      ...(s.concluded ? { concluded: true } : {}),
      ...(s.variant === 'portals' ? { variant: 'portals' } : {}),
      ...(s.timeControl !== 'none' ? { timeControl: s.timeControl } : {}),
    };
    try { globalThis.localStorage?.setItem(gameKey(), JSON.stringify(save)); } catch { /* storage blocked: not persisted */ }
  });
  const stopSwitching = onProfileSwitch(() => {
    paused = true;
    useGameStore.getState().newGame({ kind: 'local' });
    paused = false;
  });
  return () => { stopSaving(); stopSwitching(); };
}
