# Roadmap — plan para terminar el MVP

Actualizado: 2026-11-28. Sustituye a los hitos 0–6 anteriores, que se reorganizaron por dependencias reales del código.

## Definición de "MVP listo en el navegador"

Una persona abre la URL y puede:

1. Elegir **2 jugadores local** o **vs CPU** (3–4 niveles) desde un menú de inicio.
2. Jugar una partida completa con reglas FIDE (enroque, al paso, promoción Q/R/B/N, jaque, mate, ahogado, tablas).
3. Ver **seis personajes originales de Blender** por bando (12 variantes vía material), con `Idle` vivo en el tablero.
4. Ver cada movimiento animado según la pieza (paso, salto del caballo, flotación del alfil, pisada pesada de la torre).
5. Ver cada captura como un duelo corto (1,1–1,7 s) de una de las 5 familias, con cámara, VFX y sonido sincronizados al `impact`, siempre saltable.
6. Ver el mate como rendición del rey + `Victory` del ganador, y un modal de resultado.
7. Ajustar batallas (completas / rápidas / desactivadas), sonido y calidad; recargar la página sin perder la partida.
8. Jugarlo en escritorio y móvil reales a un framerate medido y documentado.

Todo lo que no empuje uno de esos 8 puntos queda fuera (ver final).

## Diagnóstico del código actual (base del plan)

- Reglas, promoción, guarda de `duel.id` y tests: **correctos y verificados** (typecheck, 8 tests, build).
- Las piezas se renderizan con `key={square}`: no tienen identidad. Al mover, React desmonta y monta otra pieza → teletransporte. **Bloquea** animaciones de movimiento, clips por personaje y duelos creíbles.
- `BattleStage` coloca al atacante en un offset fijo (`x: -1.45`), no viene desde su casilla real; la cámara hace `lookAt` solo durante el tween.
- No hay rig: el script del peón anima solo transformaciones del objeto raíz.
- (Superado: el audio llegó en F4; menú, persistencia y CPU en F5 y F6.)

## Fases

Cada fase termina con algo jugable y verificado en navegador. Orden pensado para no rehacer trabajo: identidad de piezas → pipeline de personajes → combate → resto.

### F1 — Tablero vivo (identidad, movimiento, feedback, cámara) — ✅ HECHO 2026-11-28

| ID | Entrega |
|---|---|
| CC-010 | `src/chess/actors.ts`: identidad estable por pieza derivada del historial (función pura). Cubre enroque (mueve torre), al paso, promoción (el actor cambia de tipo) y undo. Tests. |
| CC-011 | Animación de movimiento por tipo de pieza. La lógica ya confirmó la jugada; la escena interpola el actor de origen a destino. Entrada bloqueada durante el tween corto. |
| CC-012 | Feedback de tablero: aro de selección animado, destinos (punto) vs capturas (anillo), último movimiento, rey en jaque resaltado, hover en escritorio. |
| CC-013 | `CameraRig`: posición **y** objetivo tweenables, órbita limitada en escritorio, sacudida controlada, `prefers-reduced-motion`. |
| CC-014 | Captura real: el atacante avanza desde su casilla hasta la del defensor; el duelo se escenifica allí. Sustituye offsets fijos. |

**Aceptación:** una partida entera con piezas procedurales donde nada se teletransporta, incluido enroque, al paso, promoción y undo.

### F2 — Pipeline de personajes Blender — ✅ HECHA 2026-11-30 (peón y rey 11-28, reina 11-29, alfil, caballo y torre 11-30)

Decisión aprobada (ADR-0005): **rig compartido de huesos rígidos**. Cada pieza de malla va unida al 100 % a un hueso (sin pintar pesos). Encaja con la estética de miniatura, se genera por script de forma reproducible y da clips esqueléticos reales. Un GLB por tipo de pieza; la facción se aplica cambiando materiales en runtime (6 GLB en vez de 12).

| ID | Entrega |
|---|---|
| CC-030 | Blender: headless 5.2.2 verificado. MCP solo para revisión visual cuando Blender esté abierto con el addon. |
| CC-031 | `tools/blender/cc_rig.py`: esqueleto común (root, hips, spine, head, arm.L/R, hand.L/R, weapon, opcional cape/mount), helpers de clips, exportación y **informe de validación** (clips, triángulos, bytes, orientación). |
| CC-032 | Peón "estándar de calidad": modelo + `Idle/Move/Attack/Hit/Defeat/Victory`, renders de revisión, 16 instancias en tablero. |
| CC-033 | `CharacterActor` en runtime: `useGLTF` + `SkeletonUtils.clone` + materiales por facción + mixer + crossfade + fallback procedural si falta GLB o clip. Reemplaza `BlenderPawn`. |
| CC-050 | Caballo, alfil, torre, reina, rey con el mismo pipeline. Rey con `Check` y rendición en `Defeat`. |

