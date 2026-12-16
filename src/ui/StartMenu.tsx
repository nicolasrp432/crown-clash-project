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
import { achievementsOf, activeProfile, rankOf, summary, useProfiles, type MatchRecord } from '../profiles';
import { CrestBadge, recordLine } from './ProfileScreen';
import { ProfileHub } from './ProfileHub';
import { navigate } from './router';
import { BrandWordmark } from './BrandLogo';
import { ArmoryPage } from './ArmoryModal';
import { ARMY_PACKS, factionOf } from '../packs/registry';
import type { ArmyPackId } from '../packs/types';
import { useAudioSettings } from '../audio/settings';
import { useSettings, type BattleMode } from '../settings';
import { SCENE_IDS, SCENES, type SceneId } from '../scene/themes';
import {
  IconBack,
  IconBolt,
  IconChart,
  IconCheck,
  IconChevronRight,
  IconClock,
  IconClose,
  IconCpu,
  IconCrown,
  IconFlame,
  IconHelp,
  IconHome,
  IconInfo,
  IconPlay,
  IconPortal,
  IconShield,
  IconSwords,
  IconTarget,
  IconTrophy,
  IconUser,
  SceneIcon,
} from './Icons';

export const FACTION_NAME: Record<Color, string> = { w: 'Reino de Marfil', b: 'Orden Arcana' };

const SCENE_SHORT: Record<SceneId, string> = {
  reino: 'Pradera',
  orbital: 'Base Lunar',
  cripta: 'Volcán',
  santuario: 'Invierno',
  nexo: 'Nexo',
};

const LEVEL_SHORT = ['Escudero', 'Soldado', 'Caballero', 'Capitán', 'Maestre'] as const;

const BATTLE_NEXT: Record<BattleMode, BattleMode> = { full: 'quick', quick: 'off', off: 'full' };
const BATTLE_LABEL: Record<BattleMode, string> = { full: 'Duelos 1×', quick: 'Duelos 2×', off: 'Sin duelo' };

export function modeLabel(mode: GameMode, variant?: GameVariant, timeControl?: TimeControlId): string {
  const base = mode.kind === 'local' ? '2 Jugadores' : `IA · ${LEVELS[mode.level].name}`;
  const extras: string[] = [];
  if (variant === 'portals') extras.push('Portales');
  if (timeControl && timeControl !== 'none') extras.push(timeControlById(timeControl).short);
  return extras.length ? `${base} · ${extras.join(' · ')}` : base;
}

const PUZZLE_CATEGORIES: readonly PuzzleCategory[] = ['mate-1', 'mate-2', 'tactic'];

/**
 * Main App Home Dashboard & 4-Tab Hub (CC-213, CC-220, CC-221, CC-228):
 * Connects Play, Live Stats & Career Ladder, 3D Armory, Tactical Challenges, and Quick Preferences
 * in a responsive 2-column Bento dashboard on desktop and zero-overflow vertical feed on iPhone 14.
 */
