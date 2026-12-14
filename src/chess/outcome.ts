import type { Chess, Color } from 'chess.js';

/** How a finished game ended (CC-044). The rules engine decides; this only names it. */
export type DrawReason = 'stalemate' | 'threefold' | 'insufficient' | 'fifty' | 'agreement';
export type Outcome =
  | { kind: 'checkmate'; winner: Color }
  /** One side laid down its crown (CC-123). */
  | { kind: 'resign'; winner: Color }
  /** One side ran out of time (CC-190). */
  | { kind: 'timeout'; winner: Color }
  | { kind: 'draw'; reason: DrawReason };

export function outcomeOf(game: Chess): Outcome | null {
  if (game.isCheckmate()) return { kind: 'checkmate', winner: game.turn() === 'w' ? 'b' : 'w' };
  if (game.isStalemate()) return { kind: 'draw', reason: 'stalemate' };
  if (game.isInsufficientMaterial()) return { kind: 'draw', reason: 'insufficient' };
  if (game.isThreefoldRepetition()) return { kind: 'draw', reason: 'threefold' };
  if (game.isDrawByFiftyMoves()) return { kind: 'draw', reason: 'fifty' };
  return null;
}
