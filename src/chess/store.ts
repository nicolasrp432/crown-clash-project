import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';
import { create } from 'zustand';
import { outcomeOf, type Outcome } from './outcome';
import { initialClock, timeControlById, type ClockState, type TimeControlId } from './clock';
import { activePortals, applyStep, formatPortalStep, legalPortalDestinations, type GameVariant } from './portals';
import { PUZZLES, usePuzzleProgress } from '../modes/puzzles';

export type Fighter = { type: PieceSymbol; color: Color };

/**
 * idle → selecting → moving → (battling → resolving →) idle
 * `promoting` is a side state while the player picks Q/R/B/N.
 * `portaling` (CC-191) is a side state while the player picks any safe destination after entering a portal.
 */
export type GamePhase = 'idle' | 'selecting' | 'promoting' | 'portaling' | 'moving' | 'battling' | 'resolving';
export type PromotionRequest = { from: Square; to: Square; color: Color };
export type PortalRequest = { from: Square; via: Square; san: string; color: Color; destinations: Square[] };
export type PuzzleSession = { id: string; status: 'playing' | 'solved' | 'wrong'; hintShown: boolean };
export type NewGameOptions = { variant?: GameVariant; timeControl?: TimeControlId; startFen?: string | null };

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
export function isCpuTurn(mode: GameMode, history: readonly string[], startFen?: string | null): boolean {
  return mode.kind === 'cpu' && replayGame(history, startFen).turn() !== mode.human;
}

type GameStore = {
  history: string[];
  /** Custom starting FEN (used by tactical puzzles, CC-192); null = standard chess start. */
  startFen: string | null;
  /** Ruleset variant: classic chess or Portal Chess (CC-191). */
  variant: GameVariant;
  /** Time control preset (CC-190) and remaining milliseconds per side. */
  timeControl: TimeControlId;
  clock: ClockState;
  selected: Square | null;
  phase: GamePhase;
  promotion: PromotionRequest | null;
  portal: PortalRequest | null;
  /** Active tactical challenge session (CC-192), or null in normal matches. */
  puzzle: PuzzleSession | null;
  /** Finished-game replay cursor (0..history.length), or null for live play (CC-192). */
  replayPly: number | null;
  duel: Duel | null;
  motion: Motion | null;
  change: HistoryChange;
  lastMove: string;
  ending: Ending | null;
  /** Ended by the players rather than the rules: a resignation, agreed draw or timeout (CC-123/190). */
  concluded: Outcome | null;
  mode: GameMode;
  /** Identifies this game (a new one on every new game or reset), so its result is counted once (F11). */
  gameId: string;
  /** The CPU is choosing its move. */
  thinking: boolean;
  select: (square: Square) => void;
  choosePromotion: (piece: 'q' | 'r' | 'b' | 'n') => void;
  cancelPromotion: () => void;
  /** Completes a pending portal jump (`null` or `portal.via` = stay on the portal square). */
  choosePortal: (destination: Square | null) => void;
  cancelPortal: () => void;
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
  /** Decrements the active player's clock; ends the game by timeout at 0 (CC-190). */
  tickClock: (dtMs: number) => void;
  /** The game can still be resigned or drawn by agreement: started, not over, nothing playing. */
  canConclude: () => boolean;
  /** A fresh game in `mode` with optional variant and time control. */
  newGame: (mode: GameMode, options?: NewGameOptions) => void;
  /** Starts one of the curated tactical challenges (CC-192). */
  startPuzzle: (puzzleId: string) => void;
  revealPuzzleHint: () => void;
  /** Plays the opponent's scripted reply in a multi-move puzzle (CC-192). */
  playPuzzleReply: () => void;
  /** Scrubs a finished game's replay cursor (`null` returns to live view). */
  setReplayPly: (ply: number | null) => void;
  /** Continues a saved game (history already validated, see persist.ts). */
  loadGame: (history: string[], mode: GameMode, gameId?: string, options?: NewGameOptions) => void;
  setLevel: (level: number) => void;
  setThinking: (thinking: boolean) => void;
  /** The CPU lifts the piece it is about to move (so the player sees what is coming). */
  cpuSelect: (square: Square) => void;
  /** The CPU's move, through the same path as a player's (its captures are duels too). */
  cpuPlay: (from: Square, to: Square, promotion?: 'q' | 'r' | 'b' | 'n', cpuWarpTo?: Square | null) => void;
};