export function StartMenu() {
  const setMenu = useUiStore(s => s.setMenu);
  const initialTab = useUiStore(s => s.menuTab);
  const newGame = useGameStore(s => s.newGame);
  const loadGame = useGameStore(s => s.loadGame);
  const setReplayPly = useGameStore(s => s.setReplayPly);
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
  const battles = useSettings(s => s.battles);
  const muted = useAudioSettings(s => s.muted);
  const toggleMute = useAudioSettings(s => s.toggleMute);
  const whiteArmy = useSettings(s => s.whiteArmy);
  const blackArmy = useSettings(s => s.blackArmy);
  const setSettings = useSettings(s => s.set);
  const whiteFaction = factionOf(whiteArmy, 'w');
  const blackFaction = factionOf(blackArmy, 'b');
  const topTab = page === 'armory' ? 'armory' : page === 'puzzles' ? 'puzzles' : page === 'profile' ? 'profile' : 'main';

  const statsSummary = useMemo(() => (me ? summary(me.stats) : null), [me]);
  const myRank = useMemo(() => (me ? rankOf(me.stats, solvedIds.length) : null), [me, solvedIds.length]);
  const myMedals = useMemo(() => (me ? achievementsOf(me, solvedIds.length) : []), [me, solvedIds.length]);
  const unlockedMedals = myMedals.filter(m => m.unlocked).length;
  const lastMatch: MatchRecord | null = me?.recent?.[0] ?? null;

  const isToyLine = ARMY_PACKS[whiteArmy].collection === 'toy3d' && ARMY_PACKS[blackArmy].collection === 'toy3d';
  const toToy = (id: ArmyPackId): ArmyPackId =>
    id === 'medieval' ? 'chunky' : id === 'orbital' ? 'chunky_orbital' : id === 'infernal' ? 'chunky_infernal' : id === 'monumental' ? 'chunky_monumental' : id;
  const toOriginal = (id: ArmyPackId): ArmyPackId =>
    id === 'chunky' ? 'medieval' : id === 'chunky_orbital' ? 'orbital' : id === 'chunky_infernal' ? 'infernal' : id === 'chunky_monumental' ? 'monumental' : id === 'doomsday' ? 'medieval' : id;
  const switchPieceLine = (line: 'toy3d' | 'classic') => {
    const fn = line === 'toy3d' ? toToy : toOriginal;
    setSettings({ whiteArmy: fn(whiteArmy), blackArmy: fn(blackArmy), pieces: 'heroes' });
  };

  const isDoomsdayActive = whiteArmy === 'doomsday' && blackArmy === 'doomsday' && pieces === 'heroes';
  const equipDoomsdayShowcase = () => {
    setSettings({ whiteArmy: 'doomsday', blackArmy: 'doomsday', scene: 'nexo', pieces: 'heroes' });
  };
  const launchReplay = (m: MatchRecord) => {
    if (!m.history.length) return;
    loadGame(m.history, m.mode, m.id, { variant: m.variant });
    setReplayPly(0);
    setMenu(false);
  };

  const cpuGames = statsSummary ? statsSummary.won + statsSummary.lost + statsSummary.drawn : 0;
  const wonPct = cpuGames > 0 && statsSummary ? Math.round((statsSummary.won / cpuGames) * 100) : 0;
  const drawPct = cpuGames > 0 && statsSummary ? Math.round((statsSummary.drawn / cpuGames) * 100) : 0;
  const lostPct = cpuGames > 0 ? Math.max(0, 100 - wonPct - drawPct) : 0;
  const puzzlePct = Math.round((solvedIds.length / PUZZLES.length) * 100);

  return (
    <div className="menu-overlay" role="dialog" aria-modal="true" aria-labelledby="menu-title"
      onKeyDown={e => { if (e.key === 'Escape' && !pending) { if (page !== 'main') setPage('main'); else if (inGame) setMenu(false); } }}>
      <div className={`menu-card${page === 'main' ? ' menu-card-dash' : ''}`}>
        {inGame && (
          <button className="menu-close" onClick={() => setMenu(false)} aria-label="Volver a la partida">
            <IconClose size={16} />
          </button>
        )}

        {/* Unified App Home Header: Brand + Primary Navigation Hub */}
        <div className="dash-header">
          <div className="menu-brand">
            <h2 id="menu-title" className="sr-only">Crown &amp; Clash</h2>
            <BrandWordmark variant="hero" />
          </div>

          <nav className="menu-tabs" aria-label="Navegación principal">
            <button aria-pressed={topTab === 'main'} onClick={() => setPage('main')}>
              <IconHome size={16} /><span>Inicio</span>
            </button>
            <button aria-pressed={topTab === 'armory'} onClick={() => setPage('armory')}>
              <IconShield size={16} /><span>Armería</span>
            </button>
            <button aria-pressed={topTab === 'puzzles'} onClick={() => setPage('puzzles')}>
              <IconTarget size={16} /><span>Retos</span>
            </button>
            <button aria-pressed={topTab === 'profile'} onClick={() => setPage('profile')}>
              <IconChart size={16} /><span>{me ? me.name : 'Perfil'}</span>
            </button>
          </nav>
        </div>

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
        </> : (
          /* ================= MAIN HOME DASHBOARD (2-col Bento on Desktop, 1-col on Mobile) ================= */
          <div className="dash-grid">
            {/* LEFT COLUMN: Play Hub, Modes, Setup & Arena/Army Loadout */}
            <div className="dash-col dash-col-play">
              {canResume && saved && (
                <button ref={first} className="menu-option menu-resume" onClick={() => { loadGame(saved.history, saved.mode, saved.gameId, { variant: saved.variant, timeControl: saved.timeControl }); setMenu(false); }}>
                  <span className="opt-icon"><IconPlay size={18} /></span>
                  <span className="opt-body">
                    <strong>Continuar</strong>
                    <small>{modeLabel(saved.mode, saved.variant, saved.timeControl)} · {saved.history.length} jug.</small>
                  </span>
                  <IconChevronRight size={16} className="dash-arrow" />
                </button>
              )}

              {/* Primary Play Mode Cards */}
              <div className="mode-cards">
                <button ref={canResume ? undefined : first} className="menu-option mode-card" onClick={() => start({ kind: 'local' })}>
                  <span className="opt-icon"><IconSwords size={22} /></span>
                  <strong>Dos jugadores</strong>
                  <small>{variant === 'portals' ? 'Portales · 1 vs 1' : 'Local · 1 vs 1'}</small>
                </button>
                <button className="menu-option mode-card" onClick={() => setPage('cpu')}>
                  <span className="opt-icon"><IconCpu size={22} /></span>
                  <strong>Contra IA</strong>
                  <small>{LEVELS[level].name} · 5 niveles</small>
                </button>
              </div>

              {/* Compact Rules & Time Control Strip */}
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

              {/* Featured New Chibi Vinyl Pack Spotlight */}
              <div className={`dash-spotlight${isDoomsdayActive ? ' active' : ''}`}>
                <div className="dash-spotlight-info">
                  <span className="dash-spot-badge"><IconBolt size={12} /> NUEVO · VINYL 3D</span>
                  <strong>Multiverso: Destino</strong>
                  <small>12 esculturas Chibi Vinyl: Héroes vs Doom y Loki</small>
                </div>
                <div className="dash-spotlight-actions">
                  <button className="dash-spot-btn" onClick={equipDoomsdayShowcase}>
                    {isDoomsdayActive ? <><IconCheck size={13} /> Equipado</> : 'Equipar'}
                  </button>
                  <button className="dash-spot-inspect" onClick={() => { equipDoomsdayShowcase(); setPage('armory'); }} title="Ver figuras en 3D">
                    Ver 3D
                  </button>
                </div>
              </div>

              {/* Arena & Army Loadout Selector */}
              <div className="dash-widget" aria-label="Escenario y ejércitos">
                <div className="dash-widget-head">
                  <span>ESCENARIO Y EJÉRCITOS</span>
                  <button className="dash-inline-link" onClick={() => setPage('armory')}>
                    Armería 3D <IconChevronRight size={13} />
                  </button>
                </div>
                <div className="arena-chips" role="group" aria-label="Escenario">
                  {SCENE_IDS.map(id => (
                    <button key={id} className="arena-chip" aria-pressed={scene === id} onClick={() => setSettings({ scene: id })} title={SCENES[id].name}>
                      <i className={`swatch swatch-${id}`} aria-hidden="true" />
                      <SceneIcon id={id} size={14} />
                      <span>{SCENE_SHORT[id]}</span>
                    </button>
                  ))}
                </div>
                <div className="segmented compact-seg" role="group" aria-label="Estilo de esculturas 3D">
                  <button aria-pressed={pieces === 'heroes' && isToyLine} onClick={() => switchPieceLine('toy3d')}>Nuevas Toy 3D</button>
                  <button aria-pressed={pieces === 'heroes' && !isToyLine} onClick={() => switchPieceLine('classic')}>Piezas Anteriores</button>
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
            </div>

            {/* RIGHT COLUMN: Player Identity, Live Stats, AI Ladder & App Shortcuts */}
            <div className="dash-col dash-col-hub">
              {/* Player Identity + Live Stats Dashboard Widget */}
              <section className="dash-widget dash-stats-card" aria-label="Perfil y estadísticas">
                <div className="profile-chip dash-profile-chip">
                  <button className="profile-chip-main" onClick={() => setPage('profile')}>
                    {me ? <CrestBadge crest={me.crest} color={me.color} size={36} /> : <span className="crest crest-guest" aria-hidden="true"><IconUser size={17} /></span>}
                    <span className="profile-chip-text">
                      <span className="profile-name-row">
                        <strong>{me ? me.name : 'Invitado'}</strong>
                        {myRank && <em className="chip-rank">{myRank.title}</em>}
                      </span>
                      <small>{me ? recordLine(me) : 'Inicia sesión para guardar récords y medallas'}</small>
                    </span>
                  </button>
                  <button className="profile-chip-btn" onClick={() => navigate('login')}>{me ? 'Cambiar' : 'Entrar'}</button>
                </div>

                {myRank && (
                  <div className="xp-row dash-xp-row">
                    <div className="xp-bar" aria-label={`Progreso de rango: ${myRank.progress}%`}><i style={{ width: `${myRank.progress}%` }} /></div>
                    <small>{myRank.xp}{myRank.nextXp ? `/${myRank.nextXp}` : ''} XP</small>
                  </div>
                )}

                {/* 4 Live KPI Stat Tiles */}
                <div className="kpi-grid dash-kpi-grid">
                  <button className="kpi-card kpi-interactive" onClick={() => setPage('profile')}>
                    <strong>{statsSummary ? statsSummary.won : 0}</strong>
                    <small>Victorias</small>
                  </button>
                  <button className="kpi-card kpi-interactive" onClick={() => setPage('profile')}>
                    <strong>{statsSummary ? `${statsSummary.winRate}%` : '—'}</strong>
                    <small>Éxito IA</small>
                  </button>
                  <button className="kpi-card kpi-interactive" onClick={() => setPage('profile')}>
                    <strong>{statsSummary ? statsSummary.bestStreak : 0}</strong>
                    <small>Racha</small>
                  </button>
                  <button className="kpi-card kpi-interactive" onClick={() => setPage('puzzles')}>
                    <strong>{solvedIds.length}/{PUZZLES.length}</strong>
                    <small>Retos</small>
                  </button>
                </div>

                {/* W / D / L Visual Ratio Bar */}
                <div className="dash-ratio">
                  <div className="dash-ratio-head">
                    <span><IconChart size={12} /> Balance contra IA</span>
                    <small>{cpuGames > 0 && statsSummary ? `${statsSummary.won}V · ${statsSummary.drawn}T · ${statsSummary.lost}D` : 'Sin partidas aún'}</small>
                  </div>
                  <div className="dash-ratio-bar" aria-hidden="true">
                    {cpuGames > 0 ? (
                      <>
                        {wonPct > 0 && <i className="ratio-w" style={{ width: `${wonPct}%` }} />}
                        {drawPct > 0 && <i className="ratio-d" style={{ width: `${drawPct}%` }} />}
                        {lostPct > 0 && <i className="ratio-l" style={{ width: `${lostPct}%` }} />}
                      </>
                    ) : <i className="ratio-empty" style={{ width: '100%' }} />}
                  </div>
                </div>
              </section>

              {/* AI Conquest Ladder + Medals Progress */}
              <section className="dash-widget" aria-label="Progreso contra la IA">
                <div className="dash-widget-head">
                  <span><IconTrophy size={12} /> ESCALERA IA · {me ? `${unlockedMedals}/${myMedals.length} MEDALLAS` : '5 NIVELES'}</span>
                  <button className="dash-inline-link" onClick={() => setPage('profile')}>
                    Ver todo <IconChevronRight size={13} />
                  </button>
                </div>
                <div className="dash-ladder">
                  {LEVELS.map((l, idx) => {
                    const beaten = !!(me && me.stats.cpu[idx].won > 0);
                    return (
                      <button
                        key={l.name}
                        className={`ladder-step${beaten ? ' beaten' : ''}${level === idx ? ' selected' : ''}`}
                        onClick={() => { setLevel(idx); setPage('cpu'); }}
                        title={`Desafiar a ${l.name} (${l.title})`}
                      >
                        <span className="ladder-dot">{beaten ? <IconCheck size={11} /> : idx + 1}</span>
                        <small>{LEVEL_SHORT[idx]}</small>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Quick App Connectors: Tactical Challenges & Last Match 3D Replay */}
              <div className="dash-shortcuts">
                <button className="dash-shortcut-card" onClick={() => setPage('puzzles')}>
                  <span className="dash-sc-icon"><IconTarget size={16} /></span>
                  <span className="dash-sc-body">
                    <strong>Retos Tácticos</strong>
                    <small>{solvedIds.length}/{PUZZLES.length} ({puzzlePct}%)</small>
                  </span>
                  <IconChevronRight size={15} className="dash-arrow" />
                </button>

                {lastMatch && lastMatch.history.length > 0 ? (
                  <button className="dash-shortcut-card" onClick={() => launchReplay(lastMatch)}>
                    <span className="dash-sc-icon"><IconPlay size={16} /></span>
                    <span className="dash-sc-body">
                      <strong>Última partida</strong>
                      <small>{lastMatch.plies} jug. · Repetición 3D</small>
                    </span>
                    <IconChevronRight size={15} className="dash-arrow" />
                  </button>
                ) : (
                  <button className="dash-shortcut-card" onClick={() => setPage('profile')}>
                    <span className="dash-sc-icon"><IconFlame size={16} /></span>
                    <span className="dash-sc-body">
                      <strong>Logros y Perfil</strong>
                      <small>{me ? `${unlockedMedals}/8 medallas` : 'Crea tu cuenta local'}</small>
                    </span>
                    <IconChevronRight size={15} className="dash-arrow" />
                  </button>
                )}
              </div>

              {/* Quick Preferences + Guide Footer */}
              <div className="dash-footer-bar">
                <div className="dash-quick-toggles">
                  <button className="dash-mini-toggle" onClick={() => setSettings({ battles: BATTLE_NEXT[battles] })} title="Velocidad de batallas">
                    <IconSwords size={13} /> {BATTLE_LABEL[battles]}
                  </button>
                  <button className="dash-mini-toggle" aria-pressed={!muted} onClick={toggleMute} title="Activar o silenciar sonido">
                    {muted ? 'Silencio' : 'Sonido ON'}
                  </button>
                </div>
                <div className="menu-links dash-links">
                  <button onClick={() => setPage('help')}><IconHelp size={14} /> Cómo se juega</button>
                  <button onClick={() => setPage('credits')}><IconInfo size={14} /> Créditos</button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      {pending && <ConfirmDialog title="¿Abandonar la partida?" text="Se iniciará una partida nueva." confirm="Empezar nueva" danger
        onConfirm={() => { const mode = pending; setPending(null); begin(mode); }} onCancel={() => setPending(null)} />}
    </div>
  );
}
