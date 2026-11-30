# Dirección de arte — Crown & Clash

Fuente de verdad visual. Decisión de marco: [ADR-0004](adr/0004-hybrid-dark-fantasy.md). Prioridad: **legibilidad > coherencia > rendimiento > fotorrealismo**.

## Paleta

| Token | Hex | Uso |
|---|---|---|
| Midnight | `#181F2B` | fondo, sombras de interfaz |
| Ivory | `#E8D9BA` | armaduras de Marfil, casillas claras |
| Royal Gold | `#C9974B` | destellos de movimiento, marcos, bronce |
| Crimson | `#8B414B` | telas de Marfil, peligro, jaque |
| Arcane | `#477C87` | Orden Arcana, contraluz mágico |

## Escena (implementado en F1)

- **Tablero:** mármol y piedra desgastados en una sola textura procedural (vetas, nubes, desgaste, juntas biseladas y bump map) con semilla fija, de modo que se ve igual en cada carga. Casillas claras de mármol marfil; oscuras de pizarra azulada.
- **Marco:** piedra oscura con incrustación de bronce y coordenadas grabadas en Cinzel. Debajo, un labio de bronce y un pedestal de piedra; el conjunto es un diorama sobre un suelo que se pierde en la niebla.
- **Luz:** principal cálida (`#FFDCAE`), única que proyecta sombras. Contraluz arcano (`#5FA3B0`) desde el lado negro. Dos braseros fuera de cuadro con parpadeo. Ambiente bajo.
- **Niebla:** discreta, calculada desde la distancia de cámara; nunca vela el tablero.

## Feedback de juego

- **Movimientos válidos:** destellos dorados que aparecen en onda desde la pieza seleccionada.
- **Capturas posibles:** anillo cobrizo y carmesí giratorio bajo la pieza enemiga.
- **Selección:** anillo dorado, y la pieza se eleva y flota.
- **Última jugada:** tinte dorado suave en origen y destino.
- **Jaque:** halo carmesí sobre la corona y latido carmesí en la armadura del rey. Debe verse aunque haya piezas delante.

## Movimiento (personalidad)

| Pieza | Viaje | Detalle |
|---|---|---|
| Peón | pasitos rápidos | inclinación nerviosa |
| Caballo | salto en arco | agacharse, estirarse y aplastarse al aterrizar, sacudida |
| Alfil | levita, se desliza, desciende | balanceo arcano |
| Torre | pisadas pesadas | sacudida de cámara en cada paso |
| Reina | se echa atrás y hace un dash | velocidad y precisión |
| Rey | paso solemne | balanceo pomposo |

Todas las animaciones siguen el esquema anticipación → acción → impacto → reacción → recuperación. Con `prefers-reduced-motion`: sin arcos ni sacudidas, deslizamientos cortos y cortes de cámara.

## Combate

- Cámara baja y cercana, sobre el hombro. Se elige el lado con menos piezas en medio y se atenúan las que tapan.
- Transiciones de cámara con la altura desacoplada: sube antes de cruzar el tablero y baja al final, así nunca roza las piezas.
- Impacto: destello, chispas, sacudida y flash en el defensor. Sin sangre ni gore; sin destellos intensos de pantalla completa.

## Personajes (F2)

Miniaturas articuladas con cabeza y manos algo exageradas, materiales PBR simples y siluetas reconocibles sin color. Referencia de calidad: **El Recluta** ([capturas](review/f2-pawn-blender.jpg)): casco de ala ancha, peana de piedra con banda de facción, escudo redondo pintado y espada corta. Los metales necesitan el entorno de reflejos local de la escena. **El Monarca** ([capturas](review/f2-king-blender.jpg)): rey guerrero, no figura festiva. Lleva corona extragrande con gemas, manto de armiño, peto con sol, capa y espada. Su pose de reposo es apoyado en la espada con ambas manos y la barbilla alta. Marfil: carmesí, crema y oro, barba castaña. Arcana: turquesa, acero y plata, barba negra y zafiros. **La Soberana** ([capturas](review/f2-queen-blender.jpg)): reina guerrera alta y esbelta; su firma es el cuello alto en abanico, que enmarca la cabeza. Lleva corona fina de puntas altas con perlas, capa larga, corpiño de esmalte, sobrefalda partida sobre grebas de acero y espada larga y estrecha. Reposa en guardia baja con el puño en la cadera. Marfil: carmesí, crema y oro, pelo rubio. Arcana: turquesa y acero, pelo negro y perlas de piedra lunar. **El Arcanista** ([capturas](review/f2-bishop-blender.jpg)): sabio alto que levita a un palmo de su peana. Su firma es la mitra alta con la muesca diagonal del alfil de ajedrez, forrada del color de la facción. Lleva barba larga, capa corta, túnica hasta el suelo con runas brillantes, mangas acampanadas y un báculo cuya media luna acuna un orbe flotante. Reposa con el báculo vertical y la palma izquierda hacia arriba, canalizando. Marfil: túnica crema, capa carmesí, oro y luz dorada, barba blanca. Arcana: túnica de medianoche, capa turquesa, plata y luz cian, barba negra. **El Jinete** ([capturas](review/f2-knight-blender.jpg)): caballero sobre un caballo de guerra con gualdrapa entera. La cabeza grande del caballo, con testera de armadura y cuello arqueado con crin, es la silueta del caballo de ajedrez. Yelmo cerrado con penacho, escudo con chevrón y lanza con banderola. Marfil: tordo claro, gualdrapa carmesí y oro. Arcana: caballo negro, gualdrapa turquesa y plata. **El Guardián** ([capturas](review/f2-rook-blender.jpg)): gólem de piedra construido como la torre de ajedrez. Su torso es una torre con parapeto almenado y abierto al frente, donde asoma la cabeza con ojos de luz. Lleva torrecillas en los hombros, puños enormes, piernas como pilares y estandarte. Marfil: arenisca, bronce y luz dorada. Arcana: pizarra, plata y luz cian. Ver [ADR-0005](adr/0005-rigid-rig-characters.md), [ASSET_CONTRACT](ASSET_CONTRACT.md) y la tabla de arquetipos de [GAME_DESIGN](GAME_DESIGN.md).

## Estilo único aprobado

Decisión de producto (2026-11-28): **fantasía medieval estilizada con atmósfera oscura** es el único estilo. La idea de alternar con una fantasía más luminosa queda aplazada: no se implementa selector de tema hasta nueva orden.

Referencia audiovisual verificada: [references/PAWNED_SOULS.md](references/PAWNED_SOULS.md).
