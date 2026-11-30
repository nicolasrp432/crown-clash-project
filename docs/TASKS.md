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
| CC-020 | Pendiente | — | `src/ui/*` | menú (2P / vs CPU), ajustes (batallas completas, rápidas u off; sonido; calidad), historial SAN, capturadas, modal final, foco y teclado |
| CC-021 | Pendiente | 020 | `src/chess/persist.ts` | guardar y restaurar partida y ajustes validando con chess.js |
| CC-024 | Pendiente | — | `src/chess`, UI | tablas automáticas con mensaje específico (ADR) |
| CC-025 | Pendiente | 020 | `src/combat` | modo de batalla rápido (timeScale) y desactivado |

## F6 — IA (ADR-0006)

| ID | Estado | Depende | Archivos | Aceptación |
|---|---|---|---|---|
| CC-060 | Pendiente | — | `src/ai/ChessAIEngine.ts` | interfaz + motor propio alfa-beta en Worker; devuelve jugada legal; tests |
| CC-061 | Pendiente | 060, 020 | `src/chess/controller.ts` | la CPU juega por el mismo controlador; sus capturas disparan duelo; 3–4 niveles |

## F7 — Rendimiento y entrega

| ID | Estado | Depende | Archivos | Aceptación |
|---|---|---|---|---|
| CC-070 | En curso | 050 | `src/config/quality.ts` | perfiles Low/Balanced/High, DPR adaptativo, code-split; FPS medidos en dispositivos reales. **Hecho:** medición en GPU real de escritorio (QA `perf --gpu`, build `build:qa`) y precompilación de los shaders de VFX. **Falta:** Android e iOS reales y el fotograma de commit (~37 ms sin vsync) |
| CC-090 | Pendiente | todo | CI / docs | build reproducible; despliegue privado solo con autorización |

## Protocolo

Elige una tarea, declara los archivos que vas a tocar y verifica con `npm run typecheck && npm test && npm run build`. Para cambios visuales, ejecuta además `npm run qa -- <escenario>` con el servidor de desarrollo levantado. Registra el resultado en `docs/STATE.md`.
