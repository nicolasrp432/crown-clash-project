import { useEffect, useMemo, useRef, useState } from 'react';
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
import { activeProfile, rankOf, useProfiles } from '../profiles';
import { CrestBadge, recordLine } from './ProfileScreen';
import { ProfileHub } from './ProfileHub';
import { navigate } from './router';
import { BrandWordmark } from './BrandLogo';
import { ArmoryPage } from './ArmoryModal';
import { factionOf } from '../packs/registry';
import { useSettings } from '../settings';
import { SCENE_IDS, SCENES, type SceneId } from '../scene/themes';
import {
  IconBack,
  IconCheck,
  IconClock,
  IconClose,
  IconCpu,
  IconCrown,
  IconHelp,
  IconInfo,
  IconPlay,
  IconPortal,
  IconShield,
  IconSwords,
  IconTarget,
  IconUser,
  SceneIcon,
} from './Icons';

export const FACTION_NAME: Record<Color, string> = { w: 'Reino de Marfil', b: 'Orden Arcana' };

const SCENE_SHORT: Record<SceneId, string> = {
  reino: 'Reino',
  orbital: 'Orbital',
  cripta: 'Cripta',
  santuario: 'Santuario',
};

export function modeLabel(mode: GameMode, variant?: GameVariant, timeControl?: TimeControlId): string {
  const base = mode.kind === 'local' ? '2 Jugadores' : `IA · ${LEVELS[mode.level].name}`;
  const extras: string[] = [];
  if (variant === 'portals') extras.push('Portales');
  if (timeControl && timeControl !== 'none') extras.push(timeControlById(timeControl).short);
  return extras.length ? `${base} · ${extras.join(' · ')}` : base;
}

const PUZZLE_CATEGORIES: readonly PuzzleCategory[] = ['mate-1', 'mate-2', 'tactic'];

