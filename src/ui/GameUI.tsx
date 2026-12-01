import { useEffect, useMemo, useRef, useState } from 'react';
import type { Color, PieceSymbol } from 'chess.js';
import { LEVELS } from '../ai/search';
import { isCpuTurn, replayGame, useGameStore, type Ending, type GameMode, type GamePhase } from '../chess/store';
import { ChessScene } from '../scene/ChessScene';
import { camera } from '../scene/sceneBus';
import { useAudioSettings } from '../audio/settings';
import { battleModeOf, useSettings, type BattleMode, type PieceStyle, type Quality } from '../settings';
import { SCENE_IDS, SCENES, type SceneId } from '../scene/themes';
import { useTheme } from '../scene/useTheme';
import { capturedBy, MoveHistory, PIECE_GLYPH, PIECE_VALUE } from './MoveHistory';
import { FACTION_NAME, modeLabel, StartMenu } from './StartMenu';
import { useUiStore } from './uiStore';
import { ConfirmDialog } from './ConfirmDialog';
import { hasWebGL, LoadingScreen, NoWebGL, SceneBoundary } from './LoadingScreen';
import { cpuAcceptsDraw } from '../ai/drawOffer';
import { activeProfile, useProfiles } from '../profiles';
import { ProfileScreen } from './ProfileScreen';
import { navigate, useRoute } from './router';

const TOUCH = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;
const CAMERA_HINT = TOUCH
  ? 'UN DEDO: GIRAR · DOS DEDOS: ZOOM Y MOVER · DOBLE TOQUE: ACERCARSE'
  : 'ARRASTRA: GIRAR · RUEDA: ZOOM · CLIC DERECHO: MOVER · DOBLE CLIC: ACERCARSE';

const FACTION = { w: { subject: 'el Reino de Marfil', of: 'del Reino de Marfil' }, b: { subject: 'la Orden Arcana', of: 'de la Orden Arcana' } } as const;
const DRAW_TITLE = { stalemate: 'Rey ahogado', threefold: 'Triple repetición', insufficient: 'Material insuficiente', fifty: 'Regla de los 50 movimientos', agreement: 'Tablas acordadas' } as const;

/** The result screen (CC-044, CC-123): shown once the closing cinematic has played. */
function EndingDialog({ ending, mode, onNewGame, onUndo, onMenu, onClose }: { ending: Ending; mode: GameMode; onNewGame: () => void; onUndo: () => void; onMenu: () => void; onClose: () => void }) {
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => { first.current?.focus({ preventScroll: true }); }, []);
  const vsCpu = mode.kind === 'cpu';
  const cpuName = vsCpu ? LEVELS[mode.level].name : '';
  let eyebrow: string, title: string, text: string, tone: string, won = false;
  if (ending.kind === 'draw') {
    eyebrow = 'TABLAS'; tone = 'ending-draw';
    title = DRAW_TITLE[ending.reason];
    text = ending.reason === 'agreement'
      ? `Ambos ejércitos envainan las armas tras ${ending.plies} jugadas.`
      : `Ningún ejército puede reclamar el trono. ${ending.plies} jugadas; última: ${ending.lastMove}.`;
  } else {
    const loser = ending.winner === 'w' ? 'b' : 'w';
    won = vsCpu && ending.winner === mode.human;
    tone = `ending-${ending.winner}`;
    if (ending.kind === 'resign') {
      eyebrow = 'ABANDONO';
      title = vsCpu ? 'Te has rendido' : `Victoria ${FACTION[ending.winner].of}`;
      text = vsCpu
        ? `El ${cpuName} gana por abandono tras ${ending.plies} jugadas.`
        : `${FACTION[loser].subject[0].toUpperCase()}${FACTION[loser].subject.slice(1)} depone la corona tras ${ending.plies} jugadas.`;
    } else {
      eyebrow = 'JAQUE MATE';
      title = vsCpu ? (won ? '¡Victoria!' : 'La máquina gana') : `Victoria ${FACTION[ending.winner].of}`;
      text = vsCpu
        ? `${won ? `Has derrotado al ${cpuName}` : `El ${cpuName} te ha vencido`} con ${FACTION[ending.winner].subject} tras ${ending.plies} jugadas. Golpe final: ${ending.lastMove}.`
        : `El rey ${FACTION[loser].of} se rinde tras ${ending.plies} jugadas. Golpe final: ${ending.lastMove}.`;
    }
  }
  const players = ending.kind === 'resign' || (ending.kind === 'draw' && ending.reason === 'agreement');
  return <div className="ending-overlay" role="dialog" aria-modal="true" aria-labelledby="ending-title" onKeyDown={e => { if (e.key === 'Escape') onClose(); }}>
    <div className={`ending-card ${tone}`}>
      <span className="eyebrow">{eyebrow}</span>
      <h2 id="ending-title">{title}</h2>
      <p>{text}</p>
      <div className="ending-actions">
        <button ref={first} onClick={onNewGame}>{vsCpu && !won && ending.kind !== 'draw' ? 'Revancha' : 'Nueva partida'}</button>
        <button onClick={onUndo}>{players ? '↶ Retomar la partida' : '↶ Deshacer jugada'}</button>
        <button onClick={onClose}>Contemplar el tablero</button>
        <button onClick={onMenu}>Menú</button>
      </div>
    </div>
  </div>;
}

