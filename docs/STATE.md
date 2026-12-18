# Estado vivo y verificación del proyecto

Actualizado el 18 de diciembre de 2026. La entrega CC-262 a CC-264 optimiza la experiencia móvil de Leyendas y facilita las nuevas colecciones y escenarios. Este documento separa **verificado** (con comando o captura) de **no verificado**.

## Entorno verificado (Mac del usuario)

- Node v24.18.0. Blender 5.2.2 LTS en `/Applications/Blender.app`, accesible con `tools/blender/run.sh`. `uvx` disponible.
- MCP de Blender: conectado y respondiendo a `get_addon_status` y `get_scene_info`. Dejó de responder al intentar `open_mainfile` desde el addon (ver `docs/BLENDER_MCP.md`); para reanudarlo hay que reiniciar su servidor en Blender. El flujo de producción es headless.
- Git en `main`, con remoto privado en GitHub (`origin`). Git LFS no instalado. Los estudios de alta resolución están en `assets/blender/review/` y quedan fuera de la compilación web.

## Fases

| Fase | Estado |
|---|---|
| F1 Tablero vivo | ✅ hecho y verificado (ver ADR-0007, `docs/review/` de F1 en el historial de QA) |
| F2 Personajes | ✅ **las seis piezas hechas y verificadas**: El Recluta, El Monarca, La Soberana, El Arcanista, El Jinete y El Guardián. Pendiente de medir en GPU y móvil reales (F7) |
| F3 Combate | ✅ escenificación y cámara por familia, VFX (rayo arcano, estelas, polvo), jaque mate con ceremonia y pantalla de resultado, y cámara libre del jugador |
| F4 Audio | ✅ 39 efectos sintetizados por código, sincronizados con los cues, espacializados por la cámara; volumen y silencio persistentes |
| F5 Producto | ✅ menú, ajustes (batallas, calidad, sonido), historial y capturas, partida guardada y continuar, promoción con teclado, zonas seguras |
| F6 CPU | ✅ motor propio en Web Worker, 5 niveles ajustables en partida; juega por el mismo store y sus capturas son duelos |
| F7 Móvil y rendimiento | 🟡 móvil rehecho y verificado en emulación (CC-071); falta medir en Android e iOS reales |
| F9 Duelos vivos | ✅ 15 variantes (4 con clips nuevos de Blender) y escenas de al paso, enroque y promoción |
| F10 Pantallas de producción | ✅ carga, español, ajustes nuevos, rendirse y tablas, confirmaciones, ayuda y créditos, instalable |
| F11 Perfiles | ✅ perfiles locales con `/login` y `/logout`; ajustes, partida y récord por perfil |
| F12 Piezas clásicas | ✅ juego Staunton sin personajes ni duelos, sin descargar modelos |
| F13 Escenarios | ✅ sistema de escenarios y la Estación orbital |
| F8 En línea | 📝 propuesta en `docs/ONLINE_PLAN.md` y ADR-0008; espera decisiones y autorización |

## F2: El Recluta (hechos demostrados)

**Rig (CC-031):** `tools/blender/cc_rig.py`.
- Esqueleto humanoide de 22 huesos generado desde proporciones, con anclajes `Weapon_R` y `Shield_L`.
- Unión rígida comprobada por script: cada vértice pesa 1,0 en un hueso.
- Una sola malla con skinning (9 primitivas o materiales).
- Clips sin root motion; geometría determinista con huella de comprobación.

**Personaje y clips:** `tools/blender/pieces/pawn.py` + `pawn_anim.py`.
- 7.774 triángulos, 396 KiB.
- `Idle` 2,00 s, `Move` 0,67 s, `Attack` 0,92 s (impacto a 0,375 s), `Hit` 0,58 s, `Defeat` 1,33 s, `Victory` 1,17 s.
- Renders de revisión en `docs/review/f2-pawn-blender.jpg`.
- Direcciones de huesos medidas por fotograma; se corrigieron el ángulo de la hoja y la orientación del escudo.

**Validación GLB** (`npm run assets:validate -- public/models/pawn.glb`): OK.
- Skin único y jerarquía válida bajo `Root`.
- Pesos rígidos.
- Apoyo exacto en el suelo.
- 6 clips con duración > 0 y 66 canales cada uno.
- Sin root motion.
- Dentro del presupuesto de triángulos.
- Huella `de76fe07e03e92ef`, estable en 3 builds. Los bytes del GLB varían por el orden de índices del exportador; el conjunto de triángulos es idéntico.

**Integración (CC-033/034).**
- `CharacterModel` con un esqueleto compartido por personaje y materiales de facción por actor.
- `CharacterAnimator` con fundidos, interrupción, retorno a `Idle` y `Defeat` congelado.
- `Move` en los viajes.
- Duelo: `Attack` alineado con el cue `impact`; `Hit` → `Defeat` en el defensor; `Victory` tras el commit.
- Figura procedural como fallback.

**Comprobaciones ejecutadas:**
- `npm run typecheck` OK.
- `npm test` **34/34**: actors 7, chess 15, choreography 7, animator 5.
- `npm run build` OK: JS 1,41 MB, sin el visor ni `__cc` en el bundle; `dist/models/pawn.glb` valida.
- QA en Chrome headless con clics reales:
  - `viewer`: los 6 clips presentes y posados en el navegador, en ambas facciones (`docs/review/f2-pawn-browser-clips.jpg`).
  - `move`, `castle` y `select`: OK.
  - `capture`: historial `[e4,d5,exd5]` una sola vez.
  - `cancel`: undo `[e4,d5]`; doble skip, un solo commit.
  - `capture --mobile` (390×844): OK (`docs/review/f2-duel-mobile.jpg`).
- Medición del renderer con 16 peones (`renderInfo()`): 244 draw calls, 127.736 triángulos, 11 programas, 23 texturas. Bajó de 151 texturas al compartir el esqueleto.

**Corregido durante la verificación:**
- La hoja de la espada se horneaba en el origen por un `matrix_world` obsoleto; lo detectó el validador.
- 19,8 mil triángulos reducidos a 7,8 mil.
- El escudo quedaba horizontal en guardia.
- Peanas solapadas en el duelo.
- Metales Arcanos negros por falta de entorno de reflejos.
- Caras en sombra bajo el ala del casco.
- Un peón propio delante de un destino legal robaba el clic (regresión del cilindro de picking).

## F2: El Monarca (rey)

**Modelo** (`tools/blender/pieces/king.py`): mismo esqueleto humanoide más los anclajes `Crown` y `Cape` (23 huesos).
- Rey guerrero: corona extragrande con gemas, manto de armiño, peto con sol, hombreras, capa abierta y espada con gavilanes dorados.
- Una primera versión con túnica roja, armiño en los bordes y barba blanca se leía como figura navideña; se rehízo antes de animar.
- 7.582 triángulos, 11 materiales (nuevos: `CC_Fur`, `CC_Hair`, `CC_Gem`), 452 KiB, altura 1,076.
- Misma peana y misma escala que el peón: la jerarquía de tamaño sale de las proporciones.

**Clips** (`king_anim.py`): `Idle` 2,50 s, `Move` 0,83 s, `Attack` 1,00 s (impacto 0,417 s), `Hit` 0,58 s, `Defeat` 2,00 s, `Victory` 1,33 s, y `Check` 1,50 s en bucle.
- `Defeat` es la **rendición** que usará el mate de F3: se arrodilla, deja caer la espada, se quita la corona y la ofrece con la cabeza inclinada.
- Las poses de contacto se resolvieron con `tools/blender/pose_solve.py`; las specs están en `pieces/king_poses/`.

**Toolkit nuevo** (reutilizable por las siguientes piezas):
- `clearance`: el build falla si algo atraviesa la peana en cualquier fotograma. Detectó pies hundidos en Move, Attack, Victory, Check y en la rodilla de la rendición.
- `leg_ik`: pies plantados para cualquier altura de cadera, con claves parciales de piernas en cada fotograma intermedio.
- `cut` y `drop_faces`: capa y banda de corona abiertas.
- Campo `height` en el manifiesto.
- `review.py` encuadra según la altura y toma los fotogramas de las claves completas (acciones por capas de Blender 5).
- El validador acepta los clips opcionales canónicos y rechaza los demás nombres.

**Runtime:**
- Clip de reposo en `CharacterAnimator` (`Idle` o `Check`): el rey en jaque pasa a su bucle de alarma y vuelve a `Idle` al cubrirse.
- Halo de jaque situado sobre la corona según `height`.
- Gemas con algo de emisión; paleta Arcana para armiño, barba y gemas.

**Comprobaciones ejecutadas:**
- `npm run typecheck` OK.
- `npm test` **36/36**: el animador suma 2 tests del clip de reposo.
- `npm run build` OK: JS 1,41 MB, sin cambio; `dist/models/king.glb` valida.
- Validador: `king.glb` OK, huella `693b1b3e67448c30` idéntica en 3 builds. La huella del peón sigue siendo `de76fe07e03e92ef`: los cambios del toolkit no lo alteran.
- QA en Chrome headless:
  - `viewer --piece king`: 7 clips posados en ambas facciones (`docs/review/f2-king-browser-clips.jpg`).
  - `check` (nuevo): con 1.e4 d5 2.Ab5+ el rey pasa a `Check` y vuelve a `Idle` tras ...c6.
  - `kingduel` (nuevo): con 4.Rxe4 el rey hace su duelo y el historial se confirma una vez.
  - `all` y `capture --mobile`: OK.
  - Capturas en `docs/review/f2-king-board.jpg` y `f2-king-blender.jpg`.
- Medición con 16 peones y 2 reyes: 254 draw calls, 142.516 triángulos, 11 programas, 25 texturas.

**Corregido durante la verificación:**
- En `Move` y `Check` la hoja vertical cruzaba la cara; se resolvió para que pase por fuera.
- La consola de `qa -- all` mostraba `CharacterAnimator.play` sobre un mezclador liberado. Una pieza remontada (al reaparecer tras deshacer o reiniciar, con StrictMode) conservaba un animador desechado creado en `useMemo`. Fallo latente desde el peón: el animador ahora vive en el efecto de montaje.

## F2: La Soberana (reina)

**Modelo** (`tools/blender/pieces/queen.py`): esqueleto humanoide con `Weapon_R`, `Cape` y `Crown` (23 huesos).
- Reina guerrera, alta y esbelta. Su firma es el cuello alto en abanico, que enmarca la cabeza de frente y forma un halo desde la cámara estratégica. Lleva una corona fina de puntas altas con perlas, capa larga y espada larga y estrecha.
- Corpiño de esmalte con peto en V y gema, y sobrefalda partida en V sobre una faldeta de placas y grebas de acero: el dash, la estocada y la pirueta no chocan con un vestido rígido.
- 6.734 triángulos, 11 materiales (nuevo `CC_Pearl`), 419 KiB, altura 1,104.
- Iteraciones de diseño en revisión:
  - el primer cuello era un embudo visto de perfil; ahora es un abanico elíptico inclinado hacia atrás;
  - la abertura de la falda enseñaba unas piernas de muñeca; ahora es una V con faldeta y grebas de acero;
  - la hoja sobresalía de la casilla en reposo; se acortó.

**Clips** (`queen_anim.py`):

| Clip | Duración | Qué hace |
|---|---|---|
| `Idle` | 2,50 s | guardia baja |
| `Move` | 0,50 s | dash |
| `Attack` | 1,33 s | tajo, revés, pirueta de 360° y estocada; impacto a 0,833 s, por debajo del cue de 0,85 s de `queen-finisher` |
| `Hit` | 0,58 s | mano al corazón |
| `Defeat` | 1,83 s | de rodilla, espada a la piedra, corona ladeada |
| `Victory` | 1,50 s | saludo y floreo |

Poses de contacto resueltas con `pose_solve.py` (specs en `pieces/queen_poses/`): guardia, mano al corazón, saludo, revés, estocada y espada en el suelo.

**Toolkit:**
- `cc_anim.Kit` reúne los helpers de animación humanoide que vivían en `king_anim.py`. El rey ya lo usa y su huella no cambia (`693b1b3e67448c30`).
- `pose_solve.py` añade la carpeta de la spec al `sys.path`, para que las specs compartan `_common.py`.

**Corregido gracias a la holgura del build:**
- **La capa larga atravesaba la peana:** pasaba al echarse atrás en `Attack`, `Hit`, `Defeat` y `Victory`, y al arrodillarse. Se arregló girando la capa en esas claves y con un bajo que solo cubre la espalda, a 0,125.
- **La rodillera se hundía 13 mm al arrodillarse:** la bajada de cadera pasó de 0,1 a 0,087.

**Corregido en la revisión visual:**
- En el revés la hoja cruzaba la cara.
- En la pirueta la espada apuntaba al cielo; ahora va a lo largo del brazo.
- La estocada quedaba baja; ahora sale resuelta y nivelada.
- La reverencia de la derrota era excesiva.

**Comprobaciones ejecutadas:**
- typecheck OK, `npm test` 36/36 y `npm run build` OK: JS 1,41 MB y `dist/models/queen.glb` presente. `doctor` valida los tres GLB.
- Validador: `queen.glb` OK, huella `e4120e938026f392` idéntica en 3 builds.
- QA en Chrome headless:
  - `viewer --piece queen`: 6 clips en ambas facciones (`docs/review/f2-queen-browser-clips.jpg`).
  - `queenduel` (nuevo): 2.exd5 Dxd5 (reina Arcana) y 4.Dxf7+ (reina de Marfil, que además pone en jaque al rey negro). El historial confirma cada captura una sola vez.
  - `all` y `queenduel --mobile`: OK, sin errores de consola.
  - Capturas en `docs/review/f2-queen-board.jpg` y `f2-queen-blender.jpg`.
- Medición con 16 peones, 2 reyes y 2 reinas: 262 draw calls, 155.576 triángulos, 11 programas, 27 texturas.

## F2: El Arcanista (alfil)

**Modelo** (`tools/blender/pieces/bishop.py`): esqueleto humanoide con `Staff_R` y `Orb`, hijo del báculo (22 huesos).
- Sabio alto que **levita** a un palmo de su peana: el hueco entre el bajo de la túnica y la piedra se ve en todos los clips menos en la caída de la derrota.
- Su firma es la **mitra alta con la muesca diagonal** del alfil de ajedrez, forrada del color de la facción (corte booleano exacto, determinista). Lleva barba larga y puntiaguda, capa corta redondeada con broche, capucha caída, túnica hasta el suelo con panel frontal de runas brillantes, mangas acampanadas y un grimorio al cinto.
- El báculo termina en una media luna dorada que acuna un **orbe flotante**.
- 6.582 triángulos, 12 materiales (nuevos `CC_Linen` y `CC_Glow`), 404 KiB, altura 1,052.
- Facciones: Marfil con túnica crema, capa carmesí y luz dorada; Arcana con túnica de medianoche, capa turquesa y luz cian. `CC_Glow` es emisivo en el color de su facción.
- Iteraciones de diseño en revisión: la muesca de la mitra apenas se veía (se ensanchó), las mangas asomaban por encima de la capa y la túnica era demasiado ancha para una figura alta.

**Clips** (`bishop_anim.py`):

| Clip | Duración | Qué hace |
|---|---|---|
| `Idle` | 3,00 s | levita con el báculo vertical y la palma arriba; se acaricia la barba, calculador |
| `Move` | 1,00 s | se desliza inclinado, báculo adelantado |
| `Attack` | 1,33 s | sube, alza el báculo sobre el hombro, lo nivela como una lanza y el orbe sale disparado; impacto a 0,667 s, por debajo del cue de 0,70 s de `arcane` |
| `Hit` | 0,58 s | despedido hacia arriba con los brazos abiertos |
| `Defeat` | 1,83 s | falla la levitación, cae sobre la peana y se apoya en el báculo; el báculo se le escapa, cae al tablero y el orbe salta y rueda |
| `Victory` | 1,50 s | sube más alto con el báculo en alto; el orbe da una vuelta sobre la media luna |

Poses de contacto resueltas con `pose_solve.py` (specs en `pieces/bishop_poses/`): guardia, mano en la barba, carga, disparo, exaltación, apoyo en el báculo, báculo cayendo y báculo en el suelo (con las posiciones del orbe al rodar).

**Corregido gracias a la holgura del build:** en la caída, las piernas sin IK atravesaban la peana 5 cm (`Defeat` fotograma 24). Las claves en el suelo plantan ahora los pies.

**Corregido en la revisión visual:**
- En la carga, el báculo cruzaba por delante de la cara; ahora va alto y abierto sobre el hombro.
- Apoyado en el báculo, este le tapaba la cara y el orbe coincidía con la mitra; ahora lo planta a su derecha, con la mano izquierda en la rodilla.
- Al soltarlo, el báculo atravesaba la túnica; ahora el puño se abre y el báculo se ladea hacia fuera antes de caer.
- El orbe salía demasiado lejos en el impacto.

**Integración:** `registry.ts` (`b`), paleta Arcana (`CC_Linen`, `CC_Glow`), emisión de `CC_Glow` en `CharacterModel`, escenario QA `bishopduel`. La coreografía `arcane` ya existía (distancia 1,3, impacto a 0,70 s); el rayo arcano sigue siendo trabajo de F3 (CC-042): hoy el impacto es el destello genérico sobre el defensor.

**Comprobaciones ejecutadas:**
- typecheck OK, `npm test` 36/36 y `npm run build` OK: JS 1,41 MB y `dist/models/bishop.glb` presente. `doctor` valida los cuatro GLB.
- Validador: `bishop.glb` OK, huella `65e23d644e77d9cc` idéntica en 3 builds.
- QA en Chrome headless:
  - `viewer --piece bishop`: 6 clips en ambas facciones (`docs/review/f2-bishop-browser-clips.jpg`).
  - `bishopduel` (nuevo): 3.Axf7+ (alfil de Marfil) y 4…Axf2+ (alfil Arcano). Cada captura da jaque y el historial confirma cada una una sola vez.
  - `all` y `bishopduel --mobile`: OK, sin errores de consola.
  - Capturas en `docs/review/f2-bishop-board.jpg` y `f2-bishop-blender.jpg`.
- Medición con 16 peones, 2 reyes, 2 reinas y 4 alfiles: 290 draw calls, 180.856 triángulos, 11 programas, 31 texturas.

## F2: El Jinete (caballo)

