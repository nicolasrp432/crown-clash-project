# Contrato de personajes 3D — Blender → Three.js

Decisiones: [ADR-0003](adr/0003-blender-source.md) (Blender es la fuente) y [ADR-0005](adr/0005-rigid-rig-characters.md) (esqueletos rígidos). Implementaciones de referencia: el peón **El Recluta**, el rey **El Monarca**, la reina **La Soberana**, el alfil **El Arcanista**, el caballo **El Jinete** y la torre **El Guardián** (F2): las seis piezas.

## Archivos y regeneración

| Qué | Ruta | Versionado |
|---|---|---|
| Toolkit del rig (reutilizable) | `tools/blender/cc_rig.py` | código |
| Kit de autoría de clips humanoides | `tools/blender/cc_anim.py` (`Kit`: `pose`, `at`, `feet`, `keyed`) | código |
| Modelo de la pieza | `tools/blender/pieces/<pieza>.py` | código |
| Animaciones de la pieza | `tools/blender/pieces/<pieza>_anim.py` | código |
| Poses de contacto (opcional) | `tools/blender/pieces/<pieza>_poses/*.py` + `tools/blender/pose_solve.py` | código |
| Fuente editable | `assets/blender/<pieza>.blend` | generado, en git |
| Runtime | `public/models/<pieza>.glb` | generado, en git |
| Manifiesto | `src/scene/characters/<pieza>.manifest.json` | generado, en git |
| Registro runtime | `src/scene/characters/registry.ts` | código |

```bash
npm run blender:build -- pawn king queen bishop knight rook                # genera .blend + .glb + manifiesto (headless)
npm run assets:validate -- public/models/pawn.glb           # contrato del GLB, sin Blender
bash tools/blender/run.sh -b assets/blender/pawn.blend -P tools/blender/review.py -- <dir>   # renders de revisión
npm run qa -- viewer                                        # clips en navegador (dev server en :5199)
```

`tools/blender/run.sh` busca Blender en `$BLENDER`, en el `PATH` o en `/Applications/Blender.app`. **No edites a mano el `.blend` ni el `.glb`:** cambia el script y regenera. Un retoque hecho a mano en Blender (por ejemplo vía MCP) debe trasladarse al script.

**Reproducibilidad.** La geometría y las animaciones son deterministas. El exportador glTF de Blender 5.2 puede emitir los mismos triángulos en distinto **orden** entre builds, así que el hash del archivo varía. El validador imprime una **huella independiente del orden** (`fingerprint`), que es la que debe coincidir entre builds. El Recluta: `de76fe07e03e92ef`. El Monarca: `693b1b3e67448c30` (estable en 3 builds). La Soberana: `e4120e938026f392` (estable en 3 builds). El Arcanista: `65e23d644e77d9cc` (estable en 3 builds, incluido el corte booleano de la mitra con el solver exacto). El Jinete: `5a1f9f15a58ab34d`. El Guardián: `102e539241cc468e` (ambos estables en 3 builds).

## Coordenadas, escala y orientación

- Blender: Z arriba, **+Y es el frente**, +X es la derecha del personaje. 1 unidad = 1 casilla.
- Exportación con `export_yup`: Blender +Y → Three.js **−Z**. El frente local es −Z, como todos los actores; las negras rotan π en Y desde React.
- Origen en el centro de la peana, sobre el suelo. El validador exige `min y = 0` (±2 mm).
- La peana de miniatura forma parte del modelo (hueso `Root`), con una banda del color de la facción.
- Las piezas del conjunto base comparten **la misma peana** (radio 0,34) y la misma escala visual (`BOARD_SCALE` 1,12 en el registro): la jerarquía de tamaños sale de las proporciones, no de escalar. La geometría se mantiene en unidades reales.
- El manifiesto incluye `height` (altura en reposo); el halo de jaque y el visor la usan.

## Esqueleto

`humanoid_bones(HumanoidProportions)` genera el esqueleto bípedo común para peón, rey, reina, alfil y torre. El gólem de la torre lo usa con proporciones propias (piernas cortas, hombros anchos y antebrazos largos), así hereda el IK de piernas y el kit de clips. El caballo tiene su propio esqueleto de montura con la misma interfaz de clips.

