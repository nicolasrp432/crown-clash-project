# ADR-0010: Dirección artística unificada `chunky_toy_3d_game_art` (v1.0)

**Estado:** Aprobado (2026-12-16) — Sustituye visualmente a [ADR-0004](0004-hybrid-dark-fantasy.md).

## Contexto

El proyecto había acumulado cinco estilos visuales distintos (fantasía medieval oscura de ADR-0004, ciencia ficción oscura, esqueletos infernales, piedra oscura y vinilo chibi) sobre tableros planos texturizados (`planeGeometry`) y una interfaz oscura de bordes finos. El resultado perdía cohesión visual y no alcanzaba el acabado táctil de un juego móvil 3D moderno.

El propietario del producto definió una nueva especificación visual unificada (`chunky_toy_3d_game_art` v1.0) junto con una referencia de tableros diorama isométricos en bloques 3D biselados flotantes.

## Decisión

1. **Estética global (`chunky_toy_3d_game_art`)**:
   - **Geometría**: formas chunky, redondeadas, sobredimensionadas y simplificadas; cada arista suavemente biselada (sin esquinas rígidas a 90°). Silueta dominante legible a distancia.
   - **Proporciones de personajes**: cabeza ≈ 1/3 de la altura total, manos/puños grandes, piernas cortas y rechonchas, torso en barril ancho, rasgos faciales exagerados (nariz grande y rosada, cejas gruesas, barbas/bigotes esculpidos en bloques).
   - **Materiales PBR**:
     - Piel (`CC_Skin`): arcilla mate suave con sutil efecto subsurface y mejillas/nariz cálidas.
     - Tela (`CC_Cloth`, `CC_Linen`, `CC_Fur`): tejido grueso con micro-textura tejida/knit y pliegues suaves (`sheen`).
     - Pelo y barba (`CC_Hair`): bloques tallados en mechones con micro-textura de veta de madera (`wood-grain`).
     - Oro y metal (`CC_Trim`, `CC_Armor`, `CC_Steel`): bloques y placas biseladas glossy con reflejos cálidos (`#E8A92E`).
     - Plástico y terreno: plástico caramelo glossy con brillos especulares suaves y follaje/rocas blobby tipo arcilla.
   - **Iluminación de estudio de 3 puntos**: key light suave y amplio desde arriba-izquierda, rim light frío desde atrás, fill suave, sombras suaves de bajo contraste y fondo azul marino profundo (`#0B1230` → `#1B2A4A`) con viñeta limpia para que tablero y piezas destaquen con brillo.
   - **Paleta armonizada de alta saturación**: `#0B1230` (navy), `#1B2A4A` (slate navy), `#3A5FC0` (royal blue), `#2F8BFF` (water/bright blue), `#D9534F` (candy red), `#E8A92E` (warm gold), `#E8A58A` (warm skin), `#7ED321` (grass green), `#F2C48D` (sand), `#8A5A3C` (soil brown), `#2B2B30` (charcoal beard).

2. **Tableros diorama flotantes (5 escenarios)**:
   - Todos los tableros pasan de un plano 2D a una **isla flotante de 64 bloques 3D gruesos y suavemente biselados** (`InstancedMesh` para mantener draw calls mínimos) con **cortes laterales visibles en capas** (capa superior de bioma + capa de tierra/roca/agua/cristal inferior), borde biselado con coordenadas y 4–6 props redondeados estilo juguete agrupados hacia las esquinas traseras/laterales sin obstruir las casillas:
     - `reino`: **Pradera del Reino** (hierba `#7ED321` y arena `#F2C48D`, capas de tierra `#8A5A3C` y piedra, árboles blobby, torres chunky de castillo y antorchas doradas).
     - `cripta`: **Volcán de Lava** (basalto oscuro y magma naranja-ámbar, capas de roca volcánica y lava, picos volcánicos glossy con cascada de lava y árboles secos estilizados).
     - `santuario`: **Santuario Invernal** (nieve crema y hielo azul brillante `#2F8BFF`, capas de hielo y roca, pinos nevados en capas, iglú/pilares chunky y faroles cálidos).
     - `orbital`: **Base Lunar** (cráter lunar gris claro y azul real `#3A5FC0`, capas lunares y acero, domos lunares glossy con aro dorado, antena parabólica y bobinas energéticas).
     - `nexo`: **Isla del Nexo** (turquesa caramelo y zafiro/crema, capas de cristal y roca oscura, monolitos dorados flotantes, cristales redondeados y arco portal brillante).

3. **Ejecución por fases**:
   - **Fase J (`CC-230..CC-235`)**: ADR-0010, iluminación de estudio y 5 tableros diorama 3D, shaders PBR (`clay` / `knit` / `wood-grain` / `candy-plastic` / `gold`), remodelado completo en Blender de las 6 piezas del ejército principal (`medieval` → *Reino Chunky*) manteniendo el contrato de huesos/clips/holgura (`ASSET_CONTRACT.md`), y rediseño completo de la UI al estilo juego móvil premium (navy `#0B1230`, botones 3D glossy en azul/oro y tarjetas chunky).
   - **Fase K (posterior)**: migración del resto de packs (`orbital`, `infernal`, `monumental`, `doomsday`) a las nuevas proporciones `chunky_toy_3d_game_art`.

## Consecuencias

