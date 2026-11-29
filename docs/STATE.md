# Estado vivo y verificación del proyecto

Actualizado: 2026-11-29 (reina de F2 cerrada). Este documento separa **verificado** (con comando o captura) de **no verificado**.

## Entorno verificado (Mac del usuario)

- Node v24.18.0. Blender 5.2.2 LTS en `/Applications/Blender.app`, accesible con `tools/blender/run.sh`. `uvx` disponible.
- MCP de Blender: conectado y respondiendo a `get_addon_status` y `get_scene_info`. Dejó de responder al intentar `open_mainfile` desde el addon (ver `docs/BLENDER_MCP.md`); para reanudarlo hay que reiniciar su servidor en Blender. El flujo de producción es headless.
- Git en `main`, sin remoto. Git LFS no instalado; los binarios actuales son pequeños (`.blend` de 290 a 345 KiB, `.glb` de 396 a 452 KiB).

## Fases

| Fase | Estado |
|---|---|
| F1 Tablero vivo | ✅ hecho y verificado (ver ADR-0007, `docs/review/` de F1 en el historial de QA) |
| F2 Personajes | 🟡 **El Recluta (peón), El Monarca (rey) y La Soberana (reina) hechos y verificados**; faltan alfil, caballo y torre |
| F3–F7 | pendientes (`docs/ROADMAP.md`) |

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

## No verificado

- FPS en GPU real (escritorio, Android, iOS). Los fotogramas de swiftshader no representan la velocidad real.
- Interacción táctil real; solo se emuló el viewport.
- Inspección del rig en vivo vía MCP: se perdió la conexión. Se sustituyó por renders headless y mediciones por script.

## Cómo retomar

```bash
npm install && npm run typecheck && npm test && npm run build
npm run dev -- --port 5199 --strictPort        # juego; /?viewer=pawn, king o queen para el visor
npm run qa -- all                              # en otra terminal; capturas en qa-shots/
npm run blender:build -- pawn king queen && npm run assets:validate -- public/models/queen.glb
```

## Próximo hito recomendado

**Seguir con F2, un personaje cada vez, con el mismo estándar.** Orden sugerido:
1. **Alfil**: esqueleto humanoide con anclaje `Staff_R`, levitación arcana y canalización.
2. **Caballo** y **torre**, con esqueletos propios (montura y gólem).

Después, F3: coreografías por familia y VFX.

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
