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
| CC-152 | Hecho | 151 | `tools/blender/packs/orbital/*.py`, `public/models/orbital/*.glb` | ejército Sci-Fi completo (Mechas Orbitales) implementado bajo el contrato `ArmyPack` (`CC-202`), validado con `assets:validate` y QA `phaseE` |

## F7 — Rendimiento y entrega

| ID | Estado | Depende | Archivos | Aceptación |
|---|---|---|---|---|
| CC-071 | Hecho | 020 | `GameUI.tsx`, `style.css`, `CameraRig.tsx`, `BattleDirector.tsx` | móvil sin scroll al mover, tablero a pantalla completa, hoja inferior, encuadre por proyección, duelos en vertical |
| CC-160 | Hecho | 071 | `src/settings.ts`, `src/scene/CameraRig.tsx`, `tests/f5.test.ts` | `cameraLock` por defecto en táctil: 1 dedo nunca rota el tablero; cada duelo vuelve al encuadre centrado exacto (`cam drift = 0.000` en QA `phone --mobile`) |
| CC-161 | Hecho | 160 | `src/ui/GameUI.tsx`, `src/style.css`, `tools/qa/capture.mjs` | viewport bloqueado `fixed/100dvh` hasta `900px`/táctil, controles flotantes sin tapar casillas, dock inferior ergonómico (`1×/2×/OFF`, undo, sheet) y acentos `data-theme="orbital"` |
| CC-162 | Parcial | 070 | `src/scene/Actors.tsx`, `src/scene/ChessScene.tsx`, `src/scene/characters/CharacterModel.tsx`, `vite.config.ts` | `ActorView` y `CharacterModel` memoizados + code-splitting en chunks (`index` 189 kB). Pendiente: compresión Meshopt/Draco de GLB y medición real en móvil (`CC-163`) |
| CC-170 | Hecho | 050 | `tools/blender/pieces/*_anim.py`, `assets/blender/*.blend`, `public/models/*.glb`, `CharacterAnimator.ts` | clips `Block` (0,833 s, `impactTime` 0,292 s) en las 6 piezas, validados con `clearance` y `assets:validate` OK |
| CC-171 | Hecho | 170 | `BattleDirector.tsx`, `BattleFx.tsx`, `src/audio/sfx.ts`, `src/audio/cues.ts` | duelo en 2 tiempos (Tiempo 1 `Block`/parry/ward/beam-lock con `clashBurst`, cúpula `ward` y SFX `parry`/`ward` + Tiempo 2 remate con Hit-Stop de 52 ms); QA `audio` y `variants --undo` OK |
| CC-172 | Hecho | 171 | `src/combat/variants.ts`, `tests/variants.test.ts` | 20 variantes con emparejamientos atacante vs defensor (`spell-clash`, `joust`, `giant-slayer`, `duel-riposte`, `arcane-sunder`) y `clashStyleFor()` adaptativo |
| CC-173 | Hecho | 171 | `src/combat/BattleDirector.tsx` | piezas adyacentes giran sutilmente hacia el duelo, reaccionan al impacto y se restauran limpiamente (`misplaced: —` incluso al deshacer) |
| CC-181 | Hecho | 150 | `src/scene/Decor.tsx`, `src/scene/ChessScene.tsx` | Reino con 4 braseros animados, 4 pilares en niebla y `EmberField` (1 draw call); foco dinámico de duelo sobre la casilla de captura; QA `overview` y `scenes` OK (347 draw calls) |
| CC-182 | Parcial | 181 | `src/scene/ChessScene.tsx`, `src/scene/characters/CharacterModel.tsx` | `ACESFilmicToneMapping` + `envMapIntensity` 1,38 en armaduras/metales. Pendiente: bloom selectivo opcional en calidad Alta |
| CC-183 | Hecho | 150 | `src/ui/BrandLogo.tsx`, `src/ui/StartMenu.tsx`, `src/style.css`, `public/favicon.svg` | nuevo logo oficial SVG temático (oro en Reino, cian en Orbital), selector visual de Escenario/Piezas en el menú de inicio y tokens CSS completos para `data-theme="orbital"` |
| CC-190 | Hecho | 020 | `src/chess/clock.ts`, `src/chess/outcome.ts`, `src/chess/store.ts`, `src/main.tsx`, `GameUI.tsx`, `StartMenu.tsx`, `tests/clock.test.ts` | relojes de ajedrez (`Sin reloj`, `1+0`, `2+1`, `3+2`, `5+0`, `10+0`, `15+10`) con incremento, pausa automática durante duelos/promociones/menús, final `timeout` con ceremonia y pills en escritorio y móvil (QA `phaseD --mobile`) |
| CC-191 | Hecho | 010, 061 | `src/chess/portals.ts`, `src/chess/actors.ts`, `src/scene/Board.tsx`, `src/scene/Actors.tsx`, `src/scene/ChessScene.tsx`, `src/ai/controller.ts`, `tests/portals.test.ts`, `tests/phaseD.store.test.ts` | Ajedrez de Portales (2 portales 3D rotativos en filas 3–6, salto a cualquier casilla vacía segura validada por `chess.js`, pistas instanciadas, teletransporte animado con VFX, undo/persistencia e IA); QA `phaseD` (`Qb3+@b1`, `misplaced []`) |
| CC-192 | Hecho | 020 | `src/modes/puzzles.ts`, `src/ui/ReplayBar.tsx`, `StartMenu.tsx`, `GameUI.tsx`, `src/profiles.ts`, `tests/puzzles.test.ts` | 20 desafíos tácticos verificados (8 Mate en 1, 7 Mate en 2, 5 Táctica) con pistas, respuesta automática del rival y progreso por perfil + barra de repetición 3D (`⏮ ◀ ▶ ⏭ ✕`); QA `phaseD` OK |
| CC-195 | Hecho | 160, 171, 192 | `src/scene/motion.ts`, `Actors.tsx`, `Board.tsx`, `CameraRig.tsx`, `sceneBus.ts`, `BattleDirector.tsx`, `variants.ts`, `choreography.ts`, `families.ts`, `GameUI.tsx`, `style.css` | auditoría de jugabilidad y movimiento: viajes ~25–30 % más ágiles con desbloqueo en `arriveAt`, cámara lenta en mate/jaque/captura de Reina, Hit-Stop en 2 tiempos + FOV punch, cámara 3D interrumpible + píldora móvil `Vista 3D libre` y curvas UI táctiles; QA `phone`, `camera`, `audio`, `variants --undo` OK |
| CC-200 | Hecho | 050 | `docs/adr/0009-modular-army-packs.md`, `src/packs/types.ts`, `src/packs/registry.ts`, `src/scene/characters/registry.ts` | contrato `ArmyPack` con carga bajo demanda, `shaderProfile`, paletas/luces/estelas por facción y retrocompatibilidad total del pack medieval |
| CC-201 | Hecho | 200 | `src/ui/ArmoryModal.tsx`, `src/settings.ts`, `CharacterModel.tsx`, `Actors.tsx`, `BattleDirector.tsx`, `StartMenu.tsx`, `GameUI.tsx`, `MoveHistory.tsx` | Mix & Match independiente (`whiteArmy` / `blackArmy`), Armería 3D giratoria con vista previa de las 6 piezas y nombres/colores de facción dinámicos |
| CC-202 | Hecho | 200 | `tools/blender/build.py`, `tools/blender/packs/orbital/*.py`, `assets/blender/orbital/*.blend`, `public/models/orbital/*.glb`, `src/scene/characters/orbital/*.manifest.json` | 6 Mechas Orbitales originales (3.324–4.770 tris, 7 materiales, `Block` + variantes, `CC_CLEARANCE` y `assets:validate` OK); 247 draw calls en Estación Orbital y duelo Mix & Match verificado en QA `phaseE` |
| CC-203 | Hecho | 200 | `docs/PACK_AUTHORING.md`, `tests/packs.test.ts` | guía de autoría para añadir futuros packs (Esqueletos en Llamas, Piedra Monumental, Anime, Héroes Cómic, Zombis) sin tocar `src/chess/` ni `src/combat/` |
| CC-210 | Hecho | 171, 195 | `src/combat/variants.ts`, `src/combat/BattleDirector.tsx`, `src/audio/cues.ts`, `tests/variants.test.ts` | lucha real en 3 tiempos (`counter`, `flank`, `vault`) y 28 variantes con variedad en Peón (7), Dama (6), Rey (6) y Caballo (5); QA `audio` (`0,2–0,5 ms`) y `variants --undo` OK |
| CC-211 | Hecho | 150 | `src/scene/textures.ts`, `src/scene/themes.ts`, `src/scene/Board.tsx`, `src/scene/Decor.tsx`, `src/style.css` | 2 escenarios nuevos: Cripta Volcánica (`cripta`, lava emisiva y braseros) y Santuario de Mármol (`santuario`, mármol Carrara/esmeralda, columnas y 16 velas flotantes); QA `phaseF` OK |
| CC-212 | Hecho | 200 | `tools/blender/packs/{infernal,monumental}/*.py`, `public/models/{infernal,monumental}/*.glb`, `src/packs/*`, `CharacterModel.tsx` | 2 ejércitos 3D completos (12 piezas Blender, `assets:validate` 12/12 OK): Legión Infernal (`246` calls, parpadeo `emissive-fire`) y Piedra Monumental (`226` calls, `monumental-stone`); 4 ejércitos jugables en Mix & Match |
| CC-213 | Hecho | 183, 201 | `src/ui/Icons.tsx`, `uiStore.ts`, `StartMenu.tsx`, `ArmoryModal.tsx`, `GameUI.tsx`, `ReplayBar.tsx`, `style.css` | rediseño icon-first con SVGs 24×24 (sin emojis), hub de 3 pestañas (`Jugar` · `Armería` · `Retos`), acceso de 1 toque a Armería desde topbar y temas CSS para los 4 escenarios; QA `phaseF` + `phone --mobile` OK |
| CC-220 | Hecho | 213 | `src/style.css`, `src/ui/StartMenu.tsx`, `src/ui/GameUI.tsx`, `src/ui/uiStore.ts` | cero scroll horizontal (`390/390px`) ni recorte superior en iPhone 14 en las 4 pestañas (`Jugar`, `Armería`, `Retos`, `Perfil`), reloj 4+3 y escenarios 2×2 en móvil; QA `phaseG --mobile` OK |
| CC-221 | Hecho | 220 | `src/profiles.ts`, `src/chess/persist.ts`, `src/ui/ProfileHub.tsx`, `src/ui/MenuPages.tsx`, `tests/profiles.test.ts` | perfil completo con rango/XP, KPIs, 8 medallas, historial de 12 partidas con repetición 3D de 1 toque, editor/cambio de cuenta inline y páginas de ayuda/créditos actualizadas |
| CC-222 | Hecho | 212 | `src/scene/characters/surfaceMaps.ts`, `CharacterModel.tsx`, `ChessScene.tsx`, `ArmoryModal.tsx` | mapas PBR procedurales (`metal`, `stone`, `bone`, `cloth`, `tech`) con UVs triplanares automáticos + iluminación de estudio 3 puntos y rim lighting (0 draw calls extra) |
| CC-223 | Hecho | 210 | `src/combat/vfx/BattleFx.tsx`, `src/combat/BattleDirector.tsx` | arcos de corte 3D (`slashArc`), ondas expansivas (`shockwave`), fragmentación por ejército (`shatter`) y giro orbital dinámico de cámara en contraataques/flanqueos/saltos |
| CC-224 | Hecho | 222 | `src/scene/characters/CharacterModel.tsx`, `src/scene/characters/surfaceMaps.ts` | migración global a `MeshPhysicalMaterial` (`clearcoat` + `sheen`) y perfil `vinyl-toy` estilo *Designer Toy / Monopoly GO!* sin draw calls extra |
| CC-225 | Hecho | 200, 224 | `src/packs/*`, `src/scene/characters/registry.ts`, `Actors.tsx`, `ArmoryModal.tsx`, `tools/blender/packs/doomsday_{heroes,legion}/*.py`, `public/models/doomsday-{heroes,legion}/*.glb` | pack asimétrico de 12 modelos 3D *Multiverso: Destino* (6 *Vanguardia Heroica* vs 6 *Corte del Destino*, 12/12 `assets:validate` OK, 255 draw calls en QA `phaseH`) |
| CC-226 | Hecho | 211 | `src/scene/textures.ts`, `themes.ts`, `Decor.tsx`, `src/ui/*`, `src/style.css` | 5.º escenario *Nexo del Destino* (`nexo`: tablero con circuitos esmeralda emisivos, grieta giratoria del multiverso, cubos monolíticos flotantes y tema CSS `[data-theme="nexo"]`) |
| CC-230 | Hecho | — | `docs/adr/0010-chunky-toy-3d-art-direction.md`, `docs/ART_DIRECTION.md` | ADR-0010 documentando el rediseño global `chunky_toy_3d_game_art` v1.0 |
| CC-231 | Hecho | 230 | `src/scene/themes.ts`, `src/scene/ChessScene.tsx` | Iluminación suave de estudio 3 puntos sobre fondo navy `#0B1230` y 5 temas de bioma caramelo |
| CC-232 | Hecho | 231 | `src/scene/Board.tsx`, `src/scene/Decor.tsx`, `src/scene/textures.ts` | Tableros diorama flotantes de 64 bloques 3D biselados (`InstancedMesh`) con capas de terreno, sombra flotante y 4–6 props chunky por bioma |
| CC-233 | Hecho | 230 | `src/scene/characters/surfaceMaps.ts`, `CharacterModel.tsx`, `src/packs/types.ts`, `src/packs/registry.ts` | Shaders PBR `chunky-toy`: piel clay mate + mejillas (`CC_Blush`), tela `knit` tejida, barba `woodgrain`, oro glossy biselado y plástico caramelo |
| CC-234 | Hecho | 233 | `tools/blender/chunky_toy.py`, `tools/blender/pieces/*.py`, `assets/blender/*.blend`, `public/models/*.glb`, `src/viewer/CharacterViewer.tsx` | Remodelado completo de las 6 piezas del Reino en proporciones chunky toy (`4.824–7.912` tris, `CC_CLEARANCE` y `assets:validate` 6/6 OK, todos los clips verificados en `viewer`) |
| CC-235 | Hecho | 231 | `src/style.css`, `src/ui/BrandLogo.tsx`, `StartMenu.tsx`, `GameUI.tsx`, `ArmoryModal.tsx`, `index.html` | Rediseño completo de UI a juego móvil premium (navy `#0B1230`, botones 3D glossy en azul/oro y tarjetas chunky) + QA visual escritorio y móvil (`phone --mobile`, `overview`, `scenes`, `phaseF`) |
| CC-236 | Hecho | 232 | `src/scene/themes.ts`, `src/ui/BrandLogo.tsx`, `src/style.css` | Contraste reforzado en los 5 tableros diorama (cuadros claros/oscuros nítidos) y restauración del logo heráldico clásico metálico |
| CC-237 | Hecho | 234 | `tools/blender/chunky_packs.py`, `tools/blender/packs/chunky_{kingdom,orbital,infernal,monumental}/*.py`, `public/models/chunky-*/*.glb` | 4 ejércitos Chunky Toy 3D completos (`24/24` GLB validados con `CC_CLEARANCE` y `assets:validate` OK) + restauración intacta de los 4 ejércitos originales |
| CC-238 | Hecho | 237 | `src/packs/types.ts`, `src/packs/registry.ts`, `src/settings.ts`, `src/ui/ArmoryModal.tsx`, `StartMenu.tsx`, `GameUI.tsx`, `tests/packs.test.ts`, `tools/qa/capture.mjs` | Registro de 9 ejércitos jugables (`60` modelos 3D) con selector 1-toque `Nuevas Toy 3D` / `Piezas Anteriores` y filtros en Armería; `121/121` tests y QA `phaseK` OK |
| CC-070 | En curso | 050 | `src/config/quality.ts` | perfiles Low/Balanced/High, DPR adaptativo, code-split; FPS medidos en dispositivos reales. **Hecho:** medición en GPU real de escritorio (QA `perf --gpu`, build `build:qa`) y precompilación de los shaders de VFX. **Falta:** Android e iOS reales y el fotograma de commit (~37 ms sin vsync) |
| CC-090 | Pendiente | todo | CI / docs | build reproducible; despliegue privado solo con autorización |

