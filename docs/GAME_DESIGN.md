# Diseño de juego, dirección artística y cinematografía

## Experiencia

Un tablero medieval con piezas antropomórficas que cobran vida. El jugador ve información ajedrecística precisa en vista estratégica y emoción breve en capturas. El espectáculo es opcional; no interfiere con decisiones ni crea nuevas reglas.

### Cámara

- **Estratégica:** 3/4 isométrica-pseudoisométrica, blancas abajo, 8×8 legible; puede permitir orbitar con límites solo en escritorio (pendiente).
- **Selección:** casilla seleccionada con aro dorado; destinos válidos con destellos dorados en onda; capturas con anillo cobre-carmesí; jaque con halo carmesí sobre el rey (ver ART_DIRECTION).
- **Captura:** aproximación sobre la casilla del defensor; atacante desde origen simbólico y defensor en destino. Encajar ambos personajes en cuadro; no cambiar de escena WebGL.
- **Retorno:** transición suave y corta; duración ajustable/omitable. Nunca invertir orientación sin avisar.
- **Movimiento reducido:** eliminar sacudidas/giros violentos, mostrar impacto con un fundido o halo breve.

### Tablero

Diorama de piedra y madera. Casillas alternas marfil/pizarra, bordes dorados discretos y superficies con ligera variación de material. Sin ruido visual que dificulte el cálculo táctico. Cada casilla ocupa 1 unidad lógica.

## Facciones y legibilidad

- **Reino de Marfil (blancas):** armaduras crema, detalles carmesí, oro envejecido.
- **Orden Arcana (negras):** acero azul, turquesa mágico, plata oscura.
- Silueta identificable sin color: peón pequeño, jinete montado o casco-caballo, torre cuadrada, alfil alto con báculo, reina corona delicada, rey corona grande y capa.
- Al ganar una captura, breve expresión de carácter; nunca sangre realista ni gore.

## Personajes (6 arquetipos; 2 facciones vía variantes)

| Pieza | Arquetipo | Silueta | Personalidad | Movilidad/animación | Ataque distintivo |
|---|---|---|---|---|---|
| Peón | Recluta | casco grande, escudo redondo, arma corta | audaz pero inseguro | pasos rápidos, pequeños tropiezos | slash corto y bloqueo torpe |
| Caballo | Jinete | cabeza de montura, lanza, yelmo | impetuoso | salto/charge con aterrizaje | embestida inclinada |
| Alfil | Arcanista | capucha o mitra, báculo, figura alta | calculador, arcano | hover leve, gesto de canalización | rayo mágico oblicuo |
| Torre | Guardián | gólem con hombros almenados | lento, leal, pesado | pasos que hacen vibrar tablero | smash/puño descendente |
| Reina | Soberana | corona elegante, capa larga, espada | imponente, precisa | dash, pirueta, conjuros | combo y remate |
| Rey | Monarca | corona extra grande, capa y espada | pomposo, expresivo | parry, gesto de jaque | ataque defensivo; derrota solo en mate |

**Regla de dirección de arte:** solo cambia proporciones o accesorios si mantiene identidad de pieza y consistencia de facción. Bocetos o referencias externas requieren licencia clara. Modelos finales en Blender; los renders no reemplazan fuente `.blend`.

## Familias de coreografías

| ID | Atacante típico | Duración objetivo | Eventos | Audio/VFX |
|---|---|---:|---|---|
| `light-melee` | Peón/Rey | 1100 ms | windup 0; attack 200; impact 480; reaction 560; despawn 900; complete 1100 | silbido, metal, chispas |
| `heavy-smash` | Torre | 1500 ms | windup 0; attack 300; impact 730; reaction 850; despawn 1200; complete 1500 | piedra, polvo, shake moderado |
| `mounted-charge` | Caballo | 1400 ms | windup 0; attack 250; impact 650; reaction 760; despawn 1150; complete 1400 | galope corto, metal |
| `arcane` | Alfil | 1450 ms | windup 0; attack 350; impact 700; reaction 790; despawn 1200; complete 1450 | hechizo, destello, disolución |
| `queen-finisher` | Reina | 1700 ms | windup 0; attack 400; impact 850; reaction 1030; despawn 1350; complete 1700 | dash, filo, explosión controlada |

Los tiempos son guías iniciales, no cronogramas definitivos. El contacto no calcula daño: `chess.js` ya ha determinado que el defensor sale del tablero.

### Variaciones sin multiplicar contenido

- Reutilizar la coreografía base según categoría del atacante.
- Defensor reproduce `Hit`, `Block` opcional o `Defeat` con variantes.
- Cámara/sonido/cue alterados para identidad; no 36 combinaciones únicas.
- Duelos de peones a menudo deben poder reproducirse en modo reducido para no ralentizar una partida.

## Audio

- Sonido de selección, pasos cortos con carácter por pieza, tajo, choque, reacción breve y caricaturesca (nunca gore). La música de fondo sigue siendo opcional y fuera del MVP.
- Reproducir audio tras interacción del usuario (restricciones autoplay móviles).
- Un solo impacto por `duel.id`, sincronizado al cue `impact`.
- Volumen y silencio, recordados en el navegador.
- Cada facción tiene su voz: el Reino de Marfil suena a latón cálido y oro; la Orden Arcana, a cristal y luz fría (selección, hechizo, disolución, floritura y fanfarria).
- Implementado en F4 (`src/audio/`, ver `docs/STATE.md`).

## UX y accesibilidad

- Panel escritorio con turno, último SAN, historial, deshacer, reiniciar, opciones.
- Móvil: tablero grande, acciones accesibles debajo, interfaz dentro de safe-area, targets táctiles generosos.
- Selector promoción Q/R/B/N obligatorio; representación inequívoca y etiquetas accesibles.
- Turno activo anunciado por texto, no solo color; estados de jaque con texto.
- Selector “Saltar animación”, configuración “Batallas rápidas / normales / desactivadas” futura.
- Mantener foco lógico al abrir/cerrar promociones, y respetar preferencias de movimiento reducido.

## Estados de terminal

- Check: advertencia textual y reacción no bloqueante.
- Checkmate: estado final decidido por chess.js, escena de rendición del rey, modal de victoria.
- Stalemate / insufficient material / repetition / 50 move: tablas con mensajes; distinguir reclamación FIDE en versión final.

## Primera vertical slice con calidad suficiente

1. Tablero visible y control táctil de movimientos legales.
2. Una pieza de peón creada en Blender (.blend + .glb) en el tablero, facción clara al menos.
3. Clips `Idle`, `Attack`, `Hit`, `Defeat` mínimos importados.
4. Captura e4xd5 reproducida, sin commit hasta final o skip.
5. No congelar navegador durante batalla; si se omite, completar una sola vez.
6. Probar en un móvil real, documentar limitaciones.
