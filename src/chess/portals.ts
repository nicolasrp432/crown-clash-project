import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';

/**
 * Portal Chess (CC-191): a fast, dynamic chess variant with shifting arcane portals.
 *
 * Rules:
 * - Two glowing portals appear on empty central squares (ranks 3–6) and shift deterministically
 *   every full round (2 plies) or right after a portal jump.
 * - Because portals only appear on empty squares, entering one never collides with a capture duel.
 * - Entering a portal lets the piece warp to ANY safe empty square on the board (pawns cannot warp
 *   directly onto rank 1/8, and a warp can never leave your own king in check — enforced by chess.js).
 * - History encodes a warp cleanly as `<SAN>@<dest>` (e.g. `Nf3@c6`), keeping replay, undo, CPU,
 *   actor identity and persistence 100% deterministic and chess.js-authoritative.
 */
export type GameVariant = 'standard' | 'portals';

export type ParsedStep = { san: string; warpTo?: Square };

const SQUARE_RE = /^[a-h][1-8]$/;
const FILES = 'abcdefgh';
const ALL_SQUARES: readonly Square[] = Array.from({ length: 64 }, (_, i) => `${FILES[i % 8]}${Math.floor(i / 8) + 1}` as Square);
const PORTAL_ZONE: readonly Square[] = ALL_SQUARES.filter(sq => {
  const rank = Number(sq[1]);
  return rank >= 3 && rank <= 6;
});

export function parseStep(step: string): ParsedStep {
  const idx = step.indexOf('@');
  if (idx < 0) return { san: step };
  const san = step.slice(0, idx);
  const dest = step.slice(idx + 1);
  return SQUARE_RE.test(dest) ? { san, warpTo: dest as Square } : { san };
}

export function formatPortalStep(san: string, warpTo?: Square): string {
  return warpTo ? `${san}@${warpTo}` : san;
}

/** Strips castling rights if a rook or king leaves its home square via a portal warp. */
function updatedCastling(castling: string, piece: PieceSymbol, color: Color, from: Square): string {
  if (castling === '-') return '-';
  let next = castling;
  if (piece === 'k') next = next.replace(color === 'w' ? /[KQ]/g : /[kq]/g, '');
  if (piece === 'r') {
    if (from === 'a1') next = next.replace('Q', '');
    if (from === 'h1') next = next.replace('K', '');
    if (from === 'a8') next = next.replace('q', '');
    if (from === 'h8') next = next.replace('k', '');
  }
  return next || '-';
}

/**
 * Moves a piece already standing on `from` to empty square `to` inside `game` (after its normal move),
 * preserving turn, move counters and legal castling rights.
 */
export function applyWarp(game: Chess, from: Square, to: Square): boolean {
  if (from === to) return true;
  const piece = game.get(from);
  if (!piece || game.get(to)) return false;
  if (piece.type === 'p' && (to[1] === '1' || to[1] === '8')) return false;

  const parts = game.fen().split(' ');
  const turn = parts[1];
  const castling = updatedCastling(parts[2], piece.type, piece.color, from);
  const halfmove = parts[4];
  const fullmove = parts[5];

  game.remove(from);
  game.put(piece, to);
  const boardPart = game.fen().split(' ')[0];
  const nextFen = `${boardPart} ${turn} ${castling} - ${halfmove} ${fullmove}`;
  try {
    game.load(nextFen);
    return true;
  } catch {
    return false;
  }
}

/** Applies one history entry (`<SAN>` or `<SAN>@<warpTo>`) to a chess.js instance. */
export function applyStep(game: Chess, step: string): { move: Move; warpTo?: Square } {
  const { san, warpTo } = parseStep(step);
  const move = game.move(san);
  if (warpTo && warpTo !== move.to) {
    if (!applyWarp(game, move.to, warpTo)) {
      throw new Error(`Illegal portal warp ${san}@${warpTo}`);
    }
    return { move, warpTo };
  }
  return { move };
}