- Se conservan al 100 % las reglas de ajedrez (`chess.js`), la máquina de estados, el contrato de esqueletos/clips (`Idle`, `Move`, `Attack`, `Block`, `Hit`, `Defeat`, `Victory`, `Check`, `Bash`, `Cleave`, `Throw`, `Cast`), los 5 IDs de escenario (`reino`, `orbital`, `cripta`, `santuario`, `nexo`) y el presupuesto de rendimiento (≤ 8.000 triángulos/pieza y draw calls controlados vía `InstancedMesh`).
- El cambio visual es integral y coherente entre tablero, props, iluminación, personajes y UI.

## Consulta CC-239 · 2026-12-16 · Antecedentes

La [propuesta de personajes](../review/cc-239.md) pide proporciones y materiales específicos por figura. La cabeza de Iron Man ocupa casi la mitad de la altura de su referencia, frente al tercio de la guía general. Se propone evaluar esa excepción en una colección independiente, con una escultura de detalle y una malla para el tablero. El estudio local del casco queda fuera del juego. Continúan vigentes la dirección global, los 8.000 triángulos por figura jugable y el contrato de assets. Cualquier cambio de presupuesto o de pesos del esqueleto exige revisión con una figura completa.

## Decisión CC-247 y CC-248 · 2026-12-17

Tras la revisión artística, se admite la proporción específica de cada figura en **Leyendas**. Se reduce el casco de Iron Man al 80 % de su tamaño inicial en cada eje, con el cuello como pivote. Las proporciones del resto de colecciones siguen vigentes. Se conserva el ejército anterior para permitir comparar y revertir la selección desde la Armería.

El registro de Leyendas usa cinco modelos de juego derivados de fuentes versionadas de Blender y comparte los otros siete roles con Multiverso: Destino. Los estudios se quedan fuera del directorio público. Los mapas PBR conservan el color de la figura y la peana distingue el bando. Se mantienen los pesos rígidos y el límite de 8.000 triángulos incluida la peana. El alcance es local. Antes de distribuir el contenido hay que revisar los derechos de uso.

## Ampliación CC-250 · 2026-12-17

Tras la aprobación del estudio de Doctor Strange, Leyendas incorpora su sexto modelo en los dos alfiles blancos. Comparte los seis roles restantes con Destino. Se conservan el presupuesto de geometría, los tres materiales y los pesos rígidos. La cámara del portal se acerca al rostro y la mano antes de abrir el plano hacia la casilla de captura.

## Ampliación CC-253 · 2026-12-18

Con el estudio de Sue Storm aprobado, Leyendas completa las seis clases blancas. Siete modelos cubren 17 piezas iniciales, incluido Doom. Destino aporta los otros cinco roles negros. Durante la invisibilidad se conserva una silueta tenue y la peana opaca para ubicar la casilla. Los campos se generan al reproducir los clips y se excluyen de la selección y del fundido de derrota. Se mantiene el alcance local y la revisión de derechos previa a la distribución.

## Ampliación CC-255 · 2026-12-18

La Bruja Escarlata aprobada pasa a la reina negra de Leyendas. Ocho modelos cubren 18 piezas iniciales. Los peones, caballos, alfiles y torres negros siguen usando Destino. El modelo de juego conserva la silueta y los nueve clips del estudio. Se priorizan el rostro y la corona en la textura, se simplifican los rizos y se reconstruyen los cinco efectos sobre sus articulaciones. La animación de victoria comienza mientras se desvanece el rival para que el vuelo hasta la casilla de destino no la interrumpa al empezar.

## Ampliación CC-257 · 2026-12-18

El Doombot aprobado en CC-256 equipa los ocho peones negros de Leyendas. Nueve modelos cubren 26 figuras de salida. Los caballos, alfiles y torres negros mantienen los modelos de Destino. Para distinguir al peón de su rey se conserva el casco mecánico sin capucha ni capa, con dos cañones de antebrazo y cuatro propulsores. La peana marca la posición durante el vuelo. Se conservan el estudio original, sus nueve animaciones y el alcance local de la revisión.

## Ampliación CC-258 a CC-261 · 2026-12-18

Las doce esculturas de Leyendas cubren las 32 casillas iniciales. La Guardia de Doom distingue los caballos por penacho y escudo, los alfiles por mitra y cetro y las torres por almenas y guanteletes. El Lancero concentra luz esmeralda en la punta, el Oráculo violeta en el orbe y el Bastión ámbar en los reactores. Los destellos se sincronizan con los marcadores de Blender y se apagan en reposo.

El Nexo conserva el tamaño de casilla y el sistema de selección. Una panorámica de palacio, nubes y cielo aporta profundidad tras las arcadas, faroles y piezas de mármol tridimensionales. El escenario y la portada tienen arte local generado para esta revisión. La aplicación no solicita imágenes a ningún servicio durante la partida. Se conservan las demás colecciones y escenarios.

La portada ocupa la pantalla y separa la navegación de las acciones para empezar partida. El menú principal sitúa la navegación arriba en escritorio y al alcance del pulgar en móvil. Inicio, Armería, Retos, Perfil y Ajustes comparten fondo azul noche, oro y verde profundo. Los valores del perfil y progreso provienen del juego. La revisión de permisos sigue pendiente antes de una distribución pública de la colección.