```text
Root ─ Hips ─┬─ Spine ─ Chest ─┬─ Neck ─ Head
             │                 ├─ Shoulder_L ─ UpperArm_L ─ Forearm_L ─┬─ Hand_L
             │                 │                                       └─ Shield_L   (anclaje)
             │                 └─ Shoulder_R ─ UpperArm_R ─ Forearm_R ─ Hand_R ─ Weapon_R (anclaje)
             ├─ Thigh_L ─ Shin_L ─ Foot_L
             └─ Thigh_R ─ Shin_R ─ Foot_R
```

El alfil sustituye `Weapon_R` por `Hand_R ─ Staff_R ─ Orb`: el orbe es un anclaje hijo del báculo. La torre no lleva arma; sus anclajes son `Turret_L` y `Turret_R`, hijos de los brazos.

Esqueleto de montura del caballo (`knight.py`, 32 huesos):

```text
Root ─ Horse (cuerpo, apunta al frente) ─┬─ HorseNeck ─ HorseHead
                                          ├─ Tail
                                          ├─ Leg_FL ─ Shin_FL ─ Hoof_FL   (y FR, HL, HR)
                                          └─ Hips (jinete) ─ Spine ─ Chest ─┬─ Neck ─ Head
                                                                           ├─ … ─ Hand_L ─ Shield_L
                                                                           └─ … ─ Hand_R ─ Lance_R
```

`Horse` +X encabrita (levanta el morro); su offset mueve todo el caballo *in place*. Las piernas del jinete son piezas rígidas de su `Hips`.

- **Nombres sin `.`, `:`, `/`, `[` ni `]`.** `PropertyBinding` de Three.js elimina esos caracteres, y eso desemparejaría pistas y huesos.
- **Anclajes** (`add_anchor`): huesos de equipamiento como `Weapon_R`, `Shield_L` (peón), `Crown` y `Cape` (rey y reina), `Staff_R` y `Orb` (alfil), `Lance_R` y `Shield_L` (caballo), `Turret_L` y `Turret_R` (torre). Las piezas se unen a ellos y se animan aparte. Por ejemplo, la espada cae al suelo en `Defeat`, el escudo se contrarrota en guardia, la corona se tambalea en `Hit`, el rey se la quita en su rendición, el orbe del alfil sale disparado al lanzar, orbita en `Victory` y rueda por el tablero en `Defeat`, la lanza del jinete cae a la peana y las torrecillas del gólem se desprenden al caer.
- **Unión rígida:** cada pieza de malla se une al 100 % a un hueso. Todas las piezas forman **una sola malla con skinning**: una draw call por material, no por pieza. `bind_parts` comprueba que cada vértice tenga exactamente un peso de 1,0.
- Rotaciones de pose en **ejes de armadura**, convertidas a cuaternión local. El roll de un hueso no cambia el significado de un ángulo. La semántica de cada eje está en la cabecera de `pawn_anim.py`.

## Materiales

Nombres estables; el runtime cambia la paleta de facción por nombre (`FACTION_PALETTES`):

`CC_Armor`, `CC_Trim`, `CC_Cloth`, `CC_Leather`, `CC_Skin`, `CC_Wood`, `CC_Base`, `CC_Dark`, `CC_Steel`, y en el rey `CC_Fur` (armiño), `CC_Hair` (barba y pelo) y `CC_Gem` (gemas, con un poco de emisión en runtime). La reina añade `CC_Pearl` (perlas; piedra lunar en Arcana). El alfil añade `CC_Linen` (túnica: crema en Marfil, medianoche en Arcana) y `CC_Glow` (orbe y runas: **emisivo** en el color de la facción, luz dorada en Marfil y cian en Arcana; `CharacterModel` le pone `emissive = color` con intensidad 1,6; también los ojos y el corazón del gólem). El caballo añade `CC_Coat` (pelaje: tordo claro en Marfil, negro en Arcana) y la torre `CC_Stone` (arenisca en Marfil, pizarra en Arcana).

- Los valores por defecto del GLB corresponden a **Marfil**. **Arcana** cambia armadura, metal de los adornos, tela, cuero, madera, peana y piel.
- `CC_Steel` (hoja) y `CC_Dark` (ojos) son comunes a ambas facciones.
- Cada actor recibe **sus propias copias** de los materiales: los fundidos, los destellos de golpe y el tinte de jaque nunca se propagan a otras piezas.
- PBR simple sin texturas. Los metales necesitan el entorno de reflejos de la escena (`Environment` + `Lightformer`, local).

