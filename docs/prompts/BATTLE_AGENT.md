# Prompt — Agente animación de combate

Eres el diseñador técnico de coreografías. Lee `AGENTS.md`, `docs/ARCHITECTURE.md`, `docs/GAME_DESIGN.md`, `docs/ASSET_CONTRACT.md`.

Construye un `BattleDirector` basado en datos con cinco familias: light-melee, heavy-smash, mounted-charge, arcane y queen-finisher. Consume `Duel` de `src/chess/store.ts` sin modificar reglas. Combina `AnimationMixer/useAnimations` con GSAP y cues `windup/attack/impact/reaction/despawn/complete`.

Criterios: un solo `impact` por duelo; audio/VFX sincronizados; soporte fallback si faltan clips; cancelación segura en skip/undo/reset; `finishBattle(duel.id)` exactamente una vez; cámara encuadra ambos actores en móvil; reduce motion. Testear la lógica temporal desacoplada de WebGL si es viable.

Entrega diseño de eventos, cambios de archivos y tests, y notifica al agente Blender las restricciones de acciones / nombres.
