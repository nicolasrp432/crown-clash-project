import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';
import { create } from 'zustand';
import { outcomeOf, type Outcome } from './outcome';

export type Fighter = { type: PieceSymbol; color: Color };

/**
 * idle → selecting → moving → (battling → resolving →) idle
 * `promoting` is a side state while the player picks Q/R/B/N.
 */
export type GamePhase = 'idle' | 'selecting' | 'promoting' | 'moving' | 'battling' | 'resolving';
export type PromotionRequest = { from: Square; to: Square; color: Color };

/** Cues emitted by the visual layer. They never decide chess outcomes. */
export type BattleCue = 'windup' | 'attack' | 'impact' | 'reaction' | 'despawn' | 'complete';

export type Duel = {
  id: number;
  from: Square;
  to: Square;
  capturedSquare: Square;
  attacker: Fighter;
  defender: Fighter;
  san: string;
  /** True once the SAN is appended to history (at `despawn` or on skip). */
  committed: boolean;
};

/** A committed, non-capturing move whose animation is still playing (input locked). */
export type Motion = { id: number; san: string };

/** A finished game, announced by the scene once its closing cinematic has played (null otherwise). */
export type Ending = Outcome & { plies: number; lastMove: string };

/** Why the history last changed; the scene uses it to pick how actors travel. */
export type HistoryChange = { seq: number; kind: 'init' | 'move' | 'capture' | 'undo' | 'reset' | 'load' };

/** Who plays: two people at this device, or one against the CPU (level 0–4, see src/ai/search.ts). */
export type GameMode = { kind: 'local' } | { kind: 'cpu'; human: Color; level: number };

/** True when the side to move belongs to the CPU. */
export function isCpuTurn(mode: GameMode, history: readonly string[]): boolean {
  return mode.kind === 'cpu' && replayGame(history).turn() !== mode.human;
}

type GameStore = {
  history: string[];
  selected: Square | null;
  phase: GamePhase;
  promotion: PromotionRequest | null;
  duel: Duel | null;
  motion: Motion | null;
  change: HistoryChange;
  lastMove: string;
  ending: Ending | null;
  /** Ended by the players rather than the rules: a resignation or an agreed draw (CC-123). */
  concluded: Outcome | null;
  mode: GameMode;
  /** Identifies this game (a new one on every new game or reset), so its result is counted once (F11). */
  gameId: string;
  /** The CPU is choosing its move. */
  thinking: boolean;
  select: (square: Square) => void;
  choosePromotion: (piece: 'q' | 'r' | 'b' | 'n') => void;
  cancelPromotion: () => void;
  completeMotion: (motionId: number) => void;
  battleCue: (duelId: number, cue: BattleCue) => void;
  /** Skip: commits the capture (once) and ends the duel immediately. */
  finishBattle: (expectedDuelId?: number) => void;
  undo: () => void;
  reset: () => void;
  /** Publishes the result of the current position if the game is over (idempotent). */
  announceEnding: () => void;
  /** The side to move (the player, against the CPU) lays down its crown. */
  resign: () => void;
  /** Both sides agree to a draw. */
  agreeDraw: () => void;
  /** The game can still be resigned or drawn by agreement: started, not over, nothing playing. */
  canConclude: () => boolean;
  /** A fresh game in `mode`. */
  newGame: (mode: GameMode) => void;
  /** Continues a saved game (history already validated, see persist.ts). */
  loadGame: (history: string[], mode: GameMode, gameId?: string) => void;
  setLevel: (level: number) => void;
  setThinking: (thinking: boolean) => void;
  /** The CPU lifts the piece it is about to move (so the player sees what is coming). */
  cpuSelect: (square: Square) => void;
  /** The CPU's move, through the same path as a player's (its captures are duels too). */
  cpuPlay: (from: Square, to: Square, promotion?: 'q' | 'r' | 'b' | 'n') => void;
};

let transitionSequence = 0;
let changeSequence = 0;