## Clips

| Clip | Bucle | El Recluta | El Monarca | La Soberana | El Arcanista | El Jinete | El Guardián | Notas |
|---|---|---|---|---|---|---|---|---|
| `Idle` | sí | 2,00 s | 2,50 s | 2,50 s | 3,00 s | 3,00 s | 3,00 s | peón: respira con el escudo. Rey: apoyado en la espada con las dos manos, otea el campo. Reina: guardia baja, puño en la cadera, contrapposto. Alfil: levita con el báculo en vertical y la palma arriba; se acaricia la barba. Caballo: respira, sacude la cabeza, mueve la cola y piafa. Gólem: respiración pesada y miradas lentas. Fase aleatoria por actor |
| `Move` | sí | 0,67 s | 0,83 s | 0,50 s | 1,00 s | 0,50 s | 0,67 s | peón: pasos cortos. Rey: paso solemne, puño en la cadera, espada al hombro. Reina: salto del dash, espada atrás y capa al viento. Alfil: se desliza inclinado, báculo adelantado, piernas colgando dentro de la túnica. Caballo: el salto, manos recogidas y lanza baja. Gólem: pisotón balanceando la torre. Se reproduce a ×1,25 durante el viaje |
| `Attack` | no | 0,92 s | 1,00 s | 1,33 s | 1,33 s | 1,25 s | 1,42 s | **`impactTime`**: 0,375 s el peón, 0,417 s el rey, 0,833 s la reina, 0,667 s el alfil, 0,625 s el caballo, 0,708 s la torre (en el manifiesto; ≤ el cue `impact` de su coreografía). Reina: tajo, revés, pirueta de 360° y estocada a fondo. Alfil: sube, alza el báculo sobre el hombro y lo nivela como una lanza; el orbe sale de la media luna en el impacto. Caballo: se encabrita, cae y carga con la lanza en ristre. Gólem: puños juntos en alto, pausa y martillazo |
| `Hit` | no | 0,58 s | 0,58 s | 0,58 s | 0,58 s | 0,58 s | 0,67 s | retroceso. El rey se sujeta la corona, que se tambalea. La reina se lleva la mano al corazón. El alfil sale despedido hacia arriba con los brazos abiertos y se estabiliza. El caballo se espanta medio encabritado. El gólem se tambalea y da un paso atrás |
| `Defeat` | no | 1,33 s | 2,00 s | 1,83 s | 1,83 s | 1,83 s | 1,83 s | **mantiene la pose final**. Peón: cae de rodillas y suelta la espada. Rey: **rendición** (se arrodilla, deja caer la espada, se quita la corona y la ofrece). Reina: cae de rodilla, la espada cae a la piedra, se inclina y la corona se le ladea. Alfil: falla la levitación y cae sobre la peana, se apoya en el báculo, este se le escapa y cae al tablero, y el orbe salta y rueda. Caballo: se le doblan las manos y se tumba; el jinete se derrumba sobre el cuello y la lanza cae. Gólem: de rodilla, se vuelca sobre los puños y se le caen las torrecillas |
| `Victory` | no | 1,17 s | 1,33 s | 1,50 s | 1,50 s | 1,50 s | 1,50 s | espada al cielo; la reina saluda con la hoja vertical ante el rostro y hace un floreo; el alfil sube más alto con el báculo en alto y el orbe da una vuelta sobre la media luna; el caballo hace una levade batiendo el aire con las manos y lanza en alto; el gólem se golpea el pecho y ruge con los puños en alto. Vuelve al reposo |
| `Check` | sí | — | 1,50 s | — | — | — | — | solo el rey: alarma en bucle, espada en alto, mano en la corona y mirada a ambos lados |
| `Bash` | no | 1,00 s | — | — | — | — | — | F9, variante «Embestida»: se encoge tras el escudo y lo estrella contra el rival. **`impactTime`** |
| `Cleave` | no | — | 1,25 s | — | — | — | — | F9, variante «Tajo real»: espada a dos manos sobre la cabeza y golpe vertical. **`impactTime`** |
| `Throw` | no | — | — | — | — | — | 1,42 s | F9, variante «Roca»: arranca una roca del suelo y la lanza. **`grabTime`** y **`releaseTime`** (la roca la pone el runtime) |
| `Cast` | no | — | — | — | 1,25 s | — | — | F9, variante «Círculo rúnico»: báculo en alto y golpe de la contera contra el suelo. **`impactTime`** |

