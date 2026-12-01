import { useEffect, useMemo, useRef, useState } from 'react';
import type { Color } from 'chess.js';
import { LEVELS } from '../ai/search';
import { loadSaved, resumable } from '../chess/persist';
import { useGameStore, type GameMode } from '../chess/store';
import { useUiStore } from './uiStore';
import { ConfirmDialog } from './ConfirmDialog';
import { Credits, HowToPlay } from './MenuPages';
import { replayGame } from '../chess/store';
import { activeProfile, useProfiles } from '../profiles';
import { CrestBadge, recordLine } from './ProfileScreen';
import { navigate } from './router';

export const FACTION_NAME: Record<Color, string> = { w: 'Reino de Marfil', b: 'Orden Arcana' };

export function modeLabel(mode: GameMode): string {
  return mode.kind === 'local' ? 'Dos jugadores · este dispositivo' : `Contra la máquina · ${LEVELS[mode.level].name}`;
}

/** The start menu (CC-020): continue, two players at this device, against the CPU, online (planned). */
export function StartMenu() {
  const setMenu = useUiStore(s => s.setMenu);
  const newGame = useGameStore(s => s.newGame);
  const loadGame = useGameStore(s => s.loadGame);
  const current = useGameStore(s => s.history.length);
  const currentMode = useGameStore(s => s.mode);
  const saved = useMemo(() => loadSaved(), []);
  const canResume = resumable(saved) && current === 0;
  const [page, setPage] = useState<'main' | 'cpu' | 'help' | 'credits'>('main');
  const cpu = page === 'cpu';
  const setCpu = (open: boolean) => setPage(open ? 'cpu' : 'main');
  /** A new game would replace one still being played: ask first (CC-123). */
  const [pending, setPending] = useState<GameMode | null>(null);
  const concluded = useGameStore(s => s.concluded);
  const [side, setSide] = useState<Color | 'random'>(currentMode.kind === 'cpu' ? currentMode.human : 'w');
  const [level, setLevel] = useState(currentMode.kind === 'cpu' ? currentMode.level : 2);
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => { first.current?.focus({ preventScroll: true }); }, [page]);

  const begin = (mode: GameMode) => { newGame(mode); setMenu(false); };
  const start = (mode: GameMode) => {
    const live = current > 0 && !concluded && !replayGame(useGameStore.getState().history).isGameOver();
    if (live) setPending(mode); else begin(mode);
  };
  const startCpu = () => start({ kind: 'cpu', human: side === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : side, level });
  const inGame = current > 0;
  const me = useProfiles(activeProfile);

  return <div className="menu-overlay" role="dialog" aria-modal="true" aria-labelledby="menu-title"
    onKeyDown={e => { if (e.key === 'Escape' && !pending) { if (page !== 'main') setPage('main'); else if (inGame) setMenu(false); } }}>
    <div className="menu-card">
      {inGame && <button className="menu-close" onClick={() => setMenu(false)} aria-label="Volver a la partida">×</button>}
      <span className="eyebrow">AJEDREZ DE FANTASÍA</span>
      <h2 id="menu-title">CROWN <span>&</span> CLASH</h2>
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
      </> : !cpu ? <>
        <p className="menu-lead">Cada captura es un duelo. Elige cómo quieres jugar.</p>
        <div className="menu-options">
          {canResume && saved && <button ref={first} className="menu-option menu-resume" onClick={() => { loadGame(saved.history, saved.mode, saved.gameId); setMenu(false); }}>
            <strong>Continuar partida</strong>
            <small>{modeLabel(saved.mode)} · {saved.history.length} jugadas</small>
          </button>}
          <button ref={canResume ? undefined : first} className="menu-option" onClick={() => start({ kind: 'local' })}>
            <strong>Dos jugadores</strong>
            <small>En este dispositivo, por turnos</small>
          </button>
          <button className="menu-option" onClick={() => setCpu(true)}>
            <strong>Contra la máquina</strong>
            <small>Cinco niveles, de Escudero a Gran Maestre</small>
          </button>
          <button className="menu-option" disabled aria-describedby="online-note">
            <strong>En línea</strong>
            <small id="online-note">Próximamente: partidas con otra persona por enlace o con perfil</small>
          </button>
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
              {c === 'random' ? 'Al azar' : FACTION_NAME[c]}{c === 'w' ? ' · empiezas' : ''}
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
