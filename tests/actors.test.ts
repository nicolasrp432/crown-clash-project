import { describe, expect, it } from 'vitest';
import { deriveActors } from '../src/chess/actors';

const idOn = (history: string[], square: string) => deriveActors(history).bySquare.get(square as never);

describe('stable actor identity', () => {
  it('creates 32 uniquely identified actors at the start', () => {
    const snap = deriveActors([]);
    expect(snap.actors).toHaveLength(32);
    expect(new Set(snap.actors.map(a => a.id)).size).toBe(32);
    expect(idOn([], 'e1')).toBe('wk-e1');
    expect(idOn([], 'd8')).toBe('bq-d8');
    expect(snap.lastPly).toBeNull();
  });

  it('keeps the id when a piece moves', () => {
    expect(idOn(['e4'], 'e4')).toBe('wp-e2');
    expect(idOn(['Nf3', 'Nc6', 'Ng5'], 'g5')).toBe('wn-g1');
  });

  it('removes the captured actor and keeps the attacker id', () => {
    const snap = deriveActors(['e4', 'd5', 'exd5']);
    expect(snap.bySquare.get('d5')).toBe('wp-e2');
    expect(snap.actors.find(a => a.id === 'bp-d7')).toBeUndefined();
    expect(snap.captured.map(a => a.id)).toEqual(['bp-d7']);
    expect(snap.lastPly).toMatchObject({ moverId: 'wp-e2', capturedId: 'bp-d7', capturedSquare: 'd5' });
  });

  it('captures the correct actor en passant', () => {
    const snap = deriveActors(['e4', 'a6', 'e5', 'd5', 'exd6']);
    expect(snap.bySquare.get('d6')).toBe('wp-e2');
    expect(snap.bySquare.get('d5')).toBeUndefined();
    expect(snap.lastPly).toMatchObject({ capturedId: 'bp-d7', capturedSquare: 'd5', to: 'd6' });
  });

  it('moves the rook identity when castling on both sides', () => {
    const short = deriveActors(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'O-O']);
    expect(short.bySquare.get('g1')).toBe('wk-e1');
    expect(short.bySquare.get('f1')).toBe('wr-h1');
    expect(short.lastPly?.rook).toEqual({ id: 'wr-h1', from: 'h1', to: 'f1' });

    const long = deriveActors(['d4', 'd5', 'Nc3', 'Nc6', 'Bf4', 'Bf5', 'Qd2', 'Qd7', 'O-O-O', 'O-O-O']);
    expect(long.bySquare.get('c1')).toBe('wk-e1');
    expect(long.bySquare.get('d1')).toBe('wr-a1');
    expect(long.bySquare.get('c8')).toBe('bk-e8');
    expect(long.bySquare.get('d8')).toBe('br-a8');
  });

  it('keeps the pawn identity through promotion and changes its type', () => {
    // White a-pawn marches and captures into b8 with promotion to a knight.
    const history = ['a4', 'h6', 'a5', 'h5', 'a6', 'h4', 'axb7', 'h3', 'bxa8=N'];
    const snap = deriveActors(history);
    const promoted = snap.actors.find(a => a.id === 'wp-a2')!;
    expect(promoted).toMatchObject({ type: 'n', square: 'a8', color: 'w' });
    expect(snap.lastPly).toMatchObject({ promotion: 'n', capturedId: 'br-a8' });
  });

  it('restores identities exactly when history is shortened (undo)', () => {
    const full = ['e4', 'd5', 'exd5', 'Qxd5'];
    const undone = deriveActors(full.slice(0, 2));
    const fresh = deriveActors(['e4', 'd5']);
    expect(undone.actors).toEqual(fresh.actors);
    expect(undone.bySquare.get('d5')).toBe('bp-d7');
  });
});
