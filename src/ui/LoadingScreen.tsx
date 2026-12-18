import { Component, type ReactNode } from 'react';
import { BrandCrest, BrandWordmark } from './BrandLogo';

export function LoadingScreen({ done = false, pct = 0 }: { done?: boolean; pct?: number }) {
  return <div className={`loading-screen${done ? ' loading-done' : ''}`} role="status" aria-live="polite" aria-label={`Cargando: ${pct} %`}>
    <div className="loading-crest-wrap" aria-hidden="true"><BrandCrest size={76} /></div>
    <BrandWordmark variant="hero" />
    <div className="loading-bar" aria-hidden="true"><i style={{ width: `${pct}%` }} /></div>
    <div className="loading-text">{done ? 'Listos para la batalla' : `Forjando los ejércitos… ${pct} %`}</div>
  </div>;
}

/** WebGL available at all (a blocked GPU, an old browser or a locked-down profile have none). */
let available: boolean | undefined;
export function hasWebGL(): boolean {
  if (available !== undefined) return available;
  try {
    const c = document.createElement('canvas');
    const context = c.getContext('webgl2');
    available = !!context;
    context?.getExtension('WEBGL_lose_context')?.loseContext();
    return available;
  } catch {
    return false;
  }
}

export function NoWebGL({ crashed = false }: { crashed?: boolean }) {
  return <div className="no-webgl" role="alert">
    <div className="loading-crest-wrap" aria-hidden="true"><BrandCrest size={72} /></div>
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