**Aceptación:** 32 personajes con Idle en tablero, silueta reconocible en móvil sin depender del color, sin 404 ni warnings.

### F3 — Combate (BattleDirector) — ✅ HECHA 2026-11-30 (más la cámara libre del jugador, CC-045)

| ID | Entrega |
|---|---|
| CC-040 | `src/combat/`: registro de coreografías y planificador de cues puro (`windup/attack/impact/reaction/despawn/complete`), testeable sin WebGL. |
| CC-041 | Las 5 familias (`light-melee`, `heavy-smash`, `mounted-charge`, `arcane`, `queen-finisher`): desplazamientos GSAP + clips + plano de cámara propio. |
| CC-042 | VFX ligeros: chispas, polvo/onda, rayo arcano, estela de filo, disolución del derrotado. Sin destellos intensos. |
| CC-043 | Tests de skip, undo, reset y callbacks tardíos; `impact` una sola vez por `duel.id`. |
| CC-044 | Mate: rendición del rey + `Victory` del atacante + modal de resultado. |
| CC-045 | Cámara libre del jugador para disfrutar de los personajes: órbita completa, zoom hasta una miniatura, desplazamiento y primer plano con doble clic. |

**Aceptación:** cualquier captura de cualquier pieza termina el turno exactamente una vez, saltable, y se lee bien en móvil.

### F4 — Audio — ✅ HECHA 2026-11-30 (más la luz del orbe, el encuadre sin piezas que tapen y la medición en GPU real)

| ID | Entrega |
|---|---|
| CC-080 | Bus WebAudio desbloqueado al primer gesto. SFX **sintetizados por código** (originales, sin licencias): selección, paso, swing, metal, piedra, hechizo, caída. Disparo por cue. Volumen/mute persistentes. |

### F5 — Producto completo — ✅ HECHA 2026-11-30

| ID | Entrega |
|---|---|
| CC-020 | Menú de inicio (2P local / vs CPU), ajustes (batallas completas/rápidas/off, sonido, calidad), historial SAN, piezas capturadas, modal final, layout móvil con safe-area, foco y teclado en promoción. |
| CC-021 | Persistencia local de partida y ajustes; restaurar sin corrupción (se valida el historial con chess.js al cargar). |
| CC-024 | Política de tablas casual: automáticas según `chess.js` con mensaje específico (ADR). Sin botón de reclamación FIDE. |

### F6 — CPU — ✅ HECHA 2026-11-30 (5 niveles, de Escudero a Gran Maestre)

| ID | Entrega |
|---|---|
| CC-060/061 | Interfaz `ChessAIEngine` + motor propio minimax/alfa-beta en Web Worker (ADR-0006, **sin Stockfish**), 3–4 niveles, pausa natural; sus capturas disparan duelo. |

### F8 — En línea contra otra persona — 📝 PROPUESTA

Partida por enlace con apodo y, después, perfil con login, con un servidor que valida las jugadas. Plan, opciones y decisiones pendientes en [ONLINE_PLAN.md](ONLINE_PLAN.md) y ADR-0008. Requiere autorización para la nube y para publicar.

### F7 — Móvil, rendimiento y entrega

| ID | Entrega |
|---|---|
| CC-071 | ✅ 2026-12-01. Móvil: la página ya no se desplaza al mover; tablero a pantalla completa con hoja inferior y una franja por ejército; encuadre calculado proyectando el tablero; planos de duelo que se alejan en vertical y ocultan las figuras en primer plano. |
| CC-070 | Perfiles Low/Balanced/High, DPR adaptativo, sombras según perfil, code-split del bundle (hoy 1,2 MB), medición real en escritorio, Android y iOS. |
| CC-090 | Build reproducible y despliegue **privado** solo con autorización explícita. |

### F9 — Duelos vivos: variedad de animaciones — ✅ HECHA 2026-12-01

Objetivo: que dos capturas seguidas no se vean iguales y que las jugadas especiales tengan su propia escena. Tres capas, de más barata a más cara:

1. **Variantes de escenificación** (código, sin assets nuevos): cada familia tiene 2–3 variantes con otro plano, otro recorrido y otros VFX sobre los clips existentes. La variante se elige con una semilla de la jugada (la misma jugada siempre se ve igual al rehacerla) y nunca se repite dos veces seguidas en la misma familia.
2. **Escenas de jugadas especiales:** enroque (el gólem escolta al rey), captura al paso (emboscada por la espalda), promoción (transformación en columna de luz) y capturas con jaque o mate (cámara lenta en el impacto).
3. **Clips nuevos en Blender** (scripts, sin IA de pago): segundo ataque y segunda derrota por pieza donde la variante lo pida (embestida con escudo del peón, encabritado del caballo, lanzamiento de torreta del gólem, giro de la reina).