- **Nunca hay root motion.** `Root` no se anima; el desplazamiento entre casillas pertenece a R3F. La cadera puede moverse *in place*.
- Cada clip anima todos los huesos en cada clave (pose de reposo si no se especifica), así los fundidos no arrastran pistas de otro clip.
- `Attack_A` se acepta como alias transitorio de `Attack` en el runtime (`CharacterAnimator`).
- Opcionales: `Check` (rey); los ataques de variante de F9 (`Bash`, `Cleave`, `Throw`, `Cast`), que solo usa la variante que los nombra; futuros `Promote` y `Block`. El validador rechaza cualquier otro nombre.
- **Reposo:** `CharacterAnimator.rest` es `Idle`, o `Check` mientras ese rey está en jaque (`setRest`). Los clips de una pasada, los viajes y los duelos cancelados vuelven al reposo; el cambio espera a que termine un viaje o un duelo en curso.

## Autoría de clips: holgura, piernas y contactos

- **Holgura** (`cc_rig.clearance`): el build evalúa la malla con skinning en **todos** los fotogramas de cada clip y falla si alguna pieza (salvo la peana y el arma suelta) baja de la cara superior de la peana. Así se detectan pies o túnicas que la atraviesan.
- **Pies plantados** (`cc_rig.leg_ik`): IK analítico de dos huesos en el plano sagital. Para un desplazamiento de cadera da muslo, espinilla y pie con el pie en el suelo. Entre dos claves con pies plantados, el rey vuelve a resolver cadera y piernas en cada fotograma intermedio (`Clip.partial` y `partial_offsets`) con una curva suave, sin tocar la interpolación del resto del cuerpo.
- **Capas largas:** la de la reina llega casi a la peana. Al echarse atrás el torso, o al oscilar la capa hacia delante, el bajo trasero baja; esas claves giran `Cape` hacia atrás más o menos lo mismo que la inclinación. Su bajo solo cubre la espalda (trapecio): los bordes que cuelgan detrás del cuerpo suben al girar la capa, así que la rodilla en el suelo no los hunde.
- **Levitación** (alfil): cada clave sube la cadera `HOVER` (0,03) y levanta los pies con ella, así las piernas cuelgan dentro de la túnica y se ve el hueco entre bajo y peana. En la caída de `Defeat` los pies vuelven a plantarse con IK (con la cadera bajada, unos pies sin IK atravesaban la peana; la holgura lo detectó).
- **Anclajes encadenados** (orbe del alfil): el offset de `Orb` se expresa en el marco del báculo. Si el báculo gira entre dos claves, el orbe describe un arco; por eso solo rueda cuando el báculo ya está quieto en el suelo, y sus posiciones salen de `staff_down.py`.
- **Cascos** (caballo): `hoof_ik` planta cada casco con IK de dos segmentos en el plano sagital, para cualquier cabeceo y desplazamiento del cuerpo (rodilla hacia delante en las manos, corvejón hacia atrás en las patas). Un hueso `Hoof` mantiene el casco plano: girando con la caña, su borde se hundía en la peana. Las patas dobladas (`folded`) fijan la altura de la rodilla respetando la longitud real de cada segmento. Ambas se vuelven a resolver en cada fotograma intermedio, como los pies de los humanoides.
- **Alcance** (gólem): con piernas cortas y hombro alto, unos brazos de proporción humana no llegaban a la peana ni volcado. Los antebrazos son largos y en el suelo se vuelca mucho; el martillazo termina en el aire, a la altura del enemigo.
- **Giros completos** (pirueta de la reina): la cadera rota en claves de ≤ 130° y todas las claves posteriores mantienen `Hips` en −360°, para que el cuaternión no deshaga la vuelta pasando por cero.
- **Contactos** (`tools/blender/pose_solve.py`): resuelve por cinemática directa evaluada en Blender los ángulos de una pose con contactos: dos manos en la empuñadura, puño en la cadera, mano en la corona, espada plana en la peana, corona en la mano. Los resultados se pegan en `<pieza>_anim.py`; las specs se versionan junto a la pieza y pueden compartir utilidades en `<pieza>_poses/_common.py`.

