import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import type { Color } from 'chess.js';
import { LEVELS } from '../ai/search';
import { TIME_CONTROLS, timeControlById, type TimeControlId } from '../chess/clock';
import { loadSaved, resumable } from '../chess/persist';
import type { GameVariant } from '../chess/portals';
import { replayGame, useGameStore, type GameMode } from '../chess/store';
import { PUZZLES, PUZZLE_CATEGORY_LABEL, usePuzzleProgress, type PuzzleCategory } from '../modes/puzzles';
import { useUiStore } from './uiStore';
import { ConfirmDialog } from './ConfirmDialog';
import { Credits, HowToPlay } from './MenuPages';
import { activeProfile, useProfiles } from '../profiles';
import { CrestBadge } from './ProfileScreen';
import { SettingsPanel } from './SettingsPanel';
import { ProfileHub } from './ProfileHub';
import { navigate } from './router';

import { factionOf } from '../packs/registry';
import { useSettings } from '../settings';
import { SCENES } from '../scene/themes';
import {
  IconBack, IconCheck, IconChevronRight, IconClock, IconCpu, IconCrown,
  IconHelp, IconHome, IconInfo, IconPlay, IconPortal, IconSettings, IconShield,
  IconSwords, IconTarget, IconTrophy, IconUser, SceneIcon,
} from './Icons';

export const FACTION_NAME: Record<Color, string> = { w: 'Reino de Marfil', b: 'Orden Arcana' };

const ArmoryPage = lazy(() => import('./ArmoryModal').then(m => ({ default: m.ArmoryPage })));

export function modeLabel(mode: GameMode, variant?: GameVariant, timeControl?: TimeControlId): string {
  const base = mode.kind === 'local' ? '2 Jugadores' : `IA · ${LEVELS[mode.level].name}`;
  const extras: string[] = [];
  if (variant === 'portals') extras.push('Portales');
  if (timeControl && timeControl !== 'none') extras.push(timeControlById(timeControl).short);
  return extras.length ? `${base} · ${extras.join(' · ')}` : base;
}

const PUZZLE_CATEGORIES: readonly PuzzleCategory[] = ['mate-1', 'mate-2', 'tactic'];

const tabs = [
  ['main', 'Inicio', IconHome], ['armory', 'Armería', IconShield],
  ['puzzles', 'Retos', IconTrophy], ['profile', 'Perfil', IconUser], ['settings', 'Ajustes', IconSettings],
] as const;
const titles = {
  main: 'Inicio', armory: 'Armería', puzzles: 'Retos tácticos', profile: 'Perfil',
  settings: 'Ajustes', cpu: 'Contra la IA', setup: 'Preparar partida',
  help: 'Cómo se juega', credits: 'Créditos',
};

