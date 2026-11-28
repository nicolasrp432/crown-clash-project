# Crown & Clash — Contexto canónico del proyecto

**Estado:** pre-alpha / proyecto personal. **Fecha de referencia:** 2026-11-28. **Idioma de trabajo:** español; nombres de clases, componentes, clips y APIs en inglés.

## Visión

Una reinterpretación ORIGINAL para navegador de la idea que popularizó Battle Chess (1988): un ajedrez con reglas completas donde las piezas son personajes vivos y cada captura es una breve escena de combate. El juego debe ser entretenido de mirar, agradable de jugar, técnicamente riguroso y fluido en escritorio y móvil.

**Nombre de trabajo:** Crown & Clash. Nombre comercial provisional, sin comprobación marcaria.

**Propuesta de valor:** "Cada movimiento es estrategia. Cada captura, una historia." La habilidad de ajedrez importa; el combate comunica visualmente el resultado sin alterarlo. La experiencia debe preservar el ritmo de una partida de ajedrez.

**Referente histórico:** Battle Chess de Interplay (1988) solo como inspiración mecánica. No copiar su arte, sprites, música, logos ni coreografías cuadro a cuadro.

## Principios rectores

1. **Primero jugar, luego impresionar.** Las reglas FIDE básicas deben ser completas y correctas. No se permite sacrificar el ajedrez por cinematográficas.
2. **Web-first.** Se juega desde una URL; en escritorio 60 fps objetivo, en móvil 30–60 fps adaptativos. Medir en dispositivos reales antes de prometer cifras.
3. **Fantasía estilizada.** Miniaturas expresivas, proporciones heroicas, materiales cuidados, tonos nocturnos y dorados. No fotorrealismo ni exceso de partículas.
4. **Batallas cortas y opcionales.** Capturas de 1,1–1,7 segundos objetivo, siempre saltables. También habrá modo rápido sin cámara cinematográfica.
5. **Arte original editable.** Todos los modelos hechos en Blender y mantenidos como `.blend`; exportación GLB reproducible por scripts o MCP.
6. **Motor separado del espectáculo.** chess.js manda; Three.js representa; BattleDirector coordina y nunca determina una captura.
7. **MVP local.** Sin login, pagos, multijugador online ni servicios backend en la primera entrega.
8. **Portafolio técnico.** Debe mostrar TypeScript, React, gráficos 3D, interacción, arquitectura y eficiencia para móviles.

## Experiencia deseada

El jugador entra en una sala con tablero tipo diorama. La cámara estratégica está ligeramente elevada. Al seleccionar una pieza, casillas legales se iluminan con contraste. Al moverla, la pieza se desplaza (fase futura). Al capturar, la cámara se aproxima sin cargar escena adicional: atacante y defensor reaccionan, impacto sincronizado con sonido/VFX, el perdedor cae, vuelve la cámara y termina el turno. En jaque mate se representa la rendición del rey (el rey no se captura nunca).

Debe existir reconocimiento instantáneo de tipo de pieza y bando. Nada de cinemáticas obligatorias interminables: 'Omitir', modo rápido y respeto de `prefers-reduced-motion`.

## Público y modos

- Quien juega ajedrez recreativo pero aprecia los videojuegos de fantasía.
- Quien recuerda Battle Chess y quiere una alternativa web moderna.
- Público móvil que necesita controles simples, botones amplios y cargas cortas.
- Modo **2 jugadores locales** en primer prototipo.
- **CPU con motor propio o MIT** (interfaz `ChessAIEngine`, ADR-0006) después de validar la vertical slice, sin backend.
- Multijugador online, cosméticos, rankings y perfiles: no son MVP.

## Alcance funcional del MVP