## Integración en runtime

- `CharacterModel`:
  - clona el GLB por actor y hace que todas sus primitivas compartan **un solo esqueleto**;
  - aplica los materiales de la facción y crea un `CharacterAnimator`, es decir, un `AnimationMixer` por actor;
  - mientras carga, o si el GLB falla, muestra la figura procedural.
- `ActorHandle.anim` expone los clips al resto de sistemas:
  - `motion.ts` reproduce `Move` e `Idle`;
  - `BattleDirector` reproduce `Attack` (alineado con el cue `impact`), `Hit` → `Defeat`, y `Victory` tras el commit.
- El mixer vive exactamente lo que el montaje: se crea en el efecto de montaje y se libera en su limpieza. Si se crea en `useMemo`, un remontaje o el doble montaje de StrictMode lo dejan liberado pero publicado.
- Picking: un cilindro invisible por actor. Nunca se hace raycast sobre geometría con skinning.

## Presupuestos y medición

| Métrica | Presupuesto | El Recluta | El Monarca | La Soberana | El Arcanista | El Jinete | El Guardián |
|---|---|---|---|---|---|---|---|
| Triángulos por personaje | ≤ 8.000 | 7.774 | 7.582 | 6.734 | 6.582 | 7.202 | 7.152 |
| GLB | — | 396 KiB | 452 KiB | 419 KiB | 404 KiB | 467 KiB | 369 KiB (sin comprimir; meshopt o Draco quedan para F7) |
| Huesos | — | 22 | 23 | 23 | 22 | 32 | 22 |
| Materiales / draw calls por personaje | — | 9 | 11 | 11 | 12 | 11 | 7 |
| Altura en reposo (sin escala) | — | 0,917 | 1,076 | 1,104 | 1,052 | 1,130 (punta de la lanza) | 0,823 |

Tablero completo, **32 personajes de Blender** (escritorio, `renderInfo()`): 314 draw calls, 236.848 triángulos, 11 programas, 39 texturas. Antes de caballos y torres (4 figuras procedurales) eran 290 y 180.856; sin los alfiles, 262 y 155.576; con peones y reyes, 254 y 142.516; con solo los peones, 244 y 127.736.

La validación en GPU real (FPS en escritorio, Android e iOS) está pendiente (F7). Con los 32 personajes la escena mide 236.848 triángulos por fotograma (por debajo de la estimación previa de 500 mil). Falta medir FPS en GPU real; el LOD bajo para la cámara estratégica (CC-051) solo se hará si esa medición lo exige.

## Lista de aceptación de un personaje

1. `npm run blender:build -- <pieza>` sin errores. El script verifica la unión rígida y la **holgura** de todos los clips.
2. `npm run assets:validate` en OK:
   - skin único y jerarquía bajo `Root`;
   - pesos rígidos;
   - apoyo en el suelo;
   - 6 clips con duración > 0 y sin root motion;
   - presupuesto de triángulos;
   - huella.
3. Renders de `review.py`: silueta en guardia y desde el ángulo estratégico, y poses clave de cada clip.
4. `npm run qa -- viewer --piece <pieza>`: todos los clips del manifiesto se posan en el navegador con ambas facciones (tiempos sacados del manifiesto).
5. `npm run qa -- all` (incluye `check`, `kingduel`, `queenduel`, `bishopduel`, `knightduel` y `rookduel`) y `capture --mobile`, sin errores ni excepciones en la consola del navegador.
6. Registrar la pieza en `registry.ts` (URL, manifiesto, escala) y anotar las cifras en esta página.

**Nunca** usar imágenes o modelos de terceros sin licencia verificada, ni copiar personajes de Battle Chess o Pawned Souls.

## Leyendas · CC-247 y CC-248 · 17 de diciembre de 2026

Los estudios de `assets/blender/review/` se modelaron en Blender a partir de las referencias aportadas para revisión local. El generador de `tools/blender/packs/legends/` carga el cuerpo y el esqueleto de cada fuente, simplifica por articulación y proyecta colores y propiedades de superficie sobre UV. La base queda unida a `Root`. En Leyendas se compensa la escala individual `boardScale` al generar la peana para mantener el radio de 0,34 en el tablero. Hay tres materiales por figura, con las texturas de la armadura empaquetadas en el archivo. Las tres rutas usan el mismo nombre de pieza en `assets/blender/legends/*.blend`, `public/models/legends/*.glb` y `src/scene/characters/legends/*.manifest.json`.

