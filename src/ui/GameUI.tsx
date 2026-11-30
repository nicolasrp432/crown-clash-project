import { useEffect, useMemo, useRef, useState } from 'react';
import { replayGame, useGameStore, type Ending, type GamePhase } from '../chess/store';
import { ChessScene } from '../scene/ChessScene';
import { camera } from '../scene/sceneBus';
import { useAudioSettings } from '../audio/settings';

const TOUCH = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;
const CAMERA_HINT = TOUCH
  ? 'UN DEDO: GIRAR · DOS DEDOS: ZOOM Y MOVER · DOBLE TOQUE: ACERCARSE'
  : 'ARRASTRA: GIRAR · RUEDA: ZOOM · CLIC DERECHO: MOVER · DOBLE CLIC: ACERCARSE';

const FACTION = { w: { subject: 'el Reino de Marfil', of: 'del Reino de Marfil' }, b: { subject: 'la Orden Arcana', of: 'de la Orden Arcana' } } as const;
const DRAW_TITLE = { stalemate: 'Rey ahogado', threefold: 'Triple repetición', insufficient: 'Material insuficiente', fifty: 'Regla de los 50 movimientos' } as const;

/** The result screen (CC-044): shown once the closing cinematic has played. */
function EndingDialog({ ending, onNewGame, onUndo, onClose }: { ending: Ending; onNewGame: () => void; onUndo: () => void; onClose: () => void }) {
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => { first.current?.focus(); }, []);
  const mate = ending.kind === 'checkmate';
  const loser = mate ? (ending.winner === 'w' ? 'b' : 'w') : null;
  return <div className="ending-overlay" role="dialog" aria-modal="true" aria-labelledby="ending-title" onKeyDown={e => { if (e.key === 'Escape') onClose(); }}>
    <div className={`ending-card ${mate ? `ending-${ending.winner}` : 'ending-draw'}`}>
      <span className="eyebrow">{mate ? 'JAQUE MATE' : 'TABLAS'}</span>
      <h2 id="ending-title">{mate ? `Victoria ${FACTION[ending.winner].of}` : DRAW_TITLE[ending.reason]}</h2>
      <p>{mate
        ? `El rey ${FACTION[loser!].of} se rinde tras ${ending.plies} jugadas. Golpe final: ${ending.lastMove}.`
        : `Ningún ejército puede reclamar el trono. ${ending.plies} jugadas; última: ${ending.lastMove}.`}</p>
      <div className="ending-actions">
        <button ref={first} onClick={onNewGame}>Nueva partida</button>
        <button onClick={onUndo}>↶ Deshacer jugada</button>
        <button onClick={onClose}>Contemplar el tablero</button>
      </div>
    </div>
  </div>;
}

const PHASE_HINT: Partial<Record<GamePhase, string>> = {
  battling: 'La batalla está en curso. La posición se actualizará al terminar.',
  promoting: 'Elige la pieza que reemplazará al peón.',
  resolving: 'El vencedor ocupa la casilla.',
};

/** Speaker icon (drawn, not an emoji: emoji differ per platform and are missing on some). */
function SpeakerIcon({ muted }: { muted: boolean }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor" fillOpacity=".18" />
    {muted
      ? <path d="M16 9.5l5 5M21 9.5l-5 5" />
      : <><path d="M15.5 9a4.2 4.2 0 0 1 0 6" /><path d="M18.2 6.5a8 8 0 0 1 0 11" /></>}
  </svg>;
}

/** Sound settings (CC-080): mute and volume, remembered in this browser. M toggles mute. */
function SoundSettings() {
  const volume = useAudioSettings(s => s.volume);
  const muted = useAudioSettings(s => s.muted);
  const setVolume = useAudioSettings(s => s.setVolume);
  const toggleMute = useAudioSettings(s => s.toggleMute);
  return <div className="sound-settings">
    <b>SONIDO</b>
    <div className="sound-row">
      <button className="sound-mute" onClick={toggleMute} aria-pressed={muted} aria-label={muted ? 'Activar el sonido' : 'Silenciar'} title="Silenciar (M)"><SpeakerIcon muted={muted} /></button>
      <input type="range" min={0} max={100} step={1} value={Math.round((muted ? 0 : volume) * 100)} onChange={e => setVolume(Number(e.target.value) / 100)} aria-label="Volumen" />
      <span className="sound-level">{muted ? 'Mudo' : `${Math.round(volume * 100)} %`}</span>
    </div>
  </div>;
}

