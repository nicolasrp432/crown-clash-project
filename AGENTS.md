# Instrucciones para TODOS los agentes — Crown & Clash

Lee este archivo ANTES de editar cualquier cosa. Esta es la entrada común para Codex, Claude, Cursor, Copilot, Gemini y agentes MCP.

## Contexto obligatorio en este orden

1. `docs/PROJECT_CONTEXT.md`: visión y límites de producto.
2. `docs/STATE.md`: qué existe y cuál es el siguiente hito.
3. `docs/ARCHITECTURE.md`: capas, contratos y transición de estados.
4. `docs/GAME_DESIGN.md`: identidad, gameplay, personajes y cámara. `docs/ART_DIRECTION.md` y `docs/references/` para lo visual (ADR-0004).
5. `docs/ASSET_CONTRACT.md` y `docs/BLENDER_MCP.md` al tocar 3D.
6. `docs/TASKS.md` antes de elegir una tarea; `docs/adr/` ante decisiones estructurales.

Si encuentras contradicciones, no inventes una nueva fuente de verdad: documenta el conflicto, propone una decisión y actualiza el ADR correspondiente. Los archivos `CLAUDE.md`, `GEMINI.md` y reglas de otros clientes solo son adaptadores a este contrato.

## Reglas innegociables

- `chess.js` es la autoridad; Three.js NO decide qué es una jugada legal.
- Nunca hagas commit de una captura antes de completar/omitir la coreografía. Un `duel.id` antiguo no debe completar un duelo nuevo.
- Promoción Q/R/B/N, enroque y al paso deben mantenerse legales y probados.
- El rey NO puede ser capturado. El mate es un estado terminal.
- Fuente de modelos: `assets/blender/*.blend`; runtime: `public/models/*.glb`. No sustituir fuente `.blend` por un OBJ suelto sin decisión documentada.
- Prioriza 60 fps escritorio / 30–60 fps móvil como metas, no como resultados medidos.
- No introduzcas servicios en la nube, telemetría, claves, pagos ni dependencias remotas sin justificarlo y obtener autorización cuando corresponda.
- No ejecutes comandos destructivos en el equipo del usuario, no sobrescribas trabajo ajeno ni publiques sin permiso.
- Nada de asset visual copiado de Battle Chess original; diseño original.

## Concurrencia multiagente

- Antes de trabajar, define tarea `CC-XXX` desde `docs/TASKS.md` y área de archivos. Evita que dos agentes modifiquen el mismo archivo simultáneamente.
- Una tarea = un objetivo + archivos propietarios + aceptación y verificación. Si falta contexto, consulta docs antes de inventar.
- Cambios en las API públicas (`GameStore`, `Duel`, `AssetContract`) requieren actualización simultánea de tests y docs.
- Assets grandes deben ser generados de forma reproducible, con nombre/versionado y procedencia. Si otro agente modela, entrega `.blend`, `.glb`, nombres de clips, capturas de revisión y reporte de polígonos.
- Al finalizar, anota en `docs/STATE.md` los hechos comprobados, comandos ejecutados, limitaciones y siguiente paso. No declares tests aprobados si no los corriste.
- Los agentes que trabajen con MCP no deben correr instancias simultáneas del servidor Blender al mismo puerto. Preferir modo seguro y `localhost`.

## Comprobaciones mínimas antes de entregar

```bash
npm run typecheck
npm test
npm run build
```

Cambios en personajes: `npm run blender:build -- <pieza>`, `npm run assets:validate -- public/models/<pieza>.glb` y la lista de aceptación de `docs/ASSET_CONTRACT.md`. Referencia audiovisual verificada: `docs/references/PAWNED_SOULS.md`.

Cambios visuales: con `npm run dev -- --port 5199 --strictPort` levantado, ejecuta `npm run qa -- <overview|select|move|capture|cancel|castle|all> [--mobile]` y revisa las capturas en `qa-shots/`. El arnés hace clics reales en el canvas.

En un cambio Blender: generar `.blend` y `.glb`, verificar apertura, animaciones exportadas y orientación en Three.js; si Blender no está disponible, marcar **NO VERIFICADO**.

## Jerarquía de objetivos

1. Motor correcto y robusto (incluye capturas especiales).
2. Una vertical slice con peón GLB y duelo animado end-to-end.
3. Interacción móvil, calidad adaptable, UX accesible.
4. El resto de las piezas; luego CPU (`ChessAIEngine`, sin Stockfish); luego contenido adicional.

## Formato breve de handoff

```text
Tarea: CC-XXX
Estado: hecho / parcial / bloqueado
Archivos modificados: ...
Validaciones ejecutadas (resultado): ...
Riesgos: ...
Siguiente acción concreta: ...
```