const PROMOTION = [['q', '♛', 'reina'], ['r', '♜', 'torre'], ['b', '♝', 'alfil'], ['n', '♞', 'caballo']] as const;

/** Promotion choice: click, or Q / R / B / N on the keyboard; Escape cancels. */
function PromotionDialog({ onChoose, onCancel }: { onChoose: (piece: 'q' | 'r' | 'b' | 'n') => void; onCancel: () => void }) {
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'escape') onCancel();
      else if (k === 'q' || k === 'r' || k === 'b' || k === 'n') onChoose(k);
      else if (k === 'd') onChoose('q');   // dama
      else if (k === 't') onChoose('r');   // torre
      else if (k === 'a') onChoose('b');   // alfil
      else if (k === 'c') onChoose('n');   // caballo
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onChoose, onCancel]);
  return <div className="promotion-overlay" role="dialog" aria-label="Elige la promoción del peón">
    <p>ELIGE TU PROMOCIÓN</p>
    <div className="promotion-choices">{PROMOTION.map(([piece, glyph, name], i) =>
      <button key={piece} ref={i === 0 ? first : undefined} onClick={() => onChoose(piece)} aria-label={`Promocionar a ${name}`} title={`${name} (${name[0].toUpperCase()})`}>{glyph}</button>)}</div>
    <button className="promotion-cancel" onClick={onCancel}>Cancelar (Esc)</button>
  </div>;
}

/** Speaker icon (drawn, not an emoji: emoji differ per platform and are missing on some). */
function SpeakerIcon({ muted }: { muted: boolean }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor" fillOpacity=".18" />
    {muted
      ? <path d="M16 9.5l5 5M21 9.5l-5 5" />
      : <><path d="M15.5 9a4.2 4.2 0 0 1 0 6" /><path d="M18.2 6.5a8 8 0 0 1 0 11" /></>}
  </svg>;
}

function Segmented<T extends string>({ label, value, options, onChange, disabled, hint }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void; disabled?: boolean; hint?: string }) {
  return <div className="setting">
    <span className="setting-label">{label}</span>
    <div className="segmented" role="group" aria-label={label}>
      {options.map(([v, text]) => <button key={v} aria-pressed={value === v} disabled={disabled} onClick={() => onChange(v)}>{text}</button>)}
    </div>
    {hint && <small className="setting-hint">{hint}</small>}
  </div>;
}

const PIECE_STYLES: readonly (readonly [PieceStyle, string])[] = [['heroes', 'Personajes'], ['classic', 'Clásicas']];
const SCENE_OPTIONS: readonly (readonly [SceneId, string])[] = SCENE_IDS.map(id => [id, SCENES[id].name] as const);

const BATTLES: readonly (readonly [BattleMode, string])[] = [['full', 'Completas'], ['quick', 'Rápidas'], ['off', 'Sin duelo']];
const QUALITIES: readonly (readonly [Quality, string])[] = [['high', 'Alta'], ['balanced', 'Media'], ['low', 'Baja']];

