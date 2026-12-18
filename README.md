# Crown & Clash ♛ ⚔️

**Ajedrez 3D con personajes de fantasía estilizada y capturas cinematográficas, diseñado para navegador y móvil.**

Proyecto personal en fase prealfa. Las reglas las controla chess.js. Cada colección tiene figuras de Blender animadas y permite combinar ejércitos por bando.

## Probar Leyendas

En Inicio, pulsa **Equipar** sobre la ilustración de Leyendas. Se seleccionan ambos ejércitos y la arena del Nexo. Elige **Dos jugadores** para empezar una partida local o **Contra IA** para seleccionar color y nivel. En **Armería** puedes cambiar de bando e inspeccionar las figuras en 3D. Las partidas locales ya guardadas conservan su configuración.

En la primera fila negra, los caballos son lanceros, los alfiles son oráculos y las torres son bastiones. Cada clase alterna dos ataques. Para ver los dos del caballo en una partida local juega `1. e4 Cf6 2. Cc3 Cxe4 3. d3 Cxc3`. En desarrollo, `/?viewer=knight&pack=legends&side=b` abre directamente el visor del Lancero. La [guía de modelos](docs/ASSET_CONTRACT.md) explica cómo regenerar el conjunto y los visores sin conexión.

Para crear una edición de una pieza, combinar versiones por bando o añadir un escenario, consulta [la guía de contenido](docs/CONTENT.md).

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

### Personajes de Blender

```bash
npm run blender:build -- pawn                        # genera .blend + .glb + manifiesto (Blender headless)
npm run assets:validate -- public/models/pawn.glb    # comprueba el contrato del GLB
npm run qa -- viewer --piece rook                    # posa todos los clips en el navegador (con npm run dev -- --port 5199)
```

`tools/blender/run.sh` busca Blender en `$BLENDER`, en el `PATH` o en `/Applications/Blender.app`. Con el servidor de desarrollo, `/?viewer=pawn` abre el visor de animaciones. Contrato y procedimiento completos en [docs/ASSET_CONTRACT.md](docs/ASSET_CONTRACT.md).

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
| [docs/ART_DIRECTION.md](docs/ART_DIRECTION.md) | Paleta, escena, feedback, movimiento y combate |
| [docs/references/PAWNED_SOULS.md](docs/references/PAWNED_SOULS.md) | Referencia audiovisual verificada (no de reglas) |
| [docs/review/](docs/review/) | Capturas de revisión por fase (personajes, duelos, móvil) |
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
src/scene/          tablero, cámara, actores, personajes (characters/)
src/combat/         BattleDirector y coreografías
src/viewer/         visor de animaciones (solo dev)
src/ui/             paneles e interacción
assets/blender/     fuentes .blend editables
public/models/     GLB listos para navegador
tools/blender/     toolkit de rig (cc_rig.py), piezas, build, validación, revisión
tools/qa/          QA visual en Chrome headless
tests/             pruebas de lógica
docs/              fuente de verdad para diseño y agentes
```

## Qué funciona hoy / qué falta

✅ Reglas completas, identidad estable de piezas, movimiento con personalidad por tipo, feedback de tablero, las seis piezas de Blender con rig rígido, duelos escenificados por familia con VFX (rayo arcano, carga, martillazo, combo), jaque mate con rendición del rey y pantalla de resultado, menú de inicio con dos jugadores en el mismo dispositivo o contra la máquina (5 niveles, ajustable en partida), partida guardada al recargar, ajustes de batallas, calidad y sonido, historial y capturas, cámara libre (órbita, zoom hasta las miniaturas, doble clic para acercarse), audio sintetizado por código y sincronizado con cada golpe (volumen y silencio con M), visor de animaciones y QA visual y de audio automatizada. Estado detallado en [docs/STATE.md](docs/STATE.md).

⏳ Rendimiento en móviles reales (F7; el escritorio ya está medido en GPU real) y juego en línea contra otra persona (F8, propuesto en [docs/ONLINE_PLAN.md](docs/ONLINE_PLAN.md), pendiente de decisión). **No confundas la presencia del código o la configuración con una verificación de ejecución.**

## Condiciones de desarrollo

- No publiques ni crees repositorios remotos sin aprobación.
- La regla de ajedrez se decide ANTES de la animación y se confirma una sola vez al terminar/omitir la captura.
- Prohibido reescribir el motor de reglas dentro de componentes 3D.
- La fase inicial será local, sin Supabase ni claves externas.
- Licencias de modelos, texturas y dependencias deben documentarse antes de incorporarlas.

---

Este proyecto es una creación original inspirada en la idea de capturas animadas de *Battle Chess*; no reutiliza sus sprites, sonidos, marcas ni arte protegido.
