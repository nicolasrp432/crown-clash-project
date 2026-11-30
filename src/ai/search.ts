import { B, BLACK, Board, F_CAPTURE, F_PROMO, K, N, P, Q, R, moveFlags, moveFrom, movePromo, moveTo, toUci } from './board';

/**
 * The CPU's own engine (ADR-0006, CC-060): negamax with alpha-beta, iterative deepening,
 * quiescence on captures, MVV-LVA and killer ordering, null-move pruning; material + piece-square
 * evaluation with a tapered king. Levels trade depth, time and deliberate imprecision.
 */
export type Level = { name: string; title: string; depth: number; ms: number; quiesce: boolean; noise: number; blunder: number };

/** From a squire who hangs pieces to a grandmaster who sees five moves deep. */
export const LEVELS: readonly Level[] = [
  { name: 'Escudero', title: 'Aprende a mover las piezas', depth: 1, ms: 150, quiesce: false, noise: 220, blunder: 0.2 },
  { name: 'Soldado', title: 'Ve las capturas inmediatas', depth: 2, ms: 300, quiesce: true, noise: 90, blunder: 0.06 },
  { name: 'Caballero', title: 'Piensa un par de jugadas', depth: 3, ms: 700, quiesce: true, noise: 30, blunder: 0 },
  { name: 'Capitán', title: 'Calcula y castiga los errores', depth: 5, ms: 1400, quiesce: true, noise: 8, blunder: 0 },
  { name: 'Gran Maestre', title: 'Busca hasta donde el tiempo alcanza', depth: 8, ms: 2600, quiesce: true, noise: 0, blunder: 0 },
];

const VALUE = [0, 100, 320, 330, 500, 900, 0];
const MATE = 100000;
const INF = 1e9;

// Piece-square tables from White's view, a8 first (Michniewski's simplified evaluation).
const PST: Record<number, number[]> = {
  [P]: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
  [N]: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
  [B]: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
  [R]: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
  [Q]: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
};
const KING_MID = [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20];
const KING_END = [-50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50];

/** Table index for a 0x88 square from `white`'s point of view (tables are a8-first). */
const pstIndex = (s: number, white: boolean) => (white ? (7 - (s >> 4)) * 8 + (s & 7) : (s >> 4) * 8 + (s & 7));

/** Static evaluation from the side to move's point of view, in centipawns. */
export function evaluate(b: Board): number {
  let score = 0, phase = 0;
  const bishops = [0, 0];
  let kingW = 0, kingB = 0;
  for (let s = 0; s < 128; s++) {
    if (s & 0x88) { s += 7; continue; }
    const p = b.sq[s];
    if (!p) continue;
    const type = p & 7, white = !(p & BLACK);
    if (type === K) { if (white) kingW = s; else kingB = s; continue; }
    const v = VALUE[type] + PST[type][pstIndex(s, white)];
    score += white ? v : -v;
    if (type === N || type === B) phase += 1;
    else if (type === R) phase += 2;
    else if (type === Q) phase += 4;
    if (type === B) bishops[white ? 0 : 1]++;
  }
  // Kings: shelter in the middlegame, centralise in the endgame (24 = all minor/major pieces on).
  const mid = Math.min(24, phase) / 24;
  score += KING_MID[pstIndex(kingW, true)] * mid + KING_END[pstIndex(kingW, true)] * (1 - mid);
  score -= KING_MID[pstIndex(kingB, false)] * mid + KING_END[pstIndex(kingB, false)] * (1 - mid);
  if (bishops[0] >= 2) score += 30;
  if (bishops[1] >= 2) score -= 30;
  return b.side ? -score : score;
}

/** Neither side can mate: bare kings, or a single minor piece. */
function insufficient(b: Board): boolean {
  let minors = 0;
  for (let s = 0; s < 128; s++) {
    if (s & 0x88) { s += 7; continue; }
    const t = b.sq[s] & 7;
    if (!t || t === K) continue;
    if (t === P || t === R || t === Q) return false;
    if (++minors > 1) return false;
  }
  return true;
}

type SearchState = {
  board: Board;
  deadline: number;
  nodes: number;
  stopped: boolean;
  killers: number[][];
  /** Positions already played in the game (repetitions count as a draw). */
  history: Set<number>;
  now: () => number;
};

function orderScore(b: Board, m: number, ply: number, st: SearchState, pv: number): number {
  if (m === pv) return 1e7;
  const flags = moveFlags(m);
  if (flags & F_PROMO) return 9e6 + movePromo(m);
  if (flags & F_CAPTURE) {
    const victim = b.sq[moveTo(m)] & 7 || P, attacker = b.sq[moveFrom(m)] & 7;
    return 8e6 + VALUE[victim] * 10 - VALUE[attacker];
  }
  if (st.killers[ply]?.[0] === m) return 7e6;
  if (st.killers[ply]?.[1] === m) return 6e6;
  return 0;
}

function sortMoves(b: Board, moves: number[], ply: number, st: SearchState, pv = 0) {
  const scored = moves.map(m => [orderScore(b, m, ply, st, pv), m] as const);
  scored.sort((x, y) => y[0] - x[0]);
  for (let i = 0; i < moves.length; i++) moves[i] = scored[i][1];
}

function timeUp(st: SearchState) {
  if ((++st.nodes & 1023) === 0 && st.now() > st.deadline) st.stopped = true;
  return st.stopped;
}

