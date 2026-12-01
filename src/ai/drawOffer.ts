import { Board } from './board';
import { evaluate } from './search';
import { replayGame } from '../chess/store';
import type { Color } from 'chess.js';

/**
 * Whether the CPU accepts a draw offer (CC-123): only when it is not better. The static evaluation
 * (centipawns, from the CPU's side) must be at most a small edge; the weakest levels are a little
 * more willing, the strongest never give away a won position.
 */
export const DRAW_MARGIN = [60, 45, 30, 20, 10] as const;

export function cpuAcceptsDraw(history: readonly string[], cpu: Color, level: number): boolean {
  const game = replayGame(history);
  if (game.isGameOver() || history.length < 2) return false;
  const board = Board.fromFen(game.fen());
  const fromMover = evaluate(board);
  const forCpu = game.turn() === cpu ? fromMover : -fromMover;
  return forCpu <= DRAW_MARGIN[Math.max(0, Math.min(DRAW_MARGIN.length - 1, level))];
}
