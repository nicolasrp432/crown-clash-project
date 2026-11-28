# ADR-0001 — Juego web y separación del motor de ajedrez

**Estado:** aceptada, 2026-11-28.

**Contexto:** crear un ajedrez 3D moderno, estilizado y compatible con móviles, con reglas reales y animaciones de captura.

**Decisión:** React 19 + TypeScript + Vite 7 para aplicación, Three.js/R3F 9/Drei para render, chess.js para las reglas y Zustand para el estado. Usar WebGL 2 en primera fase. GSAP coordina cámaras; clips GLB en AnimationMixer. Stockfish WASM más adelante en Web Worker.

**Razón:** se adapta al frontend web, facilita módulos independientes y posibilita controlar bundle/rendimiento. No requiere Unity/Unreal ni backend para primer prototipo.

**Consecuencias:** habrá que controlar explícitamente componentes de render y estados visuales; la calidad del GLB y el coste de animación importan. React 19 debe permanecer compatible con R3F 9. Ninguna regla de ajedrez se debe recalcular en la escena.

**Nota 2026-11-28:** la parte de Stockfish queda sustituida por [ADR-0006](0006-ai-engine-interface.md).