export function StartMenu() {
  const setMenu = useUiStore(s => s.setMenu);
  const initialTab = useUiStore(s => s.menuTab);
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
  const fromBoard = useUiStore(s => s.fromBoard);
  const [page, setPage] = useState<keyof typeof titles>(initialTab);
  useEffect(() => { setPage(initialTab); }, [initialTab]);
  const [pending, setPending] = useState<GameMode | null>(null);
  const concluded = useGameStore(s => s.concluded);
  const [side, setSide] = useState<Color | 'random'>(currentMode.kind === 'cpu' ? currentMode.human : 'w');
  const [level, setLevel] = useState(currentMode.kind === 'cpu' ? currentMode.level : 2);
  const [variant, setVariant] = useState<GameVariant>(currentVariant);
  const [timeControl, setTimeControl] = useState<TimeControlId>(currentTc);
  const solvedIds = usePuzzleProgress(s => s.solved);
  const first = useRef<HTMLButtonElement>(null);
  const content = useRef<HTMLDivElement>(null);
  useEffect(() => {
    content.current?.scrollTo(0, 0);
    (first.current ?? content.current)?.focus({ preventScroll: true });
  }, [page]);

  const begin = (mode: GameMode) => { newGame(mode, { variant, timeControl }); setMenu(false); };
  const start = (mode: GameMode) => {
    const s = useGameStore.getState();
    const live = !s.puzzle && current > 0 && !concluded && !replayGame(s.history, s.startFen).isGameOver();
    if (live) setPending(mode); else begin(mode);
  };
  const startCpu = () => start({ kind: 'cpu', human: side === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : side, level });
  const inGame = fromBoard || current > 0 || !!currentPuzzle;
  const me = useProfiles(activeProfile);
  const scene = useSettings(s => s.scene);
  const pieces = useSettings(s => s.pieces);
  const whiteArmy = useSettings(s => s.whiteArmy);
  const blackArmy = useSettings(s => s.blackArmy);
  const setSettings = useSettings(s => s.set);
  const whiteFaction = factionOf(whiteArmy, 'w');
  const blackFaction = factionOf(blackArmy, 'b');
  const topTab = tabs.some(([id]) => id === page) ? page : 'main';
  const isLegendsActive = whiteArmy === 'legends' && blackArmy === 'legends' && pieces === 'heroes';
  const equipLegends = () => {
    setSettings({ whiteArmy: 'legends', blackArmy: 'legends', scene: 'nexo', pieces: 'heroes' });
  };
  return (
    <div className="menu-overlay" role="dialog" aria-modal="true" aria-labelledby="menu-title"
      onKeyDown={e => { if (e.key === 'Escape' && !pending) { if (page !== 'main') setPage('main'); else if (inGame) setMenu(false); } }}>
      <div className="menu-card lobby" inert={!!pending}>
        <header className="lobby-header">
          <button className="lobby-logo" onClick={() => setPage('main')} aria-label="Volver a inicio">
            <IconCrown size={34} /><span id="menu-title">Crown &amp; Clash</span>
          </button>
          <nav className="menu-tabs" aria-label="Navegación principal">
            {tabs.map(([id, name, Icon]) => (
              <button key={id} aria-pressed={topTab === id} onClick={() => setPage(id)}>
                <Icon size={19}/><span>{name}</span>
              </button>
            ))}
          </nav>
          {inGame ? <button className="lobby-return" onClick={() => setMenu(false)}>
            <IconPlay size={16}/>Volver al tablero
          </button> : <div className="profile-chip">
            <button onClick={() => setPage('profile')}>
              {me ? <CrestBadge crest={me.crest} color={me.color} size={28}/> : <IconUser size={17}/>}
              <strong>{me?.name ?? 'Invitado'}</strong>
            </button>
            <button onClick={() => navigate('login')}>{me ? 'Cambiar' : 'Entrar'}</button>
          </div>}
        </header>
        <div ref={content} className="lobby-scroll" tabIndex={-1}>
        <section key={page} className={`lobby-page lobby-${page}`} aria-label={titles[page]}>
        {page !== 'main' && <h2 className="lobby-title">{titles[page]}</h2>}
        {page === 'settings' ? (
          <SettingsPanel expanded/>
        ) : page === 'help' || page === 'credits' ? <>
          {page === 'help' ? <HowToPlay /> : <Credits />}
          <div className="menu-actions">
            <button ref={first} className="menu-back" onClick={() => setPage('main')}>
              <IconBack size={15} /> Atrás
            </button>
          </div>
        </> : page === 'armory' ? (
          <Suspense fallback={<p role="status">Abriendo la Armería…</p>}>
            <ArmoryPage onBack={() => setPage('main')} />
          </Suspense>
        ) : page === 'profile' ? (
          <ProfileHub />
        ) : page === 'puzzles' ? <>
          <div className="puzzle-progress-bar">
            <span><IconTarget size={14} /> Progreso táctico</span>
            <strong>{solvedIds.length} / {PUZZLES.length}</strong>
          </div>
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
                        <span className="puzzle-check" aria-hidden="true">
                          {done ? <IconCheck size={12} /> : <IconTarget size={12} />}
                        </span>
                        <span><strong>{p.title}</strong><small>{'★'.repeat(p.difficulty)}{'☆'.repeat(3 - p.difficulty)}</small></span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <div className="menu-actions">
            <button className="menu-back" onClick={() => setPage('main')}><IconBack size={15} /> Atrás</button>
          </div>
        </> : page === 'cpu' ? <>
          <fieldset className="menu-group">
            <legend>Tu ejército</legend>
            <div className="segmented">
              {(['w', 'b', 'random'] as const).map(c => (
                <button key={c} ref={c === 'w' ? first : undefined} aria-pressed={side === c} onClick={() => setSide(c)}>
                  {c === 'random' ? 'Azar' : c === 'w' ? whiteFaction.shortName : blackFaction.shortName}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="menu-group">
            <legend>Dificultad IA</legend>
            <div className="level-list">
              {LEVELS.map((l, i) => (
                <button key={l.name} aria-pressed={level === i} onClick={() => setLevel(i)}>
                  <span className="level-pips" aria-hidden="true">{'◆'.repeat(i + 1)}{'◇'.repeat(LEVELS.length - 1 - i)}</span>
                  <strong>{l.name}{me && me.stats.cpu[i].won > 0 && <IconCheck size={14} aria-label="Nivel superado"/>}</strong><small>{l.title}</small>
                </button>
              ))}
            </div>
          </fieldset>
          <div className="menu-actions">
            <button className="menu-back" onClick={() => setPage('main')}><IconBack size={15} /> Atrás</button>
            <button className="menu-start" onClick={startCpu}><IconPlay size={15} /> Jugar</button>
          </div>
        </> : page === 'setup' ? <>
          <fieldset className="menu-group">
            <legend>Reglas</legend>
            <div className="segmented">
              <button aria-pressed={variant === 'standard'} onClick={() => setVariant('standard')}><IconCrown/>Clásico</button>
              <button aria-pressed={variant === 'portals'} onClick={() => setVariant('portals')}><IconPortal/>Portales</button>
            </div>
          </fieldset>
          <fieldset className="menu-group">
            <legend>Reloj por jugador</legend>
            <div className="segmented">
              {TIME_CONTROLS.map(tc => <button key={tc.id} aria-pressed={timeControl === tc.id}
                onClick={() => setTimeControl(tc.id)}>{tc.label}</button>)}
            </div>
          </fieldset>
          <div className="menu-actions"><button className="menu-start" onClick={() => setPage('main')}>Listo</button></div>
        </> : <>
          <div className="lobby-hero">
            <div className="lobby-feature">
              <span className="lobby-kicker">Colección · 12 figuras</span>
              <h2>Leyendas</h2>
              <span className="lobby-line" aria-hidden="true"><i/></span>
              <p>Iron Man contra Doctor Doom</p>
              <div className="lobby-cta">
                <button className="dash-spot-btn" onClick={equipLegends} aria-pressed={isLegendsActive}>
                  {isLegendsActive ? <><IconCheck size={16}/> Equipado</> : 'Equipar'}
                </button>
                <button className="dash-spot-inspect" onClick={() => { equipLegends(); setPage('armory'); }}>Ver en 3D</button>
              </div>
            </div>
          </div>
          <div className="lobby-play">
            {canResume && saved && (
              <button ref={first} className="menu-option menu-resume" onClick={() => {
                loadGame(saved.history, saved.mode, saved.gameId, { variant: saved.variant, timeControl: saved.timeControl });
                setMenu(false);
              }}>
                <IconPlay/><strong>Continuar partida</strong>
                <small>{modeLabel(saved.mode, saved.variant, saved.timeControl)} · {saved.history.length} jug.</small>
              </button>
            )}
            <h2 className="lobby-title">Nueva partida</h2>
            <div className="mode-cards">
              <button ref={canResume ? undefined : first} className="menu-option mode-card" onClick={() => start({ kind: 'local' })}>
                <IconSwords size={42}/><span><strong>Dos jugadores</strong><small>En este dispositivo</small></span><IconChevronRight/>
              </button>
              <button className="menu-option mode-card" onClick={() => setPage('cpu')}>
                <IconCpu size={42}/><span><strong>Contra IA</strong><small>5 niveles de dificultad</small></span><IconChevronRight/>
              </button>
              <button className="menu-option mode-card" onClick={() => setPage('puzzles')}>
                <IconTrophy size={42}/><span><strong>Retos</strong><small>{solvedIds.length} de {PUZZLES.length} resueltos</small></span><IconChevronRight/>
              </button>
            </div>
            <div className="lobby-options">
              <button onClick={() => setPage('settings')}><SceneIcon id={scene} size={23}/><span>Escenario<strong>{SCENES[scene].name}</strong></span><IconChevronRight/></button>
              <button className="armory-entry" onClick={() => setPage('armory')}><IconShield size={23}/><span>Ejércitos<strong>{pieces === 'classic' ? 'Clásicas' : whiteFaction.shortName + ' vs ' + blackFaction.shortName}</strong></span><IconChevronRight/></button>
              <button onClick={() => setPage('setup')}><IconClock size={23}/><span>Reglas y reloj<strong>{variant === 'portals' ? 'Portales' : 'Clásico'} · {(timeControl === 'none' ? 'Sin reloj' : timeControlById(timeControl).short)}</strong></span><IconChevronRight/></button>
            </div>
            <div className="menu-links">
              <button onClick={() => setPage('help')}><IconHelp/>Cómo se juega</button>
              <button onClick={() => setPage('credits')}><IconInfo/>Créditos</button>
            </div>
          </div>
        </>}
        </section>
        </div>
      </div>
      {pending && <ConfirmDialog title="¿Abandonar la partida?" text="Se iniciará una partida nueva." confirm="Empezar nueva" danger
        onConfirm={() => { const mode = pending; setPending(null); begin(mode); }} onCancel={() => setPending(null)} />}
    </div>
  );
}
