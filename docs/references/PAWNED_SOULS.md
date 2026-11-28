# Referencia: Pawned Souls (verificada)

> **Tipo:** referencia visual, audiovisual y de lenguaje de combate (no referencia de reglas).
> **Fecha de verificación:** 28-11-2026.
> **Origen:** documento verificado por el responsable de producto, fusionado aquí el 28-11-2026. Sustituye a la nota provisional de F1.
> **Decisión vinculante:** [ADR-0004](../adr/0004-hybrid-dark-fantasy.md): **Battle Chess determina el juego; Pawned Souls inspira la sensación**.

## 1. Fuentes verificables

1. Página oficial del desarrollador Mika en itch.io: https://devmika.itch.io/pawned-souls
2. Ficha oficial de Steam: https://store.steampowered.com/app/5327580/Pawned_Souls/
3. Notas oficiales de la versión 1.05: https://devmika.itch.io/pawned-souls/devlog/1654669/pawned-souls-update-105
4. Notas oficiales de la versión 1.0.6.1: https://devmika.itch.io/pawned-souls/devlog/1655595/pawned-souls-update-1061
5. Exportación glTF y animación en Blender (documentación oficial): https://docs.blender.org/manual/en/4.0/addons/import_export/scene_gltf2.html

**Hechos confirmados** (no confundir con especulación del brief): el jugador controla un peón en combate de acción; los enemigos expresan movimientos del ajedrez (peones atacan en diagonal, caballos saltan en L, alfiles atacan en diagonal a distancia, torres en líneas y reina de forma rápida y multidireccional). La página pública de itch.io ofrece una compilación descargable; Steam lista una versión futura. La versión 1.05 destacó la ocupación inmediata de casillas tras una derrota, la sensación de cámara en esquivas y la respuesta audiovisual a golpes fuertes; la versión 1.0.6.1 añadió indicadores de casillas objetivo y seguimiento de ataques respecto a la cámara. **No significa que Crown & Clash deba implementar estas mecánicas de acción**.

## 2. Qué tomamos de la referencia

| Observación o idea | Traducción original a Crown & Clash | Prioridad |
|---|---|---|
| Piezas con comportamiento ligado a su movimiento | Silueta, animación y forma de entrar al combate diferenciadas por clase; los movimientos legales los decide `chess.js` | F2 |
| Cámara a la altura del personaje | Plano bajo y legible durante captura; vista isométrica libre para el turno | F3 |
| Impactos con sensación de peso | Anticipación -> aceleración -> contacto -> reacción -> recuperación | F2/F3 |
| Indicadores de casillas | Mantener highlights dorados y anillos de captura de F1; evitar solapamiento con personajes | Ya en F1 |
| Ataques pesados con vibración ambiental | Flash, sacudida discreta, polvo y sonido sincronizados al evento de contacto | F3 |
| Piedra desgastada, ambiente oscuro | Materiales tallados, hierro, bronce, iluminación cálida, acentos carmesí; siluetas visibles | Continuo |
| Derrotas impactantes | Caída y desintegración estilizada opcional con calidad adaptable; sin gore ni física compleja | F3+ |

## 3. Qué NO tomamos

- No hay combate libre en tiempo real, barra de salud, stamina, parry o esquiva jugable en el MVP.
- No cambiaremos reglas clásicas del ajedrez por comportamientos de enemigos.
- No se captura físicamente al rey: al dar jaque mate se ejecutará una secuencia de rendición/derrota separada.
- No se copiarán modelos, mallas, música, texturas, logos, personajes ni efectos de Pawned Souls: es una influencia, no una biblioteca de assets.
- No se pretende imitar su iluminación roja extrema en toda la partida si perjudica la legibilidad o el rendimiento móvil.

## 4. Guía específica para F2: rig procedural y primer peón

El objetivo de F2 es **una miniatura medieval estilizada ORIGINAL** que se vea bien en el tablero a escala pequeña y desde la cámara cinematográfica de captura. Evitar un personaje genérico compuesto solo por primitivos sin detalle.

