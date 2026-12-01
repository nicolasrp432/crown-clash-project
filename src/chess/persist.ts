import { Chess } from 'chess.js';
import { useGameStore, type GameMode } from './store';
import { onProfileSwitch, scopedKey, useProfiles } from '../profiles';

/**
 * Local save of the game in progress (CC-021): history (SAN) and mode, written after every
 * committed move. Loading replays the history with chess.js and keeps only the legal prefix,
 * so a corrupted or hand-edited save can never put an illegal position on the board.
 */
export type SavedGame = {
  v: 1; history: string[]; mode: GameMode; savedAt: number;
  /** Resigned or drawn by agreement: not offered to continue. */
  concluded?: boolean;
  /** The game's id, so continuing it never counts its result twice (F11). */
  gameId?: string;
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
    for (const san of data.history) {
      if (typeof san !== 'string') break;
      try { history.push(game.move(san).san); } catch { break; }
    }
    return {
      v: 1, history, mode, savedAt: typeof data.savedAt === 'number' ? data.savedAt : 0,
      ...(data.concluded === true ? { concluded: true } : {}),
      ...(typeof data.gameId === 'string' && /^[a-z0-9]{4,24}$/.test(data.gameId) ? { gameId: data.gameId } : {}),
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
  for (const san of saved.history) game.move(san);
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
    if (s.ending && s.ending !== prev.ending) useProfiles.getState().record(s.gameId, s.ending, s.mode);
    if (paused || (s.history === prev.history && s.mode === prev.mode && s.concluded === prev.concluded)) return;
    const save: SavedGame = { v: 1, history: s.history, mode: s.mode, savedAt: Date.now(), gameId: s.gameId, ...(s.concluded ? { concluded: true } : {}) };
    try { globalThis.localStorage?.setItem(gameKey(), JSON.stringify(save)); } catch { /* storage blocked: not persisted */ }
  });
  const stopSwitching = onProfileSwitch(() => {
    paused = true;
    useGameStore.getState().newGame({ kind: 'local' });
    paused = false;
  });
  return () => { stopSaving(); stopSwitching(); };
}