**Modelo** (`tools/blender/pieces/knight.py`): **esqueleto propio de montura**, de 32 huesos. Tiene cuerpo, cuello, cabeza, cola y cuatro patas de dos segmentos con un hueso de casco que se mantiene plano. El jinete es el tronco humanoide montado sobre el caballo, con anclajes `Lance_R` y `Shield_L`.
- Caballo de guerra con gualdrapa entera del color de la facción, rosetas doradas y una testera de armadura con púa y gema. La cabeza grande y el cuello con crin llevan la silueta del caballo de ajedrez.
- Jinete con yelmo cerrado y penacho, sobreveste con cruz, escudo con chevrón y lanza con banderola.
- 7.202 triángulos, 11 materiales (nuevo `CC_Coat`), 467 KiB, altura 1,130 hasta la punta de la lanza.
- Facciones: en Marfil es un tordo claro con gualdrapa carmesí; en Arcana, un caballo negro con gualdrapa turquesa.
- Iteración de diseño: la primera versión parecía un poni de juguete bajo un jinete enorme. Engordé el cuerpo y las patas y agrandé un 30 % cabeza y cuello. Acorté el hocico para que la nariz no saliera de la casilla en reposo.

**IK de cascos** (`knight_anim.py`): `hoof_ik` planta los cascos con IK de dos segmentos para cualquier cabeceo y desplazamiento del cuerpo; `folded` dobla las patas en el suelo respetando la longitud de cada segmento. Ambos se vuelven a resolver en cada fotograma intermedio.

**Clips:**

| Clip | Duración | Qué hace |
|---|---|---|
| `Idle` | 3,00 s | respira, sacude la cabeza, mueve la cola y piafa; el jinete otea con la lanza en vertical |
| `Move` | 0,50 s | el salto: manos recogidas, patas estiradas, lanza baja |
| `Attack` | 1,25 s | se encabrita, cae y carga con la lanza en ristre; impacto a 0,625 s (cue 0,65 s de `mounted-charge`) |
| `Hit` | 0,58 s | se espanta medio encabritado; el jinete alza el escudo |
| `Defeat` | 1,83 s | se le doblan las manos y se tumba; el jinete se derrumba sobre el cuello y la lanza cae a la peana |
| `Victory` | 1,50 s | levade: las manos baten el aire y la lanza en alto |

Poses de contacto resueltas con `pose_solve.py` (specs en `pieces/knight_poses/`, cada una sobre su estado del caballo): lanza vertical con riendas y escudo, lanza en ristre, lanza en alto y lanza caída.

**Corregido gracias a la holgura del build:**
- El casco giraba con la caña y su borde se hundía en la peana; añadí un hueso de casco que lo mantiene plano.
- El gesto de piafar y el paso a doblar las manos hundían el casco al interpolar.
- La rodilla doblada se pasaba de su sitio cuando el punto pedido no estaba a la distancia del segmento.
- La cabeza del caballo atravesaba la peana al final de la derrota.

## F2: El Guardián (torre)

**Modelo** (`tools/blender/pieces/rook.py`): gólem de piedra con forma de torre de ajedrez. Usa el **esqueleto humanoide con proporciones de gólem** (piernas cortas, hombros anchos y antebrazos largos) más dos anclajes, `Turret_L` y `Turret_R` (22 huesos).
- El torso es una torre coronada por un parapeto almenado, abierto por delante; dentro asoma la cabeza, con ojos que brillan.
- Lleva torrecillas almenadas en los hombros, puños enormes, piernas como pilares, bandas de bronce, una placa en el pecho con un corazón de luz y un estandarte.
- 7.152 triángulos, 7 materiales (nuevo `CC_Stone`; reutiliza `CC_Glow`), 369 KiB, altura 0,823.
- Facciones: en Marfil es arenisca con estandarte carmesí; en Arcana, pizarra con estandarte turquesa.
- Iteraciones de diseño en revisión:
  - la cabeza sobresalía como la de un robot, así que la hundí en el parapeto;
  - quité un disco de bronce que parecía una tapa;
  - aplané las rodilleras, que parecían bolas;
  - aclaré la pizarra Arcana, que se veía negra en el tablero.

**Clips:**

| Clip | Duración | Qué hace |
|---|---|---|
| `Idle` | 3,00 s | respiración pesada, miradas lentas, flexiona los puños |
| `Move` | 0,67 s | pisotón balanceando la torre de un pie a otro |
| `Attack` | 1,42 s | puños juntos en alto, pausa y martillazo; impacto a 0,708 s (cue 0,73 s de `heavy-smash`) |
| `Hit` | 0,67 s | se tambalea hacia atrás y da un paso para no caer |
| `Defeat` | 1,83 s | cae de rodilla, se vuelca sobre los puños y se le desprenden las torrecillas |
| `Victory` | 1,50 s | se golpea el pecho y ruge con los puños en alto |

Poses de contacto resueltas con `pose_solve.py` (specs en `pieces/rook_poses/`): martillo, martillazo, puño al pecho, puños en la peana y torrecillas caídas.

**Corregido:**
- **Alcance:** con brazos de proporción humana, el gólem no llegaba a la peana ni volcado (se quedaba a 13 cm). Le di antebrazos largos y un vuelco mayor; el martillazo termina en el aire, a la altura del enemigo.
- **Holgura:**
  - el balanceo lateral de cadera ladeaba los pies;
  - la espinilla, ancha, bajaba al flexionarse;
  - el paso a la rodilla en tierra y las almenas de las torrecillas caídas se hundían.

**Integración de ambos:** `registry.ts` (`n` y `r`), paleta Arcana (`CC_Coat`, `CC_Stone`), escenarios QA `knightduel` y `rookduel`. En la segunda captura de cada uno la víctima es otra pieza igual, así que también se ve su `Defeat` en partida. **Las seis piezas son ya personajes de Blender.**

**Comprobaciones ejecutadas:**
- typecheck OK, `npm test` 36/36 y `npm run build` OK: JS 1,42 MB y los 6 GLB en `dist/models`. `doctor` valida los seis.
- Validador: `knight.glb` y `rook.glb` OK y sin avisos; huellas `5a1f9f15a58ab34d` y `102e539241cc468e` idénticas en 3 builds.
- QA en Chrome headless:
  - `viewer --piece knight` y `--piece rook`: 6 clips en ambas facciones (`docs/review/f2-knight-browser-clips.jpg`, `f2-rook-browser-clips.jpg`).
  - `knightduel`: 2.Cxd5 y 3…Cxd5 (caballo contra caballo).
  - `rookduel`: 3.Txh6 y 3…Txh6 (torre contra torre).
  - En ambos el historial confirma cada captura una sola vez.
  - `all` (incluidos el enroque, que ahora mueve al gólem con su `Move`, y los seis duelos) y `knightduel --mobile` / `rookduel --mobile`: OK, sin errores de consola.
  - Capturas en `docs/review/f2-knight-*.jpg` y `f2-rook-*.jpg`; el tablero completo está en `f2-rook-board.jpg`.
- Medición con el tablero completo (32 personajes de Blender): 314 draw calls, 236.848 triángulos, 11 programas, 39 texturas.

## F3: combate por familias, cámara libre y jaque mate

**Cámara del jugador (CC-045)** (`src/scene/CameraRig.tsx`):
- **Movimiento:** órbita de 360° (de casi cenital a casi a ras de las piezas), zoom hacia el punto bajo el cursor desde el tablero entero hasta 0,85 unidades de una miniatura, y desplazamiento con clic derecho o dos dedos, con el objetivo limitado al tablero.
- **Primer plano:** doble clic sobre una pieza (o F con una seleccionada) vuela a un tres cuartos frontal, encuadrado por la altura del personaje. El segundo clic del doble clic ya no deselecciona.
- **Atajos:** R, Inicio o la barra (＋, －, ⌂) para volver o acercarse, y flechas para orbitar. El plano de recorte se acerca solo en los primeros planos.
- **Duelos:** toman la cámara y la devuelven donde el jugador la dejó.
- **Corregido:** al encadenar dos planos cinemáticos, la transición partía del objetivo del jugador y la cámara miraba un instante hacia otro lado. Lo detecté cruzando la posición registrada de la cámara con cada captura.

**Escenificación por familia (CC-041)** (`src/combat/families.ts`, datos y geometría puros):

| Familia | Cámara | Movimiento | Impacto |
|---|---|---|---|
| `light-melee` (peón, rey) | por encima del hombro | embestida corta | chispas doradas |
| `arcane` (alfil) | plano abierto que se acerca con el rayo | quieto a 1,3 | rayo y motas en la luz de su facción |
| `mounted-charge` (caballo) | travelling bajo junto a la carga | para a 1,15 + 0,6 y carga en los últimos 0,3 s | chispas, anillo de polvo |
| `heavy-smash` (torre) | contrapicado desde el lado del defensor | casi quieto | polvo, anillo, sacudida máxima |
| `queen-finisher` (reina) | órbita alrededor del combo | embestida corta | destello dorado |

- El lado de cámara se elige contando las piezas que tapan en todos los planos de la familia, incluidas las pegadas a la lente; las que tapan bajan a opacidad 0,07 (antes 0,16, que dejaba fantasmas lechosos).
- El caballo combate a 1,15 (antes 0,7, cuando su cabeza se metía dentro del defensor).

**VFX (CC-042)** (`src/combat/vfx/BattleFx.tsx`): destello del color de la familia; partículas agrupadas (chispas, motas arcanas, polvo); el rayo arcano, cuyo núcleo y haz salen del hueso `Orb` del báculo y vuelan 0,2 s hasta el pecho del defensor; anillo de polvo; estelas sobre huesos (espadas, lanza y puños del gólem), solo en el golpe final; y motas de disolución del derrotado. Las estelas empezaban en la preparación y dibujaban paneles blancos (la lanza al bajar, la pirueta de la reina); ahora cada arma tiene su propia ventana e intensidad.

**Jaque mate y tablas (CC-044):**
- **Nombre del final:** `src/chess/outcome.ts` distingue mate, ahogado, triple repetición, material insuficiente y regla de los 50 movimientos.
- **Ceremonia** (`src/combat/GameOverDirector.tsx`): primer plano del rey rindiéndose con su `Defeat`, atenuando las piezas que tapan; después, la pieza que da mate celebra y su ejército la sigue.
- **Resultado:** el store recibe el final (`ending`) y la interfaz muestra la pantalla de resultado (Nueva partida, Deshacer jugada, Contemplar el tablero).
- **Deshacer o reiniciar:** cancela la ceremonia, cierra el diálogo y levanta al rey.

**Comprobaciones ejecutadas:**
- typecheck OK y `npm test` 51/51. Los tests nuevos cubren el nombre del final (mate, ahogado de Loyd y triple repetición), el `ending` del store (se anuncia una vez y se borra al deshacer o reiniciar) y la escenificación (todas las familias, embestidas dentro de su ventana, estelas que no empiezan antes del clip y planos finitos sobre la peana).
- `npm run build` OK (JS 1,43 MB).
- QA en Chrome headless, todo sin errores de consola:
  - `all`: incluye los seis duelos, `camera` y `mate`;
  - `mate`: el rey reproduce `Defeat`, aparece la pantalla de victoria de la Orden Arcana y deshacer deja el historial en 3 jugadas, al rey en `Idle` y el diálogo cerrado;
  - `camera`: distancias 15,4 → 2,35 (doble clic) → 1,97 (rueda) → 15,4 (R);
  - `mate`, `camera` y `bishopduel` en móvil.
- La QA admite `--every` y `--frames` para capturas densas de VFX.
- Capturas en `docs/review/f3-families.jpg`, `f3-camera.jpg` y `f3-checkmate.jpg`.
- Medición del tablero completo, sin cambios: 314 draw calls y 236.848 triángulos.

## F4: audio, rendimiento medido y ajustes de combate

**Audio (CC-080)** (`src/audio/`): todo se sintetiza en el navegador con WebAudio (osciladores, ruido filtrado y envolventes); no hay archivos de audio, licencias ni descargas.
- **Motor** (`engine.ts`): el contexto se crea con el primer gesto del jugador; antes, los sonidos se descartan. Cadena: voz → paneo estéreo → ganancia por cercanía → bus → volumen → limitador, con un envío a una reverberación de sala de piedra cuya respuesta se genera localmente. Al ocultar la pestaña se suspende y no se acumulan sonidos.
- **Recetas** (`sfx.ts`, sobre `synth.ts`): 29 efectos, 39 contando sus variantes de facción y peso:
  - selección y deselección, con un timbre por facción (latón cálido para Marfil, cristal para la Orden Arcana);
  - movimiento: pasos, pisadas del gólem con grava, cascos, salto, galope, encabritado, deslizamiento del alfil, carrera de la reina y aterrizaje;
  - combate: tajo, choque de acero, lanzazo, piedra que rechina y martillazo, carga del hechizo, rayo e impacto arcano, golpe recibido, caída (más pesada para el gólem y el caballo), disolución en la escala de la facción y floritura del vencedor;
  - partida: jaque (timbal y tritono de metales), la campana del rey que se rinde, la fanfarria del ganador (Marfil en do, la Orden en re con cristal), tablas, deshacer y la pieza que reaparece.
- **Cuándo suena** (`cues.ts`, puro y testeado): los duelos usan el mismo calendario de cues que la animación y el golpe cae exactamente en `impact`. Los pasos caen en los apoyos del perfil de movimiento. Selección, jaque (cuando la jugada termina, nunca en el mate) y deshacer los dispara `director.ts` desde el store. Un duelo saltado o deshecho corta lo que aún suena.
- **Espacio:** el paneo sigue el ángulo de la fuente respecto a la lente, y cuanto más cerca está la cámara, más presencia tiene el sonido.
- **Ajustes:** silencio y volumen en el panel («SONIDO»), botón en la barra de la cámara y tecla M. Se guardan en `localStorage` y siguen funcionando aunque el almacenamiento esté bloqueado.

**Rendimiento medido en GPU real** (`npm run qa -- perf --gpu`, Apple M5 por Metal; build de producción con `npm run build:qa` y `npm run preview:qa`):

| Medición | Resultado |
|---|---|
| Escritorio con vsync (1366×900) | 60 FPS en vista general, primer plano y duelos (caballo y reina); peor fotograma 16,8 ms |
| Sin límite de fotogramas | 480–520 FPS, mediana de 1,7–2,1 ms por fotograma |
| Móvil emulado (390×844 a 2×) con la CPU 6× más lenta | 59,5–60 FPS; un solo fotograma de 33 ms en el primer duelo |

- El primer duelo compilaba los shaders de los efectos a mitad del combate: 50 ms con la CPU 6× más lenta y 133 ms en el primer arranque en desarrollo. Ahora `BattleFx` vive montado toda la partida y precompila sus materiales al cargar.
- La medición en desarrollo exageraba los tirones (React en modo dev). Por eso existe `npm run build:qa`: un build de producción con los ganchos de QA, que el build normal elimina (comprobado: 0 apariciones en `dist/`).
- QA nueva: `perf`, con `--gpu`, `--uncapped`, `--cpu <n>` y `--profile`.

**Luz del orbe:** el orbe del alfil se carga mientras nivela el báculo y destella al soltar el rayo. Si el alfil cae, el orbe parpadea y se apaga antes de que su figura se disuelva (QA `orb`: 1,6 → 0,02). Deshacer le devuelve el brillo.

**Piezas que tapan:** la cámara del duelo prueba cada lado del ataque a tres alturas (0, +0,9 y +1,8). Cuenta las piezas en la línea de visión y las que quedan a menos de la mitad de distancia que la pelea, que se verían como manchas en una esquina, y elige el plano con menos estorbos. Elevarse tiene un pequeño coste. Lo que aún estorbe se desvanece del todo y se oculta, sin fantasma ni sombra, y vuelve al terminar. El retrato del mate usa la misma idea, con prueba de oclusión en 3D. QA `occluders`, con cuatro duelos en tablero lleno: la reina se filma elevada +1,8, el rey +0,9 (antes un casco tapaba una esquina), el alfil +1,8 y la torre a ras; ninguna pieza oculta y ninguna olvidada.

**Corregido:**
- Al asentarse el atacante, GSAP volvía a reproducir hacia atrás el final de su aproximación, anidada en el duelo, y sonaba un paso de más y repetía la sacudida de llegada del gólem y del caballo. Los `call` de sonido y sacudida se disparan una sola vez (`once` en `motion.ts`).
- La sacudida de los pasos del gólem caía en lo alto del paso; ahora cae en el apoyo.

**Comprobaciones ejecutadas:**
- typecheck OK, `npm test` 64/64 (13 nuevos: plan de sonido por familia, rayo que aterriza en el impacto, pasos en los apoyos y ajustes con almacenamiento roto o fuera de rango) y build OK (JS 1,46 MB).
- QA `sounds`: renderiza offline las 39 variantes. Ninguna está en silencio, satura (pico ≤ 1,02 antes del limitador) ni tiene muestras no finitas, y todas declaran bien cuándo terminan. Hoja de espectrogramas en `docs/review/f4-sound-effects.jpg`.
- QA `audio`, partida real: selección y deselección; pasos y cascos; un duelo por familia, cada golpe a menos de 1 ms de su cue `impact`, sin sonidos descartados; jaque tras el duelo; mate con campana y fanfarria 2,4 s después y sin jaque; deshacer con su sonido; la tecla M silencia todo y queda guardada.
- `all` sin errores de consola; `mate`, `audio` y `bishopduel` también en móvil.
- Capturas en `docs/review/f4-orb-and-framing.jpg`.

## F5 y F6: producto completo y la máquina

**Menú de inicio** (`src/ui/StartMenu.tsx`): se abre al cargar.
- **Continuar partida:** solo si hay una partida guardada sin terminar.
- **Dos jugadores:** en este dispositivo.
- **Contra la máquina:** facción (Marfil, que empieza; Orden Arcana; o al azar) y nivel.
- **En línea:** desactivado, con el texto «Próximamente».

El botón «Menú» de la cabecera lo reabre, y Escape vuelve a la partida.

**La máquina** (`src/ai/`):
- **Motor propio** (ADR-0006, sin Stockfish): generador 0x88 con perft exacto en las cinco posiciones de referencia (inicial, kiwipete y las posiciones 3, 4 y 5); alfa-beta con profundidad iterativa, quiescencia, killers, null move y extensión de jaque; evaluación por material, tablas de posición y rey por fases.
- **Cinco niveles:**

  | Nivel | Profundidad | Tiempo | Imprecisión |
  |---|---|---|---|
  | Escudero | 1 | 150 ms | mucho ruido y jugadas al azar |
  | Soldado | 2 | 300 ms | ruido alto |
  | Caballero | 3 | 700 ms | ruido bajo |
  | Capitán | 5 | 1,4 s | casi preciso |
  | Gran Maestre | 8 | 2,6 s | preciso |