/** Icon-first 4-tab App Hub Menu (CC-213, CC-220, CC-221): Jugar · Armería · Retos · Perfil. */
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
  const [page, setPage] = useState<'main' | 'cpu' | 'puzzles' | 'armory' | 'profile' | 'help' | 'credits'>(initialTab);
  useEffect(() => { setPage(initialTab); }, [initialTab]);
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
  const topTab = page === 'armory' ? 'armory' : page === 'puzzles' ? 'puzzles' : page === 'profile' ? 'profile' : 'main';
  const myRank = me ? rankOf(me.stats, solvedIds.length) : null;

  return (
    <div className="menu-overlay" role="dialog" aria-modal="true" aria-labelledby="menu-title"
      onKeyDown={e => { if (e.key === 'Escape' && !pending) { if (page !== 'main') setPage('main'); else if (inGame) setMenu(false); } }}>
      <div className="menu-card">
        {inGame && (
          <button className="menu-close" onClick={() => setMenu(false)} aria-label="Volver a la partida">
            <IconClose size={16} />
          </button>
        )}

        <div className="menu-brand">
          <h2 id="menu-title" className="sr-only">Crown &amp; Clash</h2>
          <BrandWordmark variant="hero" />
        </div>

        {/* 4-Tab Native App Navigation Hub: Jugar · Armería · Retos · Perfil */}
        <nav className="menu-tabs" aria-label="Navegación principal">
          <button aria-pressed={topTab === 'main'} onClick={() => setPage('main')}>
            <IconSwords size={16} /><span>Jugar</span>
          </button>
          <button aria-pressed={topTab === 'armory'} onClick={() => setPage('armory')}>
            <IconShield size={16} /><span>Armería</span>
          </button>
          <button aria-pressed={topTab === 'puzzles'} onClick={() => setPage('puzzles')}>
            <IconTarget size={16} /><span>Retos</span>
          </button>
          <button aria-pressed={topTab === 'profile'} onClick={() => setPage('profile')}>
            <IconUser size={16} /><span>{me ? me.name : 'Perfil'}</span>
          </button>
        </nav>

        {page === 'help' || page === 'credits' ? <>
          <p className="menu-lead">{page === 'help' ? 'Cómo se juega' : 'Créditos'}</p>
          {page === 'help' ? <HowToPlay /> : <Credits />}
          <div className="menu-actions">
            <button ref={first} className="menu-back" onClick={() => setPage('main')}>
              <IconBack size={15} /> Atrás
            </button>
          </div>
        </> : page === 'armory' ? (
          <ArmoryPage onBack={() => setPage('main')} />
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
                  <strong>{l.name}</strong><small>{l.title}</small>
                </button>
              ))}
            </div>
          </fieldset>
          <div className="menu-actions">
            <button className="menu-back" onClick={() => setPage('main')}><IconBack size={15} /> Atrás</button>
            <button className="menu-start" onClick={startCpu}><IconPlay size={15} /> Jugar</button>
          </div>
        </> : <>
          {/* Compact Player Chip: opens full Profile tab on tap, quick Entrar/Cambiar button */}
          <div className="profile-chip">
            <button className="profile-chip-main" onClick={() => setPage('profile')}>
              {me ? <CrestBadge crest={me.crest} color={me.color} size={32} /> : <span className="crest crest-guest" aria-hidden="true"><IconUser size={16} /></span>}
              <span className="profile-chip-text">
                <strong>{me ? me.name : 'Invitado'}{myRank && <em className="chip-rank">{myRank.title}</em>}</strong>
                <small>{me ? recordLine(me) : 'Toca para ver tu perfil y logros'}</small>
              </span>
            </button>
            <button className="profile-chip-btn" onClick={() => navigate('login')}>{me ? 'Cambiar' : 'Entrar'}</button>
          </div>

          {canResume && saved && (
            <button ref={first} className="menu-option menu-resume" onClick={() => { loadGame(saved.history, saved.mode, saved.gameId, { variant: saved.variant, timeControl: saved.timeControl }); setMenu(false); }}>
              <span className="opt-icon"><IconPlay size={18} /></span>
              <span className="opt-body">
                <strong>Continuar</strong>
                <small>{modeLabel(saved.mode, saved.variant, saved.timeControl)} · {saved.history.length} jug.</small>
              </span>
            </button>
          )}

          {/* Primary Play Mode Cards (Visual 2-col grid, min-width: 0 safe) */}
          <div className="mode-cards">
            <button ref={canResume ? undefined : first} className="menu-option mode-card" onClick={() => start({ kind: 'local' })}>
              <span className="opt-icon"><IconSwords size={22} /></span>
              <strong>Dos jugadores</strong>
              <small>{variant === 'portals' ? 'Portales · Local' : 'Local · 1 vs 1'}</small>
            </button>
            <button className="menu-option mode-card" onClick={() => setPage('cpu')}>
              <span className="opt-icon"><IconCpu size={22} /></span>
              <strong>Contra IA</strong>
              <small>{LEVELS[level].name} · 5 niveles</small>
            </button>
          </div>

          {/* Compact Icon-First Setup Strip: Rules + Responsive Clock Grid */}
          <div className="menu-setup-bar" aria-label="Reglas y reloj">
            <div className="setup-inline">
              <div className="segmented compact-seg" role="group" aria-label="Reglas">
                <button aria-pressed={variant === 'standard'} onClick={() => setVariant('standard')}>
                  <IconCrown size={14} /> Clásico
                </button>
                <button aria-pressed={variant === 'portals'} onClick={() => setVariant('portals')}>
                  <IconPortal size={14} /> Portales
                </button>
              </div>
            </div>
            <div className="tc-row">
              <span className="tc-icon" title={`Reloj: ${timeControlById(timeControl).label}`} aria-hidden="true"><IconClock size={15} /></span>
              <div className="tc-pills" role="group" aria-label="Control de tiempo">
                {TIME_CONTROLS.map(tc => (
                  <button key={tc.id} aria-pressed={timeControl === tc.id} onClick={() => setTimeControl(tc.id)} title={tc.label}>
                    {tc.short}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Visual 4-Arena Chips + 1-tap 3D Armory Entry */}
          <div className="menu-style-bar" aria-label="Escenario y ejércitos">
            <div className="arena-chips" role="group" aria-label="Escenario">
              {SCENE_IDS.map(id => (
                <button key={id} className="arena-chip" aria-pressed={scene === id} onClick={() => setSettings({ scene: id })} title={SCENES[id].name}>
                  <i className={`swatch swatch-${id}`} aria-hidden="true" />
                  <SceneIcon id={id} size={14} />
                  <span>{SCENE_SHORT[id]}</span>
                </button>
              ))}
            </div>

            <div className="armory-quick-row">
              <button className="armory-entry" onClick={() => setPage('armory')}>
                <span className="armory-swatches" aria-hidden="true">
                  <i style={{ background: whiteFaction.swatch }} />
                  <i style={{ background: blackFaction.swatch }} />
                </span>
                <span className="armory-entry-text">
                  <strong>{whiteFaction.shortName} vs {blackFaction.shortName}</strong>
                </span>
                <span className="armory-entry-go"><IconShield size={14} /> Armería</span>
              </button>
              <button className="pieces-pill" aria-pressed={pieces === 'classic'}
                onClick={() => setSettings({ pieces: pieces === 'heroes' ? 'classic' : 'heroes' })}
                title={pieces === 'heroes' ? 'Cambiar a piezas clásicas' : 'Cambiar a ejércitos 3D'}>
                {pieces === 'heroes' ? '3D' : 'Clásica'}
              </button>
            </div>
          </div>

          <div className="menu-links">
            <button onClick={() => setPage('help')}><IconHelp size={14} /> Cómo se juega</button>
            <button onClick={() => setPage('credits')}><IconInfo size={14} /> Créditos</button>
          </div>
        </>}
      </div>
      {pending && <ConfirmDialog title="¿Abandonar la partida?" text="Se iniciará una partida nueva." confirm="Empezar nueva" danger
        onConfirm={() => { const mode = pending; setPending(null); begin(mode); }} onCancel={() => setPending(null)} />}
    </div>
  );
}
