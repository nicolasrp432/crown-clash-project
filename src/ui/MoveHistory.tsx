import { useEffect, useMemo, useRef } from 'react';
import { Chess, type Color, type PieceSymbol } from 'chess.js';
import { applyStep, parseStep } from '../chess/portals';
import { factionOf } from '../packs/registry';
import { useSettings } from '../settings';

export const PIECE_GLYPH: Record<PieceSymbol, string> = { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' };
export const PIECE_VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const ORDER: PieceSymbol[] = ['q', 'r', 'b', 'n', 'p'];

/** Pieces each side has taken, most valuable first, and the material lead. */
export function capturedBy(history: readonly string[], startFen?: string | null): Record<Color, PieceSymbol[]> {
  const taken: Record<Color, PieceSymbol[]> = { w: [], b: [] };
  const game = startFen ? new Chess(startFen) : new Chess();
  for (const step of history) {
    const { move } = applyStep(game, step);
    if (move.captured) taken[move.color].push(move.captured);
  }
  for (const c of ['w', 'b'] as const) taken[c].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  return taken;
}

function formatStepLabel(step: string): string {
  const { san, warpTo } = parseStep(step);
  return warpTo ? `${san}✦${warpTo}` : san;
}

/** The game so far (CC-020): numbered SAN (with portal jumps), newest highlighted, and captures. */
export function MoveHistory({ history, startFen }: { history: readonly string[]; startFen?: string | null }) {
  const list = useRef<HTMLOListElement>(null);
  const whiteArmy = useSettings(s => s.whiteArmy);
  const blackArmy = useSettings(s => s.blackArmy);
  // Scroll only the list itself: scrollIntoView would also scroll the page (on a phone the list sits
  // below the board, so every move dragged the board out of view).
  useEffect(() => { const el = list.current; if (el) el.scrollTop = el.scrollHeight; }, [history.length]);
  const taken = useMemo(() => capturedBy(history, startFen), [history, startFen]);
  const score = (c: Color) => taken[c].reduce((sum, p) => sum + PIECE_VALUE[p], 0);
  const lead = score('w') - score('b');
  const rows = [];
  for (let i = 0; i < history.length; i += 2) rows.push([history[i], history[i + 1]] as const);
  return <div className="history">
    <h3 className="history-title">Capturas</h3>
    <div className="captures" aria-label="Piezas capturadas">
      {(['w', 'b'] as const).map(c => <div key={c} className={`capture-row capture-${c}`}>
        <span className="capture-label">{factionOf(c === 'w' ? whiteArmy : blackArmy, c).shortName}</span>
        <span className="capture-pieces">{!taken[c].length && <span aria-label="Sin capturas">—</span>}{taken[c].map((p, i) => <span key={i} className={`glyph glyph-${c === 'w' ? 'b' : 'w'}`}>{PIECE_GLYPH[p]}</span>)}</span>
        {(c === 'w' ? lead : -lead) > 0 && <span className="capture-lead">+{Math.abs(lead)}</span>}
      </div>)}
    </div>
    <h3 className="history-title">Historial</h3>
    {rows.length ? <ol ref={list} className="moves" aria-label="Historial de jugadas">
      {rows.map(([w, b], i) => <li key={i}>
        <span className="move-no">{i + 1}.</span>
        <span className={i * 2 === history.length - 1 ? 'move last' : 'move'}>{formatStepLabel(w)}</span>
        {b && <span className={i * 2 + 1 === history.length - 1 ? 'move last' : 'move'}>{formatStepLabel(b)}</span>}
      </li>)}
    </ol> : <p className="moves-empty">Aún no hay jugadas.</p>}
  </div>;
}
