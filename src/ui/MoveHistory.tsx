import { useEffect, useMemo, useRef } from 'react';
import type { Color, PieceSymbol } from 'chess.js';
import { replayGame } from '../chess/store';

export const PIECE_GLYPH: Record<PieceSymbol, string> = { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' };
export const PIECE_VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const ORDER: PieceSymbol[] = ['q', 'r', 'b', 'n', 'p'];

/** Pieces each side has taken, most valuable first, and the material lead. */
export function capturedBy(history: readonly string[]): Record<Color, PieceSymbol[]> {
  const taken: Record<Color, PieceSymbol[]> = { w: [], b: [] };
  for (const m of replayGame(history).history({ verbose: true })) if (m.captured) taken[m.color].push(m.captured);
  for (const c of ['w', 'b'] as const) taken[c].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  return taken;
}

/** The game so far (CC-020): numbered SAN, newest highlighted and kept in view, and the captures. */
export function MoveHistory({ history }: { history: readonly string[] }) {
  const list = useRef<HTMLOListElement>(null);
  // Scroll only the list itself: scrollIntoView would also scroll the page (on a phone the list sits
  // below the board, so every move dragged the board out of view).
  useEffect(() => { const el = list.current; if (el) el.scrollTop = el.scrollHeight; }, [history.length]);
  const taken = useMemo(() => capturedBy(history), [history]);
  const score = (c: Color) => taken[c].reduce((sum, p) => sum + PIECE_VALUE[p], 0);
  const lead = score('w') - score('b');
  const rows = [];
  for (let i = 0; i < history.length; i += 2) rows.push([history[i], history[i + 1]] as const);
  return <div className="history">
    <div className="captures" aria-label="Piezas capturadas">
      {(['w', 'b'] as const).map(c => <div key={c} className={`capture-row capture-${c}`}>
        <span className="capture-label">{c === 'w' ? 'Marfil' : 'Arcana'}</span>
        <span className="capture-pieces">{taken[c].map((p, i) => <span key={i} className={`glyph glyph-${c === 'w' ? 'b' : 'w'}`}>{PIECE_GLYPH[p]}</span>)}</span>
        {(c === 'w' ? lead : -lead) > 0 && <span className="capture-lead">+{Math.abs(lead)}</span>}
      </div>)}
    </div>
    {rows.length ? <ol ref={list} className="moves" aria-label="Historial de jugadas">
      {rows.map(([w, b], i) => <li key={i}>
        <span className="move-no">{i + 1}.</span>
        <span className={i * 2 === history.length - 1 ? 'move last' : 'move'}>{w}</span>
        {b && <span className={i * 2 + 1 === history.length - 1 ? 'move last' : 'move'}>{b}</span>}
      </li>)}
    </ol> : <p className="moves-empty">Aún no hay jugadas.</p>}
  </div>;
}
