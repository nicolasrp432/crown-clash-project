import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Color, type PieceSymbol } from 'chess.js';
import { LEVELS } from '../ai/search';
import { formatClock } from '../chess/clock';
import { isCpuTurn, replayGame, useGameStore, type Ending, type GameMode, type GamePhase } from '../chess/store';
import { PUZZLES, PUZZLE_CATEGORY_LABEL } from '../modes/puzzles';
import { ChessScene } from '../scene/ChessScene';
import { camera } from '../scene/sceneBus';
import { useAudioSettings } from '../audio/settings';
import { battleModeOf, useSettings, type BattleMode, type PieceStyle, type Quality } from '../settings';
import { ARMY_PACK_IDS, ARMY_PACKS, factionOf } from '../packs/registry';
import type { ArmyPackId } from '../packs/types';
import { preloadPack } from '../scene/characters/CharacterModel';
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
import { BrandCrest, BrandWordmark } from './BrandLogo';
import { ReplayBar } from './ReplayBar';

const TOUCH = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;
const CAMERA_HINT = TOUCH
  ? 'UN DEDO: GIRAR · DOS DEDOS: ZOOM Y MOVER · DOBLE TOQUE: ACERCARSE'
  : 'ARRASTRA: GIRAR · RUEDA: ZOOM · CLIC DERECHO: MOVER · DOBLE CLIC: ACERCARSE';

const FACTION = { w: { subject: 'el Reino de Marfil', of: 'del Reino de Marfil' }, b: { subject: 'la Orden Arcana', of: 'de la Orden Arcana' } } as const;
const DRAW_TITLE = { stalemate: 'Rey ahogado', threefold: 'Triple repetición', insufficient: 'Material insuficiente', fifty: 'Regla de los 50 movimientos', agreement: 'Tablas acordadas' } as const;