- **Fuera del hilo principal:** piensa en un Web Worker y la escena sigue animándose. Hace una pausa natural (0,65–1,1 s) y levanta la pieza antes de moverla.
- **Durante la partida:** el nivel se cambia desde el panel; deshacer devuelve tu jugada y la suya; jugando con negras, la cámara y las coordenadas miran desde tu lado.

**Ajustes** (`src/settings.ts`, persistentes):
- **Batallas:** completas, rápidas (el mismo duelo a 1,7×: timeline, cámara, clips y sonidos) o sin duelo (la captura ocurre en el tablero, sin mover la cámara).
- **Calidad:** alta, media o baja (resolución, sombras y entorno).
- **Sonido:** volumen y silencio.

**Panel:** modo y nivel, turno («tú» o «la máquina»), piezas capturadas con la ventaja de material, historial numerado con la última jugada resaltada, ajustes y cámara plegables, y «la máquina medita» con puntos animados.

**Partida guardada** (`src/chess/persist.ts`): historial y modo tras cada jugada; al cargar, chess.js valida el historial y se queda con el prefijo legal.

**Promoción:** con el teclado (Q/R/B/N o D/T/A/C) y Esc para cancelar.

**Comprobaciones ejecutadas:**
- typecheck OK, `npm test` 89/89 (25 nuevos):
  - perft exacto en 5 posiciones;
  - jugada legal en todos los niveles;
  - mate en una, captura la dama colgada y no deja la suya;
  - promociona;
  - respeta el tiempo;
  - en una minipartida, Capitán vence a Escudero;
  - reglas del store contra la CPU;
  - partidas guardadas manipuladas o rotas;
  - ajustes;
  - capturas.
- `npm run build` OK: el Worker sale como chunk propio (10 KB).
- QA `cpu`, a través del menú:
  - **Escudero:** responde (1.e4 h5) y se ve «medita».
  - **Turno de la máquina:** no se pueden tocar sus piezas.
  - **Nivel:** los botones + lo suben en mitad de la partida.
  - **Deshacer:** devuelve dos jugadas.
  - **Caballero:** captura la dama colgada (2…Qh4?? Nxh4) con su duelo.
  - **Gran Maestre:** abre con blancas en ~2 s.
- QA `modes`: exd5 dura 2,85 s con duelo completo, 1,72 s rápido y 0,89 s sin duelo (sin acercar la cámara). Tras recargar, el menú ofrece «Continuar partida» y la restaura exacta.
- `all` sin errores; `cpu`, `modes` y `mate` también en móvil.
- Capturas en `docs/review/f5-menu-and-cpu.jpg` y `f5-mobile.jpg`.

## No verificado

- FPS en Android e iOS reales: el M5 es una GPU de escritorio y la ralentización de CPU no emula una GPU móvil.
- En modo sin límite queda un fotograma de unos 37 ms hacia el final de cada duelo, al confirmar la captura. Con vsync no se nota en escritorio. La causa probable es que React vuelve a renderizar los 32 actores; queda para F7.
- El sonido no lo ha escuchado nadie: se verificó por niveles, espectrogramas y tiempos. Falta una escucha en altavoces y auriculares reales (mezcla, volumen relativo y gusto).
- Interacción táctil real; solo se emuló el viewport.
- Inspección del rig en vivo vía MCP: se perdió la conexión. Se sustituyó por renders headless y mediciones por script.

## Cómo retomar

```bash
npm install && npm run typecheck && npm test && npm run build
npm run dev -- --port 5199 --strictPort        # juego; /?viewer=pawn, king, queen, bishop, knight o rook para el visor
npm run qa -- all                              # en otra terminal; capturas en qa-shots/ (incluye camera y mate)
npm run qa -- rookduel --every 40 --frames 2   # capturas densas para revisar VFX
npm run qa -- cpu                              # contra la máquina por el menú
npm run qa -- modes                            # batallas rápidas/sin duelo y continuar tras recargar
npm run qa -- sounds                           # cada efecto renderizado offline: niveles, WAV y espectrogramas
npm run qa -- audio                            # sonidos de una partida real, sincronía con los cues
npm run build:qa && npm run preview:qa         # build de producción con ganchos de QA en :5200
npm run qa -- perf --gpu --url http://localhost:5200 [--mobile --cpu 6] [--uncapped]
npm run blender:build -- pawn king queen bishop knight rook && npm run doctor
```

## Próximo hito recomendado

**F8: en línea contra otra persona.** Plan y opciones en `docs/ONLINE_PLAN.md`. Antes de empezar necesito cuatro decisiones del usuario: servicio (Supabase recomendado), identidad (enlace y apodo primero, recomendado), alcance (amigos o también desconocidos) y dónde publicar. Las fases O1–O4 se construyen con Supabase local, sin nube; la O5 necesita autorización.

En paralelo, **F7**: medir en un Android y un iPhone reales y, si hace falta, bajar la calidad por defecto o reducir el fotograma de commit de los duelos.

## Plantilla de actualización para agentes

```text
Fecha:
Tarea:
Hechos demostrados:
Comandos y resultados:
Archivos editados:
Limitaciones / no verificado:
Próxima acción:
```

## F7: móvil (2026-12-01)

- **Causa del scroll al mover:** `MoveHistory` llamaba a `scrollIntoView` en cada jugada, que desplaza también la página (en el móvil el historial está debajo del tablero). Ahora solo desplaza su propia lista; los diálogos enfocan con `preventScroll`.
- **Layout de teléfono** (≤760 px, o pantalla táctil apaisada ≤520 px de alto): el tablero ocupa la pantalla, el panel es una hoja inferior (fila con turno, pista y deshacer/saltar) y hay una franja por ejército con capturas y ventaja. El lienzo no cambia de tamaño al abrir la hoja.
- **Encuadre:** la distancia de la vista general se resuelve proyectando las esquinas del marco y las cabezas de la fila del fondo; en vertical, ángulo más cenital y las casillas llenan el ancho.
- **Duelos en vertical:** los planos se alejan según el aspecto (`reachFor`) y se ocultan las figuras que quedan en primer plano (prueba de frustum).
- **Verificado:** QA `phone --mobile` (390×844): `scrollY` = 0 y la página no desborda tras 6 jugadas con capturas; hoja abierta; duelo con ambos duelistas en plano. Escritorio sin cambios (`occluders`, `overview`). **No verificado:** dispositivo real.

## F9: duelos vivos (2026-12-01)

- **Selector** (`src/combat/variants.ts`, 6 tests): determinista por partida (rehacer la jugada da la misma escena), nunca repite la variante anterior de la familia, al paso siempre es la emboscada; jaque o mate en la captura ralentizan el impacto (línea temporal y clips).
- **12 variantes:** peón y rey (estocada, salto, al paso), alfil (rayo, haz de levitación, círculo rúnico con pilar), caballo (carga, pasada con plano de seguimiento), gólem (martillazo, terremoto con grieta), reina (combinación, danza de acero). Derrotas: caer, salir despedido o desintegrarse en luz.
- **VFX nuevos** en `BattleFx`: haz sostenido, círculo rúnico, pilar de luz y grieta; texturas generadas por código. El destello se reduce cuando la lente está cerca.
- **Enroque:** plano frontal del rey y el gólem, que saludan al llegar (`CastleDirector`). **Promoción:** el peón llega como peón y se transforma en la última fila en un pilar de luz.
- **Verificado:** QA `variants` (las 12 forzadas, todas las piezas en su casilla después), `variants --undo` (36 deshacer a mitad de duelo, en tres momentos por variante, sin piezas fuera de sitio), `castle`, `promotion`, `cancel`, `mate`; 95 tests; build. Hojas: `docs/review/f9-duel-variants.jpg`, `docs/review/f9-castle-promotion.jpg`.
- **Arreglado de paso:** en desarrollo (`StrictMode`) una pieza que reaparecía tras reiniciar podía quedarse a escala 0.

## F10: pantallas de producción (2026-12-01)

- **Verificado** con QA `screens` (escritorio):
  - **Confirmaciones:** reiniciar pide confirmación y cancelar conserva la partida; empezar otra partida desde el menú con una en curso también pregunta.
  - **Abandono y tablas:** rendirse muestra «Victoria de la Orden Arcana» tras la ceremonia, y «Retomar la partida» la recupera. Las tablas ofrecidas en local las acepta el otro jugador; la máquina las rechaza cuando va ganando y las acepta cuando va perdiendo (test).
  - **Ajustes y menú:** sin marcas de destino con «Jugadas posibles» desactivado; marco sin coordenadas; con «Girar el tablero» la vista pasa al lado negro tras la jugada blanca; «Cómo se juega» y créditos; la pantalla de carga desaparece cuando cargan los modelos.
- **Regresiones:** `cpu`, `modes`, `mate` y `phone` pasan; 96 tests; build.
- **No verificado:** vibración e instalación en un móvil real; el aviso sin WebGL solo se ha comprobado por código.

## F9: clips nuevos (CC-116, 2026-12-01)

- **Cuatro clips escritos por script** (sin IA de pago) y reexportados con `npm run blender:build`; la comprobación de holgura del pipeline detectó una espinilla del gólem dentro de la peana y se corrigió.
  - `Bash` (peón): 1,00 s, impacto a 0,42 s.
  - `Cleave` (rey): 1,25 s, impacto a 0,54 s.
  - `Cast` (alfil): 1,25 s, impacto a 0,63 s.
  - `Throw` (gólem): 1,42 s, agarre a 0,33 s y lanzamiento a 0,79 s.
- **Validación:** `assets:validate` OK en los 4 GLB.
- **Revisión visual:** visor del juego de frente y de perfil (`viewer --side`, nuevo) y duelos completos. Hoja: `docs/review/f9-new-clips.jpg`.
- **Variantes:** «Embestida» (solo peón), «Tajo real» (solo rey) y «Roca» (gólem). «Círculo rúnico» usa ahora `Cast`. La variante se elige por tipo de pieza y no se repite seguida para la misma pieza.
- **Verificado:** `variants --undo` (15 variantes, 45 deshacer a mitad de duelo), `kingduel`, `rookduel`, `bishopduel`, `castle`, `promotion`; 96 tests; build.

## F11–F13: perfiles, piezas clásicas y escenarios (2026-12-02)

- **Perfiles (QA `profiles`, escritorio y móvil, 14 comprobaciones):** crear desde `/login`; los ajustes y la partida de cada perfil son suyos; la victoria contra el Soldado se cuenta; `/logout` limpia el tablero y devuelve los ajustes del invitado; abrir `/logout` o `/` directamente funciona (servidor de Vite; en producción depende de `vercel.json`). 5 tests nuevos (con un `localStorage` en memoria).
- **Piezas clásicas (QA `classic`):** deshacer a mitad de captura deja ambas piezas en su casilla; tras la captura nada queda fuera de sitio; el rey mateado queda tumbado y se levanta al deshacer; **0 GLB descargados** al arrancar en modo clásico y sin pantalla de carga.
- **Escenarios (QA `scenes`, escritorio y móvil):** duelos con personajes en la estación sin piezas fuera de sitio; deshacer a mitad del teletransporte; llamadas de dibujo 314 en el Reino y 331 en la estación (SwiftShader, vista general).
- **Regresiones:** `variants` (15) y `variants --undo`, `screens`, `phone --mobile`, `mate`, `cpu`, `castle`, `promotion`; 104 tests; build.
- **No verificado:** las rutas `/login` y `/logout` en el despliegue real (dependen de que el hosting sea Vercel o acepte `vercel.json`); escucha real de los sonidos nuevos (`place`, `topple`, `dock`, `derez`); FPS de la estación en móviles reales.

## Fase A: blindaje móvil, cámara fija y rendimiento base (CC-160/161/162, 2026-12-14)

- **Cámara móvil fija (`CC-160`):** nuevo ajuste persistente `cameraLock` (activo por defecto en `pointer: coarse`, desactivado en escritorio) en `src/settings.ts` y `src/scene/CameraRig.tsx`. Con `cameraLock` activo, el toque de un dedo nunca orbita el tablero por error y **todo duelo vuelve siempre al encuadre `strategicPose()` centrado exacto** (en vez de a una posición desplazada). Al activar de nuevo el candado desde la barra flotante o ajustes, la cámara regresa suavemente al centro.
- **Cockpit móvil y bloqueo total de scroll (`CC-161`):** viewport bloqueado (`position: fixed; inset: 0; height: 100dvh; overflow: hidden; touch-action: none`) ampliado a `≤900px` y dispositivos táctiles (`≤1024px`). Controles flotantes de candado de cámara y sonido reubicados sobre la fila 8 sin tapar ninguna casilla `a1–h8`; dock inferior en zona del pulgar (targets ≥ 46 px) con botón rápido de velocidad de batallas (`1×` / `2×` / `OFF`), deshacer/saltar y panel desplegable; acentos CSS adaptativos para `data-theme="orbital"`.
- **Optimización de renders y bundle (`CC-162`):** `ActorView` y `CharacterModel` memoizados con comparador de identidad/casilla/estado y callbacks estabilizados en `ChessScene.tsx` para evitar re-renderizar los 30 actores no modificados en cada jugada o commit. `vite.config.ts` divide ahora en chunks separados (`index` 189 kB, `chess` 35 kB, `gsap` 70 kB, `react-vendor` 225 kB, `three-vendor` 1.027 kB).
- **Verificado:**
  - `npm run typecheck` OK.
  - `npm test` **104/104** (13 ficheros, incluidos tests nuevos de `cameraLock` en `tests/f5.test.ts`).
  - `npm run build` OK (chunks verificados).
  - `npm run qa -- phone --mobile`: 6 jugadas con 2 capturas (`e4-d5`, `d8-d5`) -> `scrollY = 0`, `doc = 844 = inner`, **`cam drift pos=0.000 tgt=0.000`** en todas; capturas revisadas (`qa-shots/m-phone-start.png`, `m-phone-after-moves.png`, `m-phone-sheet-open.png`, `m-phone-duel.png`).
  - `npm run qa -- camera` y `npm run qa -- overview` (escritorio): OK, sin regresiones (`314` draw calls, `236.848` triángulos, `0` errores de consola).
- **No verificado:** prueba en teléfono físico real (Safari iOS / Chrome Android) y compresión Draco/Meshopt de GLB (pendiente de pipeline `CC-162b` / `CC-163`).
- **Siguiente paso:** validar en móvil real o iniciar **Fase B (Combate Dinámico en 2 Tiempos: clips `Block`/`Parry` en Blender, choque + *Hit-Stop* y matchups)**.

## Logo oficial + Fase B: combate dinámico en 2 tiempos (CC-170..173, 2026-12-14)

- **Logo oficial SVG (`src/ui/BrandLogo.tsx`, `public/favicon.svg`, `index.html`):** nuevo medallón heráldico circular (`BrandCrest`) + wordmark apilado en oro metálico con corona esculpida (`BrandWordmark`) adaptado del prototipo visual aprobado, integrado en cabecera escritorio/móvil (`GameUI.tsx`), menú de inicio (`StartMenu.tsx`), pantalla de carga (`LoadingScreen.tsx`) y favicon; cambia a paleta cian en `Estación orbital`.
- **Clips `Block` en Blender (`CC-170`):** escritos en los 6 scripts `tools/blender/pieces/*_anim.py` (escudo alto del peón, parada real del rey, guardia de esgrima de la reina, barrera arcana del alfil, escudo montado con IK de cascos del caballo y guardia de piedra del gólem), todos de `0,833 s` con `impactTime = 0,292 s`. Reexportados `.blend` + `.glb` con `clearance` y `npm run assets:validate` OK en los 6 modelos.
- **Motor de lucha en 2 tiempos + *Hit-Stop* + Matchups (`CC-171/172/173`):**
  - `src/combat/variants.ts`: 20 variantes totales (5 nuevas conscientes del emparejamiento atacante vs defensor: `duel-riposte`, `spell-clash` Alfil vs Alfil con choque de rayos, `joust` Caballo vs Caballo, `giant-slayer` Peón/Rey vs Torre y `arcane-sunder`), más `clashStyleFor()` que adapta el choque al defensor (`parry`, `ward`, `brace`, `beam-lock`).
  - `src/combat/BattleDirector.tsx`: Tiempo 1 de defensa activa (`Block` sincronizado al choque + retroceso mutuo) + Tiempo 2 de ruptura/remate con **Hit-Stop de 52 ms** en el fotograma de contacto (limpiado en undo/skip) y reacciones sutiles de piezas adyacentes que miran hacia el duelo y se restauran al terminar.
  - `src/combat/vfx/BattleFx.tsx` y `src/audio/sfx.ts` + `cues.ts`: nuevos VFX precompilados `ward` (cúpula arcana) y `clashBurst` (chispas bicromáticas), más 2 recetas WebAudio sintetizadas (`parry` y `ward`).
- **Verificado:**
  - `npm run blender:build -- pawn king queen bishop knight rook` + `assets:validate` OK en los 6 GLB (con `Block` y `clearance` sin penetración).
  - `npm run typecheck` OK; `npm test` **106/106** (13 ficheros); `npm run build` OK.
  - `npm run qa -- capture`, `audio` (golpe a `0,3–0,4 ms` del cue `impact`, `parry` en Tiempo 1), `phone --mobile` (`scrollY = 0`, `cam drift = 0.000`, nuevo logo verificado en `qa-shots/m-phone-start.png`) y `variants --variant strike,bolt,charge,hammer,combo --undo` (`misplaced: —` en las 15 cancelaciones a mitad de duelo).
- **No verificado:** escucha física de los nuevos SFX `parry` y `ward` en altavoces reales.
- **Siguiente paso:** **Fase C — Salto Visual AAA** (diorama vivo de Reino con pilares/braseros/brasas, iluminación dinámica de duelo, bloom selectivo en calidad Alta y upgrade visual de UI temática).

## Fase C: diorama vivo, iluminación dinámica de duelo y UI temática (CC-181..183, 2026-12-14)