export function GameUI() {
  const history = useGameStore(s=>s.history);
  const phase = useGameStore(s=>s.phase);
  const duel = useGameStore(s=>s.duel);
  const lastMove = useGameStore(s=>s.lastMove);
  const promotion = useGameStore(s=>s.promotion);
  const choosePromotion = useGameStore(s=>s.choosePromotion);
  const cancelPromotion = useGameStore(s=>s.cancelPromotion);
  const moveCount = history.length;
  const finishBattle = useGameStore(s=>s.finishBattle);
  const undo = useGameStore(s=>s.undo);
  const reset = useGameStore(s=>s.reset);
  const game = useMemo(()=>replayGame(history),[history]);
  const ending = useGameStore(s=>s.ending);
  const [dismissed, setDismissed] = useState<Ending | null>(null);
  const muted = useAudioSettings(s => s.muted);
  const toggleMute = useAudioSettings(s => s.toggleMute);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName) && (e.target as HTMLInputElement).type !== 'range');
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'm' || e.key === 'M') toggleMute();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleMute]);
  const message = game.isCheckmate() ? `Jaque mate · vence ${game.turn()==='w'?FACTION.b.subject:FACTION.w.subject}`:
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
        <ChessScene/>
        {duel && <div className="battle-badge">⚔ CINEMATIC BATTLE</div>}
        {ending && dismissed !== ending && <EndingDialog ending={ending} onNewGame={reset} onUndo={undo} onClose={()=>setDismissed(ending)} />}
        {promotion && <div className="promotion-overlay" role="dialog" aria-label="Elige la promoción del peón"><p>ELIGE TU PROMOCIÓN</p><div className="promotion-choices">{(['q','r','b','n'] as const).map(piece => <button key={piece} onClick={()=>choosePromotion(piece)} aria-label={`Promocionar a ${({q:'reina',r:'torre',b:'alfil',n:'caballo'})[piece]}`}>{({q:'♛',r:'♜',b:'♝',n:'♞'})[piece]}</button>)}</div><button className="promotion-cancel" onClick={cancelPromotion}>Cancelar</button></div>}
        <div className="camera-tools" role="toolbar" aria-label="Cámara y sonido">
          <button onClick={()=>camera.zoom(0.7)} disabled={!!duel} aria-label="Acercar la cámara" title="Acercar (+)">＋</button>
          <button onClick={()=>camera.zoom(1.4)} disabled={!!duel} aria-label="Alejar la cámara" title="Alejar (−)">－</button>
          <button onClick={()=>camera.home()} disabled={!!duel} aria-label="Volver a la vista del tablero" title="Vista del tablero (R)">⌂</button>
          <button className="sound-toggle" onClick={toggleMute} aria-pressed={muted} aria-label={muted ? 'Activar el sonido' : 'Silenciar'} title="Sonido (M)"><SpeakerIcon muted={muted} /></button>
        </div>
        <div className="board-footer"><span>PULSA UNA PIEZA Y DESPUÉS UNA CASILLA VÁLIDA</span><span className="camera-hint">{CAMERA_HINT}</span></div>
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
        <div className="hint" aria-live="polite">{PHASE_HINT[phase] ?? message}</div>
        <div className="button-row">
          <button onClick={undo} disabled={!moveCount&&!duel&&!promotion}>↶ Deshacer</button>
          <button onClick={reset}>↺ Reiniciar</button>
        </div>
        {duel && !duel.committed && <button className="skip" onClick={()=>finishBattle(duel.id)}>Saltar animación →</button>}
        <SoundSettings/>
        <div className="notes"><b>CÁMARA</b><p>{TOUCH ? 'Gira con un dedo, pellizca para acercarte y arrastra con dos dedos para moverte. Doble toque sobre una pieza para verla de cerca.' : 'Arrastra para girar, rueda para acercarte al punto bajo el cursor y clic derecho para moverte. Doble clic sobre una pieza para verla de cerca. Teclado: flechas, + y −, F (pieza seleccionada), R (vista del tablero) y M (sonido).'}</p></div>
      </aside>
    </div>
  </main>;
}
