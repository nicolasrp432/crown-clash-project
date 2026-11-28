# ADR-0007 — Identidad de actores derivada del historial y máquina de fases

**Estado:** aceptada, 2026-11-28 (F1).

**Decisión:**

1. **Identidad:** `deriveActors(history)` (`src/chess/actors.ts`) es una función pura. Asigna a cada pieza un id estable basado en su casilla inicial (`wp-e2`, `bn-g8`) y lo mantiene en movimientos, capturas, al paso, enroque (la torre conserva su id) y promoción (cambia `type`, no `id`). Como se deriva del historial, el undo restaura las identidades exactamente. La FEN nunca se usa para identificar objetos visuales.
2. **Fases:** `idle → selecting → moving → battling → resolving → idle`, con `promoting` como estado lateral.
   - Movimiento sin captura: se confirma en el historial de inmediato (`moving`) y la entrada queda bloqueada hasta que la escena llama a `completeMotion(id)`.
   - Captura: se escenifica sin confirmar (`moving` durante la aproximación, `battling` desde `windup`). En el cue `despawn` se confirma **una sola vez** y pasa a `resolving`; el cue `complete` vuelve a `idle`. `finishBattle(id)` (saltar) confirma si hacía falta y termina. Los cues con un id obsoleto se ignoran.
   - Undo durante un duelo sin confirmar cancela el duelo. Después de `despawn`, deshace la captura.
3. **Escena:** los actores se renderizan por id. Cada viaje parte de la posición visual actual, así que cualquier interrupción es segura. El `BattleDirector` anima los mismos actores del tablero, así que no hay copias ni saltos al terminar.

**Consecuencias:** la posición lógica es inequívoca en todo momento: es el historial confirmado. La escena puede ir por detrás, pero nunca por delante. Cubierto por `tests/actors.test.ts`, `tests/chess.test.ts` y `tests/choreography.test.ts`, y verificado en navegador con `tools/qa` (escenarios capture, cancel y castle).