- **Diorama del Reino (`CC-181`, `src/scene/Decor.tsx`):** 4 braseros tallados con anillo de hierro forjado, brasas incandescentes y llamas orgánicas en capas (`glow` sprites animados), 4 pilares de piedra lejanos surgiendo de la niebla nocturna (ocultos en calidad Baja) y `EmberField` (140 brasas doradas en 1 sola llamada de dibujo GPU).
- **Iluminación dinámica de duelo y reflejos PBR (`CC-181/182`, `ChessScene.tsx`, `CharacterModel.tsx`):** durante un duelo escenificado la luz ambiental/hemisférica baja un ~35 % mientras un foco cenital cálido/arcano destaca a los dos duelistas sobre su casilla; `ACESFilmicToneMapping` (`exposure: 1.08`), `environmentIntensity: 0.78` y `envMapIntensity: 1.38` en armaduras, ribetes, acero y gemas.
- **UI adaptativa y menú visual (`CC-183`, `StartMenu.tsx`, `style.css`):** selector rápido de Escenario (`Reino` / `Estación orbital` con swatches) y Piezas (`Personajes 3D` / `Clásicas`) en el menú de inicio; paleta CSS completa por `[data-theme="orbital"]` (incluidos el logo SVG, paneles, botones y selecciones).
- **Verificado:**
  - `npm run typecheck` OK; `npm test` **106/106** (13 ficheros); `npm run build` OK (`index` 205 kB, chunks separados).
  - `npm run qa -- overview` (`347` draw calls, `238.376` triángulos), `overview --keep-menu` y `scenes` (`Estación orbital`: `331` draw calls, `0` errores de consola); capturas revisadas en `qa-shots/overview.png`, `qa-shots/menu/overview.png` y `qa-shots/scenes-orbital-heroes.png`.
- **Pendiente de Fase C (opcional/siguiente):** `CC-180` (remodelado detallado de mallas Blender v2 con AO por vértice) y bloom de postprocesado en calidad Alta.

## Fase D: relojes con pausa en duelos, Ajedrez de Portales, desafíos tácticos y repetición (CC-190..192, 2026-12-14)

- **Relojes de ajedrez (`CC-190`, `src/chess/clock.ts`, `src/chess/store.ts`, `src/main.tsx`, `GameUI.tsx`, `StartMenu.tsx`):** presets `Sin reloj`, `Bala 1+0 / 2+1`, `Blitz 3+2 / 5+0` y `Rápida 10+0 / 15+10` con incremento por jugada, pausa automática durante duelos, viajes, promociones y menús (`shouldClockTick`), final por tiempo (`timeout`) con ceremonia de rendición, indicador rojo pulsante `< 20 s` y visualización integrada en escritorio (`.clock-grid`) y móvil (`.clock-pill` dentro de cada `PlayerStrip`).
- **Ajedrez de Portales (`CC-191`, `src/chess/portals.ts`, `src/chess/actors.ts`, `src/scene/Board.tsx`, `src/scene/Actors.tsx`, `src/scene/ChessScene.tsx`, `src/ai/controller.ts`):** variante activable tanto en 2 jugadores como contra la IA. Dos portales 3D animados (`PortalVortex`) aparecen en casillas vacías centrales (`filas 3–6`) y rotan cada ronda (2 jugadas) o tras un salto; entrar en un portal permite saltar a cualquier casilla vacía segura (validada con `chess.js`: sin peones en fila 1/8 ni dejar al propio rey en jaque), con pistas instanciadas de aterrizaje (`PortalTargetPads`, 1 sola llamada de dibujo), animación de teletransporte con pilares arcanos + motas, notación `<SAN>@<destino>` (`Nf3✦c6` en historial), soporte completo de deshacer, guardado y evaluación de salto por la IA (`pickCpuPortalDestination`).
- **20 Desafíos tácticos y barra de repetición (`CC-192`, `src/modes/puzzles.ts`, `src/ui/ReplayBar.tsx`, `StartMenu.tsx`, `GameUI.tsx`):** paquete local de 20 retos verificados con `chess.js` (8 Mate en 1, 7 Mate en 2, 5 Táctica) con selector agrupado por categoría, pistas interactivas (`💡 Pista`), respuesta automática del rival en mates en 2, progreso guardado por perfil (`crown-clash.puzzles`), y barra flotante de repetición (`⏮ ◀ ▶ ⏭ ✕` + teclado `←/→/Home/End/Esc`) para recorrer cualquier partida terminada sobre el tablero 3D vivo.
- **Verificado:**
  - `npm run typecheck` OK (0 errores).
  - `npm test` **117/117** (17 ficheros, incluidos `tests/clock.test.ts`, `tests/portals.test.ts`, `tests/puzzles.test.ts` y `tests/phaseD.store.test.ts`).
  - `npm run build` OK (`index` 231 kB, chunks separados sin regresiones).
  - `npm run qa -- overview --keep-menu` (`347` draw calls, `0` errores de consola), `npm run qa -- phone --mobile` (`scrollY = 0`, `doc = 844 = inner`, `cam drift pos=0.000 tgt=0.000` tras 6 jugadas y 2 capturas), `npm run qa -- phaseD` (portales vivos, salto `Qb3+@b1` con `misplaced []`, selector de desafíos, pista y resolución de `Pasillo real` `Rd8#`, y barra de repetición en `e5 2/4`) y `npm run qa -- phaseD --mobile` (`y=0`, `doc=844=inner`, `clocks=2`). Capturas revisadas en `qa-shots/overview.png`, `phaseD-portals-live.png`, `phaseD-portals-jump.png`, `phaseD-puzzles-menu.png`, `phaseD-puzzle-live.png`, `phaseD-replay.png` y `m-phaseD-mobile-clocks.png`.
- **No verificado:** partida completa larga de Ajedrez de Portales contra CPU hasta jaque mate en navegador real y prueba táctil en teléfono físico real.

## Pre-Fase E: auditoría de jugabilidad, fluidez 3D, cámara lenta dramática y sistema de movimiento táctil (CC-195, 2026-12-14)

- **Respuesta de piezas y tablero (`src/scene/motion.ts`, `src/scene/Actors.tsx`, `src/scene/Board.tsx`):**
  - Perfiles de desplazamiento ajustados (~25–30 % más ágiles sin perder personalidad: dash `expo.inOut` de Reina, salto elástico de Caballo, paso pesado de Torre con sacudida, deslizamiento de Alfil) + micro-compresión física (*squash*) al aterrizar.
  - Desbloqueo anticipado de entrada (`arriveAt`): en jugadas silenciosas el tablero responde en cuanto los pies tocan la casilla destino, sin obligar a esperar la vuelta cosmética de rotación (~200 ms menos de latencia percibida por jugada). Promoción, enroque y portales mantienen bloqueo completo (`fullLock`).
  - Elevación de selección más reactiva (`delta * 18`); marcadores de casillas legales y selección ya no arrancan desde `scale(0)` (`0.68`/`0.78` → `1` en `180–200 ms`, onda radial rápida).
- **Cámara lenta contextual, *Hit-Stop* en 2 tiempos y *FOV Punch* (`src/combat/variants.ts`, `src/combat/BattleDirector.tsx`, `src/combat/choreography.ts`, `src/combat/families.ts`, `src/scene/sceneBus.ts`):**
  - `slowMotionFor(san, defender)` + `impactDramaFor()`: mate (`#`) a `0,24×` + `-4,5°` FOV punch; jaque (`+`) o **captura de Reina rival (`defender === 'q'`)** a `0,38×` + `-3,5°` FOV punch; remates pesados/icónicos (`spell-clash`, `joust`, `blade-dance`, `royal-cleave`, `giant-slayer`, `boulder`, `quake`, `hammer`) con *Hit-Stop* de `72 ms` + breve *follow-through* `0,56×` (`180 ms`) + `-2,8°` FOV punch; golpes estándar con `55 ms` de *Hit-Stop* + micro-congelación de `28 ms` en el choque del Tiempo 1 (`parry`/`ward`/`beam-lock`).
  - Asimetría de cámara: entrada rápida `power3.out` (`0,46–0,72 s`) y retorno aún más ágil al tablero (`CAMERA_RETURN = 0,48 s`).
- **Exploración 3D fluida vs tablero móvil fijo (`src/scene/CameraRig.tsx`, `src/ui/GameUI.tsx`):**
  - `OrbitControls` afinado (`dampingFactor: 0.068`, `rotateSpeed: 0.68`, `zoomSpeed: 1.05`, `panSpeed: 0.88`) + transiciones `focus`/`home`/`zoom` con `power3.out` (`0,56 s` / `0,22 s`).
  - Tweens de cámara del jugador **interrumpibles al instante** al arrastrar o hacer rueda (la cámara nunca pelea con la mano del usuario); las flechas no pelean con la barra de repetición cuando `replayPly !== null`.
  - Píldora flotante no invasiva en móvil (`Vista 3D libre · Fijar tablero`) cuando el usuario desbloquea el candado para explorar el espacio 3D, permitiendo volver al encuadre fijo exacto en un toque.
- **Sistema de micro-interacciones UI (`src/style.css`):** curvas personalizadas `--ease-out`, `--ease-in-out`, `--ease-drawer`, respuesta táctil `:active { scale(0.97) }`, `:hover` protegido para pantallas táctiles, entradas desde `scale(0.96)` (nunca `scale(0)`), deslizamiento de panel móvil y `wiggle` en error de desafío táctico.
- **Verificado:**
  - `npm run typecheck` OK; `npm test` **117/117** (17 ficheros, incluidos tests de `slowMotionFor` para captura de Reina y `impactDramaFor`); `npm run build` OK.
  - `npm run qa -- phone --mobile`: `scrollY = 0`, `doc = 844 = inner`, `cam drift pos=0.000 tgt=0.000` en las 6 jugadas y 2 capturas.
  - `npm run qa -- camera`: `14.43 → 2.35 → 1.92 → 1.92 → 14.43` sin pérdida de selección.
  - `npm run qa -- audio`: sincronía de golpe `0,3–0,4 ms` respecto al cue `impact` en las 5 familias.
  - `npm run qa -- variants --variant strike,bolt,charge,hammer,combo --undo`: `misplaced: '—'` en las 5 familias y 15 cancelaciones a mitad de duelo, `0` errores de consola.
- **No verificado:** sensación táctil en teléfono físico real (60/120 Hz) y prueba manual del gesto de interrupción de cámara en trackpad/táctil real.
- **Siguiente paso:** **Fase E (Arquitectura modular `ArmyPack` + primer pack Sci-Fi / Mechas Orbitales)**.

## Fase E: arquitectura modular `ArmyPack`, Armería 3D, Mix & Match y pack Mechas Orbitales (CC-200..203, 2026-12-14)

- **Contrato modular `ArmyPack` + ADR-0009 (`CC-200`, `docs/adr/0009-modular-army-packs.md`, `src/packs/types.ts`, `src/packs/registry.ts`, `src/scene/characters/registry.ts`):** desacoplado el registro de personajes para que cada ejército sea un paquete autocontenido (`id`, `name`, `styleTag`, `shaderProfile`, paletas/luces/estelas por facción, `vfxProfile`, `sfxProfile` y manifiestos/GLB cargados bajo demanda). El ejército medieval (`medieval`) mantiene retrocompatibilidad total sin cambiar `src/chess/` ni `src/ai/`.
- **Mix & Match por bando + Armería 3D (`CC-201`, `src/settings.ts`, `src/scene/characters/CharacterModel.tsx`, `src/scene/Actors.tsx`, `src/combat/BattleDirector.tsx`, `src/scene/ChessScene.tsx`, `src/ui/ArmoryModal.tsx`, `StartMenu.tsx`, `GameUI.tsx`, `MoveHistory.tsx`, `LoadingScreen.tsx`):**
  - `whiteArmy` y `blackArmy` independientes por perfil permiten enfrentamientos cruzados (p. ej. **Reino de Marfil vs Legión Ónix**) en cualquier escenario.
  - Cada bando aplica sus propios modelos GLB, paletas PBR, perfil de sombreado (`standard-pbr` / `orbital-tech`), colores de estela de arma, luz arcana/plasma, foco dinámico de duelo y nombre de facción en toda la interfaz.
  - Nueva **Armería 3D** accesible desde el menú de inicio con vista giratoria WebGL en tiempo real de las 6 piezas del ejército seleccionado, selector por bando (`Blancas` / `Negras`), botón «Ambos bandos» y tarjetas de próximos packs modulares.
- **Pack completo Mechas Orbitales en Blender (`CC-202`, `tools/blender/build.py --pack`, `tools/blender/packs/orbital/*.py`, `assets/blender/orbital/*.blend`, `public/models/orbital/*.glb`):**
  - 6 mechas originales construidos y validados con el contrato completo (`Idle`, `Move`, `Attack`, `Block`, `Hit`, `Defeat`, `Victory`, más `Check`/`Bash`/`Cleave`/`Throw`/`Cast`):
    - `pawn.glb` (Unidad Vanguardia): 4.464 tris, 288 KiB, 7 materiales, 22 huesos -> **OK**
    - `king.glb` (Titán Soberano): 4.622 tris, 352 KiB, 7 materiales, 23 huesos -> **OK** (`CC_CLEARANCE` OK)
    - `queen.glb` (Valquiria Exo-Frame): 3.862 tris, 306 KiB, 7 materiales, 23 huesos -> **OK** (`CC_CLEARANCE` OK)
    - `bishop.glb` (Tecnopsión): 3.324 tris, 291 KiB, 7 materiales, 22 huesos -> **OK** (`CC_CLEARANCE` OK)
    - `knight.glb` (Cyber-Strider): 4.770 tris, 377 KiB, 7 materiales, 32 huesos -> **OK** (`CC_CLEARANCE` OK)
    - `rook.glb` (Acorazado Asedio): 4.444 tris, 311 KiB, 7 materiales, 22 huesos -> **OK** (`CC_CLEARANCE` OK)
  - Rendimiento medido con los 32 mechas en la Estación Orbital (`renderInfo()`): **`247` draw calls y `148.872` triángulos** (vs `331` draw calls / `238.376` tris en medieval).
