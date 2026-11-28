# ADR-0002 — Capturas: resultado lógico antes de animación visual

**Estado:** aceptada, 2026-11-28.

**Decisión:** comprobar una jugada con chess.js en copia temporal, reservar el resultado (`duel` + SAN), reproducir captura sobre tablero previo y confirmar exactamente una vez al terminar u omitir. `duel.id` valida el callback.

**Motivo:** el ataque no debe decidir ganador ni inventar física de combate. Proteger contra múltiples callbacks, cancelación, reset y transición de ruta.

**Consecuencias:** mantener capa visual separada, IDs monotónicos, efectos GSAP cancelables y tests de regresión para en passant, promoción, skip y undo. En ajedrez nunca se captura físicamente el rey: el mate termina partida.
