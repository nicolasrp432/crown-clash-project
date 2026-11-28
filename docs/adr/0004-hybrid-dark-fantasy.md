# ADR-0004 — Dirección híbrida: reglas de Battle Chess, sensación de fantasía oscura

**Estado:** aceptada, 2026-11-28.

**Contexto:** el producto mezcla dos referencias. Battle Chess (1988) define el juego: ajedrez completo por turnos donde cada captura es una escena. Pawned Souls se usa como referencia de atmósfera, peso de los movimientos, cámara, impacto e iluminación. Sin una decisión explícita, el alcance podría derivar hacia un combate soulslike en tiempo real.

**Decisión:**

- **Battle Chess decide cómo se juega. Pawned Souls inspira cómo se siente.**
- Las capturas son coreografías predeterminadas. El atacante siempre gana, porque `chess.js` ya validó la captura.
- Quedan fuera del MVP: salud, stamina, esquivas o parry controlables, progresión RPG y mundos abiertos.
- Estilo de fantasía medieval estilizada con atmósfera oscura: piezas como figuras de colección, con intensidad audiovisual en los impactos.
- Dos cámaras: estratégica isométrica para jugar, y baja, cercana y cinematográfica para las capturas.

**Consecuencias:** las inversiones de arte y animación se miden por legibilidad del tablero, peso de los movimientos y lectura del impacto. Se descarta cualquier propuesta que añada interacción durante el combate. Detalle visual en [`docs/ART_DIRECTION.md`](../ART_DIRECTION.md); notas de referencia en [`docs/references/PAWNED_SOULS.md`](../references/PAWNED_SOULS.md).
