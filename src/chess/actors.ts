import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';
import { applyStep } from './portals';

/**
 * Stable identity for every visual actor, independent of the square it stands on.
 *
 * Identities are DERIVED from the SAN history (pure function), so undo/reset can never
 * desynchronise them: deriving a shorter history restores exactly the earlier identities.
 * The id is the piece's starting square plus colour and type, e.g. `wp-e2`, `bn-g8`.
 * A promoted pawn keeps its id; only its `type` changes.
 */
export type ActorId = string;

export type Actor = {
  id: ActorId;
  type: PieceSymbol;
  color: Color;
  square: Square;
};

export type PlyEffect = {
  ply: number;
  san: string;
  moverId: ActorId;
  from: Square;
  to: Square;
  capturedId?: ActorId;
  capturedSquare?: Square;
  rook?: { id: ActorId; from: Square; to: Square };
  promotion?: PieceSymbol;
  /** Portal Chess (CC-191): the mover stepped into `via` and teleported out at `to`. */
  portal?: { via: Square; to: Square };
};

export type ActorSnapshot = {
  /** Alive actors, sorted by id so React keys and render order stay stable. */
  actors: Actor[];
  bySquare: ReadonlyMap<Square, ActorId>;
  /** Captured actors in capture order. */
  captured: Actor[];
  lastPly: PlyEffect | null;
};

function initialActors(game: Chess): Map<ActorId, Actor> {
  const actors = new Map<ActorId, Actor>();
  for (const row of game.board()) {
    for (const cell of row) {
      if (!cell) continue;
      const id = `${cell.color}${cell.type}-${cell.square}`;
      actors.set(id, { id, type: cell.type, color: cell.color, square: cell.square });
    }
  }
  return actors;
}

export function deriveActors(history: readonly string[], startFen?: string | null): ActorSnapshot {
  const game = startFen ? new Chess(startFen) : new Chess();
  const alive = initialActors(game);
  const bySquare = new Map<Square, ActorId>();
  for (const actor of alive.values()) bySquare.set(actor.square, actor.id);
  const captured: Actor[] = [];
  let lastPly: PlyEffect | null = null;

  history.forEach((step, index) => {
    const { move, warpTo } = applyStep(game, step);
    const moverId = bySquare.get(move.from);
    if (!moverId) throw new Error(`No actor on ${move.from} for ${step}`);
    const finalSquare = warpTo ?? move.to;
    const effect: PlyEffect = { ply: index + 1, san: step, moverId, from: move.from, to: finalSquare };

    const capturedSquare = move.isEnPassant()
      ? (`${move.to[0]}${move.from[1]}` as Square)
      : move.captured ? move.to : undefined;
    if (capturedSquare) {
      const victimId = bySquare.get(capturedSquare);
      if (!victimId) throw new Error(`No actor to capture on ${capturedSquare} for ${step}`);
      const victim = alive.get(victimId)!;
      alive.delete(victimId);
      bySquare.delete(capturedSquare);
      captured.push({ ...victim });
      effect.capturedId = victimId;
      effect.capturedSquare = capturedSquare;
    }

    const mover = alive.get(moverId)!;
    bySquare.delete(move.from);
    const promotion = move.isPromotion() ? move.promotion : undefined;
    alive.set(moverId, { ...mover, square: finalSquare, type: promotion ?? mover.type });
    bySquare.set(finalSquare, moverId);
    if (promotion) effect.promotion = promotion;
    if (warpTo && warpTo !== move.to) effect.portal = { via: move.to, to: warpTo };

    if (move.isKingsideCastle() || move.isQueensideCastle()) {
      const rank = move.from[1];
      const rookFrom = `${move.isKingsideCastle() ? 'h' : 'a'}${rank}` as Square;
      const rookTo = `${move.isKingsideCastle() ? 'f' : 'd'}${rank}` as Square;
      const rookId = bySquare.get(rookFrom);
      if (!rookId) throw new Error(`No rook on ${rookFrom} for ${step}`);
      alive.set(rookId, { ...alive.get(rookId)!, square: rookTo });
      bySquare.delete(rookFrom);
      bySquare.set(rookTo, rookId);
      effect.rook = { id: rookId, from: rookFrom, to: rookTo };
    }
    lastPly = effect;
  });

  const actors = [...alive.values()].sort((a, b) => (a.id < b.id ? -1 : 1));
  return { actors, bySquare, captured, lastPly };
}