function quiesce(st: SearchState, alpha: number, beta: number, ply: number): number {
  const b = st.board;
  if (timeUp(st)) return 0;
  const stand = evaluate(b);
  if (stand >= beta) return stand;
  if (stand > alpha) alpha = stand;
  const moves = b.pseudo([], true);
  sortMoves(b, moves, ply, st);
  for (const m of moves) {
    if (!b.make(m)) continue;
    const score = -quiesce(st, -beta, -alpha, ply + 1);
    b.unmake();
    if (st.stopped) return 0;
    if (score >= beta) return score;
    if (score > alpha) alpha = score;
  }
  return alpha;
}

function negamax(st: SearchState, depth: number, alpha: number, beta: number, ply: number, quiet: boolean, allowNull = true): number {
  const b = st.board;
  if (timeUp(st)) return 0;
  if (ply > 0) {
    if (b.half >= 100 || insufficient(b)) return 0;
    if (st.history.has(b.hash) || b.repeats()) return 0;
  }
  const check = b.inCheck();
  if (check) depth++;                                       // never stop the search inside a check
  if (depth <= 0) return quiet ? quiesce(st, alpha, beta, ply) : evaluate(b);

  // Null move: if passing still beats beta, this line is too good to need a full look.
  if (allowNull && !check && depth >= 3 && ply > 0 && hasPieces(b)) {
    b.makeNull();
    const score = -negamax(st, depth - 3, -beta, -beta + 1, ply + 1, quiet, false);
    b.unmakeNull();
    if (st.stopped) return 0;
    if (score >= beta) return beta;
  }

  const moves = b.pseudo([]);
  sortMoves(b, moves, ply, st);
  let legal = 0, best = -INF;
  for (const m of moves) {
    if (!b.make(m)) continue;
    legal++;
    const score = -negamax(st, depth - 1, -beta, -alpha, ply + 1, quiet);
    b.unmake();
    if (st.stopped) return 0;
    if (score > best) best = score;
    if (score > alpha) alpha = score;
    if (alpha >= beta) {
      if (!(moveFlags(m) & F_CAPTURE)) {
        const k = (st.killers[ply] ??= [0, 0]);
        if (k[0] !== m) { k[1] = k[0]; k[0] = m; }
      }
      break;
    }
  }
  if (!legal) return check ? -MATE + ply : 0;
  return best;
}

/** Side to move has something besides pawns and king (null move is unsafe in pawn endings). */
function hasPieces(b: Board): boolean {
  const own = b.side ? BLACK : 0;
  for (let s = 0; s < 128; s++) {
    if (s & 0x88) { s += 7; continue; }
    const p = b.sq[s];
    if (p && (p & BLACK) === own && (p & 7) !== P && (p & 7) !== K) return true;
  }
  return false;
}

export type SearchResult = { move: string; score: number; depth: number; nodes: number; scores?: Record<string, number> };

/**
 * Picks a move for the side to move in `fen` at `levelIndex` (0–4).
 * `seen`: FENs of positions already played (for repetition). `random` makes weak levels human.
 */
export function chooseMove(fen: string, levelIndex: number, options: { seen?: readonly string[]; random?: () => number; now?: () => number } = {}): SearchResult {
  const level = LEVELS[Math.max(0, Math.min(LEVELS.length - 1, levelIndex))];
  const random = options.random ?? Math.random;
  const now = options.now ?? (() => performance.now());
  const board = Board.fromFen(fen);
  const history = new Set((options.seen ?? []).map(f => Board.fromFen(f).hash));
  const st: SearchState = { board, deadline: now() + level.ms, nodes: 0, stopped: false, killers: [], history, now };
  const legal = board.legal();
  if (!legal.length) throw new Error('no legal moves');
  if (legal.length === 1) return { move: toUci(legal[0]), score: 0, depth: 0, nodes: 0 };

  // A squire sometimes just moves something.
  if (level.blunder && random() < level.blunder) return { move: toUci(legal[Math.floor(random() * legal.length)]), score: 0, depth: 0, nodes: 0 };

  // Iterative deepening; every root move gets an exact score so imprecision can be added on top.
  let scores = new Map<number, number>();
  let order = legal.slice();
  sortMoves(board, order, 0, st);
  let completed = 0;
  for (let depth = 1; depth <= level.depth; depth++) {
    const next = new Map<number, number>();
    let alpha = -INF;
    for (const m of order) {
      board.make(m);
      // Weak levels need every root score (for the noise); strong ones only need the best.
      const window = level.noise > 0 ? -INF : alpha;
      const score = -negamax(st, depth - 1, -INF, -window, 1, level.quiesce);
      board.unmake();
      if (st.stopped) break;
      next.set(m, score);
      if (score > alpha) alpha = score;
    }
    if (st.stopped && depth > 1) break;                    // keep the last complete iteration
    scores = next;
    completed = depth;
    order = [...next.keys()].sort((a, b) => next.get(b)! - next.get(a)!);
    if (Math.abs(alpha) > MATE - 100) break;                // a forced mate is found
    if (now() > st.deadline) break;
  }

  // Imprecision: noise on each score, but never throw away a mate in hand.
  let best = order[0], bestScore = -INF;
  for (const [m, score] of scores) {
    // Ties go to the move that cashes in now (a promotion the horizon sees either way).
    const now = moveFlags(m) & F_PROMO ? 40 : 0;
    const noisy = score > MATE - 100 ? score : score + now + (random() * 2 - 1) * level.noise;
    if (noisy > bestScore) { bestScore = noisy; best = m; }
  }
  return { move: toUci(best), score: scores.get(best) ?? 0, depth: completed, nodes: st.nodes, scores: Object.fromEntries([...scores].map(([m, v]) => [toUci(m), v])) };
}
