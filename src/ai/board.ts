/**
 * Compact chess position for the CPU's search (CC-060): 0x88 board, legal move generation,
 * make/unmake with an undo stack and an incremental Zobrist hash. Validated with perft against
 * reference positions (tests/ai.test.ts); the game itself still uses chess.js as the authority.
 *
 * Squares: rank * 16 + file (a1 = 0, h8 = 119). Pieces: 1 P, 2 N, 3 B, 4 R, 5 Q, 6 K; black + 8.
 * Moves are packed ints: from | to << 7 | promotion << 14 | flags << 17.
 */
export const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
export const BLACK = 8;
export const WHITE_SIDE = 0, BLACK_SIDE = 1;

export const F_CAPTURE = 1, F_EP = 2, F_CASTLE = 4, F_DOUBLE = 8, F_PROMO = 16;

export const moveFrom = (m: number) => m & 0x7f;
export const moveTo = (m: number) => (m >> 7) & 0x7f;
export const movePromo = (m: number) => (m >> 14) & 0x7;
export const moveFlags = (m: number) => m >> 17;
const pack = (from: number, to: number, promo: number, flags: number) => from | (to << 7) | (promo << 14) | (flags << 17);

const KNIGHT = [33, 31, 18, 14, -33, -31, -18, -14];
const BISHOP = [17, 15, -17, -15];
const ROOK = [16, -16, 1, -1];
const KING = [17, 15, -17, -15, 16, -16, 1, -1];

// Castling rights: 1 = K, 2 = Q, 4 = k, 8 = q. A move touching a square keeps rights & mask.
const CASTLE_MASK = new Int8Array(128).fill(15);
CASTLE_MASK[0] = 15 & ~2; CASTLE_MASK[7] = 15 & ~1; CASTLE_MASK[4] = 15 & ~3;
CASTLE_MASK[112] = 15 & ~8; CASTLE_MASK[119] = 15 & ~4; CASTLE_MASK[116] = 15 & ~12;

// Zobrist keys (32-bit; collisions only matter for repetition detection, which is rare and benign).
let seed = 0x2f6b1d3;
const rand32 = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0; };
const Z_PIECE = Array.from({ length: 16 }, () => Int32Array.from({ length: 128 }, rand32));
const Z_SIDE = rand32();
const Z_CASTLE = Int32Array.from({ length: 16 }, rand32);
const Z_EP = Int32Array.from({ length: 128 }, rand32);

type Undo = { move: number; captured: number; castle: number; ep: number; half: number; hash: number };

export class Board {
  sq = new Int8Array(128);
  side = WHITE_SIDE;
  castle = 0;
  ep = -1;
  half = 0;
  full = 1;
  hash = 0;
  kings = [4, 116];
  private stack: Undo[] = [];

  static fromFen(fen: string): Board {
    const b = new Board();
    const [placement, side, castle, ep, half, full] = fen.trim().split(/\s+/);
    let rank = 7, file = 0;
    for (const ch of placement) {
      if (ch === '/') { rank--; file = 0; continue; }
      if (/\d/.test(ch)) { file += Number(ch); continue; }
      const type = 'pnbrqk'.indexOf(ch.toLowerCase()) + 1;
      const piece = type | (ch === ch.toLowerCase() ? BLACK : 0);
      const s = rank * 16 + file;
      b.sq[s] = piece;
      if (type === K) b.kings[piece & BLACK ? 1 : 0] = s;
      file++;
    }
    b.side = side === 'b' ? BLACK_SIDE : WHITE_SIDE;
    b.castle = (castle.includes('K') ? 1 : 0) | (castle.includes('Q') ? 2 : 0) | (castle.includes('k') ? 4 : 0) | (castle.includes('q') ? 8 : 0);
    b.ep = ep && ep !== '-' ? squareIndex(ep) : -1;
    b.half = Number(half ?? 0) || 0;
    b.full = Number(full ?? 1) || 1;
    b.hash = b.computeHash();
    return b;
  }

  computeHash(): number {
    let h = 0;
    for (let s = 0; s < 128; s++) if (!(s & 0x88) && this.sq[s]) h ^= Z_PIECE[this.sq[s]][s];
    if (this.side) h ^= Z_SIDE;
    h ^= Z_CASTLE[this.castle];
    if (this.ep >= 0) h ^= Z_EP[this.ep];
    return h;
  }