let transitionSequence = 0;
let changeSequence = 0;

// Step replay retains the full move history (standard SAN or Portal Chess `<SAN>@<dest>`).
export function replayGame(moves: readonly string[], startFen?: string | null): Chess {
  const game = startFen ? new Chess(startFen) : new Chess();
  for (const step of moves) applyStep(game, step);
  return game;
}

// Store histories are replaced on every move, undo and load. Cache immutable
// facts only: a Chess instance passed to move() must never be shared.
type PositionFacts = Readonly<{ turn: Color; mate: boolean; draw: boolean; check: boolean; over: boolean }>;
const factsByHistory = new WeakMap<readonly string[], { fen?: string | null; facts: PositionFacts }>();

export function positionFacts(history: readonly string[], fen?: string | null): PositionFacts {
  const cached = factsByHistory.get(history);
  if (cached && cached.fen === fen) return cached.facts;
  const game = replayGame(history, fen);
  const mate = game.isCheckmate();
  const draw = !mate && game.isDraw();
  const facts = Object.freeze({ turn: game.turn(), mate, draw, check: game.isCheck(), over: mate || draw });
  factsByHistory.set(history, { fen, facts });
  return facts;
}

const change = (kind: HistoryChange['kind']): HistoryChange => ({ seq: ++changeSequence, kind });
const newGameId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export const useGameStore = create<GameStore>((set, get) => {
  function withIncrement(clock: ClockState, mover: Color, timeControl: TimeControlId, pliesBefore: number): ClockState {
    if (timeControl === 'none' || pliesBefore === 0) return clock;
    const inc = timeControlById(timeControl).incrementMs;
    if (!inc) return clock;
    return { ...clock, [mover]: clock[mover] + inc };
  }

  function performMove(
    from: Square,
    to: Square,
    promotion: 'q' | 'r' | 'b' | 'n' = 'q',
    opts?: { cpuWarpTo?: Square | null; puzzleAuto?: boolean },
  ) {
    const { history, startFen, variant, timeControl, clock, puzzle } = get();
    const game = replayGame(history, startFen);
    const candidate = game.moves({ square: from, verbose: true })
      .find(move => move.to === to && (!move.promotion || move.promotion === promotion));
    if (!candidate) return; // The rules engine is authoritative.

    const attacker = game.get(from);
    const capturedSquare = candidate.isEnPassant() ? `${to[0]}${from[1]}` as Square : to;
    const defender = game.get(capturedSquare);
    const result = game.move({ from, to, promotion });

    // Tactical puzzle validation (CC-192): check player's move against expected SAN.
    let nextPuzzle = puzzle;
    if (puzzle && !opts?.puzzleAuto) {
      const def = PUZZLES.find(p => p.id === puzzle.id);
      const expected = def?.solution[history.length];
      if (def && expected && result.san !== expected) {
        set({ selected: null, promotion: null, phase: 'idle', puzzle: { ...puzzle, status: 'wrong' } });
        return;
      }
      if (def) {
        const solved = history.length + 1 >= def.solution.length;
        nextPuzzle = { ...puzzle, status: solved ? 'solved' : 'playing', hintShown: false };
        if (solved) usePuzzleProgress.getState().markSolved(def.id);
      }
    }

    if (result.captured && attacker && defender) {
      // ADR-0002: the official history stays untouched until the duel commits.
      set({
        selected: null,
        promotion: null,
        portal: null,
        puzzle: nextPuzzle,
        phase: 'moving',
        motion: null,
        duel: { id: ++transitionSequence, from, to, capturedSquare, attacker, defender, san: result.san, committed: false },
      });
      return;
    }

    // Portal Chess (CC-191): entering an empty active portal opens a warp to any safe square!
    if (!puzzle && variant === 'portals' && attacker) {
      const portals = activePortals(history, startFen ?? undefined);
      if (portals.includes(to)) {
        const destinations = legalPortalDestinations(game, to, attacker.color);
        if (opts?.cpuWarpTo !== undefined) {
          const validDest = opts.cpuWarpTo && destinations.includes(opts.cpuWarpTo) ? opts.cpuWarpTo : undefined;
          const step = formatPortalStep(result.san, validDest);
          set({
            history: [...history, step],
            clock: withIncrement(clock, attacker.color, timeControl, history.length),
            selected: null,
            promotion: null,
            portal: null,
            phase: 'moving',
            motion: { id: ++transitionSequence, san: step },
            change: change('move'),
            lastMove: step,
          });
          return;
        }
        if (destinations.length > 0) {
          set({
            selected: null,
            promotion: null,
            phase: 'portaling',
            portal: { from, via: to, san: result.san, color: attacker.color, destinations },
          });
          return;
        }
      }
    }

    set({
      history: [...history, result.san],
      clock: attacker ? withIncrement(clock, attacker.color, timeControl, history.length) : clock,
      selected: null,
      promotion: null,
      portal: null,
      puzzle: nextPuzzle,
      phase: 'moving',
      motion: { id: ++transitionSequence, san: result.san },
      change: change('move'),
      lastMove: result.san,
    });
  }

  return {
    history: [],
    startFen: null,
    variant: 'standard',
    timeControl: 'none',
    clock: initialClock('none'),
    selected: null,
    phase: 'idle',
    promotion: null,
    portal: null,
    puzzle: null,
    replayPly: null,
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
      const { history, startFen, selected, phase, mode, concluded, portal, puzzle, replayPly } = get();
      if (replayPly !== null) return;
      if (phase === 'portaling' && portal) {
        if (square === portal.via) { get().choosePortal(null); return; }
        if (portal.destinations.includes(square)) { get().choosePortal(square); return; }
        return;
      }
      if (concluded || (phase !== 'idle' && phase !== 'selecting')) return;
      if (puzzle && puzzle.status === 'solved') return;
      if (isCpuTurn(mode, history, startFen)) return; // the CPU's pieces are not the player's to move
      const game = replayGame(history, startFen);
      if (game.isGameOver()) return;

      const clickedPiece = game.get(square);
      if (selected === square) { set({ selected: null, phase: 'idle' }); return; }
      if (clickedPiece?.color === game.turn()) {
        set({ selected: square, phase: 'selecting', ...(puzzle?.status === 'wrong' ? { puzzle: { ...puzzle, status: 'playing' } } : {}) });
        return;
      }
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
    choosePortal(destination) {
      const { portal, history, clock, timeControl } = get();
      if (!portal) return;
      const validDest = destination && destination !== portal.via && portal.destinations.includes(destination) ? destination : undefined;
      const step = formatPortalStep(portal.san, validDest);
      set({
        history: [...history, step],
        clock: withIncrement(clock, portal.color, timeControl, history.length),
        portal: null,
        selected: null,
        phase: 'moving',
        motion: { id: ++transitionSequence, san: step },
        change: change('move'),
        lastMove: step,
      });
    },
    cancelPortal() {
      if (get().portal) set({ portal: null, selected: null, phase: 'idle' });
    },
    completeMotion(motionId) {
      const { motion } = get();
      if (!motion || motion.id !== motionId) return;
      set({ motion: null, phase: 'idle' });
    },
    battleCue(duelId, cue) {
      const { duel, history, clock, timeControl } = get();
      if (!duel || duel.id !== duelId) return; // Stale cue from a cancelled/replaced duel.
      if (cue === 'windup' || cue === 'attack' || cue === 'impact' || cue === 'reaction') {
        if (!duel.committed) set({ phase: 'battling' });
        return;
      }
      if (cue === 'despawn') {
        if (duel.committed) return;
        set({
          history: [...history, duel.san],
          clock: withIncrement(clock, duel.attacker.color, timeControl, history.length),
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
      const { duel, history, clock, timeControl } = get();
      if (!duel || (expectedDuelId !== undefined && duel.id !== expectedDuelId)) return;
      if (duel.committed) { set({ duel: null, phase: 'idle' }); return; }
      set({
        history: [...history, duel.san],
        clock: withIncrement(clock, duel.attacker.color, timeControl, history.length),
        duel: null,
        phase: 'idle',
        change: change('capture'),
        lastMove: duel.san,
      });
    },
    undo() {
      const { duel, promotion, portal, history, startFen, mode, concluded, puzzle } = get();
      if (get().replayPly !== null) { set({ replayPly: null }); return; }
      // Taking back a resignation or an agreed draw: the game goes on where it stood (not timeout).
      if (concluded && concluded.kind !== 'timeout') { set({ concluded: null, ending: null, change: change('undo') }); return; }
      if (promotion) { set({ promotion: null, selected: null, phase: 'idle' }); return; }
      if (portal) { set({ portal: null, selected: null, phase: 'idle' }); return; }
      if (duel && !duel.committed) {
        // Cancel the staged capture: nothing was committed, history is unchanged.
        set({ duel: null, selected: null, phase: 'idle' });
        return;
      }
      if (history.length === 0) return;
      // Against the CPU, undo gives the turn back to the player: their move and the CPU's reply.
      const plies = mode.kind === 'cpu' && !isCpuTurn(mode, history, startFen) ? Math.min(2, history.length) : 1;
      if (mode.kind === 'cpu' && plies === 2 && history.length < 2) return;
      const next = history.slice(0, -plies);
      set({
        history: next,
        duel: null,
        motion: null,
        selected: null,
        portal: null,
        phase: 'idle',
        change: change('undo'),
        lastMove: next.at(-1) ?? '—',
        ending: null,
        ...(puzzle ? { puzzle: { ...puzzle, status: 'playing', hintShown: false } } : {}),
      });
    },
    reset() {
      const { timeControl, puzzle } = get();
      set({
        history: [], selected: null, duel: null, motion: null, promotion: null, portal: null, replayPly: null,
        clock: initialClock(timeControl),
        phase: 'idle', change: change('reset'), lastMove: '—', ending: null, concluded: null, thinking: false, gameId: newGameId(),
        ...(puzzle ? { puzzle: { ...puzzle, status: 'playing', hintShown: false } } : {}),
      });
    },
    newGame(mode, options) {
      const nextVariant = options?.variant ?? 'standard';
      const nextTc = options?.timeControl ?? 'none';
      const nextFen = options?.startFen ?? null;
      set({
        mode,
        variant: nextVariant,
        timeControl: nextTc,
        startFen: nextFen,
        puzzle: null,
        replayPly: null,
        clock: initialClock(nextTc),
      });
      get().reset();
    },
    startPuzzle(puzzleId) {
      const def = PUZZLES.find(p => p.id === puzzleId) ?? PUZZLES[0];
      set({
        mode: { kind: 'local' },
        variant: 'standard',
        timeControl: 'none',
        clock: initialClock('none'),
        startFen: def.fen,
        puzzle: { id: def.id, status: 'playing', hintShown: false },
        history: [],
        selected: null,
        duel: null,
        motion: null,
        promotion: null,
        portal: null,
        replayPly: null,
        phase: 'idle',
        change: change('reset'),
        lastMove: '—',
        ending: null,
        concluded: null,
        thinking: false,
        gameId: newGameId(),
      });
    },
    revealPuzzleHint() {
      const { puzzle, history, startFen, phase } = get();
      if (!puzzle || puzzle.status === 'solved' || (phase !== 'idle' && phase !== 'selecting')) return;
      const def = PUZZLES.find(p => p.id === puzzle.id);
      const expected = def?.solution[history.length];
      if (!expected) return;
      const game = replayGame(history, startFen);
      const match = game.moves({ verbose: true }).find(m => m.san === expected);
      set({
        puzzle: { ...puzzle, hintShown: true, status: 'playing' },
        selected: match?.from ?? null,
        phase: match ? 'selecting' : 'idle',
      });
    },
    playPuzzleReply() {
      const { puzzle, history, startFen, phase, duel, motion } = get();
      if (!puzzle || puzzle.status !== 'playing' || phase !== 'idle' || duel || motion) return;
      const def = PUZZLES.find(p => p.id === puzzle.id);
      if (!def || history.length >= def.solution.length || history.length % 2 !== 1) return;
      const san = def.solution[history.length];
      const game = replayGame(history, startFen);
      const m = game.moves({ verbose: true }).find(x => x.san === san);
      if (m) performMove(m.from, m.to, m.promotion as 'q' | 'r' | 'b' | 'n' | undefined, { puzzleAuto: true });
    },
    setReplayPly(ply) {
      const { history } = get();
      if (ply === null) { set({ replayPly: null, change: change('load') }); return; }
      set({ replayPly: Math.max(0, Math.min(history.length, Math.round(ply))), selected: null, change: change('load') });
    },
    loadGame(history, mode, gameId, options) {
      const nextVariant = options?.variant ?? 'standard';
      const nextTc = options?.timeControl ?? 'none';
      const nextFen = options?.startFen ?? null;
      set({
        history: [...history], mode, variant: nextVariant, timeControl: nextTc, startFen: nextFen,
        clock: initialClock(nextTc), puzzle: null, replayPly: null,
        gameId: gameId ?? newGameId(), selected: null, duel: null, motion: null, promotion: null, portal: null,
        phase: 'idle', change: change('load'), lastMove: history.at(-1) ?? '—', ending: null, concluded: null, thinking: false,
      });
    },
    setLevel(level) {
      const { mode } = get();
      if (mode.kind === 'cpu') set({ mode: { ...mode, level: Math.max(0, Math.min(4, Math.round(level))) } });
    },
    setThinking(thinking) { if (get().thinking !== thinking) set({ thinking }); },
    cpuSelect(square) {
      const { mode, history, startFen, phase, concluded } = get();
      if (concluded || !isCpuTurn(mode, history, startFen) || (phase !== 'idle' && phase !== 'selecting')) return;
      set({ selected: square, phase: 'selecting' });
    },
    cpuPlay(from, to, promotion, cpuWarpTo) {
      const { mode, history, startFen, phase, concluded } = get();
      if (concluded || !isCpuTurn(mode, history, startFen) || (phase !== 'idle' && phase !== 'selecting')) return;
      performMove(from, to, promotion ?? 'q', { cpuWarpTo });
    },
    canConclude() {
      const { history, startFen, phase, duel, promotion, portal, concluded, puzzle } = get();
      return !puzzle && history.length > 0 && !concluded && !duel && !promotion && !portal
        && (phase === 'idle' || phase === 'selecting') && !positionFacts(history, startFen).over;
    },
    resign() {
      const { mode, history, startFen } = get();
      if (!get().canConclude()) return;
      const loser = mode.kind === 'cpu' ? mode.human : replayGame(history, startFen).turn();
      set({ concluded: { kind: 'resign', winner: loser === 'w' ? 'b' : 'w' }, selected: null, phase: 'idle', thinking: false });
    },
    agreeDraw() {
      if (!get().canConclude()) return;
      set({ concluded: { kind: 'draw', reason: 'agreement' }, selected: null, phase: 'idle', thinking: false });
    },
    tickClock(dtMs) {
      const { timeControl, clock, history, startFen, concluded, ending, puzzle } = get();
      if (timeControl === 'none' || puzzle || concluded || ending || history.length === 0 || dtMs <= 0) return;
      const turn = positionFacts(history, startFen).turn;
      const remaining = Math.max(0, clock[turn] - dtMs);
      if (remaining <= 0) {
        set({
          clock: { ...clock, [turn]: 0 },
          concluded: { kind: 'timeout', winner: turn === 'w' ? 'b' : 'w' },
          selected: null,
          portal: null,
          phase: 'idle',
          thinking: false,
        });
      } else {
        set({ clock: { ...clock, [turn]: remaining } });
      }
    },
    announceEnding() {
      const { history, startFen, ending, duel, concluded, puzzle } = get();
      if (puzzle) return; // Puzzles have their own completion banner, not the match ending modal.
      if (duel || (ending && ending.plies === history.length && (!concluded || ending.kind === concluded.kind))) return;
      const outcome = concluded ?? outcomeOf(replayGame(history, startFen));
      if (outcome) set({ ending: { ...outcome, plies: history.length, lastMove: history.at(-1) ?? '—' } });
    },
  };
});
