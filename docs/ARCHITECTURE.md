# Arquitectura de Crown & Clash

## Capas y límites

```text
Mouse/touch/keyboard/HUD              CPU Worker (futuro)
            |                                 |
            +------------ Game Controller ---+
                              |
                   Zustand (match state)
                       |            |
                chess.js (reglas)    BattleDirector (visual)
                       |            |          |
                historial SAN   clips GSAP   AnimationMixer
                       |            |          |
                       +---------> R3F / Three.js
                                     |
                                 Blender GLBs
```

**Fuente de verdad:** `chess.js` obtenido por `replayGame(history)`.

- `src/chess/store.ts`: máquina de fases, selección, promoción, duelo, motion, historial SAN, undo/reset. Nunca importa Three.js.
- `src/chess/actors.ts`: identidad estable de piezas derivada del historial (ADR-0007). Función pura.
- `src/chess/coords.ts`: conversión de tablero a coordenadas del mundo.
- `src/combat/choreography.ts`: specs de las 5 familias y planificador de cues (puro, testeado).
- `src/combat/families.ts`: escenificación por familia (carrerilla, embestida, empuje, sacudida, color de impacto, estelas por pieza y planes de cámara). Datos y geometría puros, testeados.
- `src/combat/BattleDirector.tsx`: escenifica el duelo sobre los actores reales; emite cues al store; elige el lado de cámara con menos piezas delante, atenúa las que tapan y dispara los VFX.
- `src/combat/vfx/BattleFx.tsx`: VFX del duelo con objetos agrupados y un solo bucle por frame: destello, partículas (chispas, motas arcanas, polvo), rayo arcano desde el hueso `Orb`, anillo de polvo y estelas sobre huesos de arma.
- `src/combat/GameOverDirector.tsx`: ceremonia de fin de partida (rendición del rey en primer plano, victoria del ganador y de su ejército) y anuncio del resultado; `src/chess/outcome.ts` nombra el final (mate o tablas y su motivo).
- `src/scene/BoardView.tsx` crea el tablero al entrar en partida. La Armería carga su propio visor bajo demanda. Inicio puede abrir sin WebGL.
- `src/scene/ChessScene.tsx` mantiene el contexto del tablero al abrir el menú, suspende el dibujo oculto al terminar el movimiento o duelo y lo reanuda al volver. El puente de depuración solo está disponible en desarrollo y compilaciones de QA.
- `src/catalog.ts` genera los índices y tipos de ejércitos y escenarios. Ver la [guía de contenido](CONTENT.md).
- `src/scene/Board.tsx` + `textures.ts`: tablero (una draw call), marco, picking por punto de impacto y capas de feedback.
- `src/scene/Actors.tsx` + `motion.ts`: actores por id, viajes por tipo de pieza, elevación al seleccionar, jaque.
- `src/scene/CameraRig.tsx`: cámara del jugador (órbita de 360°, zoom al cursor de 0,85 al tablero entero, desplazamiento con el objetivo limitado al tablero, plano cercano adaptativo) y planos cinemáticos (`arc` u `orbit`) que devuelven la cámara donde el jugador la dejó; sacudida. API en `sceneBus.camera`: `setShot`, `shake`, `focus`, `home`, `zoom`.
- `src/scene/sceneBus.ts`: registro imperativo de actores y API de cámara (transformaciones por frame fuera de React).
- `src/scene/PieceFigure.tsx`: figura procedural de reserva (piezas sin personaje, carga o fallo del GLB).
- `src/scene/characters/`: `registry.ts` (qué piezas tienen GLB, escala, paletas de facción), `CharacterModel.tsx` (clon por actor con esqueleto compartido y materiales propios) y `CharacterAnimator.ts` (mixer, fundidos, Defeat congelado y un **clip de reposo**: `Idle`, o `Check` mientras un rey está en jaque, al que vuelven los clips de una pasada, los viajes y los duelos cancelados). Contrato en `docs/ASSET_CONTRACT.md`.
- `src/viewer/CharacterViewer.tsx`: visor de clips solo en dev (`/?viewer=` + `pawn`, `king`, `queen`, `bishop`, `knight` o `rook`), fuera del bundle de producción.
- `src/ui/GameUI.tsx`: HUD, selector de promoción, mensajes por fase, saltar animación.
- `tools/qa/capture.mjs`: QA visual en Chrome headless con clics reales.

## Modelo lógico de turno (ADR-0007)

