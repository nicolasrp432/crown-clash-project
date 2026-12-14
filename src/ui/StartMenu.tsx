import { useEffect, useMemo, useRef, useState } from 'react';
import type { Color } from 'chess.js';
import { LEVELS } from '../ai/search';
import { TIME_CONTROLS, timeControlById, type TimeControlId } from '../chess/clock';
import { loadSaved, resumable } from '../chess/persist';
import type { GameVariant } from '../chess/portals';
import { useGameStore, type GameMode } from '../chess/store';
import { PUZZLES, PUZZLE_CATEGORY_LABEL, usePuzzleProgress, type PuzzleCategory } from '../modes/puzzles';
import { useUiStore } from './uiStore';
import { ConfirmDialog } from './ConfirmDialog';
import { Credits, HowToPlay } from './MenuPages';
import { replayGame } from '../chess/store';
import { activeProfile, useProfiles } from '../profiles';
import { CrestBadge, recordLine } from './ProfileScreen';
import { navigate } from './router';
import { BrandWordmark } from './BrandLogo';
import { ArmoryPage } from './ArmoryModal';
import { factionOf } from '../packs/registry';
import { useSettings } from '../settings';
import { SCENE_IDS, SCENES } from '../scene/themes';

export const FACTION_NAME: Record<Color, string> = { w: 'Reino de Marfil', b: 'Orden Arcana' };

export function modeLabel(mode: GameMode, variant?: GameVariant, timeControl?: TimeControlId): string {
  const base = mode.kind === 'local' ? 'Dos jugadores · este dispositivo' : `Contra la máquina · ${LEVELS[mode.level].name}`;
  const extras: string[] = [];
  if (variant === 'portals') extras.push('✦ Portales');
  if (timeControl && timeControl !== 'none') extras.push(`⏱ ${timeControlById(timeControl).short}`);
  return extras.length ? `${base} · ${extras.join(' · ')}` : base;
}

const PUZZLE_CATEGORIES: readonly PuzzleCategory[] = ['mate-1', 'mate-2', 'tactic'];

