import { useEffect, useMemo, useRef, useState } from 'react';
import type { Color } from 'chess.js';
import { LEVELS } from '../ai/search';
import { loadSaved, resumable } from '../chess/persist';
import { useGameStore, type GameMode } from '../chess/store';
import { useUiStore } from './uiStore';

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
  const [cpu, setCpu] = useState(false);
  const [side, setSide] = useState<Color | 'random'>(currentMode.kind === 'cpu' ? currentMode.human : 'w');
  const [level, setLevel] = useState(currentMode.kind === 'cpu' ? currentMode.level : 2);
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => { first.current?.focus({ preventScroll: true }); }, [cpu]);

  const start = (mode: GameMode) => { newGame(mode); setMenu(false); };
  const startCpu = () => start({ kind: 'cpu', human: side === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : side, level });
  const inGame = current > 0;

  return <div className="menu-overlay" role="dialog" aria-modal="true" aria-labelledby="menu-title"
    onKeyDown={e => { if (e.key === 'Escape') { if (cpu) setCpu(false); else if (inGame) setMenu(false); } }}>
    <div className="menu-card">
      {inGame && <button className="menu-close" onClick={() => setMenu(false)} aria-label="Volver a la partida">×</button>}
      <span className="eyebrow">FANTASY CHESS</span>
      <h2 id="menu-title">CROWN <span>&</span> CLASH</h2>
      {!cpu ? <>
        <p className="menu-lead">Cada captura es un duelo. Elige cómo quieres jugar.</p>
        <div className="menu-options">
          {canResume && saved && <button ref={first} className="menu-option menu-resume" onClick={() => { loadGame(saved.history, saved.mode); setMenu(false); }}>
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
  </div>;
}