| ID | Entrega |
|---|---|
| CC-110 | Selector de variantes: puro, testeado (determinista, sin repetición, reglas de contexto). |
| CC-111 | Poderes del alfil: rayo (actual), haz continuo que eleva al rival y círculo rúnico con pilar de luz. VFX nuevos: haz, runas, pilar. |
| CC-112 | Gólem: martillazo (actual), terremoto (grieta que viaja por el suelo y lanza al rival) y carga con el hombro. |
| CC-113 | Caballo: carga (actual) y pasada (atraviesa, golpea al pasar y da la vuelta). Reina y peón/rey: una variante más cada uno. |
| CC-114 | Derrotas: caer (actual), salir despedido y desintegrarse en polvo arcano. |
| CC-115 | Enroque, al paso, promoción y jaque en el impacto. |
| CC-116 | Clips nuevos de Blender para las variantes que lo necesiten. |

**Aceptación:** QA graba cada variante y jugada especial en escritorio y móvil; ninguna variante deja piezas mal colocadas tras deshacer o saltar.

### F10 — Pantallas y ajustes de producción — ✅ HECHA 2026-12-01

| ID | Entrega |
|---|---|
| CC-120 | Pantalla de carga con progreso real de los modelos, y aviso claro si el navegador no tiene WebGL. |
| CC-121 | Textos de la interfaz en español (quedan restos en inglés: «War room», «Cinematic battle»…). |
| CC-122 | Ajustes ampliados: mostrar jugadas posibles, coordenadas, girar el tablero en 2 jugadores, vibración en móvil. |
| CC-123 | Rendirse y ofrecer tablas; confirmar antes de reiniciar o abandonar una partida en curso. |
| CC-124 | «Cómo se juega» (reglas y controles) y créditos. |
| CC-125 | Instalable en el móvil (manifiesto e iconos) para jugar a pantalla completa. |

### F11 — Perfiles en el dispositivo — ✅ HECHA 2026-12-02

| ID | Entrega |
|---|---|
| CC-130 | Varios jugadores en el mismo navegador: nombre, emblema y color; cada perfil con sus ajustes, su partida guardada y su historial contra cada nivel. El invitado conserva los datos de antes. |
| CC-131 | `/login` (elegir, crear o editar un perfil, o jugar como invitado) y `/logout` (cierra la sesión y vuelve a `/login`). Reescrituras en `vercel.json`. |

Sin contraseña y sin servidor: no es una cuenta. Las cuentas entre dispositivos son F8 y necesitan autorización para la nube.

### F12 — Piezas clásicas — ✅ HECHA 2026-12-02

| ID | Entrega |
|---|---|
| CC-140 | Ajustes › Piezas: «Personajes» o «Clásicas». Juego Staunton torneado (perfiles de torno, caballo recortado de una silueta), sin personajes ni duelos y sin descargar ningún modelo. |
| CC-141 | Movimiento «a mano»: se levanta, se desliza y se apoya con un golpe de madera; el caballo salta. La captura derriba la pieza en el tablero; en el mate, el rey se tumba. |

### F13 — Escenarios — ✅ HECHA 2026-12-02 (primer escenario nuevo)

| ID | Entrega |
|---|---|
| CC-150 | Sistema de escenarios (`src/scene/themes.ts`): luz, tablero, marco, colores de las marcas, acabado y sonidos de las piezas clásicas, y decorado. Ajustes › Escenario. |
| CC-151 | **Estación orbital:** cubierta de acero con juntas de luz, estrellas, un gigante gaseoso, anillos holográficos y una rejilla bajo la plataforma. Una onda de luz recorre la cubierta tras cada jugada; las piezas clásicas se acoplan con un chasquido magnético y las capturadas se teletransportan en una columna de luz. |

**Siguiente, si se quiere (propuesta):**
- **Ejército de ciencia ficción** (Blender por script, sin IA de pago): seis robots o mechas con los mismos clips que los personajes actuales (Idle, Move, Attack, Hit, Defeat, Victory), para que los duelos en la estación tengan sus propios protagonistas y armas (láser, escudos de energía). Es el trabajo más caro: unas dos sesiones por pieza, como en F2.
- **Más escenarios** con el mismo sistema: cada uno es una entrada en `themes.ts` más su decorado (por ejemplo, un bosque encantado o una fragua volcánica).
- **Duelos según el escenario:** que los VFX de los duelos (destello, chispas, rayo) tomen los colores del escenario.

## Fuera del MVP (no gastar recursos)

Rankings y emparejamiento con desconocidos (el juego en línea con amigos pasa a F8, propuesto), modo sin conexión (service worker), monetización, órbita libre de cámara, botón de reclamación FIDE, fallback 2D, 36 coreografías únicas por pareja (F9 da variedad por familia y por contexto, no por pareja), física de combate, música compuesta (opcional al final si sobra tiempo), generación de modelos en runtime.
