import type { Square } from 'chess.js';
import { positionFacts, replayGame, useGameStore } from '../chess/store';
import { activePortals, applyStep, pickCpuPortalDestination } from '../chess/portals';
import { LocalEngine, type ChessAIEngine } from './ChessAIEngine';

const delay = (ms: number) => new Promise(r => setTimeout(r, ms));

/**
 * Plays the CPU's side (CC-061). When the position settles on the CPU's turn it asks the engine,
 * waits a natural moment (never instant, never long), lifts the piece it chose, then plays it
 * through the store like a player would, so its captures are duels too. An undo, a reset or a
 * new game abandons the search.
 */
export function startCpuController(engine: ChessAIEngine = new LocalEngine()): () => void {
  let job: { history: readonly string[]; abort: AbortController } | null = null;

  const stale = (history: readonly string[]) => {
    const s = useGameStore.getState();
    return s.history !== history || s.mode.kind !== 'cpu' || positionFacts(s.history, s.startFen).turn === s.mode.human;
  };

  const run = async (history: readonly string[], abort: AbortController) => {
    const s = useGameStore.getState();
    if (s.mode.kind !== 'cpu') return;
    const started = performance.now();
    s.setThinking(true);
    // Positions already played, so the CPU knows when it would repeat itself.
    const replay = replayGame([], s.startFen);
    const seen = [replay.fen()];
    for (const step of history) { applyStep(replay, step); seen.push(replay.fen()); }
    const fen = seen.pop()!;
    try {
      const uci = await engine.chooseMove({ fen, history: seen }, { level: s.mode.level, signal: abort.signal });
      // A human-feeling pause: at least ~0.7 s, a little more at random.
      await delay(Math.max(0, 650 + Math.random() * 450 - (performance.now() - started)));
      if (abort.signal.aborted || stale(history)) return;
      const from = uci.slice(0, 2) as Square, to = uci.slice(2, 4) as Square;
      const promotion = (uci[4] as 'q' | 'r' | 'b' | 'n' | undefined) ?? undefined;
      let cpuWarpTo: Square | null | undefined;
      if (s.variant === 'portals' && activePortals(history, s.startFen ?? undefined).includes(to)) {
        const after = replayGame(history, s.startFen);
        const moverColor = after.turn();
        const m = after.move({ from, to, promotion: promotion ?? 'q' });
        if (m && !m.captured) cpuWarpTo = pickCpuPortalDestination(after, to, moverColor);
      }
      useGameStore.getState().setThinking(false);
      useGameStore.getState().cpuSelect(from);
      await delay(420);
      if (abort.signal.aborted || stale(history)) return;
      useGameStore.getState().cpuPlay(from, to, promotion, cpuWarpTo);
    } catch {
      // Aborted or failed: the next settle starts a fresh search.
    } finally {
      if (job?.abort === abort) job = null;
      if (!useGameStore.getState().thinking || stale(history)) useGameStore.getState().setThinking(false);
    }
  };

  const check = () => {
    const s = useGameStore.getState();
    if (job && stale(job.history)) { job.abort.abort(); job = null; s.setThinking(false); }
    if (job) return;
    const ready = s.mode.kind === 'cpu' && s.phase === 'idle' && !s.duel && !s.promotion && !s.portal && !s.motion && !s.ending && !s.concluded && s.replayPly === null
      && positionFacts(s.history, s.startFen).turn !== s.mode.human && !positionFacts(s.history, s.startFen).over;
    if (!ready) return;
    const abort = new AbortController();
    job = { history: s.history, abort };
    void run(s.history, abort);
  };

  const unsubscribe = useGameStore.subscribe(check);
  check();
  return () => { unsubscribe(); job?.abort.abort(); };
}