**Silueta de peón:** cabeza/helmet ligeramente grandes, torso sólido, piernas cortas, hombros marcados, escudo y espada con perfiles identificables. Bevels y materiales metálicos discretos; contraste suficiente entre equipo y cuerpo; dos variantes de material (equipo claro/oscuro), no dos rigs incompatibles.

**Rig base humanoide** (peón, rey, reina y posiblemente alfil): raíz, cadera, torso, cabeza, brazos y piernas izquierdo/derecho, puntos de anclaje de espada y escudo. Torre/gólem y caballo/montura pueden usar rigs propios, compatibles en interfaz de animación aunque no compartan esqueleto.

**Contrato técnico a documentar y probar:**
- Fuente: script Python + `.blend`; runtime: `.glb`.
- GLB estándar glTF 2.0, cargable por `GLTFLoader` en Three.js.
- Orientación, dimensiones, escala de casilla y pivote en el suelo definidos una vez y verificados con una escena de prueba. En Three.js el eje vertical del mundo es Y; verificar que la exportación desde Blender convierta correctamente los ejes.
- Skinning rígido donde corresponda: cada vértice con peso 1,0 en un hueso (u otra solución jerárquica comprobada en GLB), sin deformaciones blandas accidentales.
- Los clips tienen nombres canónicos `Idle`, `Move`, `Attack`, `Hit`, `Defeat`, `Victory`. `Attack_A` solo se admite como alias temporal para modelos antiguos.
- Animaciones de desplazamiento preferentemente *in place*: el movimiento real entre casillas lo controla el motor de escena, evitando desplazamiento doble.
- No sobrescribir contratos o convenciones existentes sin inspeccionarlos primero.
- Validar por dos vías: prueba automatizada de integridad GLB/clips y previsualización real con `AnimationMixer` en navegador.
- Si Blender MCP no está disponible, usar Blender CLI/headless y comprobar el fichero exportado. No inventar una conexión MCP operativa.

### Criterios de calidad para el primer peón

1. Reconocible como peón/soldado a tamaño real de casilla, con cámara estratégica.
2. Buena lectura de casco, escudo, espada y dirección de ataque con cámara baja.
3. Cada articulación mantiene mallas rígidas, sin estiramientos o partes sueltas.
4. Las seis animaciones existen en GLB, se reproducen y pueden interrumpirse o mezclarse correctamente (la derrota puede ser no cíclica).
5. La animación `Attack` incluye un instante de contacto medible/documentado para sincronizar futuras chispas y audio.
6. La promoción no necesita cambiar de rig en F2, pero el sistema visual no debe romper la identidad estable creada en F1.
7. Sin regresiones en los tests de reglas, selección, captura, deshacer o control táctil.

## 5. Notas sobre derechos y precisión

Estas observaciones proceden de descripciones públicas y notas oficiales del desarrollador. No representan una auditoría cuadro a cuadro del juego completo. Si un agente afirma haber visto una animación concreta, deberá aportar captura/video o evidencia directa, no basarse en esta nota. Inspirarse en técnicas genéricas de arte, iluminación, animación y feedback es distinto de copiar assets protegidos.

## 6. Estado frente a esta guía (F2, 28-11-2026)

Los criterios de calidad de la sección 4 se comprobaron con El Recluta. Evidencia en `docs/STATE.md` y en `docs/review/`:

1. Reconocible desde la cámara estratégica: `docs/review/f2-board.jpg` y el render "Strategic angle".
2. Casco, escudo, espada y dirección del ataque legibles con cámara baja: `f2-duel-mobile.jpg`.
3. Mallas rígidas: el validador comprueba en el GLB que cada vértice pesa 1,0 en un solo hueso.
4. Seis clips presentes, reproducibles e interrumpibles en navegador: `npm run qa -- viewer` y `tests/animator.test.ts`.
5. Instante de contacto: `impactTime` 0,375 s en el manifiesto, alineado con el cue `impact`.
6. Identidad estable de F1 intacta: tests de actores y QA de captura, cancelación y enroque.
7. Sin regresiones: 34/34 tests y todos los escenarios de QA.

Índice: enlazado desde `AGENTS.md`, `README.md` y `docs/ART_DIRECTION.md`. ADR-0004 sigue siendo la autoridad sobre el alcance.