```ts
type GamePhase = 'idle' | 'selecting' | 'promoting' | 'moving' | 'battling' | 'resolving';
type BattleCue = 'windup' | 'attack' | 'impact' | 'reaction' | 'despawn' | 'complete';
type Duel = { id; from; to; capturedSquare; attacker; defender; san; committed: boolean };
type Motion = { id: number; san: string };                 // jugada sin captura animándose
type HistoryChange = { seq: number; kind: 'init' | 'move' | 'capture' | 'undo' | 'reset' };
```

### Jugada sin captura

`select` → `performMove` confirma el SAN en el historial, pasa a `moving` y crea `motion`. Los actores viajan; `ActorLayer` calcula cuándo aterriza el último (incluida la torre en el enroque) y llama a `completeMotion(id)` → `idle`. Durante `moving` se ignora la entrada.

### Secuencia de una captura

1. `chess.js` valida la jugada en una copia; se crea `duel` (id único, `committed: false`). Historial intacto. Fase `moving`.
2. `BattleDirector` (montado con `key=duel.id`) toma los actores por id, elige la coreografía y planifica los cues.
3. Aproximación del atacante desde su casilla real. Cámara a plano de batalla (lado con menos oclusión; atenúa las piezas que tapan).
4. `windup` → `battling`. `impact`: VFX y sacudida una sola vez.
5. `despawn` → el store confirma el SAN **una vez** → `resolving`. El defensor ya se ha desvanecido; el atacante se asienta en la casilla; la cámara vuelve.
6. `complete` → `idle`.
7. Saltar (`finishBattle(id)`) confirma si hacía falta y termina. Undo antes de `despawn` cancela y el director devuelve ambos actores a su casilla; después de `despawn`, deshace la captura. Reset cancela. Los cues con id obsoleto se ignoran.

### Jaque mate

Nunca invocar un combate "rey capturado". Tras comprobar `game.isCheckmate()` representar una rendición no interactiva; resultado decidido por motor.

### Regla de tablas

`chess.js` implementa diversas condiciones `isDraw()`, `isThreefoldRepetition()`, `isStalemate()`, etc. En producto final distinguir reclamaciones del jugador frente a tablas automáticas donde aplique (p.ej. tresfold / 50 movimientos) y automatizaciones (fivefold / 75). El starter muestra condición de final de librería sin selector de reclamación. **Pendiente CC-024.**

## Coreografías

`choreographyFor(type)`: peón y rey → `light-melee`; torre → `heavy-smash`; caballo → `mounted-charge`; alfil → `arcane`; reina → `queen-finisher`. Cada spec define los tiempos de los cues desde `windup` y la distancia de enfrentamiento. `buildCueSchedule(spec, approach, timeScale)` garantiza cada cue una vez y en orden; `complete` deja `CAMERA_RETURN` para que vuelva la cámara. Sobre esos cues, `families.ts` define cómo se escenifica cada familia: el caballo se detiene a 1,15 + 0,6 de carrerilla y carga en los últimos 0,3 s; el alfil no se mueve y su rayo vuela 0,2 s hasta el impacto; el gólem apenas avanza y sacude el tablero; la reina se filma en órbita. Los clips `Attack` arrancan para que su `impactTime` caiga en el cue `impact`.

## Contrato de escena

- Tablero centrado en mundo; cada celda = 1 unidad. Superficie jugable y = 0.08 (`SURFACE_Y`); base de actores y = 0.06 (`BASE_Y`) más la peana de la figura.
- `squareToWorld('a1')` -> [-3.5,0,+3.5]; `h8` -> [+3.5,0,-3.5].
- Esquina h1 clara y a1 oscura. Blancas cerca de la cámara.
- Vista estratégica frontal 3/4 (`strategicPose(aspect)`), con la distancia ajustada para encajar el tablero en escritorio y en móvil vertical.
- Todos los actores, alfiles y monturas, comparten orientación local -Z; personajes negros pueden rotar π alrededor de Y.
- GLB exportado Y-up; fuente Blender Z-up.

## Trabajo simultáneo entre agentes

Agente A puede editar `src/chess/*` + `tests/chess.test.ts`.
Agente B puede editar `tools/blender/*` + `assets/blender/*` + `public/models/*`.
Agente C puede editar `src/combat/*`.
Agente D puede editar `src/ui/*` y CSS.

**No fusionar** si cambia el contrato de clips o `Duel` sin actualizar consumidores y tests. Cada agente informa cambios en `docs/STATE.md`, idealmente con ramas separadas al colaborar desde el mismo ordenador.

## Modos de juego y CPU (F5–F6)