  /** Is `s` attacked by `side`? */
  attacked(s: number, side: number): boolean {
    const own = side ? BLACK : 0;
    // Pawns attack diagonally forward from their side's point of view.
    const pawn = P | own;
    if (side === WHITE_SIDE) {
      if (!((s - 15) & 0x88) && this.sq[s - 15] === pawn) return true;
      if (!((s - 17) & 0x88) && this.sq[s - 17] === pawn) return true;
    } else {
      if (!((s + 15) & 0x88) && this.sq[s + 15] === pawn) return true;
      if (!((s + 17) & 0x88) && this.sq[s + 17] === pawn) return true;
    }
    for (const d of KNIGHT) { const t = s + d; if (!(t & 0x88) && this.sq[t] === (N | own)) return true; }
    for (const d of KING) { const t = s + d; if (!(t & 0x88) && this.sq[t] === (K | own)) return true; }
    for (const d of BISHOP) {
      for (let t = s + d; !(t & 0x88); t += d) {
        const p = this.sq[t];
        if (!p) continue;
        if (p === (B | own) || p === (Q | own)) return true;
        break;
      }
    }
    for (const d of ROOK) {
      for (let t = s + d; !(t & 0x88); t += d) {
        const p = this.sq[t];
        if (!p) continue;
        if (p === (R | own) || p === (Q | own)) return true;
        break;
      }
    }
    return false;
  }

  inCheck(side = this.side): boolean { return this.attacked(this.kings[side], side ^ 1); }