- Tablero 8×8, blancas primero, orientación blanca abajo.
- Reglas completas de movimientos, captura al paso, enroque, elección de promoción Q/R/B/N, jaque/mate, ahogado, tablas conforme a política de reglas documentada.
- Elegir pieza, iluminar destinos, mover con ratón/táctil.
- Historial con posibilidad de deshacer, reiniciar, modo 2P local.
- Un personaje visual por cada clase de pieza (6) y variantes de materiales por bando.
- Contrato de clips `Idle`, `Move`, `Attack`, `Hit`, `Defeat`, `Victory`.
- Coreografías por familias: melee, pesado, carga, arcano, reina. Combate modular y saltables.
- HUD, mensajes de jaque, resultado, opciones de sonido/calidad, móvil.
- IA configurable local en fase MVP posterior a vertical slice.

**No MVP:** partidas online, servidores, cuentas, inventario, física de combate real, modding, tienda, modo campaña, IA generativa en runtime o generar modelos en el navegador.

## Stack acordado

- React 19 + Vite 7 + TypeScript, UI accesible.
- Three.js + R3F 9 + Drei, WebGL 2 primero.
- Zustand para estado del juego, chess.js para legalidad.
- GSAP para movimiento de cámaras y coreografías; Three AnimationMixer para clips GLB.
- Blender + Python para geometría, rigging y exportación glTF/GLB. MCP for Blender comunitario cuando esté instalado en la máquina.
- IA en Web Worker tras la interfaz `ChessAIEngine` (CC-060). Stockfish descartado por licencia (ADR-0006).
- Vitest para tests. Vercel opcional más adelante; NO publicar por defecto.

## Branding y dirección artística

| Elemento | Color |
|---|---|
| Midnight | `#181F2B` |
| Ivory | `#E8D9BA` |
| Royal Gold | `#C9974B` |
| Crimson | `#8B414B` |
| Arcane teal | `#477C87` |

Dos facciones: **Reino de Marfil** (crema, carmesí y oro) y **Orden Arcana** (azul noche, turquesa y plata). Las bases o elementos visuales deben garantizar contraste con el tablero; no depender solo de color.

Visual: formas legibles a distancia, cabeza y manos ligeramente exageradas, pequeños detalles narrativos, reflejos satinados, madera/piedra y sombras suaves. Preferir ambientación en diorama frente a fondos de mundos enormes. El sonido de golpes debe ser caricaturesco y breve, no gore.

## Decisiones de límites y calidad

- Una pieza lógica es distinta de un actor 3D; la destrucción visual nunca implica captura legal adicional.
- Todos los modelos deben situar su pivot en centro de base, orientación frontal -Z en Three.js, dimensión de casilla = 1 unidad.
- No se promete compatibilidad universal sin pruebas. Primer objetivo Safari iOS reciente, Chrome Android reciente, Chrome/Firefox desktop actual.
- Objetivos de carga inicial y memoria se establecerán con una línea base real, no cifras inventadas.
- Contraste, botones táctiles, lectura de estado y fallback 2D se consideran decisiones de diseño importantes.

## Riesgos conocidos

1. Animaciones caras en 32 personajes visibles; reducir draw calls, compartir materiales y esqueletos cuando sea seguro.
2. BattleDirector puede desincronizar lógica/visual; usar identificador de duelo, cancelación y commit exactamente una vez.
3. GLB con clips mal exportados; validar en Blender, inspeccionar tracks en glTF y probar `useAnimations`.
4. MCP de terceros puede ejecutar Python arbitrario; usar `BLENDER_MCP_SAFE_MODE=1`, localhost y revisiones de código.
5. Modelado detallado puede consumir demasiado tiempo; aceptar primero un peón proxy de Blender y mejorar después.
6. Cambio de versiones de React/R3F/Drei; respetar parejas React 19 + R3F 9 y validar instalación.

## Cómo decidir prioridades

Si una propuesta no ayuda a conseguir un **duelo entre dos peones Blender GLB en un tablero con reglas reales, móvil estable y skip seguro**, aplazar. Ver `docs/ROADMAP.md` para la secuencia completa.
