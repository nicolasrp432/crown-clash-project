import { useEffect } from 'react';
import { parseStep } from '../chess/portals';
import { useGameStore } from '../chess/store';
import { IconClose, IconFirst, IconLast, IconNext, IconPrev } from './Icons';

function formatStepLabel(step: string | undefined): string {
  if (!step) return 'Inicio';
  const { san, warpTo } = parseStep(step);
  return warpTo ? `${san}✦${warpTo}` : san;
}

/** Floating replay scrubber over the live 3D board for finished matches (CC-192, CC-213). */
export function ReplayBar() {
  const history = useGameStore(s => s.history);
  const replayPly = useGameStore(s => s.replayPly);
  const setReplayPly = useGameStore(s => s.setReplayPly);

  useEffect(() => {
    if (replayPly === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); setReplayPly(replayPly - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); setReplayPly(replayPly + 1); }
      else if (e.key === 'Home') { e.preventDefault(); setReplayPly(0); }
      else if (e.key === 'End') { e.preventDefault(); setReplayPly(history.length); }
      else if (e.key === 'Escape') { e.preventDefault(); setReplayPly(null); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [replayPly, history.length, setReplayPly]);

  if (replayPly === null) return null;
  const total = history.length;
  const label = replayPly === 0 ? 'Inicio' : formatStepLabel(history[replayPly - 1]);

  return (
    <div className="replay-bar" role="region" aria-label="Repetición de la partida">
      <button onClick={() => setReplayPly(0)} disabled={replayPly <= 0} aria-label="Ir al inicio" title="Inicio (Home)"><IconFirst size={15} /></button>
      <button onClick={() => setReplayPly(replayPly - 1)} disabled={replayPly <= 0} aria-label="Jugada anterior" title="Anterior (←)"><IconPrev size={15} /></button>
      <span className="replay-status">
        <strong>{label}</strong>
        <small>{replayPly} / {total}</small>
      </span>
      <button onClick={() => setReplayPly(replayPly + 1)} disabled={replayPly >= total} aria-label="Jugada siguiente" title="Siguiente (→)"><IconNext size={15} /></button>
      <button onClick={() => setReplayPly(total)} disabled={replayPly >= total} aria-label="Ir al final" title="Final (End)"><IconLast size={15} /></button>
      <button className="replay-exit" onClick={() => setReplayPly(null)} aria-label="Salir de la repetición" title="Salir (Esc)"><IconClose size={15} /></button>
    </div>
  );
}