| Pieza y bando | Nombre | Fuente | Triángulos | KiB | Clips | SHA-256 GLB (16 primeros caracteres) |
|---|---|---|---:|---:|---:|---|
| Peón blanco | pawn | captain-v2.blend | 7.494 | 1.042 | 9 | 8e0bb8bc30520e31 |
| Caballo blanco | knight | wolverine-v2.blend | 7.598 | 988 | 8 | e6ee96f52bc2d926 |
| Torre blanca | rook | thor-v1.blend | 7.252 | 1.217 | 9 | 078dd50ee519a570 |
| Alfil blanco | bishop | strange-v1.blend | 7.817 | 1.312 | 8 | ba208bbf0515bdd2 |
| Reina blanca | queen | sue-v1.blend | 7.604 | 1.208 | 9 | 476a7fcbd30740bd |
| Rey blanco | king | iron-v2.blend | 7.620 | 900 | 8 | 9b36e626298f5353 |
| Peón negro | doombot | doombot-v1.blend | 7.769 | 1.078 | 9 | 3e00860bff0cc1d7 |
| Caballo negro | lancer | lancer-v1.blend | 7.619 | 1.012 | 8 | feedcbc78d985fba |
| Alfil negro | oracle | oracle-v1.blend | 7.902 | 1.220 | 8 | d4bcbeb69c82b32b |
| Torre negra | bastion | bastion-v1.blend | 7.618 | 972 | 8 | fd699bdaa38a89da |
| Reina negra | scarlet | scarlet-v1.blend | 7.849 | 1.502 | 9 | 4f3029120ccdf955 |
| Rey negro | rival | doom-v1.blend | 7.610 | 1.234 | 9 | aec7c5d5c6434429 |

Además de Idle, Move, Attack, Block, Hit, Defeat y Victory, ambos peones incluyen Bash y Throw, el caballo Cleave, la torre Cast y Throw y los dos reyes Check. Doom también incluye Cast. El bloqueo de Iron Man se añade al crear su versión de tablero. El marcador grab de Thor indica el retorno de Mjölnir. Los marcadores de los dos reyes se consultan por bando.

En CC-250, Doctor Strange ocupa los dos alfiles blancos de Leyendas. Sus 36 huesos incluyen once articulaciones para la capa. El atlas conserva la piel y la emisión del mandala. Las mallas de los anillos se regeneran en `mandala.py`. El rayo parte del hueso `Mandala` y sigue al objetivo. A 24 fps los marcadores de lanzamiento e impacto son 11 y 17 en Attack y 17 y 26 en Cast. El portal usa Cast. El proyectil y la levitación usan Attack. Block intercepta en el fotograma 8.

En CC-253, Sue Storm ocupa la reina blanca. Su versión de tablero conserva 34 articulaciones. La textura del cuerpo usa CC_Armor. CC_Cloth y CC_Trim mantienen la peana visible. En cada captura de una reina blanca se alternan Paso invisible, Campo de fuerza e Impulso cinético según el historial confirmado de ese bando. A 24 fps los fotogramas de lanzamiento e impacto son 52 y 60 en Promote, 13 y 20 en Cast y 12 y 18 en Attack. El nombre Promote designa el efecto de invisibilidad y es independiente de la promoción de peones. Block activa el escudo de mano con impacto en el fotograma 10. Los efectos de Three.js siguen el reloj del clip y Hand_R. Con movimiento reducido se omiten los campos y el velo.

En CC-255, la Bruja Escarlata ocupa la reina negra de Leyendas. Sus 47 huesos controlan también la capa, los mechones, dos remolinos, un sello, un escudo y un proyectil. `chaos.py` reconstruye los cinco efectos en la malla de juego. Una sola llamada adicional de dibujo da brillo a los cinco puntos en Three.js. El ciclo de capturas negras alterna Magia del caos (Cast), Orbe carmesí (Throw) y Descarga escarlata (Attack). A 24 fps los fotogramas de lanzamiento e impacto son 22 y 34, 20 y 26, y 12 y 18 respectivamente. El escudo de Block intercepta en el fotograma 10. Con movimiento reducido se usa Attack sin el brillo adicional.