/** The result screen (CC-044, CC-123, CC-190, CC-192): shown once the closing cinematic has played. */
function EndingDialog({ ending, mode, canReplay, onNewGame, onUndo, onReplay, onMenu, onClose }: { ending: Ending; mode: GameMode; canReplay: boolean; onNewGame: () => void; onUndo: () => void; onReplay: () => void; onMenu: () => void; onClose: () => void }) {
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
    } else if (ending.kind === 'timeout') {
      eyebrow = 'TIEMPO AGOTADO';
      title = vsCpu ? (won ? '¡Victoria por tiempo!' : 'Se acabó tu tiempo') : `Victoria ${FACTION[ending.winner].of}`;
      text = vsCpu
        ? `${won ? `El reloj del ${cpuName} llegó a cero` : `Tu reloj llegó a cero frente al ${cpuName}`} tras ${ending.plies} jugadas.`
        : `El reloj ${FACTION[loser].of} llegó a cero tras ${ending.plies} jugadas.`;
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
        {canReplay && <button onClick={onReplay}>▶ Ver repetición</button>}
        {ending.kind !== 'timeout' && <button onClick={onUndo}>{players ? '↶ Retomar la partida' : '↶ Deshacer jugada'}</button>}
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

/** Padlock / camera-lock icon (CC-160): shows whether the board stays centred or orbits freely. */
function LockIcon({ locked }: { locked: boolean }) {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="5" y="11" width="14" height="9" rx="2.5" fill="currentColor" fillOpacity={locked ? '.22' : '.08'} />
    {locked
      ? <path d="M8 11V7.5a4 4 0 0 1 8 0V11" />
      : <path d="M8 11V7.5a4 4 0 0 1 7.6-1.7" />}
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
const ARMY_OPTIONS: readonly (readonly [ArmyPackId, string])[] = ARMY_PACK_IDS.map(id => [id, ARMY_PACKS[id].name.replace('Reino ', '').replace('Mechas ', '')] as const);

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
  const cameraLock = useSettings(s => s.cameraLock);
  const pieces = useSettings(s => s.pieces);
  const scene = useSettings(s => s.scene);
  const whiteArmy = useSettings(s => s.whiteArmy);
  const blackArmy = useSettings(s => s.blackArmy);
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
    {pieces === 'heroes' && <>
      <Segmented label="Ejército blanco" value={whiteArmy} options={ARMY_OPTIONS} disabled={dueling}
        onChange={v => { preloadPack(v); setSettings({ whiteArmy: v }); }} />
      <Segmented label="Ejército negro" value={blackArmy} options={ARMY_OPTIONS} disabled={dueling}
        onChange={v => { preloadPack(v); setSettings({ blackArmy: v }); }} />
    </>}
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
    <Toggle label="Fijar cámara" hint="Mantiene el tablero centrado y evita giros accidentales al tocar" value={cameraLock} onChange={v => setSettings({ cameraLock: v })} />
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
 * top), with whose turn it is, who they are, optional chess clock and what they have taken.
 */
function PlayerStrip({ color, where, turn, mode, thinking, taken, lead, clockMs }: { color: Color; where: 'top' | 'bottom'; turn: Color; mode: GameMode; thinking: boolean; taken: PieceSymbol[]; lead: number; clockMs: number | null }) {
  const me = useProfiles(activeProfile);
  const packId = useSettings(s => (color === 'w' ? s.whiteArmy : s.blackArmy));
  const faction = factionOf(packId, color);
  const who = mode.kind === 'cpu' ? (mode.human === color ? me?.name ?? 'Tú' : LEVELS[mode.level].name) : null;
  const active = turn === color;
  const low = clockMs !== null && clockMs > 0 && clockMs < 20_000;
  return <div className={`player-strip strip-${where}${active ? ' strip-active' : ''}`} aria-hidden="true">
    <span className={`status-dot ${color === 'w' ? 'status-ivory' : 'status-arcane'}${active && thinking ? ' status-thinking' : ''}`} style={{ background: faction.swatch }} />
    <span className="strip-name">{faction.name}{who && <small>{who}</small>}</span>
    <span className="strip-taken">{taken.map((p, i) => <span key={i} className={`glyph glyph-${color === 'w' ? 'b' : 'w'}`}>{PIECE_GLYPH[p]}</span>)}{lead > 0 && <b>+{lead}</b>}</span>
    {clockMs !== null && <span className={`clock-pill${active ? ' clock-active' : ''}${low ? ' clock-low' : ''}`}>{formatClock(clockMs)}</span>}
  </div>;
}

const PUZZLE_GOAL = { 'mate-1': 'Juega el jaque mate en 1', 'mate-2': 'Encuentra el mate en 2 jugadas', tactic: 'Encuentra la jugada táctica ganadora' } as const;

const PHASE_HINT: Partial<Record<GamePhase, string>> = {
  battling: 'La batalla está en curso. La posición se actualizará al terminar.',
  promoting: 'Elige la pieza que reemplazará al peón.',
  portaling: 'Portal activo: toca cualquier casilla iluminada para teletransportarte.',
  resolving: 'El vencedor ocupa la casilla.',
};

export function GameUI() {
  const history = useGameStore(s => s.history);
  const startFen = useGameStore(s => s.startFen);
  const variant = useGameStore(s => s.variant);
  const timeControl = useGameStore(s => s.timeControl);
  const clock = useGameStore(s => s.clock);
  const phase = useGameStore(s => s.phase);
  const duel = useGameStore(s => s.duel);
  const promotion = useGameStore(s => s.promotion);
  const portal = useGameStore(s => s.portal);
  const puzzle = useGameStore(s => s.puzzle);
  const replayPly = useGameStore(s => s.replayPly);
  const mode = useGameStore(s => s.mode);
  const thinking = useGameStore(s => s.thinking);
  const choosePromotion = useGameStore(s => s.choosePromotion);
  const cancelPromotion = useGameStore(s => s.cancelPromotion);
  const choosePortal = useGameStore(s => s.choosePortal);
  const cancelPortal = useGameStore(s => s.cancelPortal);
  const revealPuzzleHint = useGameStore(s => s.revealPuzzleHint);
  const startPuzzle = useGameStore(s => s.startPuzzle);
  const setReplayPly = useGameStore(s => s.setReplayPly);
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
  const battles = useSettings(s => s.battles);
  const piecesStyle = useSettings(s => s.pieces);
  const cameraLock = useSettings(s => s.cameraLock);
  const whiteArmy = useSettings(s => s.whiteArmy);
  const blackArmy = useSettings(s => s.blackArmy);
  const setSettings = useSettings(s => s.set);
  const factionName = (c: Color) => factionOf(c === 'w' ? whiteArmy : blackArmy, c).name;
  const factionShort = (c: Color) => factionOf(c === 'w' ? whiteArmy : blackArmy, c).shortName;
  const factionSwatch = (c: Color) => factionOf(c === 'w' ? whiteArmy : blackArmy, c).swatch;
  const cycleBattles = () => {
    const next: BattleMode = battles === 'full' ? 'quick' : battles === 'quick' ? 'off' : 'full';
    setSettings({ battles: next });
  };
  const battleSpeedLabel = piecesStyle === 'classic' || battles === 'off' ? 'OFF' : battles === 'quick' ? '2×' : '1×';
  const game = useMemo(() => replayGame(history, startFen), [history, startFen]);
  const webgl = useMemo(hasWebGL, []);
  const [dismissed, setDismissed] = useState<Ending | null>(null);
  /** Phone layout: the panel is a bottom sheet over the board, closed by default. */
  const [sheet, setSheet] = useState(false);
  const muted = useAudioSettings(s => s.muted);
  const toggleMute = useAudioSettings(s => s.toggleMute);
  const cpuTurn = isCpuTurn(mode, history, startFen);
  const puzzleDef = useMemo(() => (puzzle ? PUZZLES.find(p => p.id === puzzle.id) ?? null : null), [puzzle]);
  const puzzleSide = useMemo<Color>(() => (startFen ? new Chess(startFen).turn() : 'w'), [startFen]);
  const nextPuzzleId = useMemo(() => {
    if (!puzzleDef) return null;
    const idx = PUZZLES.findIndex(p => p.id === puzzleDef.id);
    return PUZZLES[(idx + 1) % PUZZLES.length].id;
  }, [puzzleDef]);
  // `/logout` signs out and goes on to `/login` (F11).
  const route = useRoute();
  const signOut = useProfiles(s => s.signOut);
  useEffect(() => { if (route === 'logout') { signOut(); navigate('login', true); } }, [route, signOut]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName) && (e.target as HTMLInputElement).type !== 'range');
      if (typing || e.metaKey || e.ctrlKey || e.altKey || useGameStore.getState().promotion) return;
      if (e.key === 'Escape' && useGameStore.getState().portal) { cancelPortal(); return; }
      if (e.key === 'm' || e.key === 'M') toggleMute();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleMute, cancelPortal]);

  const turn = game.turn();
  const you = mode.kind === 'cpu' ? (turn === mode.human ? ' · tú' : ' · la máquina') : '';
  const message = puzzleDef
    ? (puzzle?.status === 'solved' ? '¡Desafío resuelto!' : puzzle?.status === 'wrong' ? 'Esa jugada no resuelve el reto. Intenta otra.' : PUZZLE_GOAL[puzzleDef.category])
    : concluded ? 'Partida terminada.' : notice ? notice : game.isCheckmate() ? `Jaque mate · vence ${factionName(turn === 'w' ? 'b' : 'w')}`
      : game.isDraw() ? 'Partida terminada en tablas'
        : thinking ? `${factionName(turn)} medita su jugada…`
          : game.isCheck() ? (cpuTurn ? '¡Jaque a la máquina!' : '¡Jaque!')
            : cpuTurn ? 'Turno de la máquina.' : 'Selecciona una pieza para mover';
  const undoable = history.length > 0 || !!duel || !!promotion || !!portal;
  const taken = useMemo(() => capturedBy(history, startFen), [history, startFen]);
  const material = (c: Color) => taken[c].reduce((sum, p) => sum + PIECE_VALUE[p], 0);
  const lead = material('w') - material('b');
  const near: Color = puzzle ? puzzleSide : mode.kind === 'cpu' ? mode.human : 'w';
  const far: Color = near === 'w' ? 'b' : 'w';
  const inProgress = !puzzle && history.length > 0 && !game.isGameOver() && !concluded;
  const finishedMatch = !puzzle && history.length > 0 && (game.isGameOver() || !!concluded);
  const showClocks = timeControl !== 'none' && !puzzle;
  const clockPaused = showClocks && (history.length === 0 || !!duel || !!promotion || phase === 'moving' || phase === 'battling' || phase === 'resolving');
  const askReset = () => (inProgress ? setConfirm('reset') : reset());
  const offerDraw = () => {
    if (mode.kind !== 'cpu') { setConfirm('draw'); return; }
    if (cpuAcceptsDraw(history, mode.human === 'w' ? 'b' : 'w', mode.level)) agreeDraw();
    else setNotice(`El ${LEVELS[mode.level].name} rechaza las tablas: aún cree que puede ganar.`);
  };
  const other = factionName(turn === 'w' ? 'b' : 'w');
  const confirmation = confirm === 'reset'
    ? <ConfirmDialog title="¿Empezar de nuevo?" text="Se perderá la partida en curso." confirm="Reiniciar" danger onConfirm={() => { setConfirm(null); reset(); }} onCancel={() => setConfirm(null)} />
    : confirm === 'resign'
      ? <ConfirmDialog title="¿Rendirse?" text={mode.kind === 'cpu' ? `La partida se dará por perdida ante el ${LEVELS[mode.level].name}.` : `${factionName(turn)} depondrá la corona y ${other} ganará la partida.`} confirm="Rendirse" danger onConfirm={() => { setConfirm(null); setSheet(false); resign(); }} onCancel={() => setConfirm(null)} />
      : confirm === 'draw'
        ? <ConfirmDialog title={`${factionName(turn)} ofrece tablas`} text={`Pasa el dispositivo: ¿acepta ${other} acabar la partida en tablas?`} confirm="Aceptar tablas" cancel="Seguir jugando" onConfirm={() => { setConfirm(null); setSheet(false); agreeDraw(); }} onCancel={() => setConfirm(null)} />
        : null;
  const strip = (color: Color, where: 'top' | 'bottom') => <PlayerStrip color={color} where={where} turn={turn} mode={mode} thinking={thinking} taken={taken[color]} lead={color === 'w' ? lead : -lead} clockMs={showClocks ? clock[color] : null} />;

  return <main className="app-shell" data-theme={theme.id}>
    <header className="topbar">
      <div className="brand-lockup">
        <BrandCrest size={42} className="brand-mark-svg" />
        <BrandWordmark variant="compact" />
      </div>
      <div className="brand-desktop-sub"><span className="eyebrow">AJEDREZ DE FANTASÍA</span></div>
      <button className="topbar-menu" onClick={() => setMenu(true)}>Menú</button>
    </header>
    <div className="game-layout">
      <div className={`board-area${duel && staged ? ' dueling' : ''}`}>
        <div className="board-header">
          <span>{theme.boardTitle}{variant === 'portals' && !puzzle ? ' · ✦ PORTALES' : ''}</span>
          <span>{puzzleDef ? `DESAFÍO · ${PUZZLE_CATEGORY_LABEL[puzzleDef.category].toUpperCase()}` : mode.kind === 'cpu' ? `CONTRA EL ${LEVELS[mode.level].name.toUpperCase()}` : 'DOS JUGADORES · POR TURNOS'}</span>
        </div>
        {webgl ? <SceneBoundary><ChessScene /></SceneBoundary> : <NoWebGL />}
        {strip(far, 'top')}{strip(near, 'bottom')}
        {sheet && <div className="sheet-scrim" onClick={() => setSheet(false)} aria-hidden="true" />}
        {duel && staged && <div className="battle-badge">⚔ {duelTitle ?? 'Duelo'}</div>}
        {thinking && !duel && <div className="thinking-badge" aria-live="polite"><span className="thinking-dots" aria-hidden="true"><i/><i/><i/></span>{factionName(turn)} medita</div>}
        {!cameraLock && !duel && !menu && (
          <div className="freelook-pill" role="status">
            <span>Vista 3D libre</span>
            <button onClick={() => setSettings({ cameraLock: true })}>Fijar tablero</button>
          </div>
        )}
        {portal && phase === 'portaling' && (
          <div className="portal-banner" role="region" aria-label="Salto de portal">
            <span><strong>✦ Portal en {portal.via.toUpperCase()}</strong><small>Toca cualquier casilla iluminada para saltar</small></span>
            <div className="portal-actions">
              <button onClick={() => choosePortal(null)}>Quedarse aquí</button>
              <button className="portal-cancel" onClick={cancelPortal}>Cancelar</button>
            </div>
          </div>
        )}
        {puzzleDef && puzzle && !duel && (
          <div className={`puzzle-banner puzzle-${puzzle.status}`} role="region" aria-label="Desafío táctico">
            <div className="puzzle-banner-info">
              <span className="puzzle-cat">{PUZZLE_CATEGORY_LABEL[puzzleDef.category]}</span>
              <strong>{puzzleDef.title}</strong>
              <small>
                {puzzle.status === 'solved'
                  ? '✓ ¡Desafío resuelto con precisión!'
                  : puzzle.status === 'wrong'
                    ? 'Esa jugada no es la solución. Prueba otra vez.'
                    : puzzle.hintShown ? `💡 ${puzzleDef.hint}` : PUZZLE_GOAL[puzzleDef.category]}
              </small>
            </div>
            <div className="puzzle-banner-actions">
              {puzzle.status === 'solved' ? <>
                {nextPuzzleId && <button className="puzzle-next" onClick={() => startPuzzle(nextPuzzleId)}>Siguiente →</button>}
                <button onClick={() => setMenu(true)}>Menú</button>
              </> : <>
                <button onClick={revealPuzzleHint}>💡 Pista</button>
                <button onClick={reset}>↺</button>
              </>}
            </div>
          </div>
        )}
        <ReplayBar />
        {ending && dismissed !== ending && !menu && (
          <EndingDialog
            ending={ending}
            mode={mode}
            canReplay={history.length > 0}
            onNewGame={reset}
            onUndo={undo}
            onReplay={() => { setDismissed(ending); setReplayPly(0); }}
            onMenu={() => setMenu(true)}
            onClose={() => setDismissed(ending)}
          />
        )}
        {promotion && <PromotionDialog onChoose={choosePromotion} onCancel={cancelPromotion} />}
        {confirmation}
        <div className={`camera-tools${cameraLock ? ' cam-is-locked' : ''}`} role="toolbar" aria-label="Cámara y sonido">
          <button className="cam-zoom" onClick={() => camera.zoom(0.7)} disabled={!!duel || cameraLock} aria-label="Acercar la cámara" title="Acercar (+)">＋</button>
          <button className="cam-zoom" onClick={() => camera.zoom(1.4)} disabled={!!duel || cameraLock} aria-label="Alejar la cámara" title="Alejar (−)">－</button>
          <button className="cam-home" onClick={() => camera.home()} disabled={!!duel} aria-label="Volver a la vista del tablero" title="Vista del tablero (R)">⌂</button>
          <button className="cam-lock" onClick={() => setSettings({ cameraLock: !cameraLock })} disabled={!!duel} aria-pressed={cameraLock} aria-label={cameraLock ? 'Desbloquear cámara libre' : 'Fijar cámara al tablero'} title={cameraLock ? 'Cámara fija (toca para girar libremente)' : 'Fijar cámara al tablero'}><LockIcon locked={cameraLock} /></button>
          <button className="sound-toggle" onClick={toggleMute} aria-pressed={muted} aria-label={muted ? 'Activar el sonido' : 'Silenciar'} title="Sonido (M)"><SpeakerIcon muted={muted} /></button>
        </div>
        <div className="board-footer"><span>PULSA UNA PIEZA Y DESPUÉS UNA CASILLA VÁLIDA</span><span className="camera-hint">{CAMERA_HINT}</span></div>
      </div>
      <aside className={`panel ${sheet ? 'sheet-open' : 'sheet-closed'}`} aria-label="Partida">
        <div className="sheet-peek">
          <div className={`status-dot ${turn === 'w' ? 'status-ivory' : 'status-arcane'}${thinking ? ' status-thinking' : ''}`} style={{ background: factionSwatch(turn) }}></div>
          <div className="peek-text"><strong>{factionName(turn)}{you}</strong><small aria-live="polite">{PHASE_HINT[phase] ?? message}</small></div>
          {duel && !duel.committed
            ? <button className="peek-action peek-skip" onClick={() => finishBattle(duel.id)}>Saltar →</button>
            : <>
                <button className="peek-action peek-speed" onClick={cycleBattles} disabled={piecesStyle === 'classic'} aria-label={`Velocidad de batallas: ${battleSpeedLabel}`} title="Velocidad de batallas">{battleSpeedLabel}</button>
                <button className="peek-action" onClick={undo} disabled={!undoable} aria-label="Deshacer">↶</button>
              </>}
          <button className="peek-toggle" onClick={() => setSheet(o => !o)} aria-expanded={sheet} aria-label={sheet ? 'Cerrar el panel' : 'Abrir el panel: historial, nivel y ajustes'}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={sheet ? 'M6 9l6 6 6-6' : 'M6 15l6-6 6 6'} /></svg>
          </button>
        </div>
        <span className="eyebrow">{puzzleDef ? 'DESAFÍO TÁCTICO' : 'SALA DE GUERRA'}</span>
        <h2>{puzzleDef ? puzzleDef.title : 'El trono espera.'}</h2>
        <p className="subtitle">{puzzleDef ? `${PUZZLE_CATEGORY_LABEL[puzzleDef.category]} · ${PUZZLE_GOAL[puzzleDef.category]}` : modeLabel(mode, variant, timeControl)}</p>
        {!puzzleDef && mode.kind === 'cpu' && <LevelControl level={mode.level} />}
        {showClocks && (
          <div className="clock-grid" aria-label="Reloj de ajedrez">
            {(['w', 'b'] as const).map(c => {
              const active = turn === c && !finishedMatch;
              const low = clock[c] > 0 && clock[c] < 20_000;
              return (
                <div key={c} className={`clock-box${active ? ' clock-active' : ''}${low ? ' clock-low' : ''}`}>
                  <small>{factionShort(c)}{active && clockPaused ? ' · pausa' : ''}</small>
                  <strong>{formatClock(clock[c])}</strong>
                </div>
              );
            })}
          </div>
        )}
        <div className="turn-status">
          <div className={`status-dot ${turn === 'w' ? 'status-ivory' : 'status-arcane'}${thinking ? ' status-thinking' : ''}`} style={{ background: factionSwatch(turn) }}></div>
          <div><small>TURNO ACTUAL</small><strong>{factionName(turn)}{you}</strong></div>
        </div>
        <MoveHistory history={history} startFen={startFen} />
        <div className="hint" aria-live="polite">{PHASE_HINT[phase] ?? message}</div>
        <div className="button-row">
          <button onClick={undo} disabled={!undoable}>↶ Deshacer</button>
          <button onClick={askReset}>↺ Reiniciar</button>
        </div>
        {finishedMatch && replayPly === null && (
          <button className="replay-trigger" onClick={() => { setSheet(false); setReplayPly(0); }}>▶ Ver repetición</button>
        )}
        {!puzzleDef && (
          <div className="conclude-row">
            <button onClick={() => setConfirm('resign')} disabled={!canConclude || cpuTurn}>⚑ Rendirse</button>
            <button onClick={offerDraw} disabled={!canConclude || cpuTurn}>½ Ofrecer tablas</button>
          </div>
        )}
        {duel && !duel.committed && <button className="skip" onClick={() => finishBattle(duel.id)}>Saltar animación →</button>}
        <SettingsPanel />
        <details className="notes"><summary>CÁMARA</summary><p>{TOUCH ? 'Gira con un dedo, pellizca para acercarte y arrastra con dos dedos para moverte. Doble toque sobre una pieza para verla de cerca.' : 'Arrastra para girar, rueda para acercarte al punto bajo el cursor y clic derecho para moverte. Doble clic sobre una pieza para verla de cerca. Teclado: flechas, + y −, F (pieza seleccionada), R (vista del tablero) y M (sonido).'}</p></details>
      </aside>
    </div>
    {route !== 'game' ? <ProfileScreen /> : menu && <StartMenu />}
    {webgl && <LoadingScreen />}
  </main>;
}