## Protocolo

Elige una tarea, declara los archivos que vas a tocar y verifica con `npm run typecheck && npm test && npm run build`. Para cambios visuales, ejecuta además `npm run qa -- <escenario>` con el servidor de desarrollo levantado. Registra el resultado en `docs/STATE.md`.

## Estudio de personajes

| ID | Estado | Depende | Archivos | Aceptación |
|---|---|---|---|---|
| CC-239 | Hecho | 225, 238 | `docs/review/cc-239.md`, ADR-0010, `docs/STATE.md`, carpeta local de revisión CC-239 | Plan por personaje, estudio de casco en Blender y revisión en Three.js fuera del juego. Separar lo demostrado de las decisiones pendientes sin sustituir ejércitos. |
| CC-240 | Hecho | 239 | `tools/blender/packs/captain_study/`, `assets/blender/review/`, documentación y visor local | Modelar el Capitán completo desde la referencia, rig, clips y GLB de estudio. Comparar en Three.js y revisar las animaciones sin registrar ni distribuir el personaje en el tablero. |
| CC-241 | Hecho | 240 | `tools/blender/packs/captain_study/`, `assets/blender/review/`, documentación y visor local | Refinar rostro, manos y acabados del Capitán. Revisar la transición del escudo a la espalda y conservar la primera versión fuera del juego. |
| CC-242 | Hecho | 239 | `tools/blender/packs/captain_study/king.py`, fuente del rey y revisión local | Extender el casco a una figura de Iron Man de cuerpo entero y revisar sus proporciones sin integración. |
| CC-243 | Hecho | 242 | `tools/blender/packs/doom_study/`, `assets/blender/review/doom-v1.blend`, documentación y visor local | Modelar a Doctor Doom como rey contrario desde la referencia. Revisar máscara, armadura, capa y animaciones en Blender y Three.js, sin integrarlo. |
| CC-244 | Hecho | 243 | `tools/blender/packs/hero_study/`, `assets/blender/review/wolverine-v1.blend`, visor local y documentación | Modelar a Wolverine como caballo. Revisar rostro, postura, salto y animaciones en Blender y Three.js sin registro en el tablero. |
| CC-245 | Hecho | 244 | `tools/blender/packs/hero_study/rook.py`, `assets/blender/review/thor-v1.blend`, visor local y documentación | Modelar a Thor como torre en paralelo al render del caballo. Comprobar casco, malla metálica, capa, efectos y clips fuera del tablero. |
| CC-246 | Hecho | 244 | `tools/blender/packs/hero_study/`, `assets/blender/review/wolverine-v2.blend`, visor local y documentación | Ajustar la figura de Wolverine a los rasgos y a la postura de la referencia. Conservar v1 y comparar con v2 fuera del tablero. |
| CC-247 | Hecho | 242, 246 | `tools/blender/packs/captain_study/`, `assets/blender/review/iron-v2.blend`, visor local | Reducir la cabeza del rey con el pivote del cuello fijo y verificar la comparación, la animación y el GLB. |
| CC-248 | Hecho | 247 | Generador Blender, modelos de juego y manifiestos, registro de Leyendas, pruebas y documentación | Iniciar la integración de las cinco figuras en el pack asimétrico, respetando el presupuesto y conservando los otros siete roles. |
| CC-249 | Hecho | 248 | `tools/blender/packs/hero_study/bishop.py`, revisión, `assets/blender/review/strange-v1.blend`, visor local y documentación | Modelar a Doctor Strange como alfil según la referencia. Revisar rostro, capa, hechizos y animación en Blender y Three.js sin incorporarlo al tablero. |
| CC-250 | Hecho | 249 | `tools/blender/packs/legends/`, alfil de Leyendas, registro, coreografía, QA y documentación | Optimizar a Doctor Strange a menos de 8.000 triángulos. Comprobar clips, poderes, capturas y vídeo real de partida en el bando blanco. |
| CC-251 | Hecho | 250 | `tools/blender/packs/hero_study/prisma*`, `assets/blender/review/`, visor y documentación | Previsualizar invisibilidad y campos de fuerza en una reina original de prueba. Verificar los clips y el visor fuera del tablero. |
| CC-252 | Hecho | 251 | `tools/blender/packs/hero_study/sue.py`, visor y efectos de revisión, `assets/blender/review/sue-v1.blend`, documentación | Modelar a Sue Storm para las blancas a partir de la referencia aportada, probar los campos de fuerza y la invisibilidad y entregar un visor independiente. |
| CC-253 | Hecho | 252 | `tools/blender/packs/legends/`, reina de Leyendas, efectos, duelos, pruebas y documentación | Optimizar a Sue Storm para el tablero, integrar sus poderes, verificar una partida y revisar la preparación para publicar. |
| CC-254 | Hecho | 253 | `tools/blender/packs/hero_study/scarlet*`, visor local `prisma-*`, `assets/blender/review/scarlet-v1.blend`, revisión y documentación | Modelar y animar a la Bruja Escarlata según la referencia aportada. Entregar visor 3D local, efectos, poses y vídeo antes de integrar la reina negra. |
| CC-255 | Hecho | 254 | `tools/blender/packs/legends/`, modelo scarlet, registro, escena, coreografía, QA, pruebas y documentación | Optimizar la Bruja Escarlata, conservar sus nueve clips y poderes, equipar solo la reina negra de Leyendas y verificar en partida. |
| CC-256 | Hecho | 255 | `tools/blender/packs/doom_study/bot*`, visor de revisión, `assets/blender/review/doombot-v1.blend`, documentación | Adaptar la máscara de Doom a un peón mecánico, verificar propulsión y fuego verde en Blender y Three.js. Sin equipar. |
| CC-257 | Hecho | 256 | `tools/blender/packs/legends/`, doombot, registro, escena, coreografía, pruebas y documentación | Equipar los ocho peones negros de Leyendas con el Doombot aprobado. Verificar los nueve clips, los cuatro propulsores y los disparos en partida. |
| CC-258 | Hecho | 257 | Blender, modelos de revisión, manifiestos, visor | Crear y validar caballo, alfil y torre de la Guardia de Doom. Mostrar vista previa de los tres antes de equipar. |
| CC-259 | Hecho | 257 | Referencias, src/ui, src/style.css | Renovar la portada, navegación, pantallas y controles de partida en móvil y escritorio. |
| CC-260 | Hecho | 257 | Referencia de escenario, escena y tema Nexo | Dar profundidad al escenario y preservar legibilidad y selección. |
| CC-261 | Hecho | 258–260 | Registro, combate, QA, pruebas y documentación | Completar Leyendas tras la vista previa, verificar la partida y entregar los cambios mediante push. |
| CC-262 | Hecho | 261 | src/scene, main, UI, tools/qa y tests | Medir el rendimiento móvil, eliminar trabajo oculto y ajustar el renderizado conservando mallas y animaciones. |
| CC-263 | Hecho | 261 | src/ui, src/style.css y tools/qa | Verificar y corregir pantallas táctiles estrechas, apaisadas y tabletas. |
| CC-264 | Hecho | 261 | src/packs, src/scene/themes, ajustes, tests y docs | Facilitar variantes de colección y escenarios con registros consistentes, ejemplos y pruebas. |
