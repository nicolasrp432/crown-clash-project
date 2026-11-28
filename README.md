# Crown & Clash ♛ ⚔️

**Ajedrez 3D con personajes de fantasía estilizada y capturas cinematográficas, diseñado para navegador y móvil.**

Proyecto personal, *pre-alpha v0.2*. La lógica del ajedrez es real; los personajes actuales son geométricos hasta exportar los assets de Blender.

## Iniciar en local

**Requisitos:** Node.js >=20.19 o >=22.12, npm. Recomendado Blender 4.2+ y `uv` para modelar con un agente.

```bash
# 1. Desde la carpeta del proyecto
bash tools/bootstrap-local.sh  # instala, valida tipos, ejecuta tests y build
npm run dev
```

Abre la URL de Vite (habitualmente `http://localhost:5173`).

```bash
npm run typecheck   # TypeScript
npm test            # pruebas de reglas y capturas
npm run build       # compilación de producción
npm run doctor      # comprueba Node, Blender, uvx y assets
```

### Generar el primer modelo con Blender

```bash
npm run blender:pawn
# o: blender --background --python tools/blender/generate_pawn.py
# macOS si Blender no está en PATH:
# /Applications/Blender.app/Contents/MacOS/Blender --background --python tools/blender/generate_pawn.py
```

Esto está diseñado para generar `assets/blender/pawn-ivory.blend` y `public/models/pawn-ivory.glb`. Cuando el archivo exista, cambia `VITE_USE_GLB_PAWN=true` en `.env` y reinicia Vite. **El script no ha sido ejecutado ni validado en Blender en este entorno**; ver [flujo Blender](docs/BLENDER_MCP.md) y [contrato de assets](docs/ASSET_CONTRACT.md).

## Conectar un agente de IA a Blender

Recomendación: [MCP for Blender (comunitario)](https://github.com/ahujasid/mcp-for-blender) + Blender local. Para un primer uso en macOS:

```bash
brew install uv
uvx mcp-for-blender setup
```

El asistente de configuración permite elegir Codex, Cursor, Claude Code u otros clientes e instala el addon. **Revisa lo que modificará antes de aceptarlo.** Abre Blender, comprueba el panel "MCP for Blender" y reinicia el cliente MCP. Se incluyen ejemplos de configuración segura: `.cursor/mcp.json`, `.mcp.json`, `.vscode/mcp.json` y `.codex/config.toml.example`. Lee [docs/BLENDER_MCP.md](docs/BLENDER_MCP.md).

**Seguridad:** el MCP permite que un agente ejecute código Python dentro de Blender. Activa `BLENDER_MCP_SAFE_MODE=1`, limita el socket a `localhost` y usa solo un cliente MCP conectado a Blender a la vez.

## Contexto para múltiples LLM

**Empieza por [`AGENTS.md`](AGENTS.md)**, que sirve como contrato universal. Claude Code leerá además `CLAUDE.md`; Gemini, `GEMINI.md`; Copilot, `.github/copilot-instructions.md`; Cursor, `.cursor/rules/00-project.mdc`. Los archivos específicos **remiten a la misma documentación**, sin crear reglas incompatibles.

| Documento | Para qué sirve |
|---|---|
| [docs/PROJECT_CONTEXT.md](docs/PROJECT_CONTEXT.md) | Visión, alcance, criterios de producto, restricciones |
| [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md) | Reglas de experiencia, piezas, coreografías, UX |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Sistemas, estado, eventos, límites de módulos |
| [docs/ASSET_CONTRACT.md](docs/ASSET_CONTRACT.md) | Requisitos verificables para `.blend` / `.glb` |
| [docs/BLENDER_MCP.md](docs/BLENDER_MCP.md) | MCP, scripting, seguridad y validación de modelos |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Hitos, entregables, aceptación y dependencias |
| [docs/TASKS.md](docs/TASKS.md) | Backlog con tareas delegables a varios agentes |
| [docs/STATE.md](docs/STATE.md) | Qué está implementado y qué NO está verificado |
| [docs/prompts/](docs/prompts/) | Prompts prácticos: SESSION_START, SESSION_END, frontend, modelado y combate |
| [docs/adr/](docs/adr/) | Decisiones técnicas y sus razones |

## Tecnologías

- React 19 + TypeScript + Vite 7.
- Three.js + React Three Fiber 9 + Drei para la interfaz 3D.
- chess.js para legalidad, PGN/SAN, enroque, al paso, promoción, jaque/mate.
- Zustand para estado de partida y director de secuencias.
- GSAP para coreografías 3D y movimiento de cámara.
- Blender para los personajes: `.blend` como fuente, `.glb` para runtime.
- Vitest para pruebas automatizadas.
- IA propia (minimax + alfa-beta) en un Web Worker tras la interfaz `ChessAIEngine`: **planeada** (ADR-0006).

## Estructura

```text
src/chess/          motor y estado de partida (autoritativo)
src/scene/          tablero, cámara, prototipos, reproductor de combate
src/ui/             paneles e interacción
assets/blender/     fuentes .blend editables
public/models/     GLB listos para navegador
tools/blender/     scripts Python de generación/exportación
tests/             pruebas de lógica
docs/              fuente de verdad para diseño y agentes
```

## Qué funciona hoy / qué falta

✅ Tablero 8×8, jugadas legales, captura animada elemental, selección táctil, deshacer, reiniciar, selector de promoción Q/R/B/N, guardia contra callbacks obsoletos de combate.

⏳ Personajes riggeados reales, conexión MCP probada con Blender, sonido, IA, online, optimización medida en dispositivos, pruebas ejecutadas y build validado. **No confundas la presencia del código o la configuración con una verificación de ejecución.**

## Condiciones de desarrollo

- No publiques ni crees repositorios remotos sin aprobación.
- La regla de ajedrez se decide ANTES de la animación y se confirma una sola vez al terminar/omitir la captura.
- Prohibido reescribir el motor de reglas dentro de componentes 3D.
- La fase inicial será local, sin Supabase ni claves externas.
- Licencias de modelos, texturas y dependencias deben documentarse antes de incorporarlas.

---

Este proyecto es una creación original inspirada en la idea de capturas animadas de *Battle Chess*; no reutiliza sus sprites, sonidos, marcas ni arte protegido.