En CC-257, los ocho peones negros de Leyendas comparten el GLB del Doombot. Cada figura tiene su propio esqueleto de 35 huesos. Move enciende dos toberas dorsales y dos en las botas. La peana se desplaza a ras del tablero. Los dos proyectiles y los cuatro chorros están en la malla. El brillo se dibuja en una sola pasada adicional por peón activo.

Las capturas de peones negros rotan entre Disparo de plasma (Attack), Salva doble (Throw) y Golpe de acero (Bash) según el historial confirmado. Los lanzamientos e impactos a 24 fps ocurren en los fotogramas 16 y 23 para Attack, 18 y 26 para Throw. Bash impacta en el 14 y Block intercepta en el 12. Los disparos convergen en el pecho del rival. Con movimiento reducido se usa Bash. Al paso conserva la emboscada y queda fuera de la rotación.

En CC-258 y CC-261, Lancero, Oráculo y Bastión completan los seis puestos negros que usaban Destino. Las tres figuras comparten los clips Idle, Move, Attack, Block, Hit, Defeat y Victory. El Lancero añade Cleave, el Oráculo Cast y el Bastión Bash. A 24 fps los impactos de Attack y del poder especial se producen en los fotogramas 12 y 16, 19 y 28, 14 y 18 respectivamente. El cetro del Oráculo libera la energía en el 12 y el 18. Las tres guardias interceptan en el 9. `LanceTip`, `Orb` y `Core_R` / `Core_L` son los puntos de emisión. La rotación de poderes depende del historial de capturas de esa clase y bando. Con movimiento reducido se omiten los halos y se usa el ataque básico.

Para regenerar con las fuentes presentes, ejecutar desde la raíz del proyecto. El último comando abre los doce archivos en segundo plano, comprueba los pesos, las pistas y las texturas y renderiza las piezas a su escala de tablero.

```bash
mkdir -p qa-shots/cc-248
npm run blender:build -- --pack captain_study king_v2
npm run blender:build -- --pack hero_study bishop
npm run blender:build -- --pack hero_study sue
npm run blender:build -- --pack hero_study scarlet
npm run blender:build -- --pack doom_study bot
CC_REVIEW_DIR="$PWD/qa-shots/cc-258" npm run blender:build -- --pack doom_study lancer oracle bastion
npm run blender:build -- --pack legends king pawn knight rook bishop queen rival scarlet doombot lancer oracle bastion
CC_REVIEW_DIR="$PWD/qa-shots/cc-258" node tools/review/guard-pack.mjs --study
CC_REVIEW_DIR="$PWD/qa-shots/cc-258" node tools/review/guard-pack.mjs
for role in king pawn knight rook bishop queen rival scarlet doombot lancer oracle bastion; do
  npm run assets:validate -- "public/models/legends/$role.glb" || exit 1
done
node tools/blender/packs/captain_study/check-poses.mjs public/models/legends/*.glb
node tools/blender/packs/hero_study/check-bishop.mjs public/models/legends/bishop.glb
node tools/blender/packs/hero_study/check-sue.mjs public/models/legends/queen.glb
node tools/blender/packs/doom_study/bot-check.mjs public/models/legends/doombot.glb
node tools/blender/packs/hero_study/scarlet-check.mjs public/models/legends/scarlet.glb
node tools/blender/packs/hero_study/check-motion.mjs public/models/legends/knight.glb public/models/legends/rook.glb
bash tools/blender/run.sh -t 4 -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/blender/packs/legends/review.py -- "$PWD/qa-shots/cc-248"
```

En el visor de desarrollo, `?viewer=pawn&pack=legends&side=b` muestra al Doombot, `?viewer=queen&pack=legends` muestra a Sue Storm, `?viewer=queen&pack=legends&side=b` a la Bruja Escarlata y `?viewer=bishop&pack=legends` muestra a Doctor Strange. La opción `?viewer=king&pack=legends` selecciona a Iron Man y `&side=b` selecciona a Doom. Las dos figuras que muestra el visor reproducen el mismo archivo para revisar sus clips. En partida, el bando y la pieza determinan el modelo.
