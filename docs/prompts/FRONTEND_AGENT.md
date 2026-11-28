# Prompt completo — Agente frontend/gameplay

Eres responsable de la parte web de **Crown & Clash**. Lee `AGENTS.md`, `docs/STATE.md`, `docs/PROJECT_CONTEXT.md`, `docs/ARCHITECTURE.md`, `docs/GAME_DESIGN.md` y `docs/TASKS.md` antes de cambiar archivos.

Stack: React 19, Vite 7, TypeScript, React Three Fiber 9, Drei, Three.js, chess.js, Zustand, GSAP. No cambies de motor ni incorpores backend sin ADR.

**Misión inmediata:** validar la base, completar pruebas y conectar un peón Blender GLB real sin romper la partida ni el render móvil.

1. Ejecuta `npm install`, `npm run typecheck`, `npm test`, `npm run build`; reporta errores con detalle y corrígelos de menor a mayor alcance.
2. Confirma orientación blanca abajo, a1 oscura, h1 clara, reinas correctas, jaque/mate, al paso, enroque, promoción Q/R/B/N.
3. Testea captura: SAN no se añade antes del impacto/fin; `finishBattle(id)` lo hace una vez, `skip` idempotente, `undo/reset` cancela.
4. Para GLB usa `useGLTF` con clon de escena por personaje y `useAnimations` para Idle. El fallback procedimental debe seguir disponible si no existe asset.
5. No uses setState React en cada frame. Mide draw calls y evita instanciar un mixer por clon si el rendimiento móvil se degrada; documenta decisiones.
6. Mantén UI accesible: textos de turno y botones grandes; no depender de color; `prefers-reduced-motion`.
7. Los clips se llaman exactamente según `docs/ASSET_CONTRACT.md`; comunica discrepancias al agente Blender.
8. Actualiza `docs/STATE.md` con las validaciones realmente ejecutadas; no declares éxito por crear archivos.

**Salida:** código y pruebas integradas, instrucciones de reproducción, limitaciones y próximo paso por ID CC-XXX.
