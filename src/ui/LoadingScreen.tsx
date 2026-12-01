import { Component, useEffect, useState, type ReactNode } from 'react';
import { useProgress } from '@react-three/drei';
import { CHARACTER_ASSETS } from '../scene/characters/registry';
import { useSettings } from '../settings';

const MODELS = Object.values(CHARACTER_ASSETS).filter(Boolean).length;
/** Never hold the player longer than this: the procedural figures stand in for anything late. */
const GIVE_UP_MS = 20000;

/**
 * Loading screen (CC-120): real progress of the six character models (three.js loading manager),
 * then it fades into the menu. A model that fails or is very slow does not block the game.
 */
export function LoadingScreen() {
  const { loaded, total, errors } = useProgress();
  const [gone, setGone] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => { const t = setTimeout(() => setTimedOut(true), GIVE_UP_MS); return () => clearTimeout(t); }, []);
  const expected = Math.max(MODELS, total);
  // Classic pieces (F12) load no models: nothing to wait for.
  const classic = useSettings(s => s.pieces) === 'classic';
  const done = classic || (loaded >= expected && total >= MODELS) || timedOut || errors.length > 0;
  useEffect(() => { if (!done) return; const t = setTimeout(() => setGone(true), 650); return () => clearTimeout(t); }, [done]);
  if (gone) return null;
  const pct = Math.round(Math.min(1, loaded / expected) * 100);
  return <div className={`loading-screen${done ? ' loading-done' : ''}`} role="status" aria-live="polite" aria-label={`Cargando: ${pct} %`}>
    <div className="loading-mark" aria-hidden="true">♛</div>
    <div className="loading-title">CROWN <span>&</span> CLASH</div>
    <div className="loading-bar" aria-hidden="true"><i style={{ width: `${pct}%` }} /></div>
    <div className="loading-text">{done ? 'Listos para la batalla' : `Forjando los ejércitos… ${pct} %`}</div>
  </div>;
}

/** WebGL available at all (a blocked GPU, an old browser or a locked-down profile have none). */
export function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export function NoWebGL({ crashed = false }: { crashed?: boolean }) {
  return <div className="no-webgl" role="alert">
    <div className="loading-mark" aria-hidden="true">♛</div>
    <h2>{crashed ? 'El tablero 3D se ha detenido' : 'Este navegador no puede mostrar el tablero 3D'}</h2>
    <p>{crashed
      ? 'Algo falló al dibujar la escena. Tu partida está guardada: recarga la página para seguir.'
      : 'Crown & Clash necesita WebGL. Prueba con una versión reciente de Chrome, Edge, Firefox o Safari, y comprueba que la aceleración por hardware está activada.'}</p>
    <button onClick={() => location.reload()}>Recargar</button>
  </div>;
}

/** Catches a crash of the 3D scene so the page explains it instead of going blank. */
export class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: unknown) { console.error('[scene]', error); }
  render() { return this.state.failed ? <NoWebGL crashed /> : this.props.children; }
}
