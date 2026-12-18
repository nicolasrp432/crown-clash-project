/**
 * Menu pages (CC-124, CC-221): concise, visual How to Play and Credits inside the hub card.
 */
import { ARMY_PACK_IDS } from '../packs/registry';
import { SCENE_IDS } from '../scene/themes';

const TOUCH = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;

const PIECES: readonly [string, string, string][] = [
  ['♚', 'Rey', 'Una casilla en cualquier dirección. Protege al rey: el jaque mate decide la partida.'],
  ['♛', 'Dama', 'Cualquier distancia en línea recta o diagonal.'],
  ['♜', 'Torre', 'Línea recta; demoledora en duelos pesados y enroque.'],
  ['♝', 'Alfil', 'Diagonales completas con hechizos y rayos arcanos.'],
  ['♞', 'Caballo', 'Salta en «L» por encima de otras piezas.'],
  ['♟', 'Peón', 'Avanza hacia delante, captura en diagonal y promociona en la última fila.'],
];

export function HowToPlay() {
  return <div className="menu-page">
    <h3>Modos de juego</h3>
    <ul className="rule-list">
      <li><strong>Clásico y Portales:</strong> juega ajedrez clásico o activa <em>Portales</em> (2 portales rotan por el centro y te permiten saltar a cualquier casilla segura).</li>
      <li><strong>Relojes y Retos:</strong> elige control de tiempo (pausa automática en cada duelo 3D) o resuelve los 20 desafíos tácticos.</li>
      <li>En la <strong>Armería 3D</strong> elige entre {ARMY_PACK_IDS.length} ejércitos para cada bando y {SCENE_IDS.length} escenarios.</li>
    </ul>
    <h3>Las piezas</h3>
    <ul className="piece-list">{PIECES.map(([glyph, name, text]) => <li key={name}><span className="glyph" aria-hidden="true">{glyph}</span><div><strong>{name}</strong><small>{text}</small></div></li>)}</ul>
    <h3>Controles</h3>
    <ul className="rule-list">
      <li><strong>Mover:</strong> {TOUCH ? 'toca' : 'pulsa'} una pieza y luego una casilla iluminada.</li>
      <li><strong>Cámara 3D:</strong> {TOUCH ? 'usa el candado para alternar tablero fijo o vista libre con un dedo.' : 'arrastra para girar, rueda para zoom, R para centrar y M para sonido.'}</li>
      <li><strong>Perfil:</strong> guarda tu rango, medallas, estadísticas y repeticiones 3D en este dispositivo.</li>
    </ul>
  </div>;
}

export function Credits() {
  return <div className="menu-page">
    <h3>Crown &amp; Clash</h3>
    <p>Ajedrez cinematográfico en 3D con {ARMY_PACK_IDS.length} ejércitos, {SCENE_IDS.length} escenarios, duelos animados y audio sintetizado en tiempo real.</p>
    <h3>Tecnología</h3>
    <ul className="rule-list">
      <li><strong>3D y animación:</strong> Three.js, React Three Fiber, Drei, GSAP y pipeline headless en Blender.</li>
      <li><strong>Motor y reglas:</strong> chess.js (autoridad de reglas) + motor IA propio en Web Worker con 5 niveles.</li>
      <li><strong>Audio:</strong> Web Audio API 100 % procedural sin archivos de audio externos.</li>
    </ul>
    <h3>Privacidad</h3>
    <p>Sin cuentas externas ni telemetría. Perfiles, partidas, ajustes y repeticiones se almacenan únicamente en tu navegador.</p>
  </div>;
}