- `GameMode` en el store: `local` o `cpu` (`human`, `level` de 0 a 4). `select` ignora las piezas de la CPU. `cpuSelect` y `cpuPlay` son su camino, el mismo `performMove` que usa el jugador, así que sus capturas también son duelos. Contra la CPU, deshacer devuelve dos jugadas.
- `src/ai/board.ts`: generador de jugadas propio (0x88, make/unmake, Zobrist), validado con perft. `search.ts`: alfa-beta con profundidad iterativa, quiescencia, killers y null move; los niveles combinan profundidad, tiempo y ruido deliberado. `ChessAIEngine.ts`: la interfaz del ADR-0006 sobre un Web Worker. `controller.ts`: espera a que la posición se asiente, pide la jugada, hace una pausa natural, levanta la pieza y la juega; cualquier deshacer o partida nueva aborta la búsqueda.
- `src/chess/persist.ts`: guarda historial y modo tras cada cambio; al cargar se conserva solo el prefijo legal.
- `src/settings.ts`: batallas (`full`, `quick` a 1,7× u `off` en el tablero) y calidad (DPR, sombras, entorno; cambiarla reconstruye el renderer).
- La vista estratégica y las coordenadas del marco miran desde el ejército del jugador (`side` en `CameraRig` y `Board`).
- En línea (propuesto): un `RemoteController` gemelo del de la CPU sobre un servidor que manda. Ver `docs/ONLINE_PLAN.md`.

## Audio (F4)

- `src/audio/engine.ts`: contexto creado en el primer gesto; voz → paneo → cercanía → bus → volumen → limitador, más envío a una reverberación de sala generada localmente. `scope()` agrupa los sonidos de un duelo o de la ceremonia para cortarlos si se salta o se deshace.
- `src/audio/synth.ts` y `sfx.ts`: primitivas (tono, ruido filtrado, metal modal, campana, cristal, metales, grava) y recetas. Funcionan con cualquier `BaseAudioContext`, así que la QA las renderiza offline con las mismas recetas que suenan en vivo.
- `src/audio/cues.ts`: cuándo suena cada cosa, como datos puros. `duelSounds` parte de los tiempos del duelo y `travelSounds` de los apoyos del perfil de movimiento. `BattleDirector`, `GameOverDirector` y `motion.ts` solo los colocan en sus timelines, de modo que saltar o deshacer los cancela con el resto.
- `src/audio/director.ts`: sonidos que dependen del estado del juego (selección, jaque y deshacer), suscrito al store.
- Los `call` de GSAP se disparan también hacia atrás: los de sonido o sacudida van envueltos en `once()`.

## Rendimiento

- Render WebGL 2 primero. DPR de escena [1,1.75] actual (a medir); luego perfiles Low/Balanced/High.
- Evitar montones de luces dinámicas y sombras de alta resolución en móvil.
- Geometrías y texturas comprimidas en runtime cuando se valide la cadena de producción.
- Cargar una vez cada GLB; clonar esqueletos por instancia si están animados, evitar compartir el mismo `scene` entre piezas.
- Animación Idle de 32 figuras: presupuestar trabajo de CPU, evitar React re-renders por frame, usar `AnimationMixer` / `useAnimations`.
- En calidad equilibrada se actualizan las sombras en reposo a 20 Hz. Durante las acciones se actualizan en cada cuadro. Los modelos y sus animaciones conservan la resolución y la frecuencia de muestreo del juego.
- `playbackClips` reutiliza pistas del GLB y omite canales constantes en su pose inicial. `tests/playback.test.ts` compara transformaciones con los originales. Las piezas activas se dibujan incluso si salen de la envolvente usada para el reposo.
- `positionFacts` reutiliza resultados inmutables de chess.js por historial y posición inicial para reloj, interfaz y control de la IA. Cada jugada o retroceso sustituye el historial. Ninguna instancia mutable de la partida se comparte.
- Performance debe verificarse en Android y Safari iOS reales, no asumir números.
- Medido en F4 (Apple M5, build de producción): 60 FPS estables con vsync; 480–520 FPS sin límite; 60 FPS con la CPU 6× más lenta en viewport móvil. `BattleFx` precompila sus shaders al cargar. Para medir: `npm run build:qa`, `npm run preview:qa` y `npm run qa -- perf --gpu --url http://localhost:5200`.

## Evolución propuesta de carpetas

```text
src/
  chess/          store + engine + tests
  combat/         BattleDirector, choreography registry, cue scheduler
  scene/          Canvas, camera, board, lights, characters
  ui/             HUD, promotion modal, settings, game menu
  ai/             tablero 0x88, búsqueda alfa-beta y niveles, Worker, controlador de la CPU (F6)
  audio/          motor WebAudio, recetas sintetizadas, plan de sonido por cue, ajustes (F4)
  settings.ts     ajustes: batallas y calidad (F5)
  chess/persist   partida guardada y validada (F5)
```
