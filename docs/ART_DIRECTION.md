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

Miniaturas articuladas con cabeza y manos algo exageradas, materiales PBR simples y siluetas reconocibles sin color. Ver [ADR-0005](adr/0005-rigid-rig-characters.md), [ASSET_CONTRACT](ASSET_CONTRACT.md) y la tabla de arquetipos de [GAME_DESIGN](GAME_DESIGN.md).

## Pendiente de confirmar

El brief menciona "dos estilos visuales configurables que ya existen". **No existen en el repositorio** (comprobado 2026-11-28). Queda pendiente que el responsable de producto defina cuáles son antes de implementarlos.