/** Deterministic FNV-1a hash so portals never jitter on render and undo restores them identically. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

function chebyshev(a: Square, b: Square): number {
  return Math.max(Math.abs(a.charCodeAt(0) - b.charCodeAt(0)), Math.abs(Number(a[1]) - Number(b[1])));
}

/**
 * Returns the 2 active shifting portal squares for the current position (empty central squares).
 * Shifts every full round (2 plies) or immediately after a warp, deterministically from history.
 */
export function activePortals(history: readonly string[], startFen?: string): Square[] {
  const game = startFen ? new Chess(startFen) : new Chess();
  for (const step of history) applyStep(game, step);
  if (game.isGameOver()) return [];

  const empty = PORTAL_ZONE.filter(sq => !game.get(sq));
  if (empty.length < 2) return empty;

  // Epoch changes every full round (2 plies) AND increments whenever a portal jump occurred.
  const warps = history.filter(s => s.includes('@')).length;
  const epoch = Math.floor(history.length / 2) + warps * 7;
  const seed = hash(`portal:${epoch}:${startFen ?? 'std'}`);

  const first = empty[seed % empty.length];
  const far = empty.filter(sq => sq !== first && chebyshev(first, sq) >= 3);
  const pool = far.length ? far : empty.filter(sq => sq !== first);
  const second = pool[hash(`portal2:${seed}:${first}`) % pool.length];
  return [first, second];
}

/** Checks whether `color`'s king is currently in check on the given board layout. */
function isKingInCheck(fenAfterMove: string, color: Color): boolean {
  const parts = fenAfterMove.split(' ');
  // Flip side-to-move to `color` so chess.js `inCheck()` inspects `color`'s king.
  const checkFen = `${parts[0]} ${color} - - 0 1`;
  try {
    return new Chess(checkFen).inCheck();
  } catch {
    return true;
  }
}

/**
 * Every safe empty square a piece standing on `portalSquare` can teleport to after entering it.
 * Enforces: empty target, no pawn on rank 1/8, and mover's own king must NOT be left in check.
 */
export function legalPortalDestinations(gameAfterMove: Chess, portalSquare: Square, moverColor: Color): Square[] {
  const piece = gameAfterMove.get(portalSquare);
  if (!piece || piece.color !== moverColor) return [];
  const baseFen = gameAfterMove.fen();
  const out: Square[] = [];

  for (const sq of ALL_SQUARES) {
    if (sq === portalSquare) continue;
    if (gameAfterMove.get(sq)) continue;
    if (piece.type === 'p' && (sq[1] === '1' || sq[1] === '8')) continue;

    const sim = new Chess(baseFen);
    if (!applyWarp(sim, portalSquare, sq)) continue;
    if (isKingInCheck(sim.fen(), moverColor)) continue;
    out.push(sq);
  }
  return out;
}

/**
 * Fast heuristic for the CPU when it enters a portal: loves giving checkmate/check,
 * advancing toward the enemy camp, controlling the center, and staying safe.
 */
export function pickCpuPortalDestination(gameAfterMove: Chess, portalSquare: Square, moverColor: Color): Square | null {
  const dests = legalPortalDestinations(gameAfterMove, portalSquare, moverColor);
  if (!dests.length) return null;
  const baseFen = gameAfterMove.fen();
  let best: Square = dests[0];
  let bestScore = -Infinity;

  for (const sq of dests) {
    const sim = new Chess(baseFen);
    if (!applyWarp(sim, portalSquare, sq)) continue;
    let score = 0;
    if (sim.isCheckmate()) return sq;
    if (sim.inCheck()) score += 45;
    // Prefer center control and forward aggression.
    const file = sq.charCodeAt(0) - 97;
    const rank = Number(sq[1]) - 1;
    const center = 3.5 - Math.abs(file - 3.5) + (3.5 - Math.abs(rank - 3.5));
    score += center * 4;
    const forward = moverColor === 'w' ? rank : 7 - rank;
    score += forward * 2.5;
    // Penalize landing where opponent can immediately capture us for free.
    const replies = sim.moves({ verbose: true });
    if (replies.some(m => m.to === sq && m.captured)) score -= 35;
    if (score > bestScore) { bestScore = score; best = sq; }
  }
  return bestScore > -10 ? best : null;
}