  /** Pseudo-legal moves (may leave the king in check); `capturesOnly` for quiescence. */
  pseudo(out: number[], capturesOnly = false): number[] {
    const us = this.side, own = us ? BLACK : 0, them = us ? 0 : BLACK;
    const up = us ? -16 : 16, startRank = us ? 6 : 1, lastRank = us ? 0 : 7;
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = this.sq[s];
      if (!p || (p & BLACK) !== own) continue;
      const type = p & 7;
      if (type === P) {
        const t = s + up;
        if (!(t & 0x88) && !this.sq[t]) {
          if (t >> 4 === lastRank) { for (const pr of [Q, R, B, N]) out.push(pack(s, t, pr, F_PROMO)); }
          else if (!capturesOnly) {
            out.push(pack(s, t, 0, 0));
            const t2 = t + up;
            if (s >> 4 === startRank && !this.sq[t2]) out.push(pack(s, t2, 0, F_DOUBLE));
          }
        }
        for (const d of [up - 1, up + 1]) {
          const c = s + d;
          if (c & 0x88) continue;
          const target = this.sq[c];
          if (target && (target & BLACK) === them) {
            if (c >> 4 === lastRank) { for (const pr of [Q, R, B, N]) out.push(pack(s, c, pr, F_PROMO | F_CAPTURE)); }
            else out.push(pack(s, c, 0, F_CAPTURE));
          } else if (c === this.ep) out.push(pack(s, c, 0, F_CAPTURE | F_EP));
        }
        continue;
      }
      const dirs = type === N ? KNIGHT : type === B ? BISHOP : type === R ? ROOK : KING;
      const slide = type === B || type === R || type === Q;
      for (const d of dirs) {
        for (let t = s + d; !(t & 0x88); t += d) {
          const target = this.sq[t];
          if (!target) { if (!capturesOnly) out.push(pack(s, t, 0, 0)); }
          else { if ((target & BLACK) === them) out.push(pack(s, t, 0, F_CAPTURE)); break; }
          if (!slide) break;
        }
      }
      if (type === K && !capturesOnly) this.castles(s, out);
    }
    return out;
  }

  private castles(s: number, out: number[]) {
    const us = this.side, enemy = us ^ 1;
    const kingSide = us ? 4 : 1, queenSide = us ? 8 : 2, base = us ? 112 : 0;
    if (s !== base + 4 || this.attacked(s, enemy)) return;
    if (this.castle & kingSide && !this.sq[base + 5] && !this.sq[base + 6] && !this.attacked(base + 5, enemy) && !this.attacked(base + 6, enemy)) {
      out.push(pack(s, base + 6, 0, F_CASTLE));
    }
    if (this.castle & queenSide && !this.sq[base + 3] && !this.sq[base + 2] && !this.sq[base + 1] && !this.attacked(base + 3, enemy) && !this.attacked(base + 2, enemy)) {
      out.push(pack(s, base + 2, 0, F_CASTLE));
    }
  }

  /** Plays a pseudo-legal move; returns false (and undoes it) if it leaves the mover in check. */
  make(m: number): boolean {
    const from = moveFrom(m), to = moveTo(m), flags = moveFlags(m), promo = movePromo(m);
    const piece = this.sq[from], us = this.side;
    let captured = this.sq[to];
    this.stack.push({ move: m, captured, castle: this.castle, ep: this.ep, half: this.half, hash: this.hash });
    let h = this.hash ^ Z_CASTLE[this.castle];
    if (this.ep >= 0) h ^= Z_EP[this.ep];

    if (flags & F_EP) {
      const victim = to + (us ? 16 : -16);
      captured = this.sq[victim];
      this.stack[this.stack.length - 1].captured = captured;
      h ^= Z_PIECE[captured][victim];
      this.sq[victim] = 0;
    } else if (captured) {
      h ^= Z_PIECE[captured][to];
    }
    h ^= Z_PIECE[piece][from];
    this.sq[from] = 0;
    const placed = promo ? promo | (piece & BLACK) : piece;
    this.sq[to] = placed;
    h ^= Z_PIECE[placed][to];
    if ((piece & 7) === K) this.kings[us] = to;
    if (flags & F_CASTLE) {
      const rookFrom = to > from ? to + 1 : to - 2, rookTo = to > from ? to - 1 : to + 1;
      const rook = this.sq[rookFrom];
      this.sq[rookFrom] = 0; this.sq[rookTo] = rook;
      h ^= Z_PIECE[rook][rookFrom] ^ Z_PIECE[rook][rookTo];
    }
    this.castle &= CASTLE_MASK[from] & CASTLE_MASK[to];
    this.ep = flags & F_DOUBLE ? (from + to) >> 1 : -1;
    this.half = (piece & 7) === P || captured ? 0 : this.half + 1;
    if (us === BLACK_SIDE) this.full++;
    this.side ^= 1;
    h ^= Z_SIDE ^ Z_CASTLE[this.castle];
    if (this.ep >= 0) h ^= Z_EP[this.ep];
    this.hash = h;
    if (this.attacked(this.kings[us], this.side)) { this.unmake(); return false; }
    return true;
  }

  unmake() {
    const u = this.stack.pop()!;
    const from = moveFrom(u.move), to = moveTo(u.move), flags = moveFlags(u.move);
    this.side ^= 1;
    const us = this.side;
    if (us === BLACK_SIDE) this.full--;
    const moved = this.sq[to];
    this.sq[from] = movePromo(u.move) ? P | (moved & BLACK) : moved;
    if ((moved & 7) === K) this.kings[us] = from;
    if (flags & F_EP) { this.sq[to] = 0; this.sq[to + (us ? 16 : -16)] = u.captured; }
    else this.sq[to] = u.captured;
    if (flags & F_CASTLE) {
      const rookFrom = to > from ? to + 1 : to - 2, rookTo = to > from ? to - 1 : to + 1;
      this.sq[rookFrom] = this.sq[rookTo]; this.sq[rookTo] = 0;
    }
    this.castle = u.castle; this.ep = u.ep; this.half = u.half; this.hash = u.hash;
  }

  /** A null move (pass) for null-move pruning. */
  makeNull() {
    this.stack.push({ move: 0, captured: 0, castle: this.castle, ep: this.ep, half: this.half, hash: this.hash });
    let h = this.hash ^ Z_SIDE;
    if (this.ep >= 0) h ^= Z_EP[this.ep];
    this.ep = -1; this.side ^= 1; this.hash = h;
  }
  unmakeNull() {
    const u = this.stack.pop()!;
    this.side ^= 1; this.ep = u.ep; this.hash = u.hash; this.half = u.half; this.castle = u.castle;
  }

  /** Every legal move. */
  legal(): number[] {
    const out: number[] = [];
    for (const m of this.pseudo([])) if (this.make(m)) { this.unmake(); out.push(m); }
    return out;
  }

  /** Has this position (same side to move) occurred since the last capture or pawn move on this path? */
  repeats(): boolean {
    const st = this.stack, stop = Math.max(0, st.length - this.half);
    for (let i = st.length - 2; i >= stop; i -= 2) if (st[i].hash === this.hash) return true;
    return false;
  }
}

export function squareIndex(name: string): number {
  return (name.charCodeAt(1) - 49) * 16 + (name.charCodeAt(0) - 97);
}
export function squareName(s: number): string {
  return String.fromCharCode(97 + (s & 7)) + String.fromCharCode(49 + (s >> 4));
}

/** UCI notation (e2e4, e7e8q). */
export function toUci(m: number): string {
  const promo = movePromo(m);
  return squareName(moveFrom(m)) + squareName(moveTo(m)) + (promo ? ' pnbrqk'[promo] : '');
}

export function perft(b: Board, depth: number): number {
  if (depth === 0) return 1;
  let nodes = 0;
  for (const m of b.pseudo([])) {
    if (!b.make(m)) continue;
    nodes += depth === 1 ? 1 : perft(b, depth - 1);
    b.unmake();
  }
  return nodes;
}
