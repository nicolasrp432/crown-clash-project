# Backlog de tareas y reparto multiagente

Formato: `ID | Estado | Dueño recomendado | Archivos | Entrega y validación`.

## P0 — Arranque y robustez

| ID | Estado | Agente | Archivos principales | Criterio de aceptación |
|---|---|---|---|---|
| CC-001 | Preparado, no validado | Frontend | `package.json`, `src/` | Instalar, `npm run build`, `npm test`, abrir juego local |
| CC-002 | Implementado, no probado en npm | Rules | `src/chess/store.ts`, `src/ui/GameUI.tsx`, `tests/chess.test.ts` | Selector Q/R/B/N, historial correcto, reset y skip sin commit doble |
| CC-003 | Preparado | Docs | `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `docs/*` | Todos los agentes consultan una sola fuente de verdad |
| CC-004 | Preparado | Tooling | `.mcp.json`, `.cursor/mcp.json`, `.vscode/mcp.json`, `.codex/*` | Cliente detecta MCP y consulta Blender REAL, sin declarar conexión antes |
| CC-005 | Pendiente | QA | `tests/`, `src/chess/` | Añadir tests de estado de promoción y en passant por UI, posición terminal y tablas |

## P1 — Blender y modelado

| ID | Estado | Agente | Archivos principales | Criterio de aceptación |
|---|---|---|---|---|
| CC-030 | Pendiente | Blender-MCP | Cliente / addon local | `get_addon_status` y `get_scene_info` devuelven datos reales |
| CC-031 | Script preparado, NO ejecutado | Blender | `tools/blender/generate_pawn.py`, `assets/blender/`, `public/models/` | `.blend` y `.glb` correctos; clips inspeccionados y documentados |
| CC-032 | Integración lista, NO verificada | Frontend3D | `src/scene/BlenderPawn.tsx`, `PieceFigure.tsx` | GLB se muestra en peones sin 404, orientación correcta y Idle funcional |
| CC-033 | Pendiente | Blender | `assets/blender/pawn-ivory.blend` | Rig, detalles estilizados, 6 clips sin root-motion no deseado |
| CC-034 | Pendiente | Art lead | `docs/ASSET_CONTRACT.md`, renders | Aprobación silueta, paleta y escala en vista tablero móvil |

## P2 — Combate

| ID | Estado | Agente | Archivos principales | Criterio de aceptación |
|---|---|---|---|---|
| CC-040 | Pendiente | Animation | `src/combat/BattleDirector.ts` | timeline data-driven, cancelable, cues coherentes |
| CC-041 | Pendiente | Animation+Blender | GLB peón y `src/scene/` | Attack_A / Hit / Defeat sincronizados |
| CC-042 | Pendiente | Render | cámara, iluminación, VFX | Impacto legible en móvil, sin flashing intenso |
| CC-043 | Pendiente | Rules+QA | `tests/` | skip, undo, reset y callbacks tardíos cubiertos |

## P3 — UX y expansión

| ID | Estado | Agente | Archivos principales | Criterio de aceptación |
|---|---|---|---|---|
| CC-020 | Pendiente | UI | `src/ui`, CSS | Modal promoción enfocable, teclado y lectores de pantalla |
| CC-021 | Pendiente | UI | `src/ui`, `src/scene` | targets táctiles, modo movimiento reducido, mensajes precisos |
| CC-024 | Pendiente | Chess | `src/chess`, UI | tablas reclamables vs automáticas diferenciadas |
| CC-050 | Pendiente | Blender | GLB restantes | 6 clases con bases estilísticas coherentes |
| CC-060 | Pendiente | Engine | `src/workers` | Stockfish en worker sin bloquear render, licencia cumplida |
| CC-070 | Pendiente | Performance | `src/scene`, config | 3 perfiles, medición real de FPS, memoria y tiempo de carga |
| CC-090 | Pendiente | Release | CI / docs | build reproducible + despliegue privado aprobado |

### Protocolo de trabajo

Antes de empezar elige UNA tarea; identifica archivos propios y dependencias. Añade el resultado factual a `docs/STATE.md`. Si se modifica un contrato común, avisar a los otros agentes y actualizar tests. No cambies el estado de una tarea de preparado a verificado sin ejecutar la prueba.
