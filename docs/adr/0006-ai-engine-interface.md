# ADR-0006 — IA: interfaz `ChessAIEngine` intercambiable, sin Stockfish

**Estado:** aceptada, 2026-11-28. Sustituye la mención a Stockfish de ADR-0001.

**Contexto:** Stockfish (GPL-3) obligaría a publicar el código si el juego se distribuye. Se quiere conservar la flexibilidad para una posible comercialización.

**Decisión:**

- No se integra Stockfish en esta fase.
- Primero se define una interfaz intercambiable:

```ts
interface ChessAIEngine {
  readonly id: string;
  readonly license: string;
  /** Recibe una posición legal (FEN + historial SAN) y devuelve un movimiento en SAN o UCI. */
  chooseMove(position: { fen: string; history: readonly string[] }, options: { level: number; signal: AbortSignal }): Promise<string>;
}
```

- La implementación por defecto es propia: minimax con poda alfa-beta, profundidad iterativa y evaluación material y posicional. Se ejecuta en un Web Worker. Se puede sustituir por una librería con licencia MIT tras verificar su compatibilidad.
- El motor nunca toca la escena 3D. Su jugada se valida y aplica con `chess.js` a través del mismo `GameController` que usa el jugador humano, así que sus capturas también disparan duelos.
- Las licencias de las dependencias se documentan antes de incorporarlas.

**Consecuencias:** la fuerza de juego será menor que la de Stockfish, suficiente para 3–4 niveles casuales. El cambio de motor se limita a una implementación de la interfaz.
