/**
 * Menu pages (CC-124): how to play and credits. Plain reading pages inside the menu card.
 */
const TOUCH = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;

const PIECES: readonly [string, string, string][] = [
  ['♚', 'El Monarca (rey)', 'Una casilla en cualquier dirección. Si cae en jaque mate, la partida termina.'],
  ['♛', 'La Soberana (reina)', 'Cualquier distancia en línea recta o en diagonal.'],
  ['♜', 'El Guardián (torre)', 'Cualquier distancia en línea recta. Un gólem de piedra: lento, leal y demoledor.'],
  ['♝', 'El Arcanista (alfil)', 'Cualquier distancia en diagonal. Ataca a distancia con magia.'],
  ['♞', 'El Jinete (caballo)', 'Salta en «L»: dos casillas y una de lado, por encima de quien sea.'],
  ['♟', 'El Recluta (peón)', 'Avanza una casilla (dos en su primera jugada) y captura en diagonal.'],
];

export function HowToPlay() {
  return <div className="menu-page">
    <h3>El objetivo</h3>
    <p>Es ajedrez de verdad, con todas sus reglas. Gana quien da jaque mate al rey rival: lo ataca y no tiene escapatoria. Cada captura se convierte en un duelo animado; el resultado ya está decidido por las reglas, el duelo solo lo cuenta.</p>
    <h3>Las piezas</h3>
    <ul className="piece-list">{PIECES.map(([glyph, name, text]) => <li key={name}><span className="glyph" aria-hidden="true">{glyph}</span><div><strong>{name}</strong><small>{text}</small></div></li>)}</ul>
    <h3>Jugadas especiales</h3>
    <ul className="rule-list">
      <li><strong>Enroque:</strong> el rey se mueve dos casillas hacia una torre y la torre salta a su otro lado. Solo si ninguno de los dos se ha movido y el rey no pasa por casillas atacadas.</li>
      <li><strong>Captura al paso:</strong> si un peón avanza dos casillas y queda junto a un peón rival, este puede capturarlo como si hubiera avanzado una, solo en la jugada siguiente.</li>
      <li><strong>Promoción:</strong> el peón que llega a la última fila se convierte en reina, torre, alfil o caballo.</li>
      <li><strong>Tablas:</strong> por rey ahogado, triple repetición, material insuficiente, la regla de los 50 movimientos o por acuerdo.</li>
    </ul>
    <h3>Controles</h3>
    <ul className="rule-list">
      <li><strong>Mover:</strong> {TOUCH ? 'toca' : 'pulsa'} una pieza tuya y después una casilla marcada.</li>
      <li><strong>Cámara:</strong> {TOUCH ? 'gira con un dedo, pellizca para acercarte y arrastra con dos dedos; doble toque sobre una pieza para verla de cerca.' : 'arrastra para girar, rueda para acercarte, clic derecho para desplazarte; doble clic sobre una pieza para verla de cerca.'} El botón ⌂ vuelve a la vista del tablero.</li>
      {!TOUCH && <li><strong>Teclado:</strong> flechas, + y − para la cámara, F para centrar la pieza elegida, R para la vista del tablero, M para el sonido; en la promoción, D, T, A o C.</li>}
      <li><strong>Duelos:</strong> puedes saltarlos, hacerlos más rápidos o desactivarlos en Ajustes.</li>
      <li><strong>Escenario y piezas:</strong> en Ajustes eliges dónde se juega (el Reino o la Estación orbital) y si prefieres piezas clásicas, sin personajes ni animaciones.</li>
      <li><strong>Perfiles:</strong> desde el menú, «Cambiar» o «Entrar»; cada perfil guarda su partida, sus ajustes y su historial.</li>
    </ul>
  </div>;
}

export function Credits() {
  return <div className="menu-page">
    <h3>Crown & Clash</h3>
    <p>Ajedrez de fantasía en 3D donde cada captura es un duelo. Personajes, animaciones, efectos y sonidos originales, creados para este juego.</p>
    <h3>Cómo está hecho</h3>
    <ul className="rule-list">
      <li><strong>Personajes y animaciones:</strong> modelados y animados con scripts de Blender.</li>
      <li><strong>Sonido:</strong> sintetizado en el navegador con Web Audio; no hay grabaciones.</li>
      <li><strong>Máquina:</strong> motor de ajedrez propio, con cinco niveles.</li>
    </ul>
    <h3>Software libre utilizado</h3>
    <ul className="rule-list">
      <li>three.js, React Three Fiber y drei (MIT): gráficos 3D.</li>
      <li>React y Zustand (MIT): interfaz y estado.</li>
      <li>chess.js (BSD-2): reglas del ajedrez.</li>
      <li>GSAP (licencia estándar de GreenSock): animación.</li>
      <li>Tipografías Cinzel y DM Sans (SIL Open Font License), vía Google Fonts.</li>
    </ul>
    <h3>Privacidad</h3>
    <p>El juego no tiene cuentas ni recoge datos. Los perfiles, sus partidas, ajustes e historial se guardan solo en este navegador; al borrar un perfil se borra todo lo suyo. Las tipografías se descargan de Google Fonts.</p>
  </div>;
}
