import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';
import { create } from 'zustand';

export type Fighter = { type: PieceSymbol; color: Color };
export type GamePhase = 'idle' | 'selecting' | 'promoting' | 'battling';
export type PromotionRequest = { from: Square; to: Square; color: Color };
export type Duel = {
  id: number;
  from: Square;
  to: Square;
  capturedSquare: Square;
  attacker: Fighter;
  defender: Fighter;
  san: string;
};

type GameStore = {
  history: string[];
  selected: Square | null;
  phase: GamePhase;
  promotion: PromotionRequest | null;
  duel: Duel | null;
  lastMove: string;
  select: (square: Square) => void;
  choosePromotion: (piece: 'q' | 'r' | 'b' | 'n') => void;
  cancelPromotion: () => void;
  finishBattle: (expectedDuelId?: number) => void;
  undo: () => void;
  reset: () => void;
};

let duelSequence = 0;

// SAN replay retains the full move history, including repetitions and move counters.
export function replayGame(moves: string[]): Chess {
  const game = new Chess();
  for (const san of moves) game.move(san);
  return game;
}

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
      set({
        selected: null,
        promotion: null,
        phase: 'battling',
        duel: { id: ++duelSequence, from, to, capturedSquare, attacker, defender, san: result.san },
      });
    } else {
      set({ history: [...history, result.san], selected: null, promotion: null, phase: 'idle', lastMove: result.san });
    }
  }

  return {
    history: [],
    selected: null,
    phase: 'idle',
    promotion: null,
    duel: null,
    lastMove: '—',
    select(square) {
      const { history, selected, duel, promotion } = get();
      if (duel || promotion) return;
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
    finishBattle(expectedDuelId) {
      const { duel, history } = get();
      if (!duel || (expectedDuelId !== undefined && duel.id !== expectedDuelId)) return;
      // Called once per duel. A stale animation cannot finish a newer duel.
      set({ history: [...history, duel.san], duel: null, phase: 'idle', lastMove: duel.san });
    },
    undo() {
      const { duel, promotion, history } = get();
      if (duel || promotion) {
        set({ duel: null, promotion: null, selected: null, phase: 'idle' });
        return;
      }
      if (history.length === 0) return;
      const next = history.slice(0, -1);
      set({ history: next, selected: null, phase: 'idle', lastMove: next.at(-1) ?? '—' });
    },
    reset() {
      set({ history: [], selected: null, duel: null, promotion: null, phase: 'idle', lastMove: '—' });
    },
  };
});
