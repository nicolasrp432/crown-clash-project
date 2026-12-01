# Backlog de tareas

Fases y definición de MVP: [`ROADMAP.md`](ROADMAP.md). Formato: `ID | Estado | Depende de | Archivos | Aceptación`.
Estados: **Hecho** (verificado con tests y navegador), **En curso**, **Pendiente**, **Bloqueado**. No marques Hecho sin ejecutar la verificación.

## F1 — Tablero vivo ✅

| ID | Estado | Depende | Archivos | Aceptación |
|---|---|---|---|---|
| CC-010 | Hecho | — | `src/chess/actors.ts`, `tests/actors.test.ts` | ids estables en movimiento, captura, al paso, enroque, promoción y undo |
| CC-011 | Hecho | 010 | `src/scene/motion.ts`, `src/scene/Actors.tsx` | viaje con personalidad por tipo; entrada bloqueada hasta aterrizar; QA move y castle |
| CC-012 | Hecho | — | `src/scene/Board.tsx`, `src/scene/textures.ts` | selección, destinos, capturas, última jugada, jaque visible tras piezas, hover; QA select |
| CC-013 | Hecho | — | `src/scene/CameraRig.tsx` | encuadre según aspecto (QA escritorio y móvil), órbita limitada con puntero fino, transiciones sin rozar piezas |
| CC-014 | Hecho | 010, 013 | `src/combat/*`, `src/chess/store.ts` | atacante sale de su casilla real; commit único en `despawn`; undo y skip verificados (QA capture y cancel) |
| CC-015 | Hecho | — | `tools/qa/capture.mjs` | arnés Chrome headless con clics reales y capturas por escenario |

## F2 — Personajes (ADR-0005)

| ID | Estado | Depende | Archivos | Aceptación |
|---|---|---|---|---|
| CC-030 | Hecho | — | `docs/BLENDER_MCP.md` | Blender 5.2.2 headless OK; MCP conectado y comprobado; lecciones documentadas (no usar `open_mainfile` vía MCP) |
| CC-031 | Hecho | 030 | `tools/blender/cc_rig.py`, `validate_glb.mjs`, `review.py` | esqueleto humanoide de 22 huesos + anclajes; unión rígida verificada; export + manifiesto; validador con huella |
| CC-032 | Hecho | 031 | `tools/blender/pieces/pawn*.py`, `assets/blender/pawn.blend`, `public/models/pawn.glb` | El Recluta: 7,8 mil triángulos, 6 clips (impacto 0,375 s); renders en `docs/review/` |
| CC-033 | Hecho | 032 | `src/scene/characters/*`, `src/viewer/*` | clon por actor con esqueleto compartido, materiales por actor y facción, animador testeado, fallback; QA viewer |
| CC-034 | Hecho | 033 | `src/scene/Actors.tsx`, `motion.ts`, `src/combat/BattleDirector.tsx` | Move/Idle en viajes; Attack/Hit/Defeat/Victory en duelos; QA move, capture, cancel, castle y móvil |
| CC-050 | Hecho | 033 | `tools/blender/pieces/*` | uno por vez con la lista de aceptación de ASSET_CONTRACT. **Rey hecho** (`Check` en bucle y rendición en `Defeat`; QA `check` y `kingduel`). **Reina hecha** (combo con pirueta y estocada, impacto 0,833 s; QA `queenduel`). **Alfil hecho** (levitación, báculo con orbe, rayo a distancia; impacto 0,667 s; QA `bishopduel`). **Caballo hecho** (esqueleto propio de montura con IK de cascos; impacto 0,625 s; QA `knightduel`). **Torre hecha** (gólem sobre el esqueleto humanoide; impacto 0,708 s; QA `rookduel`) |
| CC-051 | Pendiente | 050 | `src/scene/characters`, F7 | LOD bajo para la cámara estratégica si la medición en móvil lo exige (32 × 8 mil triángulos + sombras) |

## F3 — Combate

| ID | Estado | Depende | Archivos | Aceptación |
|---|---|---|---|---|
| CC-040 | Hecho (base) | 014 | `src/combat/choreography.ts` | spec de 5 familias y planificador de cues puro y testeado |
| CC-041 | Hecho | 033, 040 | `src/combat/families.ts` | escenificación por familia: carrerilla y embestida, empuje, sacudida, color de impacto y plan de cámara (hombro, plano abierto, travelling, contrapicado y órbita); el lado de cámara se elige contando las piezas de todo el plan |
| CC-042 | Hecho | 041 | `src/combat/vfx/BattleFx.tsx` | rayo arcano desde el hueso `Orb`, estelas de filo, lanza y puños sobre los huesos, chispas, motas arcanas, polvo, anillo de polvo y motas de disolución; sin destellos de pantalla completa |
| CC-043 | Hecho | 014 | `tests/`, `tools/qa` | skip, undo, reset y cues tardíos; QA de un duelo por familia (`capture`, `kingduel`, `queenduel`, `bishopduel`, `knightduel`, `rookduel`) |
| CC-044 | Hecho | 050 | `src/combat/GameOverDirector.tsx`, `src/chess/outcome.ts`, `src/ui` | mate: primer plano de la rendición del rey, `Victory` de la pieza que da mate y de su ejército, y pantalla de resultado; tablas con su motivo; deshacer levanta al rey. QA `mate` |
| CC-045 | Hecho | 015 | `src/scene/CameraRig.tsx` | cámara libre del jugador: órbita de 360°, zoom al cursor hasta una miniatura, desplazamiento, doble clic o F para un primer plano de tres cuartos, R para volver; barra de cámara. QA `camera` |