// SAN replay retains the full move history, including repetitions and move counters.
export function replayGame(moves: readonly string[]): Chess {
  const game = new Chess();
  for (const san of moves) game.move(san);
  return game;
}

const change = (kind: HistoryChange['kind']): HistoryChange => ({ seq: ++changeSequence, kind });
const newGameId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export const useGameStore = create<GameStore>((set, get) => {
  function performMove(from: Square, to: Square, promotion: 'q' | 'r' | 'b' | 'n' = 'q') {
    const { history } = get();
    const game = replayGame(history);
    const candidate = game.moves({ square: from, verbose: true })
      .find(move => move.to === to && (!move.promotion || move.promotion === promotion));
    if (!candidate) return; // The rules engine is authoritative.

    const attacker = game.get(from);
    const capturedSquare = candidate.isEnPassant() ? `${to[0]}${from[1]}` as Square : to;
    const defender = game.get(capturedSquare);
    const result = game.move({ from, to, promotion });
    if (result.captured && attacker && defender) {
      // ADR-0002: the official history stays untouched until the duel commits.
      set({
        selected: null,
        promotion: null,
        phase: 'moving',
        motion: null,
        duel: { id: ++transitionSequence, from, to, capturedSquare, attacker, defender, san: result.san, committed: false },
      });
    } else {
      set({
        history: [...history, result.san],
        selected: null,
        promotion: null,
        phase: 'moving',
        motion: { id: ++transitionSequence, san: result.san },
        change: change('move'),
        lastMove: result.san,
      });
    }
  }

  return {
    history: [],
    selected: null,
    phase: 'idle',
    promotion: null,
    duel: null,
    motion: null,
    change: change('init'),
    lastMove: '—',
    ending: null,
    concluded: null,
    mode: { kind: 'local' },
    gameId: newGameId(),
    thinking: false,
    select(square) {
      const { history, selected, phase, mode, concluded } = get();
      if (concluded || (phase !== 'idle' && phase !== 'selecting')) return;
      if (isCpuTurn(mode, history)) return; // the CPU's pieces are not the player's to move
      const game = replayGame(history);
      if (game.isGameOver()) return;

      const clickedPiece = game.get(square);
      if (selected === square) { set({ selected: null, phase: 'idle' }); return; }
      if (clickedPiece?.color === game.turn()) { set({ selected: square, phase: 'selecting' }); return; }
      if (!selected) return;

      const candidate = game.moves({ square: selected, verbose: true }).find(m => m.to === square);
      if (!candidate) { set({ selected: null, phase: 'idle' }); return; }
      if (candidate.isPromotion()) {
        set({ selected: null, promotion: { from: selected, to: square, color: game.turn() }, phase: 'promoting' });
        return;
      }
      performMove(selected, square);
    },
    choosePromotion(piece) {
      const { promotion } = get();
      if (!promotion) return;
      performMove(promotion.from, promotion.to, piece);
    },
    cancelPromotion() {
      if (get().promotion) set({ promotion: null, selected: null, phase: 'idle' });
    },
    completeMotion(motionId) {
      const { motion } = get();
      if (!motion || motion.id !== motionId) return;
      set({ motion: null, phase: 'idle' });
    },
    battleCue(duelId, cue) {
      const { duel, history } = get();
      if (!duel || duel.id !== duelId) return; // Stale cue from a cancelled/replaced duel.
      if (cue === 'windup' || cue === 'attack' || cue === 'impact' || cue === 'reaction') {
        if (!duel.committed) set({ phase: 'battling' });
        return;
      }
      if (cue === 'despawn') {
        if (duel.committed) return;
        set({
          history: [...history, duel.san],
          duel: { ...duel, committed: true },
          phase: 'resolving',
          change: change('capture'),
          lastMove: duel.san,
        });
        return;
      }
      // complete
      if (!duel.committed) get().finishBattle(duelId);
      else set({ duel: null, phase: 'idle' });
    },
    finishBattle(expectedDuelId) {
      const { duel, history } = get();
      if (!duel || (expectedDuelId !== undefined && duel.id !== expectedDuelId)) return;
      if (duel.committed) { set({ duel: null, phase: 'idle' }); return; }
      set({ history: [...history, duel.san], duel: null, phase: 'idle', change: change('capture'), lastMove: duel.san });
    },
    undo() {
      const { duel, promotion, history, mode, concluded } = get();
      // Taking back a resignation or an agreed draw: the game goes on where it stood.
      if (concluded) { set({ concluded: null, ending: null, change: change('undo') }); return; }
      if (promotion) { set({ promotion: null, selected: null, phase: 'idle' }); return; }
      if (duel && !duel.committed) {
        // Cancel the staged capture: nothing was committed, history is unchanged.
        set({ duel: null, selected: null, phase: 'idle' });
        return;
      }
      if (history.length === 0) return;
      // Against the CPU, undo gives the turn back to the player: their move and the CPU's reply.
      const plies = mode.kind === 'cpu' && !isCpuTurn(mode, history) ? Math.min(2, history.length) : 1;
      if (mode.kind === 'cpu' && plies === 2 && history.length < 2) return;
      const next = history.slice(0, -plies);
      set({
        history: next,
        duel: null,
        motion: null,
        selected: null,
        phase: 'idle',
        change: change('undo'),
        lastMove: next.at(-1) ?? '—',
        ending: null,
      });
    },
    reset() {
      set({
        history: [], selected: null, duel: null, motion: null, promotion: null,
        phase: 'idle', change: change('reset'), lastMove: '—', ending: null, concluded: null, thinking: false, gameId: newGameId(),
      });
    },
    newGame(mode) {
      set({ mode });
      get().reset();
    },
    loadGame(history, mode, gameId) {
      set({
        history: [...history], mode, gameId: gameId ?? newGameId(), selected: null, duel: null, motion: null, promotion: null,
        phase: 'idle', change: change('load'), lastMove: history.at(-1) ?? '—', ending: null, concluded: null, thinking: false,
      });
    },
    setLevel(level) {
      const { mode } = get();
      if (mode.kind === 'cpu') set({ mode: { ...mode, level: Math.max(0, Math.min(4, Math.round(level))) } });
    },
    setThinking(thinking) { if (get().thinking !== thinking) set({ thinking }); },
    cpuSelect(square) {
      const { mode, history, phase, concluded } = get();
      if (concluded || !isCpuTurn(mode, history) || (phase !== 'idle' && phase !== 'selecting')) return;
      set({ selected: square, phase: 'selecting' });
    },
    cpuPlay(from, to, promotion) {
      const { mode, history, phase, concluded } = get();
      if (concluded || !isCpuTurn(mode, history) || (phase !== 'idle' && phase !== 'selecting')) return;
      performMove(from, to, promotion ?? 'q');
    },
    canConclude() {
      const { history, phase, duel, promotion, concluded } = get();
      return history.length > 0 && !concluded && !duel && !promotion && (phase === 'idle' || phase === 'selecting') && !replayGame(history).isGameOver();
    },
    resign() {
      const { mode, history } = get();
      if (!get().canConclude()) return;
      const loser = mode.kind === 'cpu' ? mode.human : replayGame(history).turn();
      set({ concluded: { kind: 'resign', winner: loser === 'w' ? 'b' : 'w' }, selected: null, phase: 'idle', thinking: false });
    },
    agreeDraw() {
      if (!get().canConclude()) return;
      set({ concluded: { kind: 'draw', reason: 'agreement' }, selected: null, phase: 'idle', thinking: false });
    },
    announceEnding() {
      const { history, ending, duel, concluded } = get();
      if (duel || (ending && ending.plies === history.length && (!concluded || ending.kind === concluded.kind))) return;
      const outcome = concluded ?? outcomeOf(replayGame(history));
      if (outcome) set({ ending: { ...outcome, plies: history.length, lastMove: history.at(-1) ?? '—' } });
    },
  };
});