function Toggle({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) {
  return <label className="toggle">
    <span><span className="setting-label">{label}</span>{hint && <small>{hint}</small>}</span>
    <input type="checkbox" role="switch" checked={value} onChange={e => onChange(e.target.checked)} />
    <i aria-hidden="true" />
  </label>;
}

const CAN_VIBRATE = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

/** Settings (CC-020, CC-122), remembered in this browser. M toggles mute. */
function SettingsPanel() {
  const battles = useSettings(s => s.battles);
  const quality = useSettings(s => s.quality);
  const hints = useSettings(s => s.hints);
  const coordinates = useSettings(s => s.coordinates);
  const rotate = useSettings(s => s.rotate);
  const haptics = useSettings(s => s.haptics);
  const pieces = useSettings(s => s.pieces);
  const scene = useSettings(s => s.scene);
  const setSettings = useSettings(s => s.set);
  // The figures cannot change while a duel is using them.
  const dueling = useGameStore(s => !!s.duel);
  const volume = useAudioSettings(s => s.volume);
  const muted = useAudioSettings(s => s.muted);
  const setVolume = useAudioSettings(s => s.setVolume);
  const toggleMute = useAudioSettings(s => s.toggleMute);
  return <details className="settings">
    <summary>AJUSTES</summary>
    <Segmented label="Escenario" value={scene} options={SCENE_OPTIONS} onChange={v => setSettings({ scene: v })} hint={SCENES[scene].tagline} />
    <Segmented label="Piezas" value={pieces} options={PIECE_STYLES} onChange={v => setSettings({ pieces: v })} disabled={dueling}
      hint={pieces === 'classic' ? 'Piezas de madera sin animaciones: las capturas se resuelven en el tablero' : undefined} />
    <Segmented label="Batallas" value={pieces === 'classic' ? 'off' : battles} options={BATTLES} onChange={v => setSettings({ battles: v })} disabled={pieces === 'classic'} />
    <Segmented label="Calidad" value={quality} options={QUALITIES} onChange={v => setSettings({ quality: v })} />
    <div className="setting">
      <span className="setting-label">Sonido</span>
      <div className="sound-row">
        <button className="sound-mute" onClick={toggleMute} aria-pressed={muted} aria-label={muted ? 'Activar el sonido' : 'Silenciar'} title="Silenciar (M)"><SpeakerIcon muted={muted} /></button>
        <input type="range" min={0} max={100} step={1} value={Math.round((muted ? 0 : volume) * 100)} onChange={e => setVolume(Number(e.target.value) / 100)} aria-label="Volumen" />
        <span className="sound-level">{muted ? 'Mudo' : `${Math.round(volume * 100)} %`}</span>
      </div>
    </div>
    <Toggle label="Jugadas posibles" hint="Marca las casillas a las que puede ir la pieza elegida" value={hints} onChange={v => setSettings({ hints: v })} />
    <Toggle label="Coordenadas" hint="Letras y números en el marco del tablero" value={coordinates} onChange={v => setSettings({ coordinates: v })} />
    <Toggle label="Girar el tablero" hint="Dos jugadores: la vista pasa al lado de quien mueve" value={rotate} onChange={v => setSettings({ rotate: v })} />
    {CAN_VIBRATE && <Toggle label="Vibración" hint="En los golpes y los jaques" value={haptics} onChange={v => setSettings({ haptics: v })} />}
  </details>;
}

/** Level of the CPU, adjustable mid-game. */
function LevelControl({ level }: { level: number }) {
  const setLevel = useGameStore(s => s.setLevel);
  return <div className="level-control" role="group" aria-label="Nivel de la máquina">
    <button onClick={() => setLevel(level - 1)} disabled={level <= 0} aria-label="Bajar el nivel">−</button>
    <div><strong>{LEVELS[level].name}</strong><small>{LEVELS[level].title}</small></div>
    <button onClick={() => setLevel(level + 1)} disabled={level >= LEVELS.length - 1} aria-label="Subir el nivel">+</button>
  </div>;
}

/**
 * Phone layout: one strip per army over the free space above and below the board (the far army on
 * top), with whose turn it is, who they are and what they have taken.
 */
function PlayerStrip({ color, where, turn, mode, thinking, taken, lead }: { color: Color; where: 'top' | 'bottom'; turn: Color; mode: GameMode; thinking: boolean; taken: PieceSymbol[]; lead: number }) {
  const me = useProfiles(activeProfile);
  const who = mode.kind === 'cpu' ? (mode.human === color ? me?.name ?? 'Tú' : LEVELS[mode.level].name) : null;
  const active = turn === color;
  return <div className={`player-strip strip-${where}${active ? ' strip-active' : ''}`} aria-hidden="true">
    <span className={`status-dot ${color === 'w' ? 'status-ivory' : 'status-arcane'}${active && thinking ? ' status-thinking' : ''}`} />
    <span className="strip-name">{FACTION_NAME[color]}{who && <small>{who}</small>}</span>
    <span className="strip-taken">{taken.map((p, i) => <span key={i} className={`glyph glyph-${color === 'w' ? 'b' : 'w'}`}>{PIECE_GLYPH[p]}</span>)}{lead > 0 && <b>+{lead}</b>}</span>
  </div>;
}

const PHASE_HINT: Partial<Record<GamePhase, string>> = {
  battling: 'La batalla está en curso. La posición se actualizará al terminar.',
  promoting: 'Elige la pieza que reemplazará al peón.',
  resolving: 'El vencedor ocupa la casilla.',
};

export function GameUI() {
  const history = useGameStore(s => s.history);
  const phase = useGameStore(s => s.phase);
  const duel = useGameStore(s => s.duel);
  const promotion = useGameStore(s => s.promotion);
  const mode = useGameStore(s => s.mode);
  const thinking = useGameStore(s => s.thinking);
  const choosePromotion = useGameStore(s => s.choosePromotion);
  const cancelPromotion = useGameStore(s => s.cancelPromotion);
  const finishBattle = useGameStore(s => s.finishBattle);
  const undo = useGameStore(s => s.undo);
  const reset = useGameStore(s => s.reset);
  const ending = useGameStore(s => s.ending);
  const concluded = useGameStore(s => s.concluded);
  const canConclude = useGameStore(s => s.canConclude());
  const resign = useGameStore(s => s.resign);
  const agreeDraw = useGameStore(s => s.agreeDraw);
  /** A confirmation on screen (CC-123), and a short notice (the CPU turning down a draw). */
  const [confirm, setConfirm] = useState<null | 'reset' | 'resign' | 'draw'>(null);
  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => { if (!notice) return; const t = setTimeout(() => setNotice(null), 3800); return () => clearTimeout(t); }, [notice]);
  const menu = useUiStore(s => s.menu);
  const setMenu = useUiStore(s => s.setMenu);
  const duelTitle = useUiStore(s => s.duelTitle);
  const theme = useTheme();
  // A capture played on the board (battles off, classic pieces) is not a duel: no badge, no cinema layout.
  const staged = useSettings(battleModeOf) !== 'off';
  const game = useMemo(() => replayGame(history), [history]);
  const webgl = useMemo(hasWebGL, []);
  const [dismissed, setDismissed] = useState<Ending | null>(null);
  /** Phone layout: the panel is a bottom sheet over the board, closed by default. */
  const [sheet, setSheet] = useState(false);
  const muted = useAudioSettings(s => s.muted);
  const toggleMute = useAudioSettings(s => s.toggleMute);
  const cpuTurn = isCpuTurn(mode, history);
  // `/logout` signs out and goes on to `/login` (F11).
  const route = useRoute();
  const signOut = useProfiles(s => s.signOut);
  useEffect(() => { if (route === 'logout') { signOut(); navigate('login', true); } }, [route, signOut]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName) && (e.target as HTMLInputElement).type !== 'range');
      if (typing || e.metaKey || e.ctrlKey || e.altKey || useGameStore.getState().promotion) return;
      if (e.key === 'm' || e.key === 'M') toggleMute();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleMute]);

  const turn = game.turn();
  const you = mode.kind === 'cpu' ? (turn === mode.human ? ' · tú' : ' · la máquina') : '';
  const message = concluded ? 'Partida terminada.' : notice ? notice : game.isCheckmate() ? `Jaque mate · vence ${turn === 'w' ? FACTION.b.subject : FACTION.w.subject}`
    : game.isDraw() ? 'Partida terminada en tablas'
      : thinking ? `${FACTION_NAME[turn]} medita su jugada…`
        : game.isCheck() ? (cpuTurn ? '¡Jaque a la máquina!' : '¡Jaque!')
          : cpuTurn ? 'Turno de la máquina.' : 'Selecciona una pieza para mover';
  const undoable = history.length > 0 || !!duel || !!promotion;
  const taken = useMemo(() => capturedBy(history), [history]);
  const material = (c: Color) => taken[c].reduce((sum, p) => sum + PIECE_VALUE[p], 0);
  const lead = material('w') - material('b');
  const near: Color = mode.kind === 'cpu' ? mode.human : 'w';
  const far: Color = near === 'w' ? 'b' : 'w';
  const inProgress = history.length > 0 && !game.isGameOver() && !concluded;
  const askReset = () => (inProgress ? setConfirm('reset') : reset());
  const offerDraw = () => {
    if (mode.kind !== 'cpu') { setConfirm('draw'); return; }
    if (cpuAcceptsDraw(history, mode.human === 'w' ? 'b' : 'w', mode.level)) agreeDraw();
    else setNotice(`El ${LEVELS[mode.level].name} rechaza las tablas: aún cree que puede ganar.`);
  };
  const other = FACTION_NAME[turn === 'w' ? 'b' : 'w'];
  const confirmation = confirm === 'reset'
    ? <ConfirmDialog title="¿Empezar de nuevo?" text="Se perderá la partida en curso." confirm="Reiniciar" danger onConfirm={() => { setConfirm(null); reset(); }} onCancel={() => setConfirm(null)} />
    : confirm === 'resign'
      ? <ConfirmDialog title="¿Rendirse?" text={mode.kind === 'cpu' ? `La partida se dará por perdida ante el ${LEVELS[mode.level].name}.` : `${FACTION_NAME[turn]} depondrá la corona y ${other} ganará la partida.`} confirm="Rendirse" danger onConfirm={() => { setConfirm(null); setSheet(false); resign(); }} onCancel={() => setConfirm(null)} />
      : confirm === 'draw'
        ? <ConfirmDialog title={`${FACTION_NAME[turn]} ofrece tablas`} text={`Pasa el dispositivo: ¿acepta ${other} acabar la partida en tablas?`} confirm="Aceptar tablas" cancel="Seguir jugando" onConfirm={() => { setConfirm(null); setSheet(false); agreeDraw(); }} onCancel={() => setConfirm(null)} />
        : null;
  const strip = (color: Color, where: 'top' | 'bottom') => <PlayerStrip color={color} where={where} turn={turn} mode={mode} thinking={thinking} taken={taken[color]} lead={color === 'w' ? lead : -lead} />;

  return <main className="app-shell">
    <header className="topbar">
      <div className="brand-mark">♛</div>
      <div><div className="eyebrow">AJEDREZ DE FANTASÍA</div><h1>CROWN <span>&</span> CLASH</h1></div>
      <button className="topbar-menu" onClick={() => setMenu(true)}>Menú</button>
    </header>
    <div className="game-layout">
      <div className={`board-area${duel && staged ? ' dueling' : ''}`}>
        <div className="board-header"><span>{theme.boardTitle}</span><span>{mode.kind === 'cpu' ? `CONTRA EL ${LEVELS[mode.level].name.toUpperCase()}` : 'DOS JUGADORES · POR TURNOS'}</span></div>
        {webgl ? <SceneBoundary><ChessScene /></SceneBoundary> : <NoWebGL />}
        {strip(far, 'top')}{strip(near, 'bottom')}
        {sheet && <div className="sheet-scrim" onClick={() => setSheet(false)} aria-hidden="true" />}
        {duel && staged && <div className="battle-badge">⚔ {duelTitle ?? 'Duelo'}</div>}
        {thinking && !duel && <div className="thinking-badge" aria-live="polite"><span className="thinking-dots" aria-hidden="true"><i/><i/><i/></span>{FACTION_NAME[turn]} medita</div>}
        {ending && dismissed !== ending && !menu && <EndingDialog ending={ending} mode={mode} onNewGame={reset} onUndo={undo} onMenu={() => setMenu(true)} onClose={() => setDismissed(ending)} />}
        {promotion && <PromotionDialog onChoose={choosePromotion} onCancel={cancelPromotion} />}
        {confirmation}
        <div className="camera-tools" role="toolbar" aria-label="Cámara y sonido">
          <button onClick={() => camera.zoom(0.7)} disabled={!!duel} aria-label="Acercar la cámara" title="Acercar (+)">＋</button>
          <button onClick={() => camera.zoom(1.4)} disabled={!!duel} aria-label="Alejar la cámara" title="Alejar (−)">－</button>
          <button onClick={() => camera.home()} disabled={!!duel} aria-label="Volver a la vista del tablero" title="Vista del tablero (R)">⌂</button>
          <button className="sound-toggle" onClick={toggleMute} aria-pressed={muted} aria-label={muted ? 'Activar el sonido' : 'Silenciar'} title="Sonido (M)"><SpeakerIcon muted={muted} /></button>
        </div>
        <div className="board-footer"><span>PULSA UNA PIEZA Y DESPUÉS UNA CASILLA VÁLIDA</span><span className="camera-hint">{CAMERA_HINT}</span></div>
      </div>
      <aside className={`panel ${sheet ? 'sheet-open' : 'sheet-closed'}`} aria-label="Partida">
        <div className="sheet-peek">
          <div className={`status-dot ${turn === 'w' ? 'status-ivory' : 'status-arcane'}${thinking ? ' status-thinking' : ''}`}></div>
          <div className="peek-text"><strong>{FACTION_NAME[turn]}{you}</strong><small aria-live="polite">{PHASE_HINT[phase] ?? message}</small></div>
          {duel && !duel.committed
            ? <button className="peek-action peek-skip" onClick={() => finishBattle(duel.id)}>Saltar →</button>
            : <button className="peek-action" onClick={undo} disabled={!undoable} aria-label="Deshacer">↶</button>}
          <button className="peek-toggle" onClick={() => setSheet(o => !o)} aria-expanded={sheet} aria-label={sheet ? 'Cerrar el panel' : 'Abrir el panel: historial, nivel y ajustes'}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={sheet ? 'M6 9l6 6 6-6' : 'M6 15l6-6 6 6'} /></svg>
          </button>
        </div>
        <span className="eyebrow">SALA DE GUERRA</span>
        <h2>El trono espera.</h2>
        <p className="subtitle">{modeLabel(mode)}</p>
        {mode.kind === 'cpu' && <LevelControl level={mode.level} />}
        <div className="turn-status">
          <div className={`status-dot ${turn === 'w' ? 'status-ivory' : 'status-arcane'}${thinking ? ' status-thinking' : ''}`}></div>
          <div><small>TURNO ACTUAL</small><strong>{FACTION_NAME[turn]}{you}</strong></div>
        </div>
        <MoveHistory history={history} />
        <div className="hint" aria-live="polite">{PHASE_HINT[phase] ?? message}</div>
        <div className="button-row">
          <button onClick={undo} disabled={!undoable}>↶ Deshacer</button>
          <button onClick={askReset}>↺ Reiniciar</button>
        </div>
        <div className="conclude-row">
          <button onClick={() => setConfirm('resign')} disabled={!canConclude || cpuTurn}>⚑ Rendirse</button>
          <button onClick={offerDraw} disabled={!canConclude || cpuTurn}>½ Ofrecer tablas</button>
        </div>
        {duel && !duel.committed && <button className="skip" onClick={() => finishBattle(duel.id)}>Saltar animación →</button>}
        <SettingsPanel />
        <details className="notes"><summary>CÁMARA</summary><p>{TOUCH ? 'Gira con un dedo, pellizca para acercarte y arrastra con dos dedos para moverte. Doble toque sobre una pieza para verla de cerca.' : 'Arrastra para girar, rueda para acercarte al punto bajo el cursor y clic derecho para moverte. Doble clic sobre una pieza para verla de cerca. Teclado: flechas, + y −, F (pieza seleccionada), R (vista del tablero) y M (sonido).'}</p></details>
      </aside>
    </div>
    {route !== 'game' ? <ProfileScreen /> : menu && <StartMenu />}
    {webgl && <LoadingScreen />}
  </main>;
}