## F4 — Audio

| ID | Estado | Depende | Archivos | Aceptación |
|---|---|---|---|---|
| CC-080 | Hecho | 041 | `src/audio/*` | WebAudio desbloqueado al primer gesto; 39 SFX sintetizados por cue, espacializados por la cámara; volumen y mute persistentes (panel, barra y tecla M). QA `sounds` (offline) y `audio` (partida real, golpe a < 1 ms del cue) |

## F5 — Producto

| ID | Estado | Depende | Archivos | Aceptación |
|---|---|---|---|---|
| CC-020 | Hecho | — | `src/ui/*` | menú de inicio (continuar, 2 jugadores, contra la máquina con facción y nivel, «En línea» próximamente); ajustes (batallas completas, rápidas o sin duelo; calidad; sonido); historial SAN; capturadas con ventaja de material; modal final por modo; promoción con teclado (Q/R/B/N o D/T/A/C, Esc); zonas seguras en móvil. QA `cpu` y `modes` |
| CC-021 | Hecho | 020 | `src/chess/persist.ts`, `src/settings.ts` | partida (historial y modo) y ajustes guardados en el navegador; al cargar se conserva solo el prefijo legal; «Continuar partida» en el menú. Tests y QA `modes` (recarga y continúa) |
| CC-024 | Hecho | — | `src/chess/outcome.ts`, UI | tablas automáticas con su motivo: ahogado, triple repetición, material insuficiente y 50 movimientos (F3) |
| CC-025 | Hecho | 020 | `src/combat/BattleDirector.tsx` | rápidas: el mismo duelo a 1,7× (timeline, cámara, clips y sonido); sin duelo: la captura ocurre en el tablero en ~0,9 s sin mover la cámara |

## F6 — IA (ADR-0006)

| ID | Estado | Depende | Archivos | Aceptación |
|---|---|---|---|---|
| CC-060 | Hecho | — | `src/ai/*` | motor propio: generador 0x88 (perft exacto en 5 posiciones de referencia), alfa-beta con profundidad iterativa, quiescencia, killers y null move; 5 niveles; Web Worker con interfaz `ChessAIEngine` |
| CC-061 | Hecho | 060, 020 | `src/ai/controller.ts`, store | la CPU juega por el store (`cpuPlay`); levanta la pieza antes de moverla; sus capturas disparan duelo; deshacer devuelve dos jugadas; nivel ajustable en partida; cámara y coordenadas desde tu lado |

## F8 — En línea (propuesta, pendiente de decisión)

| ID | Estado | Depende | Archivos | Aceptación |
|---|---|---|---|---|
| CC-100 | Propuesta | 061 | `docs/ONLINE_PLAN.md`, ADR-0008 | partida por enlace con apodo y después perfil con login; servidor que manda (Supabase local primero); publicar solo con autorización |

## F9 — Duelos vivos

| ID | Estado | Depende | Archivos | Aceptación |
|---|---|---|---|---|
| CC-110 | Hecho | 041 | `src/combat/variants.ts` | selector determinista, sin repetición, reglas de contexto; tests |
| CC-111 | Hecho | 110 | `BattleDirector.tsx`, `vfx/BattleFx.tsx` | alfil: rayo, haz de levitación, círculo rúnico con pilar |
| CC-112 | Hecho | 110 | idem | gólem: martillazo, terremoto y roca (CC-116) |
| CC-113 | Hecho | 110 | idem | caballo: pasada; reina: danza de acero; peón y rey: salto |
| CC-114 | Hecho | 110 | idem | derrotas: caer, despedido, desintegrado |
| CC-115 | Hecho | 110 | `CastleDirector.tsx`, `Actors.tsx` | al paso (emboscada), enroque, promoción, cámara lenta en capturas con jaque |
| CC-116 | Hecho | 110 | `tools/blender/pieces/*_anim.py`, `BattleDirector.tsx`, `vfx/BattleFx.tsx` | clips nuevos: `Bash` (peón, «Embestida»), `Cleave` (rey, «Tajo real»), `Throw` (gólem, «Roca»: la roca la pone el runtime en la mano y vuela al rival), `Cast` (alfil, ahora en «Círculo rúnico»). Descartados: encabritado (el ataque del caballo ya se encabrita) y una segunda derrota (cubierta por «despedido» y «desintegrado») |