- **Guía de autoría de packs futuros (`CC-203`, `docs/PACK_AUTHORING.md`):** plantilla verificada para enchufar **Esqueletos en Llamas**, **Piedra Monumental (*Wizard's Chess*)**, **Guerreros Anime**, **Héroes Cómic** y **Horda Zombi** en PRs aislados sin tocar motor ni combate.
- **Verificado:**
  - `npm run blender:build -- --pack orbital all` + `npm run assets:validate` OK en las 6 piezas.
  - `npm run typecheck` OK; `npm test` **119/119** (18 ficheros, incluido `tests/packs.test.ts`); `npm run build` OK (`index` 250 kB, chunks separados).
  - `npm run qa -- phaseE`: Armería 3D con Titán Soberano girando, Estación Orbital con 32 Mechas (`247` draw calls), tablero Mix & Match (`Reino de Marfil vs Legión Ónix`) y duelo real `e4 d5 exd5` (`misplaced: []`, `0` errores de consola). Capturas revisadas en `qa-shots/phaseE-armory.png`, `phaseE-orbital-arena.png`, `phaseE-mixmatch.png` y `phaseE-mixmatch-duel.png`.
- **No verificado:** prueba en móvil físico real con dos packs distintos cargados simultáneamente (12 GLB en memoria) y selector futuro de tono de combate (Épico vs Humorístico).
- **Siguiente paso:** **Fase F (`CC-210..CC-213`)** — duelos en 3 tiempos reales, 2 nuevos escenarios, 2 nuevos ejércitos 3D completos y rediseño visual icon-first.

## Fase F: duelos de ida y vuelta, 4 escenarios, 4 ejércitos 3D y UI icon-first (CC-210..213, 2026-12-14)

- **Duelos de lucha real en 3 tiempos (`CC-210`, `src/combat/variants.ts`, `src/combat/BattleDirector.tsx`, `src/audio/cues.ts`, `tests/variants.test.ts`):**
  - Añadido `ExchangeStyle = 'clash' | 'counter' | 'flank' | 'vault'` y ampliado el catálogo de **20 → 28 variantes** con variedad real en **Peón (7), Dama (6), Rey (6) y Caballo (5)**:
    - `counter`: 3 tiempos reales — el atacante tantea y el defensor bloquea (`Block` + chispas + `parry`) → el defensor contraataca (`Attack` + avance) y el atacante para (`Block` + micro Hit-Stop 32 ms + chispas + 2.º `parry`) → golpe de gracia final.
    - `flank`: el defensor lanza un corte ofensivo mientras el atacante esquiva en arco lateral (`queen-phantom`, `knight-feint`, `duel-riposte`, `giant-slayer`) y remata por el flanco.
    - `vault`: el defensor barre por abajo mientras el atacante salta por encima (`pawn-vault`, `queen-vault`, `knight-vault`) y cae en picado con el remate.
- **2 nuevos escenarios 3D (`CC-211`, `src/scene/textures.ts`, `src/scene/themes.ts`, `src/scene/Board.tsx`, `src/scene/Decor.tsx`, `src/style.css`):**
  - **Cripta Volcánica (`cripta`):** tablero de obsidiana y basalto con vetas emisivas de lava fundida, 4 braseros de magma, espiras de basalto, tormenta de ascuas carmesí y paleta UI `[data-theme="cripta"]`.
  - **Santuario de Mármol (`santuario`):** tablero de mármol Carrara y malaquita esmeralda con vetas doradas, columnas estriadas bajo luz lunar, 16 velas flotantes encantadas (enmarcando los flancos y el fondo sin obstruir el tablero) y paleta UI `[data-theme="santuario"]`.
- **2 nuevos ejércitos 3D completos en Blender (`CC-212`, `tools/blender/packs/infernal/*.py`, `tools/blender/packs/monumental/*.py`, `public/models/{infernal,monumental}/*.glb`, `src/packs/types.ts`, `src/packs/registry.ts`, `src/scene/characters/CharacterModel.tsx`):**
  - **Legión Infernal (`infernal`, *Esqueletos en Llamas*):** `Legión Brasa` (hueso + fuego naranja `#ff6e24`) vs `Horda Espectral` (ceniza + fuego espectral cian `#38e8ff`), con parpadeo vivo `emissive-fire` en `CharacterModel.tsx` (respetando `prefersReducedMotion`). 6 piezas validadas (`2.984–4.028` tris, `281–375 KiB`, `assets:validate` OK). Rendimiento con 32 esqueletos en Cripta Volcánica: **`246` draw calls / `116.940` triángulos**.
  - **Piedra Monumental (`monumental`, inspirado en *Wizard's Chess*):** `Mármol Blanco` (alabastro + bronce + runas doradas) vs `Basalto Negro` (basalto + plata + runas esmeralda), sombreado mate esculpido `monumental-stone`. 6 piezas validadas (`2.268–3.866` tris, `245–349 KiB`, `assets:validate` OK). Rendimiento con 32 estatuas en Santuario de Mármol: **`226` draw calls / `88.060` triángulos**.
- **Rediseño UI/UX icon-first y de bajo texto (`CC-213`, `src/ui/Icons.tsx`, `src/ui/uiStore.ts`, `src/ui/StartMenu.tsx`, `src/ui/ArmoryModal.tsx`, `src/ui/GameUI.tsx`, `src/ui/ReplayBar.tsx`, `src/style.css`):**
  - Librería SVG coherente 24×24 (`src/ui/Icons.tsx`, cero emojis) en toda la interfaz, barra superior con acceso directo de 1 toque a **Armería**, menú hub de 3 pestañas (`Jugar` · `Armería` · `Retos`), tarjetas visuales 2-col de modo de juego, barra compacta de reglas/reloj, selector visual de 4 escenarios, cuadrícula 2×2 de los 4 ejércitos en Armería y scrollbars oscuros sutiles.
- **Verificado:**
  - `npm run blender:build -- --pack infernal all` + `--pack monumental all` y `npm run assets:validate`: **12/12 GLB OK**.
  - `npm run typecheck` OK; `npm test` **120/120** (18 ficheros, incluidos tests de intercambios 2-way `counter`/`flank`/`vault`, 4 packs × 6 piezas y 4 escenarios); `npm run build` OK (`1,71 s`).
  - `npm run qa -- phaseF`: capturas revisadas en `qa-shots/phaseF-menu-hub.png`, `phaseF-armory4.png`, `phaseF-cripta-infernal.png` (`246` calls), `phaseF-santuario-monumental.png` (`226` calls) y `phaseF-duel.png` (duelo Mix & Match `Legión Brasa` vs `Basalto Negro`, `misplaced: []`, `0` errores).
  - `npm run qa -- audio`: sincronía de golpe `0,2–0,5 ms` y doble `parry` verificado en peón (`swing@-1183 parry@-1050 swing@-716 parry@-583 swing@-166 clash@1`).
  - `npm run qa -- phone --mobile`: `y=0`, `doc=844=inner`, `cam drift pos=0.000 tgt=0.000` en 6 jugadas/capturas; revisadas `m-phone-start.png` y `m-phone-sheet-open.png`.
  - `npm run qa -- variants --variant strike,hammer --undo`: `misplaced: '—'`.
- **No verificado:** prueba en teléfono físico real (Android/iOS), publicación en producción (`git push`) pendiente de tu confirmación.
- **Siguiente paso:** **Fase G (`CC-220..CC-223`)** — corrección definitiva del overflow horizontal en iPhone 14, perfil completo del jugador, texturas PBR procedurales e iluminación de estudio, y cámara/VFX cinematográficos de duelo.

## Fase G: iPhone 14 sin desborde, Perfil completo, texturas PBR de estudio y duelos de cine (CC-220..223, 2026-12-15)

- **Fix definitivo de responsividad iPhone 14 (`CC-220`, `src/style.css`, `src/ui/StartMenu.tsx`, `src/ui/GameUI.tsx`):**
  - Eliminado el scroll horizontal y el recorte superior en 390×844: `.menu-overlay` usa columna flex con scroll táctil seguro y `.menu-card` (`width: 100%; max-width: 508px; min-width: 0; margin: auto 0; overflow-x: hidden`).
  - Todas las rejillas usan `minmax(0, 1fr)`: relojes en 4+3 filas en móvil (`≤ 520px`), 4 escenarios en 2×2 legibles sin truncar, y barra de navegación tipo app nativa de **4 pestañas (`Jugar` · `Armería` · `Retos` · `Perfil`)** más acceso directo a **Perfil** y **Armería** desde el topbar.
- **Perfil completo de jugador y páginas de app (`CC-221`, `src/profiles.ts`, `src/chess/persist.ts`, `src/ui/ProfileHub.tsx`, `src/ui/MenuPages.tsx`, `tests/profiles.test.ts`):**
  - Sistema de **Rangos y XP** (*Aprendiz* → *Escudero* → *Caballero* → *Campeón* → *Gran Maestre* → *Leyenda*), rachas de victorias (`streak` / `bestStreak`), **8 medallas desbloqueables** e **historial de las últimas 12 partidas** con botón de 1 toque para lanzar la **repetición 3D** directamente sobre el tablero.
  - Nuevo `ProfileHub` integrado en la pestaña `Perfil` con editor/selector de cuenta inline, tabla de récords por nivel de IA y páginas actualizadas de *Cómo se juega* y *Créditos*.
- **Texturas PBR procedurales e iluminación de estudio (`CC-222`, `src/scene/characters/surfaceMaps.ts`, `src/scene/characters/CharacterModel.tsx`, `src/scene/ChessScene.tsx`, `src/ui/ArmoryModal.tsx`):**
  - Generador PBR procedural en memoria (cero descargas extra, 0 draw calls extra) con proyección UV triplanar automática (`ensureBoxUVs`) y mapas `albedo` + `bumpMap` + `roughnessMap` por material: **metal forjado/cepillado**, **piedra/mármol esculpido**, **hueso erosionado**, **tela tejida** y **fibra de carbono/titanio orbital**.
  - Iluminación de estudio de 3 puntos (key + rim potenciado + fill lateral suave + `<Lightformer>` cenital y lateral) en tablero y Armería 3D, más pulso vivo en emisivos de *Infernal*, *Orbital* y *Monumental*.
- **Duelos de cine con cámara orbital dinámica y VFX de firma (`CC-223`, `src/combat/vfx/BattleFx.tsx`, `src/combat/BattleDirector.tsx`):**
  - Nuevo arco de corte luminoso 3D (`slashArc`), onda expansiva aditiva de impacto (`shockwave`) y fragmentación/disolución específica por ejército (`shatter`: escombros de piedra para *Monumental*, cenizas/ascuas para *Infernal*, chispas de plasma para *Orbital*, motas arcanas para *Medieval*).
  - Giro orbital dinámico de cámara en el Tiempo 2 durante contraataques, flanqueos y saltos acrobáticos (`counter` / `flank` / `vault`).
- **Verificado:**
  - `npm run typecheck` OK; `npm test` **121/121** (18 ficheros, incluidos tests de rangos, rachas, 8 medallas e historial reciente); `npm run build` OK (`1,75 s`).
  - `npm run qa -- phaseG --mobile` (iPhone 14 `390×844`): **`docScrollW = 390 === innerW = 390`**, `cardLeft >= 12`, `cardRight <= 378`, `cardTop >= 42` en las 4 pestañas (`play`, `profile`, `armory`, `puzzles`), duelo Mix & Match `misplaced: []`, `0` errores de consola. Capturas revisadas: `qa-shots/m-phaseG-play.png`, `m-phaseG-profile.png`, `m-phaseG-armory.png`, `phaseG-profile.png`, `phaseG-cinema-duel.png`.
  - `npm run qa -- phone --mobile`: `y=0`, `doc=844=inner`, `cam drift pos=0.000 tgt=0.000`.
- **No verificado:** prueba en iPhone 14 físico real tras desplegar (`git push`).
- **Siguiente paso:** **Fase H (`CC-224..CC-226`)** — shader físico `MeshPhysicalMaterial` (clearcoat + sheen) estilo *3D Chibi Vinyl / Designer Art Toy* (*Monopoly GO!*), pack asimétrico de 12 modelos *Multiverso: Destino* (*Vanguardia Heroica* vs *Corte del Destino*) y 5.º escenario *Nexo del Destino*.

## Fase H: estética Vinyl-Toy PBR (`MeshPhysicalMaterial`), pack asimétrico Multiverso: Destino y Nexo del Destino (CC-224..226, 2026-12-15)

- **Upgrade global de render físico 3D (`CC-224`, `src/scene/characters/CharacterModel.tsx`, `src/scene/characters/surfaceMaps.ts`):**
  - Migración de los materiales de personajes a `MeshPhysicalMaterial` con barniz `clearcoat` / `clearcoatRoughness` y brillo satinado `sheen` en los 5 ejércitos (0 draw calls adicionales).
  - Nuevo perfil `vinyl-toy`: barniz brillante (`clearcoat: 0.92`, `clearcoatRoughness: 0.14`) en cascos, máscaras metálicas, escudos y peanas coleccionables + vinilo satinado mate (`sheen: 0.42`) en capas, capuchas y rostros.
- **Pack asimétrico de 12 modelos 3D en Blender — `Multiverso: Destino` (`CC-225`, `src/packs/types.ts`, `src/packs/registry.ts`, `src/scene/characters/registry.ts`, `src/scene/Actors.tsx`, `src/ui/ArmoryModal.tsx`, `tools/blender/packs/doomsday_heroes/*.py`, `tools/blender/packs/doomsday_legion/*.py`):**
  - Soporte de `blackAssets` opcional en `ArmyPack` para que Blancas y Negras tengan **12 esculturas completamente distintas** en proporciones *Chibi Vinyl Toy* (cabezas grandes expresivas, peanas coleccionables iluminadas, biseles suaves):
    - **Blancas — *Vanguardia Heroica* (`public/models/doomsday-heroes/*.glb`, 6/6 `OK`):** *Capitán Estelar* (Rey, 5.684 tris), *Emperatriz Escarlata* (Dama, 4.180 tris), *Titán de Hierro* (Torre, 4.824 tris), *Hechicero Supremo* (Alfil), *Señor del Trueno* (Caballo) y *Agente Vanguardia* (Peón, 4.384 tris).
    - **Negras — *Corte del Destino* (`public/models/doomsday-legion/*.glb`, 6/6 `OK`):** *Soberano del Destino* (Rey con máscara de acero, capucha esmeralda y broches con cadena), *Emperatriz del Engaño* (Dama con cuernos dorados curvos y cetro esmeralda, 4.228 tris), *Coloso de Latveria* (Torre, 5.004 tris), *Oráculo del Nexo* (Alfil, 4.056 tris), *Jinete del Destino* (Caballo, 5.090 tris) y *Autómata de Hierro* (Peón).
- **5.º escenario 3D — *Nexo del Destino* (`CC-226`, `src/scene/textures.ts`, `src/scene/themes.ts`, `src/scene/Decor.tsx`, `src/ui/Icons.tsx`, `StartMenu.tsx`, `ArmoryModal.tsx`, `GameUI.tsx`, `style.css`):**
  - Tablero de obsidiana y acero con vetas emisivas esmeralda (`nexus`), grieta giratoria del multiverso, 4 cubos monolíticos flotantes dorado-esmeralda y paleta UI `[data-theme="nexo"]`.
- **Verificado:**
  - `npm run blender:build -- --pack doomsday_heroes all` y `--pack doomsday_legion all` + `npm run assets:validate`: **12/12 GLB OK**.
  - `npm run typecheck` OK; `npm test` **121/121** (18 ficheros, incluido `tests/packs.test.ts` verificando los 5 ejércitos y la asimetría `HeroQueen`/`LegionQueen`); `npm run build` OK (`1,68 s`).
  - `npm run qa -- phaseH`: Armería con *Capitán Estelar* (`phaseH-armory-hero.png`) y *Soberano del Destino* (`phaseH-armory-doom.png`), tablero completo en *Nexo del Destino* (`phaseH-nexo-arena.png`: **`255` draw calls / `149.172` triángulos**), y duelo `e4 d5 exd5` (`phaseH-doomsday-duel.png`, `misplaced: []`, `0` errores).
  - `npm run qa -- phaseG --mobile`: **`docScrollW: 390 === innerW: 390`** en iPhone 14 con los 5 escenarios (4 en 2×2 + `Nexo` a ancho completo en `m-phaseG-play.png`).
- **No verificado:** generación de hojas conceptuales con el subagente `image-generator` (bloqueado temporalmente por cuota `RESOURCE_EXHAUSTED` de ~5h42m); publicación (`git push`) pendiente de confirmación.
- **Siguiente paso:** **Fase I (`CC-227..CC-228`)** — esculturas v2 Chibi Vinyl sin cúpula en el juego real y Home Dashboard principal con estadísticas en vivo.

## Fase I: esculturas v2 Chibi Vinyl en el juego real (sin cúpula) y Home Dashboard principal (CC-227..228, 2026-12-16)

- **Esculturas v2 Chibi Vinyl en los 12 modelos jugables (`CC-227`, `tools/blender/packs/doomsday_heroes/*.py`, `tools/blender/packs/doomsday_legion/*.py`, `public/models/doomsday-{heroes,legion}/*.glb`, `src/scene/characters/CharacterModel.tsx`):**
  - Migrados los 12 modelos del pack *Multiverso: Destino* (6 *Vanguardia Heroica* + 6 *Corte del Destino*) al esculpido orgánico v2 de `vinyl_showcase.py` **sin cúpula cristalina**: cabezas chibi en pera con ojos glossy de doble brillo (`CC_Dark` + `CC_Pearl`), nariz, orejas, cejas y sonrisas/muecas en curvas NURBS (`curved_tube`), cuernos curvos NURBS y mechones esculpidos en Loki (`LegionQueen`), máscara orgánica curva de acero cepillado y orbe con esferas *Kirby Krackle* en Doom (`LegionKing`), casco ovoide con placa dorada curva en Titán de Hierro (`HeroRook`), corcel chibi redondeado en ambos Caballos, y botas/torsos redondeados (`vinyl_boot`, cero cubos rígidos).
  - Ajuste de barniz físico en `CharacterModel.tsx` (`clearcoat: 0.94–0.96` en ojos/brillos/cromados y `sheen: 0.46` en capas, cabello y rostros).
  - **12/12 GLB construidos con `CC_CLEARANCE` OK y validados con `npm run assets:validate`** (`5.004–7.476` triángulos, todos ≤ 8.000; tablero completo en *Nexo del Destino*: `275` draw calls / `196.828` triángulos).
- **Home Dashboard principal conectando toda la app (`CC-228`, `src/ui/StartMenu.tsx`, `src/ui/Icons.tsx`, `src/style.css`):**
  - Nuevo dashboard principal Bento 2 columnas en escritorio (`max-width: 880px`) y feed vertical de 1 columna sin desborde en iPhone 14 (`390×844`): cabecera unificada (`Inicio` · `Armería` · `Retos` · `Perfil`), tarjeta de identidad y rango con barra XP, **4 KPIs en vivo** (`Victorias`, `% Éxito IA`, `Racha`, `Retos`), barra visual de balance `V/T/D`, **Escalera de Conquista IA de 5 niveles** interactiva, contador de medallas, tarjeta destacada *Multiverso: Destino (Vinyl 3D)* con equipamiento y acceso «Ver 3D» en 1 toque, accesos directos a Retos y Repetición 3D de la última partida, y controles rápidos de velocidad de duelos y sonido.
- **Verificado:**
  - `npm run blender:build -- --pack doomsday_heroes all` + `--pack doomsday_legion all` + `npm run assets:validate`: **12/12 OK**.
  - `npm run typecheck` OK; `npm test` **121/121** (18 ficheros); `npm run build` OK (`1,58 s`).
  - `npm run qa -- phaseH` (`275` draw calls, duelo `e4 d5 exd5`, `misplaced: []`), `npm run qa -- phaseG` (escritorio `1366px`), `npm run qa -- phaseG --mobile` (iPhone 14: **`docScrollW: 390 === innerW: 390`** en las 4 pestañas, `misplaced: []`) y `npm run qa -- profiles` (14/14 comprobaciones OK). Capturas revisadas: `qa-shots/phaseH-armory-hero.png`, `phaseH-armory-doom.png`, `phaseH-nexo-arena.png`, `phaseH-doomsday-duel.png`, `phaseG-play.png`, `phaseG-profile.png`, `m-phaseG-play.png`, `m-phaseG-armory.png`.
- **No verificado:** prueba en teléfono físico real (Safari iOS / Chrome Android) y publicación (`git push`) pendiente de confirmación del usuario.
- **Siguiente paso:** confirmar si deseas hacer `git commit` + `git push` para publicar en Vercel las esculturas v2 Chibi Vinyl y el nuevo Home Dashboard principal.

## Fase J: rediseño integral `chunky_toy_3d_game_art` — tableros diorama en bloques 3D, 6 piezas Reino Chunky y UI glossy (CC-230..235, 2026-12-16)

- **Dirección artística (`CC-230`, `docs/adr/0010-chunky-toy-3d-art-direction.md`, `docs/ART_DIRECTION.md`):** ADR-0010 sustituyendo visualmente la fantasía oscura (ADR-0004) por `chunky_toy_3d_game_art` v1.0 sobre fondo azul marino de estudio `#0B1230`–`#1B2A4A`.
- **Iluminación de estudio 3 puntos y 5 tableros diorama de bloques 3D (`CC-231/232`, `src/scene/themes.ts`, `ChessScene.tsx`, `Board.tsx`, `Decor.tsx`, `textures.ts`):**
  - Tablero reconstruido como isla flotante de **64 bloques 3D suavemente biselados** (`InstancedMesh` para casillas claras/oscuras + 64 sub-bloques en 2 capas laterales visibles de tierra/hielo/roca volcánica/acero + collar biselado con coordenadas redondeadas + sombra suave flotante bajo la isla).
  - 5 biomas diorama con islas laterales flotantes y 4–6 props redondeados glossy: **Pradera del Reino** (árboles blobby, torre de castillo y setas), **Base Lunar** (domo lunar con aro dorado, radar y cajas), **Volcán de Lava** (volcán con lava brillante y rocas), **Santuario Invernal** (iglú iluminado, pinos nevados y cristales) e **Isla del Nexo** (monolitos dorados flotantes, cristales y arco portal).
- **Shaders PBR `chunky-toy` (`CC-233`, `src/scene/characters/surfaceMaps.ts`, `CharacterModel.tsx`, `src/packs/types.ts`, `src/packs/registry.ts`):**
  - Nuevas texturas procedurales `knit` (tejido de punto en relieve para telas) y `woodgrain` (veta de madera tallada para barbas/pelo), piel arcilla mate con mejillas/nariz rosadas (`CC_Blush`), oro biselado brillante (`#E8A92E`) y plástico caramelo glossy. Paletas de facción del Reino unificadas a Marfil/Rojo Caramelo (`#D9534F`) + Oro vs Azul Real (`#3A5FC0` / `#2F8BFF`) + Oro.
- **6 piezas del Reino remodeladas en Blender (`CC-234`, `tools/blender/chunky_toy.py`, `tools/blender/pieces/*.py`, `public/models/*.glb`, `src/viewer/CharacterViewer.tsx`):**
  - Proporciones chunky toy (cabeza ~1/3, nariz rosada grande, ojos glossy con brillo, cejas gruesas, bigotes/barbas esculpidas, torso barril ancho, puños enormes, piernas cortas) preservando 100 % del contrato de huesos, anclajes y clips (incluido `Block` corregido en `CharacterViewer.tsx`):
    - `pawn.glb`: 6.744 tris, 378 KiB (`b65252e1f47cc968`) — **OK**
    - `king.glb`: 7.912 tris, 454 KiB (`b711ecf6ad46bae9`) — **OK** (`CC_CLEARANCE` OK)
    - `queen.glb`: 7.824 tris, 431 KiB (`d7c6ea35dd621ac5`) — **OK** (`CC_CLEARANCE` OK)
    - `bishop.glb`: 7.012 tris, 441 KiB (`98e4992f814ea226`) — **OK** (`CC_CLEARANCE` OK)
    - `knight.glb`: 7.680 tris, 459 KiB (`be5338ab9c7937d3`) — **OK** (`CC_CLEARANCE` OK)
    - `rook.glb`: 4.824 tris, 328 KiB (`b88e28c171e92d98`) — **OK** (`CC_CLEARANCE` OK)
- **Rediseño UI móvil premium (`CC-235`, `src/style.css`, `src/ui/BrandLogo.tsx`, `StartMenu.tsx`, `GameUI.tsx`, `ArmoryModal.tsx`, `index.html`):**
  - Fondo navy `#0B1230`–`#1B2A4A`, tipografía `Fredoka` + `DM Sans`, nuevo logo chunky en oro y azul caramelo, botones 3D glossy con bisel superior y relieve inferior (azul real `#2F8BFF` y oro `#E8A92E`), swatches de bioma y escenario de estudio en Armería 3D.
- **Verificado:**
  - `npm run blender:build -- pawn king queen bishop knight rook` + `npm run assets:validate`: **6/6 OK**.
  - `npm run typecheck` OK; `npm test` **121/121** (18 ficheros); `npm run build` OK (`1,63 s`).
  - QA visual Chrome headless (0 errores de consola): `overview` (`409` calls, `317.644` tris), `overview --keep-menu`, `capture` (`["e4","d5","exd5"]`), `scenes` (`Pradera` + `Base Lunar`, `misplaced []`), `phaseF` (`Volcán` + `Invierno` + `Armería`, `misplaced []`), `phone --mobile` (`y=0`, `doc=844=inner`, `cam drift=0.000`) y `viewer` en `king`, `queen`, `bishop`, `knight` y `rook` (todos los clips incluyendo `Block`).
- **No verificado:** prueba en móvil físico real (Safari iOS / Chrome Android) y migración posterior (Fase K) de los otros 4 ejércitos (`orbital`, `infernal`, `monumental`, `doomsday`) a proporciones `chunky_toy_3d_game_art`.
- **Siguiente paso:** confirmar si deseas migrar los packs restantes (`orbital`, `infernal`, `monumental`, `doomsday`) al estilo `chunky_toy_3d_game_art` (Fase K) o ajustar algún detalle visual de piezas/tableros antes de hacer commit/push.

## Fase K: contraste de tableros, logo heráldico restaurado, colección completa Toy 3D (24 GLB) y preservación de piezas anteriores (CC-236..238, 2026-12-16)

- **Contraste en los 5 tableros diorama (`CC-236`, `src/scene/themes.ts`):** mayor separación tonal entre casillas claras y oscuras en Pradera (`#FCE7C3` vs `#4CA816`), Base Lunar (`#F4F8FF` vs `#2649A8`), Volcán (`#FFCA85` vs `#2E233D`), Invierno (`#F8FBFF` vs `#227CE0`) y Nexo (`#FDF1D2` vs `#128F6E`).
- **Logo original restaurado (`CC-236`, `src/ui/BrandLogo.tsx`, `src/style.css`):** restaurado el medallón heráldico y el wordmark metálico dorado en `Cinzel` para mantener un tono elegante sobre la nueva UI glossy.
- **9 ejércitos jugables — 60 modelos Blender 3D (`CC-237/238`, `tools/blender/chunky_packs.py`, `tools/blender/packs/chunky_*/*.py`, `public/models/chunky-*/*.glb`, `src/packs/*`, `ArmoryModal.tsx`, `StartMenu.tsx`):**
  - **Nuevas Toy 3D (5 packs):** `Reino Chunky` (`chunky`, nuevo pack por defecto), `Astronautas Chunky` (`chunky_orbital`, `264` draw calls en Base Lunar), `Calaveras Chunky` (`chunky_infernal`, `292` draw calls en Volcán), `Guardianes Chunky` (`chunky_monumental`, `308` draw calls en Invierno) y `Multiverso: Destino` (`doomsday`, 12 figuras Vinyl-Toy).
  - **Piezas Anteriores preservadas al 100 % (4 packs):** `Reino Medieval` (`medieval`, restaurado íntegro en `public/models/*.glb`), `Mechas Orbitales` (`orbital`), `Legión Infernal` (`infernal`) y `Piedra Monumental` (`monumental`).
  - Selector rápido de 1 toque (`Nuevas Toy 3D` / `Piezas Anteriores`) en el menú principal y filtros (`Todos (9)` · `Nuevas Toy 3D (5)` · `Anteriores (4)`) en la Armería 3D, con Mix & Match libre entre cualquier par de ejércitos.
- **Verificado:**
  - `npm run blender:build -- --pack chunky_{orbital,infernal,monumental} all` + `validate_glb.mjs`: **24/24 GLB chunky OK** (todos ≤ 8.000 tris y `CC_CLEARANCE` OK).
  - `npm run typecheck` OK; `npm test` **121/121** (18 ficheros, incluyendo `tests/packs.test.ts` validando los 9 packs y los 60 manifiestos); `npm run build` OK (`1,82 s`).
  - QA Chrome headless (0 errores de consola): `overview`, `overview --keep-menu`, `phaseF`, `phone --mobile` (`y=0`, `doc=844=inner`, `cam drift=0.000`) y `phaseK` (`phaseK-chunky-orbital.png`, `phaseK-chunky-infernal.png`, `phaseK-chunky-monumental.png`, `phaseK-original-medieval.png`, `phaseK-mixmatch-duel.png`, `misplaced []`).
- **No verificado:** prueba en teléfono físico real (Safari iOS / Chrome Android); `git commit` / `git push` pendiente de confirmación del usuario.
- **Siguiente paso:** confirmar si deseas hacer `git commit` y `git push` para publicar el rediseño completo o hacer algún retoque adicional.

## CC-239 · Plan y estudio de casco en Blender (2026-12-16)

- [Plan de personajes y criterios de aceptación](review/cc-239.md). Consulta abierta en ADR-0010. Sin cambios en los ejércitos, el motor ni la UI de la app. Sin publicación.
- Material de revisión local en `~/.codex/visualizations/2026/12/16/01a27f71-911b-7091-85f8-3ff5e37440bd/`. Blender 5.2.2 en segundo plano ejecutó `estudio.py`, guardó `casco.blend`, exportó `casco.glb` y renderizó frente y tres cuartos. Se reabrió la fuente y se ejecutó `ligero.py` para generar `ligero.glb`. Ambos son estudios estáticos, ajenos al registro de personajes.
- `node montar.cjs` desde la raíz con la ruta del script, y `node revisar.mjs` con la URL local del visor. En Chrome headless, Three.js mostró 79.820 y 5.037 triángulos. Frente orientado a −Z, cambio de modelo, tres cuartos y malla revisados en capturas. Vista emulada de 390 × 844 sin desborde horizontal. El HTML conserva las referencias para comparación local.
- Se abrió el peón de partida de `doomsday-heroes` en Blender y se ejecutó `npm run assets:validate -- public/models/doomsday-heroes/pawn.glb` (OK, 6.640 triángulos, 8 clips). Esta validación corresponde al peón existente.
- `npm run typecheck`, `npm test` (121/121) y `npm run build` OK. Vite mantiene el aviso por tamaño de Three.js. Con `npm run dev -- --port 5199 --strictPort --host 127.0.0.1`, QA de la app sin cambios mediante `npm run qa -- overview` y `npm run qa -- capture --mobile` con `--url http://127.0.0.1:5199 --out qa-shots/cc-239`. Historial final `e4 d5 exd5`. Capturas revisadas sin errores de consola.
- **Pendiente** aprobar forma y materiales, reunir vistas faltantes y confirmar procedencia para producción. No se verificaron una figura nueva articulada, sus clips, integración en tablero ni rendimiento en dispositivo físico. Siguiente paso propuesto, modelar el Capitán completo y comparar su cara y su espalda con la referencia y la cámara de partida.

## CC-240 · Capitán América de cuerpo entero, estudio animado (2026-12-16)

- [Ficha de revisión, límites y regeneración](review/cc-240.md). Generador aislado en `tools/blender/packs/captain_study/` y fuente `assets/blender/review/captain-v1.blend`. Vista previa local en la subcarpeta `CC-240/` del directorio de visualizaciones indicado en CC-239. No se han cambiado `src/`, el registro de ejércitos ni `public/models/`.
- `npm run blender:build -- --pack captain_study pawn` con `CC_REVIEW_DIR` externo. Blender 5.2.2 creó y reabrió la fuente, corrigió caras duplicadas en la unión de paneles y verificó la malla guardada. `CC_CLEARANCE` OK en los nueve clips después de corregir la rodilla en Defeat. Revisión en Cycles con `tools/blender/packs/captain_study/review.py`.
- `npm run assets:validate -- <directorio-de-revisión>/captain-v1.glb --max-tris 225000` OK bajo el límite del estudio. Una malla, 20 huesos, pesos rígidos, 22 materiales, 209.420 triángulos, 9 clips sin desplazamiento de raíz. Huella `500bf3d6f618637c`. **No cumple el presupuesto del tablero**.
- `Capitan-3D.html` probado con Chrome local y Three.js. Acciones seleccionadas y posadas, reproducción, cámara y móvil emulado a 390 × 844 sin errores de consola. Muestreo de cada fotograma en Three.js con movimiento verificado en los nueve clips y coincidencia de las posiciones iniciales de huesos con Victory en 1 s. Vídeo local MP4 de 22,63 s revisado.
- `npm run typecheck`, `npm test` (121/121) y `npm run build` OK, con el aviso previo por tamaño del paquete Three.js. Con `npm run dev -- --port 5199 --strictPort --host 127.0.0.1`, QA de la aplicación existente mediante `npm run qa -- overview` y `npm run qa -- capture --mobile` con `--url http://127.0.0.1:5199 --out qa-shots/cc-240`. Capturas revisadas, historial final `e4 d5 exd5`. Estas pruebas corresponden al ejército anterior.
- Siguiente paso tras revisión visual del usuario, preparar una malla optimizada y resolver la transición del escudo hacia la espalda. No se han probado el Capitán en partida ni el rendimiento en teléfono físico. Sin publicación.

## CC-241 y CC-242 · Revisión del Capitán y primer rey (2026-12-17)

- [Revisión y comandos de regeneración](review/cc-241.md). Fuentes en `assets/blender/review/`, scripts en `tools/blender/packs/captain_study/` y entregables en las carpetas locales `CC-241/` y `CC-242/` de la ruta de CC-239. Se mantiene la fuente del Capitán v1 y su generador en el ZIP anterior. Sin cambios en los ejércitos, las reglas o los modelos públicos.
- `npm run blender:build -- --pack captain_study pawn` y `npm run blender:build -- --pack captain_study king` con `CC_REVIEW_DIR` por figura. Blender 5.2.2 reabrió ambas fuentes y renderizó las acciones en Cycles. Altura de pies verificada con CC_CLEARANCE. Tras corregir los roces de pulgar y casco, SHIELD_CHECK sin vértices dentro de la envolvente muestreada en Victory. Anclaje al fotograma 33 y saludo al 54.
- `npm run assets:validate` pasó en los GLB de estudio con límites propios. Capitán v2 con 246.817 triángulos, 28 huesos, 22 materiales, 9 clips, límite 300.000 y huella `d127302b4283ea12`. Iron Man v1 con 170.879 triángulos, 17 huesos, 10 materiales, 7 clips, límite 200.000 y huella `1292071671e22aea`. El primer intento del rey falló por los nombres de los materiales de facción, corregidos en king.py.
- `node tools/blender/packs/captain_study/check-poses.mjs` en ambos GLB verificó muestras finitas, movimiento, poses iniciales y continuidad de Idle a Victory en el Capitán. Visores HTML probados en Chrome local con Three.js en escritorio y móvil emulado a 390 × 844. Reproducción y selección de los 16 clips sin errores de consola. Vídeo del Capitán de 722 fotogramas, 24 fps, 720 × 900. Vista conjunta en Cycles con escalas originales.
- `npm run typecheck`, `npm test` (121 pruebas, 18 archivos) y `npm run build` OK, con el aviso por tamaño del paquete de Three.js. Con `npm run dev -- --port 5199 --strictPort --host 127.0.0.1`, se ejecutaron `npm run qa -- overview` y `npm run qa -- capture --mobile` con `--url http://127.0.0.1:5199 --out qa-shots/cc-241`. Capturas revisadas e historial `e4 d5 exd5` con el ejército existente.
- Ambos modelos exceden el presupuesto de juego. Sin pruebas de rendimiento en teléfono físico, integración ni publicación. Siguiente paso tras revisión del usuario, ajustar contactos y preparar versiones ligeras. Para la próxima figura hay referencia frontal de Doctor Doom.

## CC-243 · Doctor Doom, rey rival de estudio (2026-12-17)

- [Ficha, controles, procedencia y regeneración](review/cc-243.md). Generador aislado en `tools/blender/packs/doom_study/`, fuente `assets/blender/review/doom-v1.blend` y entrega local en la carpeta `CC-243/` de la ruta de CC-239. No se modificaron el juego, el registro de ejércitos ni los modelos públicos.
- `npm run blender:build -- --pack doom_study king` con `CC_REVIEW_DIR` externo. Blender 5.2.2 volvió a abrir la fuente y comprobó la malla, las imágenes empaquetadas y los nueve clips. Holgura de suelo correcta en todos. Renders frontal, estratégico, trasero, máscara, guante, conjuro, poses y comparación con Iron Man. El exportador advirtió del uso del primer muestreador para una textura combinada. GLB comprobado con un muestreador, mapas de color, normales y rugosidad/metalicidad presentes.
- `npm run assets:validate -- <directorio-de-revisión>/doom-v1.glb --max-tris 350000` OK para estudio, huella `66ee8a9b257cc15f`. Una malla de 324.028 triángulos, 41 huesos, 18 materiales. `node tools/blender/packs/captain_study/check-poses.mjs` verificó muestras, movimiento y pose de apertura. Visor local probado con Chrome, Three.js y móvil emulado a 390 × 844. Selección de nueve clips, reproducción, detalle y vista de la capa sin errores de consola. Vídeo local de 629 fotogramas a 24 fps.
- `npm run typecheck`, `npm test` (121/121) y `npm run build` OK al repetir sin renders simultáneos. El primer intento agotó los 60 s de la prueba de fuerza de CPU. Se conserva el aviso de Vite sobre el tamaño del paquete de Three.js.
- Con `npm run dev -- --port 5199 --strictPort --host 127.0.0.1`, las pruebas de la aplicación usaron `--url http://127.0.0.1:5199 --out qa-shots/cc-243`. `npm run qa -- all` se detuvo en `orb` tras los duelos y la cámara. `npm run qa -- orb` también falló por separado. El muestreo del alfil existente en c4 no registró un brillo inferior a 0,1. No se ejecutaron los escenarios posteriores de esa pasada. `npm run qa -- capture --mobile` OK por separado, historial e4 d5 exd5. Capturas revisadas. Este tablero continúa usando el ejército anterior.
- Siguiente paso tras revisión, preparar retopología y horneado para el presupuesto de 8.000 triángulos. El estudio no está optimizado ni probado en teléfono físico. Investigar por separado el brillo del alfil y el intervalo de muestreo de la prueba.

## CC-244 y CC-245 · Caballo y torre de estudio (2026-12-17)

- [Ficha, controles, procedencia y regeneración](review/cc-244.md). Fuentes `assets/blender/review/{wolverine,thor}-v1.blend`, generador `tools/blender/packs/hero_study/` y entregas locales en CC-244 y CC-245 bajo la ruta de CC-239. Se mantiene la revisión previa a la integración. Sin cambios en el tablero ni en modelos públicos.
- `npm run blender:build -- --pack hero_study knight` y equivalente para `rook` con CC_REVIEW_DIR externo. Blender 5.2.2 verificó suelo, reapertura, malla, imágenes empaquetadas y acciones. Renders en paralelo con Cycles y nueva pasada de Thor tras simplificar los biseles del casco. `npm run assets:validate -- <glb> --max-tris 400000` OK para estudio. Wolverine tiene 119.644 triángulos, Thor 341.692. Ambos exceden el límite de juego.
- `node tools/blender/packs/captain_study/check-poses.mjs` comprobó muestras de los 17 clips. `node tools/blender/packs/hero_study/check-motion.mjs` comprobó mandíbula, garras, salto, aterrizaje, retorno de Mjölnir, rayos y capa en los dos GLB. Visores con Three.js en Chrome de escritorio y emulación de 390 × 844, sin errores de consola. Vídeos H.264 a 24 fps de 507 y 588 fotogramas.
- `npm run typecheck`, `npm test` (121/121 en 18 archivos) y `npm run build` OK, con aviso de tamaño de Three.js. Con `npm run dev -- --port 5199 --strictPort --host 127.0.0.1`, pasaron `npm run qa -- overview` y `npm run qa -- capture --mobile`, ambos con `--url http://127.0.0.1:5199 --out qa-shots/cc-244`. Capturas revisadas con el ejército existente e historial e4 d5 exd5. No se repitió la suite completa ni se resolvió el escenario orb de CC-243.
- Siguiente paso tras revisión, reducir la geometría y hornear el detalle de placas, escamas, malla y garras. Revisar espacio entre casillas, contactos y rendimiento en teléfono físico antes de registrar las piezas.

## CC-246 · Wolverine v2 (2026-12-17)

- [Revisión de la postura y del rostro](review/cc-246.md). Se conservaron las dos fuentes y ambos GLB. La carpeta local CC-246 contiene el visor con foto y comparación v1, vídeo, imágenes de Cycles, retrato con pedestal y el archivo Wolverine-v2-Thor-v1.zip. La base aparece solo en el retrato. Se verificaron la integridad del ZIP y la coincidencia entre cada GLB y el binario incluido en su visor.
- `npm run blender:build -- --pack hero_study knight_v2` con CC_REVIEW_DIR, comprobación del suelo, reapertura de `assets/blender/review/wolverine-v2.blend`, revisión de malla, imágenes y acciones, y renders con `review.py`, `portrait.py` y `pair.py -- <carpeta> --v2 --lineup` correctos. `npm run assets:validate -- <carpeta>/wolverine-v2.glb --max-tris 400000` OK para estudio. 201.316 triángulos, 24 huesos, 14 materiales. No cumple el límite de juego.
- `check-poses.mjs` verificó los ocho clips y `check-motion.mjs` comprobó la mandíbula, las seis garras y la elevación de 0,235 con retorno a la altura de partida, además de los controles del martillo y la capa de Thor. Se revisó el HTML con Chrome en escritorio y a 390 × 844 emulados, sin errores de consola. Vídeo de 507 fotogramas a 24 fps. Las capturas del tablero sin cambios se documentan en CC-244.
- Siguiente paso tras revisión del usuario, decidir los ajustes de silueta y reducir la malla antes de las pruebas de espacio entre piezas, contactos del duelo y rendimiento físico. Sin publicación ni integración.
- Comprobación final de CC-246 con `npm run typecheck`, `npm test` (121 pruebas en 18 archivos) y `npm run build` correcta. Se mantiene la advertencia por tamaño del paquete de Three.js.

## 17 de diciembre de 2026 · CC-247 y CC-248 · Iron Man v2 y Leyendas

- Se conservan las dos versiones de Iron Man. En `assets/blender/review/iron-v2.blend` el casco completo mide el 80 % en cada eje respecto de v1. El cuello, cuerpo y siete clips se conservan. Se generó con `npm run blender:build -- --pack captain_study king_v2` y `CC_REVIEW_DIR` en la carpeta local CC-247. Se revisó el GLB de estudio de 170.879 triángulos, las poses, la comparación y el visor de escritorio y móvil emulado.
- **Inicio → Leyendas → Equipar** activa los dos bandos en Nexo. También se ofrece en la Armería. Se mantienen los otros nueve ejércitos y la selección por defecto. El registro incorpora los modelos de Capitán América, Wolverine, Thor e Iron Man para las blancas y Doctor Doom para las negras. Cubren 14 de las 32 casillas iniciales ocupadas. Los otros siete roles usan Multiverso: Destino.
- Se ejecutó `npm run blender:build -- --pack legends` con las cinco piezas y `npm run assets:validate -- public/models/legends/<pieza>.glb` para cada una. Las cinco fuentes reabrieron en Blender 5.2.2 con las texturas empaquetadas, los pesos y las pistas correctas. Se revisaron las 43 animaciones con `check-poses.mjs`, las garras, el salto y el martillo con `check-motion.mjs` y la alineación con `legends/review.py`. El [contrato](ASSET_CONTRACT.md#leyendas--cc-247-y-cc-248--17-de-diciembre-de-2026) recoge cifras y pasos. El exportador avisó del muestreador compartido. Se comprobó un único muestreador en cada GLB y mapas separados de color y metal/rugosidad.
- Con `npm run dev -- --port 5199 --strictPort --host 127.0.0.1` y `npm run qa -- <escenario> --pack legends --gpu --url http://127.0.0.1:5199` se probaron los cinco modelos en viewer (Doom con `--piece king --faction b`), overview, capture --mobile, cancel, castle, kingduel y legends en escritorio y móvil emulado. Capturas en `qa-shots/cc-248/`. El rey capturó en e4. El enroque terminó sin actores desplazados. El escenario legends prueba el acceso desde inicio, Nf3 y Rxh6 con Mjölnir en vez de la roca. Se verificaron los dos visores locales y el render conjunto en las carpetas CC-247 y CC-248 de visualizaciones.
- En `perf --pack legends --gpu` a 1366 × 900 en Chrome local, Apple M5, se registraron 203 llamadas de dibujo y 307.436 triángulos con el escenario. Se midieron 60 fps en reposo, primer plano y duelo de dama, y 58,8 fps en el duelo del caballo con un fotograma de 83,3 ms. Es una muestra puntual. No se midieron teléfonos físicos.
- La ejecución general de `npm run qa -- all --gpu` con el ejército predeterminado se detuvo en `orb`, como en CC-243. El pulso de reposo reescribía el brillo durante la derrota. Ahora el material del defensor cede ese control al duelo desde el impacto. Tras el arreglo, `npm run qa -- orb --gpu` pasó por separado con el ejército inicial y con `--pack legends`, con un mínimo de 0,02 y sin actores ocultos al terminar. No se repitió la batería visual completa. `npm run typecheck`, `npm test` (122 de 122, 18 archivos), `npm run build` y `git diff --check` correctos. Vite mantiene el aviso de tamaño de Three.js.
- Próximo paso propuesto para revisión local, preparar los alfiles blancos a partir de la referencia elegida y completar la dama blanca, los peones, caballos, alfiles, torres y dama negros. Revisar de nuevo los duelos y el rendimiento en dispositivos físicos antes de distribuir. Sin publicación.

## 17 de diciembre de 2026 · CC-249 · Doctor Strange, alfil en revisión

- [Ficha de revisión y regeneración](review/cc-249.md). Se modeló en Blender a partir de la referencia frontal facilitada por el usuario. La espalda de la capa, sus bordados y la coreografía son interpretaciones. Se conserva la fuente editable en `assets/blender/review/strange-v1.blend`. La carpeta local de visualizaciones CC-249 incluye GLB, manifiesto, visor autónomo con comparación, vídeo, imágenes y ZIP. No se modificaron el registro, el tablero ni los modelos de juego para CC-249.
- `npm run blender:build -- --pack hero_study bishop`, reapertura en Blender 5.2.2 y renders con `hero_study/review_bishop.py` correctos. Las imágenes de los materiales están empaquetadas. El modelo tiene 393.416 triángulos, 36 huesos y 26 materiales. Se comprobaron los apoyos de cada fotograma en Blender. `npm run assets:validate -- <directorio-de-revisión>/strange-v1.glb --max-tris 400000` correcto con la excepción de presupuesto para **estudio**, huella `61aab5a08f192e8a`, 19.949 KiB. El tablero conserva el límite de 8.000 triángulos.
- `check-poses.mjs` comprobó 329 poses de los ocho clips del GLB y `check-bishop.mjs` comprobó orientación, dedos, giro del sello, escudo, aterrizaje, capa, portal y rayo en Three.js. Se verificaron en Chrome los ocho clips, el avance manual, la reproducción y las vistas de detalle en escritorio y móvil emulado. Vídeo local generado con 530 fotogramas a 24 fps, H.264, 720 × 900. ZIP comprobado con `unzip -t`.
- `npm run qa -- overview --gpu --url http://127.0.0.1:5199 --out qa-shots/cc-249` correcto con el servidor de desarrollo existente. Se revisó la imagen del tablero actual. La figura se comprueba por separado en el visor. No se probó en teléfono físico ni se midió el rendimiento de esta escultura en partida.
- `npm run typecheck`, `npm run build` y `git diff --check` correctos. Vite mantiene el aviso por tamaño de Three.js. En las dos ejecuciones de `npm test` pasaron 121 de 122 pruebas. La partida de IA de `tests/ai-search.test.ts:52` superó los 60 segundos, también al aislarla con `npm test -- tests/ai-search.test.ts -t "plays stronger"`. No se cambió la IA ni el límite de tiempo.
- Siguiente paso tras la revisión artística del usuario, preparar una malla ligera y adaptar el alcance y las señales del hechizo a los duelos. Estudio local sin integrar ni publicar. Revisar el tiempo de la prueba de IA por separado.

## CC-250 · Doctor Strange en Leyendas · 2026-12-17 · Hecho

- Los alfiles blancos de c1 y f1 usan Strange. Se activa desde Inicio → Leyendas → Equipar o eligiendo Leyendas para las blancas en la Armería. Se conservan el alfil negro y los otros cinco roles compartidos con Destino. Las seis figuras de Leyendas ocupan 16 casillas iniciales. El estudio aprobado permanece en `assets/blender/review/strange-v1.blend`.
- El generador de `tools/blender/packs/legends/` produce `assets/blender/legends/bishop.blend`, `public/models/legends/bishop.glb` y el manifiesto. El GLB tiene 7.817 triángulos incluida la base, 1.343.088 bytes, 36 huesos, tres materiales y ocho clips. Se simplificó la geometría y se trasladó detalle al atlas. El [contrato](ASSET_CONTRACT.md) recoge los marcadores y las huellas SHA-256 recalculadas sobre los archivos de juego.
- Se ejecutaron `npm run blender:build -- --pack legends bishop`, `npm run assets:validate -- public/models/legends/bishop.glb`, `node tools/blender/packs/captain_study/check-poses.mjs public/models/legends/bishop.glb` y `node tools/blender/packs/hero_study/check-bishop.mjs public/models/legends/bishop.glb`. Los ocho clips, el mandala, la orientación, los apoyos y la capa pasaron la revisión. El script `legends/review.py` reabrió las seis fuentes en Blender 5.2.2 y comprobó pesos, texturas y pistas. El haz sigue la mano y se ajusta al objetivo del duelo.
- Con el servidor de desarrollo en 127.0.0.1:5199 se ejecutó `npm run qa -- strange --gpu --url http://127.0.0.1:5199 --pack legends` en escritorio y con `--mobile`. Los clics en el tablero produjeron `1.e4 e5 2.Bc4 Bc5 3.Bxf7+ Ke7 4.Bxg8 Kf8 5.Bxh7` con portal, proyectil y levitación, sin forzar variantes ni dejar actores desplazados. También pasaron overview, viewer --piece bishop, bishopduel, orb y cancel. Imágenes en `qa-shots/cc-250/`. Vídeo local de Chrome en la carpeta de visualizaciones CC-250, `Strange.mp4` de 18,83 s, sin audio, decodificado con FFmpeg.
- `npm run typecheck`, `npm test` (123/123), `npm run build` y `git diff --check` correctos. Vite mantiene el aviso de tamaño de Three.js. El móvil se probó en emulación. Siguiente paso, medir el rendimiento en un teléfono físico antes de ajustar la calidad. Revisión local sin publicar.

## CC-251 · Reina blanca, estudio de efectos · 2026-12-18 · Parcial

- [Ficha de revisión](review/cc-251.md). Falta una referencia de Sue Storm facilitada por el usuario. Prisma es una figura original para ensayar la invisibilidad y los campos de fuerza. Esta tarea deja intactos el registro, el tablero y los modelos públicos. La fuente de revisión está en `assets/blender/review/prisma-v1.blend`. La carpeta de visualizaciones CC-251 contiene GLB, manifiesto, renders, escena animada de Blender, visor autónomo y vídeo en silencio.
- `npm run blender:build -- --pack hero_study prisma`, `npm run assets:validate -- "$CC_REVIEW_DIR/prisma-v1.glb" --max-tris 400000` y `node tools/blender/packs/captain_study/check-poses.mjs "$CC_REVIEW_DIR/prisma-v1.glb"` correctos. Se verificaron 173.078 triángulos, 16 materiales, 24 huesos de peso rígido y nueve clips de estudio. `prisma-review.py` y `prisma-scene.py` reabrieron la fuente. La escena de efectos abrió en Blender 5.2.2 con seis segmentos en la secuencia, texturas empaquetadas y escalas del campo verificadas.
- `node tools/blender/packs/hero_study/prisma-pack.mjs` generó el visor. Se probaron las nueve poses, la orientación, la reproducción y el encuadre en Chrome local con emulación móvil. Vídeo del visor de 291 fotogramas a 24 fps. Sin pruebas en teléfono físico. Se ejecutó `npm run qa -- overview --gpu --url http://127.0.0.1:5199 --out qa-shots/cc-251` y se revisó la captura.
- `npm run typecheck` y `npm run build` correctos con el aviso existente sobre el tamaño de Three.js. En la primera ejecución de `npm test` la prueba de IA de `tests/ai-search.test.ts:52` superó los 60 segundos. Al repetir sin render simultáneo pasaron 123/123 sin modificar pruebas ni límites. Siguiente paso pendiente de la referencia visual, preparar y presentar el estudio de la reina solicitada antes de cualquier integración.

## CC-252 · Sue Storm · 2026-12-18 · Revisión artística

- Con la referencia aportada se completó el estudio pendiente de CC-251. [Ficha y pasos de regeneración](review/cc-252.md). Se modeló en Blender la figura de Sue con pelo, chaqueta y dedos articulados. La cara y las proporciones siguen el estilo de miniatura de Leyendas. Se interpretaron el perfil y la parte posterior. La foto está incluida en la comparación del visor local. No se modificaron el juego, el registro de ejércitos ni los archivos públicos durante esta tarea.
- Fuente en `assets/blender/review/sue-v1.blend`, generador en `tools/blender/packs/hero_study/sue.py`. Se reutilizaron los tiempos y efectos de Prisma y se adaptaron los scripts de revisión. La carpeta local CC-252 contiene `Sue-3D.html`, `Sue-FX.blend`, GLB, manifiesto, imágenes, vídeo sin sonido de 291 fotogramas y archivo ZIP verificado con `unzip -t`.
- `npm run blender:build -- --pack hero_study sue`, `npm run assets:validate -- "$CC_REVIEW_DIR/sue-v1.glb" --max-tris 400000`, `check-poses.mjs` y `check-sue.mjs` correctos. 313.846 triángulos, 34 huesos, 22 materiales y nueve clips. Se verificaron apoyos, pose de mano, pelo, chaqueta, movimiento y aterrizaje. Blender avisó sobre el atributo de color en materiales que no lo utilizan. Se confirmó COLOR_0 en la piel. Fuente y escena de efectos reabiertas en Blender 5.2.2. Los campos se activan en sus marcas. El GLB contiene los gestos y la geometría. La transparencia y las luces se calculan en el visor o en la escena de efectos.
- `prisma-pack.mjs --sue` y captura del visor en Chrome local correctos. Se revisó la comparación con la imagen, los efectos y la reproducción en escritorio y el encuadre en móvil emulado. Sin comprobación en teléfono físico. Se verificó el tablero actual en `qa-shots/cc-252/overview.png` con `npm run qa -- overview --gpu --url http://127.0.0.1:5199 --pack legends --out qa-shots/cc-252`.
- `npm run typecheck`, `npm test` (123/123), `npm run build` y `git diff --check` correctos. Vite mantiene el aviso por tamaño de Three.js. Tras la revisión del usuario, quedará pendiente optimizar a 8.000 triángulos incluida la base y adaptar los efectos al tablero antes de integrar la reina blanca.

## CC-253 · Sue Storm en Leyendas · 2026-12-18

- Aprobado el estudio CC-252. La reina blanca se incorpora a Leyendas. Las 16 blancas y Doom usan los siete modelos nuevos. Los otros cinco roles negros conservan las figuras de Destino. [Partida de revisión y publicación](review/cc-253.md).
- Se generaron `assets/blender/legends/queen.blend`, `public/models/legends/queen.glb` y su manifiesto con `npm run blender:build -- --pack legends queen`. La figura pasó de 313.846 a 7.604 triángulos incluida la peana, de 22 a 3 materiales y de 17.407.376 a 1.237.484 bytes. Conserva los 34 huesos y nueve clips. Blender avisó de varios nodos para una textura. Se comprobó un único sampler en el GLB y se inspeccionó el aspecto en Three.js.
- `npm run assets:validate -- public/models/legends/queen.glb` correcto. Se validaron los otros seis GLB. `legends/review.py` reabrió las siete fuentes de tablero en Blender y verificó pesos, texturas y clips. `captain_study/check-poses.mjs` comprobó 2.341 poses en los siete modelos, 415 de Sue. `hero_study/check-sue.mjs` comprobó orientación, dedos, pies, chaqueta, pelo, elevación y aterrizaje en la fuente de revisión y el GLB optimizado.
- El velo y los campos comparten el efecto del visor, con geometría simplificada para la partida. El orden de captura es Paso invisible, Campo de fuerza e Impulso cinético. Se conserva la peana, se desactiva la sombra del cuerpo durante el velo y se ajustó el encuadre para dejar visible la cara. El escudo defensivo sigue la mano en Block. La captura sigue bajo la autoridad del motor.
- En `npm run dev -- --port 5199 --strictPort --host 127.0.0.1`, las pruebas `npm run qa -- sue --gpu --url http://127.0.0.1:5199 --pack legends` y su variante `--mobile` completaron las tres capturas con los poderes activos y sin efectos residuales. También pasaron suecancel, viewer --piece queen, overview, cancel, queenduel y capture --mobile. Deshacer y saltar durante el velo, intentar cerrar dos veces el duelo y usar movimiento reducido dejaron la posición correcta. Capturas en `qa-shots/cc-253/`. Vídeo local `Sue-Storm.mp4` de 17,8 s a 1366 × 946 sin audio, grabado en Chrome y comprobado con FFmpeg.
- `npm run typecheck`, `npm test` (124/124 en 18 archivos) y `npm run build` correctos. Vite mantiene el aviso por tamaño de Three.js. Se probó la compilación local con Vite Preview en Chrome en escritorio y móvil emulado, equipando Leyendas desde Inicio y abriendo Dos jugadores. Se verificaron la carga de los siete modelos y la ausencia del puente de pruebas. Los siete archivos integrados coinciden byte a byte con los del ZIP local `Crown-Clash-CC253.zip`. La distribución de prueba contiene 82 archivos y ocupa 11.508.773 bytes comprimidos.
- `npm run qa -- all --gpu --frames 0.2 --url http://127.0.0.1:5199` pasó los duelos de las seis piezas, las secuencias de Sue y Strange, cámara, brillo del alfil y oclusión. Se detuvo en cpu al buscar el antiguo botón «Contra la máquina». Se actualizaron los selectores de prueba y pasó cpu por separado. También pasaron modes, castle, promotion y legends con el nuevo ejército. La promoción g8=Q dejó dos instancias visibles, en d1 y g8. No se repitió la batería visual completa de principio a fin.
- `npm run qa -- perf --pack legends --gpu --url http://127.0.0.1:5199` en Chrome con Apple M5, 1366 × 900. Se midieron 60 fps en reposo con 32 piezas, 60 durante el velo, 60 durante el campo y 59,8 durante el impulso, sin tomar capturas durante la medición. En el duelo de caballo se midieron 59 fps con un fotograma de 83,3 ms. El resultado depende del dispositivo. Pendiente comprobar teléfono físico.
- `git diff --check` y `node --check tools/qa/capture.mjs` correctos. Sin commit ni publicación. Antes de publicar, completar la comprobación visual, revisar los archivos sin seguimiento si se distribuye desde Git, verificar permisos de uso según ADR-0010 y acordar alojamiento y autorización. La web actual funciona con las cinco clases negras pendientes de rediseño.

## CC-254 · Bruja Escarlata · 2026-12-18 · Revisión artística

- Estudio de reina negra según la referencia frontal aportada. [Ficha de revisión, marcadores y regeneración](review/cc-254.md). Fuente en `assets/blender/review/scarlet-v1.blend`. La figura, el escudo, el proyectil, los remolinos y el sello se generaron en Blender. El visor independiente suma luces y partículas. El perfil y la espalda son interpretaciones. Sin cambios en los modelos públicos ni en el registro del juego.
- `npm run blender:build -- --pack hero_study scarlet`, `npm run assets:validate -- "$CC_REVIEW_DIR/scarlet-v1.glb" --max-tris 400000`, `check-poses.mjs` y `scarlet-check.mjs` correctos. 339.960 triángulos, 47 huesos, 32 materiales y 399 poses en nueve clips. Pese al aviso del exportador sobre los materiales que no usan color de vértice, se comprobó COLOR_0 en la piel. Se verificaron orientación, movimiento de dedos, pelo, capa, vuelo, giros, escudo, orbes y sello.
- `scarlet-review.py` reabrió la fuente en Blender 5.2.2, validó pesos y texturas, renderizó seis vistas y preparó `Scarlet-Anima.blend`. Se reabrió la secuencia de 399 fotogramas a 24 fps y se verificó la activación de los efectos. `prisma-pack.mjs --scarlet` generó el visor. Se probaron en Chrome las nueve animaciones, el acercamiento al rostro, la comparación y el encuadre móvil emulado. Se grabó y verificó con FFmpeg un vídeo de 428 fotogramas, 17,83 s, sin audio. El ZIP de 15 archivos se verificó y el GLB incrustado coincide con la exportación.
- Pasaron `npm run typecheck`, `npm test` (124/124), `npm run build`, `git diff --check` y `npm run qa -- overview --gpu --url http://127.0.0.1:5199 --pack legends --out qa-shots/cc-254`. Vite mantiene el aviso de tamaño de Three.js. Se revisó el tablero sin la nueva figura. El estudio de alta resolución requiere WebGL 2 para el visor. Sin prueba en teléfono físico. Siguiente paso tras aprobación, optimizar a 8.000 triángulos incluida la peana y adaptar los poderes a los duelos de la reina negra.

## CC-255 · Bruja Escarlata en Leyendas · 2026-12-18

- Se conserva el estudio aprobado de CC-254 y se incorpora su versión de tablero como reina negra de Leyendas en d8. Sue sigue en d1. Las otras colecciones mantienen sus modelos. Fuentes, cifras, marcadores de sincronización y regeneración en `docs/ASSET_CONTRACT.md`.
- `npm run blender:build -- --pack legends scarlet`, `npm run assets:validate -- public/models/legends/scarlet.glb`, `check-poses.mjs`, `scarlet-check.mjs` y `tools/blender/packs/legends/review.py` correctos. Blender reabrió las ocho fuentes de juego. Reina negra con 7.849 triángulos incluida la peana, 47 huesos, 3 materiales, 9 clips, 399 poses y 1.538.556 bytes. El exportador advirtió sobre la combinación de nodos de textura. Se comprobó un único sampler y los mapas de emisión, color y superficie del GLB en Three.js.
- Con el servidor de desarrollo en 127.0.0.1:5199, `npm run qa -- scarlet --gpu --url http://127.0.0.1:5199 --pack legends` y su variante `--mobile` completaron e4 e5 d4 Qh4 Qd3 Qxe4+ Be2 Qxg2 Qg3 Qxg3 hxg3. Sin piezas desplazadas. Se comprobaron los tres ataques, el bloqueo y la derrota. Se adelantó Victory al fundido del rival para que el vuelo de llegada no lo interrumpiera. Las dos vistas registraron Victory en las tres capturas.
- También se probaron los escenarios overview, capture --mobile, viewer --piece queen --faction b, sue, suecancel y queenduel. Capturas en `qa-shots/cc-255/`. Vídeo de la partida en pantalla de 1366 × 946, sin audio. El móvil se emuló en Chrome a 390 × 844. No se midieron FPS en hardware móvil ni se ejecutó la batería visual completa.
- `npm run qa -- scarletcancel` detectó que Victory podía dejar activo el sello con movimiento reducido. Se corrigió el retorno a Idle y se repitió la prueba con éxito en los tres casos (deshacer, saltar y movimiento reducido). Pasó también suecancel.
- Pasaron `npm run typecheck`, `npm test` (125/125), `npm run build`, `node --check tools/qa/capture.mjs` y `git diff --check`. Una ejecución simultánea con grabación agotó los 60 segundos de la prueba de fuerza de la CPU. La suite final se ejecutó sola en 48,89 segundos sin cambiar los límites. Permanece el aviso de Vite sobre el tamaño de Three.js. Se abrió la compilación local desde la portada y se verificó la carga de los ocho modelos. ZIP CC255 local comprobado, 83 archivos. Sin publicación ni commit.
- Siguiente paso artístico sugerido, revisar los peones negros. Aún se usan cuatro clases de Destino para las 14 piezas negras restantes. Mantener la revisión de permisos antes de distribuir.

## CC-256 · Doombot · 2026-12-18 · Revisión artística

- Variante mecánica de la referencia aportada para Doctor Doom. Casco y coraza verdes, dos cañones de antebrazo y cuatro propulsores. [Ficha y comandos de regeneración](review/cc-256.md). Fuente de Blender en `assets/blender/review/doombot-v1.blend`. Estudio independiente, sin tocar el registro ni los recursos públicos.
- Pasaron `npm run blender:build -- --pack doom_study bot`, `npm run assets:validate -- "$CC_REVIEW_DIR/doombot-v1.glb" --max-tris 300000`, `check-poses.mjs` y `bot-check.mjs`. Se corrigió el apoyo de las toberas en la pose de enlace. El estudio HD tiene 204.671 triángulos, 11 materiales, 35 huesos y nueve clips a 24 fps. Se verificaron los proyectiles y el vuelo en Three.js.
- Blender 5.2.2 reabrió la fuente y la escena de 397 fotogramas. `bot_review.py` y `bot_lineup.py` generaron vistas individuales y de grupo. `prisma-pack.mjs --doombot` preparó el visor independiente. Se grabó el vídeo del visor con las nueve acciones y el vuelo ralentizado para enseñar el dorso. Los destellos y el apagado de luces se añaden en el visor.
- Pasaron `npm run typecheck`, `npm test` (125/125), `npm run build` y `git diff --check`. Sigue el aviso de tamaño de Three.js. Se revisó el tablero sin cambios con `npm run qa -- overview --gpu --url http://127.0.0.1:5199 --pack legends`. Se probó el visor en Chrome con tamaño de escritorio y móvil emulado. Sin mediciones en teléfono real. Siguiente paso tras aprobación, crear la versión ligera de peón negro de Leyendas y comprobar el coste de las ocho instancias.

## CC-257 · Doombots en Leyendas · 2026-12-18

- Los ocho peones negros de Leyendas usan el Doombot aprobado en CC-256. La derivación corrige la unión de una placa de cadera y conserva el estudio HD intacto. Los ocho comparten geometría, mapas y clips, con esqueleto y reproducción independientes. Caballos, alfiles y torres negros siguen usando Destino. En total, nueve modelos propios de Leyendas cubren 26 de las 32 figuras iniciales.
- Pasaron `npm run blender:build -- --pack legends doombot`, `npm run assets:validate -- public/models/legends/doombot.glb`, `check-poses.mjs`, `bot-check.mjs` y la reapertura de las nueve fuentes en Blender 5.2.2 con `tools/blender/packs/legends/review.py`. El modelo de juego pasa de 204.671 a 7.769 triángulos con peana y ocupa 1.103.632 bytes. Son 35 huesos, tres materiales y 397 poses comprobadas en nueve clips. Pese al aviso de Blender al combinar texturas, se verificaron los mapas de color, emisión y propiedades de superficie empaquetados en el GLB.
- Con `npm run dev -- --port 5199 --strictPort --host 127.0.0.1`, pasaron `npm run qa -- doombot --gpu --url http://127.0.0.1:5199 --pack legends` y su variante `--mobile`. Secuencia d4 e5 c3 exd4 Nf3 dxc3 a3 cxb2 Bxb2. Los cuatro propulsores se activaron en Move. Attack disparó un proyectil verde y Throw dos. También se observaron Idle, Bash, Victory, Block, Hit y Defeat. Sin piezas desplazadas. Capturas en `qa-shots/cc-257/`, vídeo local de 23,53 s a 1366 × 946 sin audio.
- Pasaron botcancel (deshacer y saltar dos veces durante el disparo, movimiento reducido y captura al paso), overview, capture --mobile y viewer --piece pawn --faction b. En la vista inicial de escritorio se registraron 143 llamadas de dibujo y 328.437 triángulos, frente a 175 y 314.477 en CC-255. La geometría total aumenta frente al anterior peón de Destino. La vista móvil se emuló en Chrome, sin medición de rendimiento en teléfono físico.
- Pasaron `npm run typecheck`, `npm test` (126/126), `npm run build`, `node --check tools/qa/capture.mjs` y `git diff --check`. Vite mantiene el aviso por el tamaño de Three.js. Se abrió la compilación local desde la portada y se comprobó la carga de los nueve modelos de Leyendas. El ZIP CC257 local contiene 84 archivos y los nueve GLB coinciden con los originales de juego. Sin publicación ni commit.
- La comprobación de la Bruja Escarlata omitió un ataque breve al grabar en paralelo. Pasaron scarlet y cancel por separado. Se repitió también la grabación independiente y se preparó una repetición de 17 s a cámara lenta a partir de los fotogramas de la partida.
- Se ejecutó `npm run qa -- all --gpu --url http://127.0.0.1:5199` por tramos. La primera pasada se interrumpió al muestrear el brillo del orbe. Pasó dos veces al repetirlo (mínimo 0,02). Se reanudaron los escenarios con el mismo arnés y selección de casos restantes. Se corrigieron en las pruebas el nombre del ganador («Victoria de Negras»), la navegación a Retos, la consulta del aviso de tablas y el cierre del menú tras revisar perfiles. Pasaron mate, screens, phaseD y la revisión de los demás escenarios, incluido legends. Se ejecutó phone con --mobile. Sin una segunda ejecución completa en un solo proceso.
- Siguiente paso sugerido, revisar el diseño de los caballos negros antes de sustituirlos. Pendiente medir el rendimiento en dispositivo móvil y revisar permisos de distribución antes de publicar.

## CC-258 a CC-261 · Guardia de Doom, Inicio e Isla del Nexo · 2026-12-18

- CC-258. El Lancero (caballo), el Oráculo (alfil) y el Bastión (torre) son diseños propios derivados de la referencia de Doom. Se presentó la vista 3D del estudio antes de equiparlos. Las tres piezas de juego tienen 7.619, 7.902 y 7.618 triángulos respectivamente y ocho clips por modelo. Se corrigieron la punta de la lanza, el vínculo de la almena a la bota y los acabados del manto y el cinturón del Oráculo.
- Se ejecutaron `npm run blender:build -- --pack doom_study lancer bastion oracle` y `npm run blender:build -- --pack legends lancer bastion oracle`. Se validaron los seis GLB con `npm run assets:validate --` (límite de 300.000 solo en estudio), `check-poses.mjs` y `guard-check.mjs`. En el conjunto de juego se revisaron 935 poses. Se reabrieron las doce fuentes en Blender. [Guía de revisión y reproducción](review/cc-258.md). Se probaron los 24 clips en el visor HD de escritorio y el visor de las piezas optimizadas en formato móvil.
- CC-259 y CC-260. Las [tres referencias generadas](review/cc-259/README.md) guiaron el diseño de Inicio, Armería, Retos, Perfil, Ajustes, configuración de partida y navegación móvil. La ilustración de portada es independiente de las figuras de Blender que muestra la Armería. Equipar selecciona los dos bandos de Leyendas y el Nexo. Se respetan los ajustes guardados. La escena combina un fondo de palacio con tablero de mármol, arcos y faroles en 3D. Las láminas de referencia y los estudios HD quedan fuera de la descarga de juego.
- CC-261. Leyendas cubre las 32 figuras iniciales con doce modelos. Los seis nuevos puestos tienen dos variantes de ataque por clase, con efectos sincronizados a lanza, orbe y guanteletes. Se ajustó la cámara de Falla sísmica al ancho disponible y se añadió una prueba de proyección con el acercamiento de impacto. Las reglas continúan a cargo de chess.js.
- Con `npm run dev -- --port 5199 --strictPort --host 127.0.0.1` se ejecutó `npm run qa -- guard --pack legends --gpu --url http://127.0.0.1:5199` en escritorio y con `--mobile`. Se comprobaron seis capturas y el retorno a la posición final. También pasaron overview, capture --mobile, legends y viewer --faction b para knight, bishop y rook. Capturas locales en `qa-shots/cc-258/`. El tablero inicial de escritorio registró 116 llamadas de dibujo y 300.679 triángulos. Vídeo local de 34,73 s en 1366 × 946 sin audio.
- Comprobaciones finales. Pasaron `npm run typecheck`, `npm test` (129/129 en 18 archivos), `npm run build` y la repetición móvil de guard tras ampliar el encuadre. En una ejecución anterior, una prueba de búsqueda de la IA agotó el tiempo mientras Blender renderizaba. La suite pasó por separado sin cambiar los límites. Vite mantiene el aviso por el tamaño del paquete de Three.js. Se probó la compilación local en Chrome en 1366 × 900 y 390 × 844, incluidos el acceso desde Inicio, las pantallas, los poderes en Armería y la carga de los doce modelos en partida. Se comprobó el contenido del ZIP.
- Pendiente medir el rendimiento en teléfonos físicos y comprobar los permisos de distribución de las referencias antes del lanzamiento comercial. La prueba móvil usa emulación. Para repetir los duelos, ejecutar `npm run qa -- guard --pack legends --gpu --url http://127.0.0.1:5199 --mobile` con el servidor local activo.

## CC-262 a CC-264 · Móvil y variantes de contenido · 2026-12-18

- CC-262. Inicio difiere Three.js y los GLB. En la prueba de entrada pasó de un lienzo y seis modelos a cero de ambos. Al jugar, el tablero se suspende detrás del menú y se reactiva al volver. Se reutilizan las reflexiones de la escena y los resultados de chess.js que consulta el reloj. Los materiales transparentes se preparan antes del primer duelo. En calidad media, las sombras en reposo se actualizan a 20 Hz y durante la acción se actualizan en cada cuadro.
- El tablero inicial de Leyendas en el Nexo mantuvo 116 llamadas de dibujo y 300.679 triángulos. La misma ruta pasó de 139 a 70 geometrías y de 118 a 79 texturas registradas por el renderizador. Los programas precalculados subieron de 32 a 42. Son recuentos de recursos, no medidas de memoria. Las fuentes y GLB de Blender no cambiaron.
- En `npm test -- tests/mobile.test.ts tests/playback.test.ts --reporter=verbose --silent=false`, 72 modelos, 572 clips y 19.480 muestras de posición, escala y rotación dieron una diferencia máxima de cero. Quedan 30.244 de los 42.831 canales originales tras omitir los que repiten la pose de reposo. También se probaron las transiciones y la liberación de acciones inactivas.
- CC-263. Con `npm run build:qa`, `npm run preview:qa` y `npm run qa -- responsive --gpu --url http://127.0.0.1:5200 --sizes 568x320,844x390,320x568,390x844,768x1024,1024x768` se probaron Inicio, IA, reglas, ayuda, créditos, Retos, Perfil, Ajustes, Armería, cambio y creación de perfil, partida y panel móvil. Se comprobó la pausa y reanudación del renderizado.
- En el servidor de desarrollo del puerto 5199 pasaron `npm run qa -- <escenario> --gpu --mobile --touch --pack legends` con overview, capture, cancel y castle. Se probó overlays en los seis tamaños y también a 1366 × 900 en escritorio, con pista, portal, promoción, resultado y repetición. Se corrigieron los solapamientos del tablero y los relojes. La compilación de QA también pasó guard con las seis capturas especiales. Capturas locales en `qa-shots/cc-262/`.
- CC-264. Los [ejemplos](CONTENT.md) explican cómo heredar una edición, sustituir un rol por bando y reutilizar el decorado con otros materiales y luces. Las listas, los selectores y la validación de los identificadores se generan desde cada catálogo.

### Medición de referencia

Se comparó `ae3f98e` con la optimización en Chrome a 390 × 844, densidad de pantalla 2, perfil medio, GPU Apple M5 Metal, sincronización vertical y CPU ralentizada seis veces. Se usó `npm run qa -- perf --url http://127.0.0.1:5200 --mobile --touch --cpu 6 --gpu --pack legends` con la compilación de QA. Son medias de FPS de una ejecución por versión. La carga del equipo influye en el resultado.

| Situación | Antes | Después |
| --- | ---: | ---: |
| 32 figuras en reposo | 58,0 | 59,2 |
| Primer plano | 56,8 | 60,0 |
| Duelo de caballo | 34,3 | 56,4 |
| Duelo de reina | 45,0 | 58,6 |
| Invisibilidad | 52,2 | 57,8 |
| Campo de fuerza | 36,7 | 53,9 |
| Pulso de Sue | 33,6 | 53,6 |

El peor percentil 95 del tiempo entre cuadros pasó de 83,3 a 33,3 ms. Aún hubo un cuadro de 183,3 ms en la carga del caballo. La emulación conserva la GPU del Mac. Queda medir una partida larga en Android e iOS físicos, con rotación, cambio de colecciones y comprobación de temperatura.

### Verificación de entrega

Pasaron `npm run typecheck`, `npm test` (134 pruebas en 20 archivos), `npm run build`, `npm run build:qa`, las comprobaciones sintácticas de los dos scripts de QA y `git diff --check`. Vite advierte del tamaño de Three.js, que ahora se carga bajo demanda. La última compilación de QA pasó mate en móvil con rendición y deshacer, y overlays en escritorio. La distribución de producción se abrió en Chrome local a 1366 × 900 y 390 × 844. Se verificaron la navegación, las tres habilidades en Armería, los doce modelos de Leyendas en partida y la ausencia del puente de depuración. El ZIP de distribución local superó la comprobación de integridad.