/** The start menu (CC-020, CC-190..192): continue, local, CPU, Portal Chess, clocks & tactical puzzles. */
export function StartMenu() {
  const setMenu = useUiStore(s => s.setMenu);
  const newGame = useGameStore(s => s.newGame);
  const loadGame = useGameStore(s => s.loadGame);
  const startPuzzle = useGameStore(s => s.startPuzzle);
  const current = useGameStore(s => s.history.length);
  const currentMode = useGameStore(s => s.mode);
  const currentVariant = useGameStore(s => s.variant);
  const currentTc = useGameStore(s => s.timeControl);
  const currentPuzzle = useGameStore(s => s.puzzle);
  const saved = useMemo(() => loadSaved(), []);
  const canResume = resumable(saved) && current === 0 && !currentPuzzle;
  const [page, setPage] = useState<'main' | 'cpu' | 'puzzles' | 'armory' | 'help' | 'credits'>('main');
  const cpu = page === 'cpu';
  const setCpu = (open: boolean) => setPage(open ? 'cpu' : 'main');
  /** A new game would replace one still being played: ask first (CC-123). */
  const [pending, setPending] = useState<GameMode | null>(null);
  const concluded = useGameStore(s => s.concluded);
  const [side, setSide] = useState<Color | 'random'>(currentMode.kind === 'cpu' ? currentMode.human : 'w');
  const [level, setLevel] = useState(currentMode.kind === 'cpu' ? currentMode.level : 2);
  const [variant, setVariant] = useState<GameVariant>(currentVariant);
  const [timeControl, setTimeControl] = useState<TimeControlId>(currentTc);
  const solvedIds = usePuzzleProgress(s => s.solved);
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => { first.current?.focus({ preventScroll: true }); }, [page]);

  const begin = (mode: GameMode) => { newGame(mode, { variant, timeControl }); setMenu(false); };
  const start = (mode: GameMode) => {
    const s = useGameStore.getState();
    const live = !s.puzzle && current > 0 && !concluded && !replayGame(s.history, s.startFen).isGameOver();
    if (live) setPending(mode); else begin(mode);
  };
  const startCpu = () => start({ kind: 'cpu', human: side === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : side, level });
  const inGame = current > 0 || !!currentPuzzle;
  const me = useProfiles(activeProfile);
  const scene = useSettings(s => s.scene);
  const pieces = useSettings(s => s.pieces);
  const whiteArmy = useSettings(s => s.whiteArmy);
  const blackArmy = useSettings(s => s.blackArmy);
  const setSettings = useSettings(s => s.set);
  const whiteFaction = factionOf(whiteArmy, 'w');
  const blackFaction = factionOf(blackArmy, 'b');

  return <div className="menu-overlay" role="dialog" aria-modal="true" aria-labelledby="menu-title"
    onKeyDown={e => { if (e.key === 'Escape' && !pending) { if (page !== 'main') setPage('main'); else if (inGame) setMenu(false); } }}>
    <div className="menu-card">
      {inGame && <button className="menu-close" onClick={() => setMenu(false)} aria-label="Volver a la partida">×</button>}
      <div className="menu-brand">
        <span className="eyebrow">AJEDREZ DE FANTASÍA</span>
        <h2 id="menu-title" className="sr-only">Crown &amp; Clash</h2>
        <BrandWordmark variant="hero" />
      </div>
      {page === 'main' && <div className="profile-chip">
        {me ? <CrestBadge crest={me.crest} color={me.color} size={36} /> : <span className="crest crest-guest" aria-hidden="true">?</span>}
        <span className="profile-chip-text"><strong>{me ? me.name : 'Invitado'}</strong><small>{me ? recordLine(me) : 'Crea un perfil para guardar tu historial'}</small></span>
        <button onClick={() => navigate('login')}>{me ? 'Cambiar' : 'Entrar'}</button>
        {me && <button onClick={() => navigate('logout')}>Salir</button>}
      </div>}
      {page === 'help' || page === 'credits' ? <>
        <p className="menu-lead">{page === 'help' ? 'Cómo se juega' : 'Créditos'}</p>
        {page === 'help' ? <HowToPlay /> : <Credits />}
        <div className="menu-actions">
          <button ref={first} className="menu-back" onClick={() => setPage('main')}>← Atrás</button>
        </div>
      </> : page === 'armory' ? <>
        <p className="menu-lead">Armería 3D · combina ejércitos y escenarios a tu gusto</p>
        <ArmoryPage onBack={() => setPage('main')} />
      </> : page === 'puzzles' ? <>
        <p className="menu-lead">Desafíos tácticos · {solvedIds.length} / {PUZZLES.length} resueltos</p>
        <div className="puzzle-list">
          {PUZZLE_CATEGORIES.map(cat => (
            <div key={cat} className="puzzle-group">
              <h3>{PUZZLE_CATEGORY_LABEL[cat]}</h3>
              <div className="puzzle-grid">
                {PUZZLES.filter(p => p.category === cat).map((p, idx) => {
                  const done = solvedIds.includes(p.id);
                  return (
                    <button key={p.id} ref={cat === 'mate-1' && idx === 0 ? first : undefined}
                      className={`puzzle-item${done ? ' solved' : ''}`}
                      onClick={() => { startPuzzle(p.id); setMenu(false); }}>
                      <span className="puzzle-check" aria-hidden="true">{done ? '✓' : '◆'}</span>
                      <span><strong>{p.title}</strong><small>{'★'.repeat(p.difficulty)}{'☆'.repeat(3 - p.difficulty)}</small></span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="menu-actions">
          <button className="menu-back" onClick={() => setPage('main')}>← Atrás</button>
        </div>
      </> : !cpu ? <>
        <p className="menu-lead">Cada captura es un duelo. Elige cómo quieres jugar.</p>
        <div className="menu-options">
          {canResume && saved && <button ref={first} className="menu-option menu-resume" onClick={() => { loadGame(saved.history, saved.mode, saved.gameId, { variant: saved.variant, timeControl: saved.timeControl }); setMenu(false); }}>
            <strong>Continuar partida</strong>
            <small>{modeLabel(saved.mode, saved.variant, saved.timeControl)} · {saved.history.length} jugadas</small>
          </button>}
          <button ref={canResume ? undefined : first} className="menu-option" onClick={() => start({ kind: 'local' })}>
            <strong>Dos jugadores</strong>
            <small>{variant === 'portals' ? '✦ Ajedrez de Portales · en este dispositivo' : 'En este dispositivo, por turnos'}</small>
          </button>
          <button className="menu-option" onClick={() => setCpu(true)}>
            <strong>Contra la máquina</strong>
            <small>{variant === 'portals' ? '✦ Portales contra la IA · cinco niveles' : 'Cinco niveles, de Escudero a Gran Maestre'}</small>
          </button>
          <button className="menu-option menu-puzzles" onClick={() => setPage('puzzles')}>
            <strong>Desafíos tácticos</strong>
            <small>{PUZZLES.length} retos de mate y táctica · {solvedIds.length}/{PUZZLES.length} resueltos</small>
          </button>
        </div>
        <div className="menu-setup-bar" aria-label="Reglas y reloj">
          <div className="menu-style-group">
            <span className="menu-style-label">REGLAS</span>
            <div className="segmented">
              <button aria-pressed={variant === 'standard'} onClick={() => setVariant('standard')}>Clásico</button>
              <button aria-pressed={variant === 'portals'} onClick={() => setVariant('portals')}>✦ Portales</button>
            </div>
            {variant === 'portals' && <small className="menu-setup-note">Dos portales rotan por el centro: entra en uno y salta a cualquier casilla segura.</small>}
          </div>
          <div className="menu-style-group">
            <span className="menu-style-label">RELOJ · {timeControlById(timeControl).label.toUpperCase()}</span>
            <div className="tc-pills" role="group" aria-label="Control de tiempo">
              {TIME_CONTROLS.map(tc => (
                <button key={tc.id} aria-pressed={timeControl === tc.id} onClick={() => setTimeControl(tc.id)} title={tc.label}>
                  {tc.short}
                </button>
              ))}
            </div>
            {timeControl !== 'none' && <small className="menu-setup-note">El reloj se pausa automáticamente durante cada duelo 3D.</small>}
          </div>
        </div>
        <div className="menu-style-bar" aria-label="Escenario y estilo visual">
          <button className="armory-entry" onClick={() => setPage('armory')}>
            <span className="armory-swatches" aria-hidden="true">
              <i style={{ background: whiteFaction.swatch }} />
              <i style={{ background: blackFaction.swatch }} />
            </span>
            <span className="armory-entry-text">
              <strong>⚔ Armería 3D · Ejércitos</strong>
              <small>{whiteFaction.shortName} vs {blackFaction.shortName} · {SCENES[scene].name}</small>
            </span>
            <span className="armory-entry-go" aria-hidden="true">Elegir →</span>
          </button>
          <div className="menu-style-group">
            <span className="menu-style-label">ESCENARIO</span>
            <div className="segmented">
              {SCENE_IDS.map(id => (
                <button key={id} aria-pressed={scene === id} onClick={() => setSettings({ scene: id })}>
                  <i className={`swatch swatch-${id}`} aria-hidden="true" />{SCENES[id].name}
                </button>
              ))}
            </div>
          </div>
          <div className="menu-style-group">
            <span className="menu-style-label">PIEZAS</span>
            <div className="segmented">
              <button aria-pressed={pieces === 'heroes'} onClick={() => setSettings({ pieces: 'heroes' })}>Personajes 3D</button>
              <button aria-pressed={pieces === 'classic'} onClick={() => setSettings({ pieces: 'classic' })}>Clásicas</button>
            </div>
          </div>
        </div>
        <div className="menu-links">
          <button onClick={() => setPage('help')}>Cómo se juega</button>
          <button onClick={() => setPage('credits')}>Créditos</button>
        </div>
      </> : <>
        <p className="menu-lead">Elige tu ejército y la fuerza de tu rival. Podrás cambiar el nivel durante la partida.</p>
        <fieldset className="menu-group">
          <legend>Juegas con</legend>
          <div className="segmented">
            {(['w', 'b', 'random'] as const).map(c => <button key={c} ref={c === 'w' ? first : undefined} aria-pressed={side === c} onClick={() => setSide(c)}>
              {c === 'random' ? 'Al azar' : c === 'w' ? whiteFaction.name : blackFaction.name}{c === 'w' ? ' · empiezas' : ''}
            </button>)}
          </div>
        </fieldset>
        <fieldset className="menu-group">
          <legend>Nivel</legend>
          <div className="level-list">
            {LEVELS.map((l, i) => <button key={l.name} aria-pressed={level === i} onClick={() => setLevel(i)}>
              <span className="level-pips" aria-hidden="true">{'◆'.repeat(i + 1)}{'◇'.repeat(LEVELS.length - 1 - i)}</span>
              <strong>{l.name}</strong><small>{l.title}</small>
            </button>)}
          </div>
        </fieldset>
        <div className="menu-actions">
          <button className="menu-back" onClick={() => setCpu(false)}>← Atrás</button>
          <button className="menu-start" onClick={startCpu}>Comenzar</button>
        </div>
      </>}
    </div>
    {pending && <ConfirmDialog title="¿Abandonar la partida en curso?" text="Empezará una partida nueva y la actual no se podrá continuar." confirm="Empezar nueva" danger
      onConfirm={() => { const mode = pending; setPending(null); begin(mode); }} onCancel={() => setPending(null)} />}
  </div>;
}