## F10 — Pantallas de producción

| ID | Estado | Depende | Archivos | Aceptación |
|---|---|---|---|---|
| CC-120 | Hecho | — | `src/ui/LoadingScreen.tsx` | pantalla de carga con el progreso real de los 6 modelos (se rinde a los 20 s: las figuras procedurales sustituyen); aviso sin WebGL y si la escena falla |
| CC-121 | Hecho | — | `GameUI.tsx`, `StartMenu.tsx`, `index.html` | interfaz en español («Sala de guerra», «El campo de batalla real», nombre de la variante en el duelo); título y descripción |
| CC-122 | Hecho | — | `settings.ts`, `haptics.ts`, `Board.tsx`, `ChessScene.tsx` | jugadas posibles, coordenadas, girar el tablero en dos jugadores, vibración (Android; iOS no tiene la API) |
| CC-123 | Hecho | — | store, `ConfirmDialog.tsx`, `ai/drawOffer.ts`, `GameOverDirector.tsx` | rendirse (con ceremonia), tablas: en local las acepta el otro jugador, la máquina solo si no va mejor; confirmar reiniciar y abandonar; «retomar» deshace la rendición |
| CC-124 | Hecho | — | `src/ui/MenuPages.tsx` | «Cómo se juega» (piezas, especiales, controles) y créditos con licencias y privacidad |
| CC-125 | Hecho | — | `public/manifest.webmanifest`, `public/icons/` | instalable en el móvil a pantalla completa; iconos dibujados por script. Sin modo sin conexión (fuera del alcance) |

## F11 — Perfiles

| ID | Estado | Depende | Archivos | Aceptación |
|---|---|---|---|---|
| CC-130 | Hecho | 021 | `src/profiles.ts`, `settings.ts`, `chess/persist.ts`, store (`gameId`) | perfiles locales (máx. 8) con ajustes, partida y récord por nivel; el invitado usa las claves de siempre; el resultado se cuenta una vez por partida; borrar un perfil borra todo lo suyo |
| CC-131 | Hecho | 130 | `src/ui/router.ts`, `ProfileScreen.tsx`, `StartMenu.tsx`, `vercel.json` | `/login` y `/logout` con la API de historial; al abrir el juego con perfiles y sin sesión pregunta quién juega |

## F12 — Piezas clásicas

| ID | Estado | Depende | Archivos | Aceptación |
|---|---|---|---|---|
| CC-140 | Hecho | 020 | `src/scene/ClassicPiece.tsx`, `Actors.tsx`, `settings.ts`, `LoadingScreen.tsx` | juego Staunton sin personajes; sin duelos (`battleModeOf`); sin descargas de GLB |
| CC-141 | Hecho | 140 | `motion.ts` (`classicTravel`, `topple`), `BattleDirector.tsx`, `GameOverDirector.tsx`, `sfx.ts` | levantar, deslizar y apoyar; captura derribada; rey tumbado en el mate; deshacer a mitad lo deja todo en su sitio |

## F13 — Escenarios

| ID | Estado | Depende | Archivos | Aceptación |
|---|---|---|---|---|
| CC-150 | Hecho | — | `src/scene/themes.ts`, `useTheme.ts`, `Board.tsx`, `ChessScene.tsx` | el escenario decide luz, tablero, marco, marcas, piezas clásicas y sonidos; Reino idéntico a antes |
| CC-151 | Hecho | 150 | `Decor.tsx`, `textures.ts` | Estación orbital: cubierta, estrellas, planeta, anillos, rejilla, onda de luz, acoplar y teletransportar; +17 llamadas de dibujo |
| CC-152 | Propuesta | 151 | `tools/blender/pieces/` | ejército de ciencia ficción con los clips del contrato |

## F7 — Rendimiento y entrega

| ID | Estado | Depende | Archivos | Aceptación |
|---|---|---|---|---|
| CC-071 | Hecho | 020 | `GameUI.tsx`, `style.css`, `CameraRig.tsx`, `BattleDirector.tsx` | móvil sin scroll al mover, tablero a pantalla completa, hoja inferior, encuadre por proyección, duelos en vertical |
| CC-070 | En curso | 050 | `src/config/quality.ts` | perfiles Low/Balanced/High, DPR adaptativo, code-split; FPS medidos en dispositivos reales. **Hecho:** medición en GPU real de escritorio (QA `perf --gpu`, build `build:qa`) y precompilación de los shaders de VFX. **Falta:** Android e iOS reales y el fotograma de commit (~37 ms sin vsync) |
| CC-090 | Pendiente | todo | CI / docs | build reproducible; despliegue privado solo con autorización |

## Protocolo

Elige una tarea, declara los archivos que vas a tocar y verifica con `npm run typecheck && npm test && npm run build`. Para cambios visuales, ejecuta además `npm run qa -- <escenario>` con el servidor de desarrollo levantado. Registra el resultado en `docs/STATE.md`.
