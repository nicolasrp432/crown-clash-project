import { useMemo } from 'react';
import { type Square } from 'chess.js';
import { replayGame, useGameStore } from '../chess/store';
import { ChessScene } from '../scene/ChessScene';

export function GameUI() {
  const history = useGameStore(s=>s.history);
  const selected = useGameStore(s=>s.selected);
  const duel = useGameStore(s=>s.duel);
  const lastMove = useGameStore(s=>s.lastMove);
  const promotion = useGameStore(s=>s.promotion);
  const choosePromotion = useGameStore(s=>s.choosePromotion);
  const cancelPromotion = useGameStore(s=>s.cancelPromotion);
  const moveCount = history.length;
  const select = useGameStore(s=>s.select);
  const finishBattle = useGameStore(s=>s.finishBattle);
  const undo = useGameStore(s=>s.undo);
  const reset = useGameStore(s=>s.reset);
  const game = useMemo(()=>replayGame(history),[history]);
  const fen = game.fen();
  const legalMoves = useMemo(() => selected ? game.moves({square:selected,verbose:true}).map(m=>m.to as Square):[],[game,selected]);
  const message = game.isCheckmate() ? `Jaque mate · ganan ${game.turn()==='w'?'las negras':'las blancas'}`:
    game.isDraw() ? 'Partida terminada en tablas' : game.isCheck() ? '¡Jaque!' : 'Selecciona una pieza para mover';

  return <main className="app-shell">
    <header className="topbar">
      <div className="brand-mark">♛</div>
      <div><div className="eyebrow">FANTASY CHESS · EARLY PROTOTYPE</div><h1>CROWN <span>&</span> CLASH</h1></div>
      <div className="version">PRE-ALPHA / 0.1</div>
    </header>
    <div className="game-layout">
      <div className="board-area">
        <div className="board-header"><span>THE ROYAL BATTLEGROUND</span><span>8 × 8 · TURN-BASED</span></div>
        <ChessScene fen={fen} selected={selected} legalMoves={legalMoves} duel={duel} onSquareClick={select} onDuelComplete={finishBattle}/>
        {duel && <div className="battle-badge">⚔ CINEMATIC BATTLE</div>}
        {promotion && <div className="promotion-overlay" role="dialog" aria-label="Elige la promoción del peón"><p>ELIGE TU PROMOCIÓN</p><div className="promotion-choices">{(['q','r','b','n'] as const).map(piece => <button key={piece} onClick={()=>choosePromotion(piece)} aria-label={`Promocionar a ${({q:'reina',r:'torre',b:'alfil',n:'caballo'})[piece]}`}>{({q:'♛',r:'♜',b:'♝',n:'♞'})[piece]}</button>)}</div><button className="promotion-cancel" onClick={cancelPromotion}>Cancelar</button></div>}
        <div className="board-footer">PULSA UNA PIEZA Y DESPUÉS UNA CASILLA VÁLIDA</div>
      </div>
      <aside className="panel">
        <span className="eyebrow">WAR ROOM</span>
        <h2>El trono espera.</h2>
        <p className="subtitle">Dos ejércitos. Un tablero. Cada captura cuenta una historia.</p>
        <div className="turn-status">
          <div className={`status-dot ${game.turn()==='w'?'status-ivory':'status-arcane'}`}></div>
          <div><small>TURNO ACTUAL</small><strong>{game.turn()==='w'?'Reino de Marfil':'Orden Arcana'}</strong></div>
        </div>
        <div className="data-row"><span>Movimientos</span><strong>{moveCount}</strong></div>
        <div className="data-row"><span>Última jugada</span><strong>{lastMove}</strong></div>
        <div className="hint">{duel?'La batalla está en curso. La posición se actualizará al terminar.':promotion?'Elige la pieza que reemplazará al peón.':message}</div>
        <div className="button-row">
          <button onClick={undo} disabled={!moveCount&&!duel&&!promotion}>↶ Deshacer</button>
          <button onClick={reset}>↺ Reiniciar</button>
        </div>
        {duel && <button className="skip" onClick={()=>finishBattle(duel.id)}>Saltar animación →</button>}
        <div className="notes"><b>VERTICAL SLICE</b><p>Este prototipo usa figuras geométricas temporales y una coreografía genérica. Se integrarán personajes de Blender (GLB), animaciones por clips y un director de combate modular.</p></div>
      </aside>
    </div>
  </main>;
}
