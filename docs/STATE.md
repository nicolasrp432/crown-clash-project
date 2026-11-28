# Estado vivo y verificación del proyecto

Actualizado: 2026-11-28. Este documento distingue deliberadamente **preparado** de **probado**.

## Lo que se ha preparado en este entorno

- Recuperado y extendido el ZIP `crown-clash-starter.zip` del prototipo anterior.
- Base Vite/React 19/TypeScript, React Three Fiber, chess.js, GSAP y Zustand.
- Tablero procedimental 8×8, selección de movimientos, animación provisional de captura, botones deshacer/reiniciar.
- Selector de promoción Q/R/B/N en UI; estado de promoción `promoting`.
- Guardas de `duel.id` para evitar commit de una cinemática obsoleta; historial SAN.
- Entrada para un modelo GLB de peón con Drei; activación opt-in `VITE_USE_GLB_PAWN=true`.
- Script Blender Python para generar un peón original provisional y exportarlo como `.blend` y `.glb` con clips de transformaciones.
- Configuraciones MCP para Cursor/Claude/VS Code y ejemplo Codex, con safe mode y localhost.
- Contrato `AGENTS.md` + adaptadores para Claude, Gemini, Copilot, Cursor.
- Documentación y tests Vitest escritos, **no ejecutados contra las dependencias npm**.

## Verificaciones realmente disponibles

- Node.js v22.16.0 y Git disponibles en entorno de empaquetado.
- Python script compilable sintácticamente: pendiente comprobación automática de empaquetado.
- Blender **no está instalado en este entorno**, por lo que no existe modelo `.blend`/`.glb` verificado ni conexión MCP funcionando aquí.
- Registro npm inaccesible o muy lento en esta sesión; **`npm install`, `npm test`, `npm run typecheck` y `npm run build` requieren verificación local del usuario/agente**.
- Ningún juego se publicó ni se conectó a servicios externos.

## Lo que NO está implementado

- No hay modelo 3D definitivo riggeado por pieza.
- No hay sistema BattleDirector real con AnimationMixer + eventos, solo una coreografía de prueba.
- No hay motor Stockfish ni jugador CPU.
- No hay sonido, partida online, backend, ajustes gráficos completos ni rendimiento medido.
- La UI de tablas sigue el comportamiento de `chess.js` y debe distinguir reclamaciones FIDE más adelante.
- No se ha probado la integración de `.glb` con animaciones en un navegador.

## Cómo retomar el trabajo en tu Mac

```bash
npm run doctor
npm install
npm run typecheck
npm test
npm run build
npm run dev
```

En un terminal aparte, una vez instalado Blender:

```bash
uvx mcp-for-blender setup    # opcional; para manejar Blender con un agente
npm run blender:pawn         # genera un primer modelo usando Blender Python
```

Después verificar `.blend` y `.glb`, activar `VITE_USE_GLB_PAWN=true` y probar la escena con el archivo real.

## Verificado en el Mac del usuario (2026-11-28)

- Node v24.18.0; dependencias instaladas.
- `npm run typecheck` OK · `npm test` 8/8 OK · `npm run build` OK (bundle JS 1,23 MB, aviso de chunk > 500 kB).
- Blender 5.2.2 LTS instalado en `/Applications/Blender.app` (no está en PATH; usar ruta absoluta para headless).
- `uvx` disponible. MCP Blender **no conectado**: `get_addon_status` falla en localhost:9876 (Blender cerrado o servidor del addon sin iniciar).
- El proyecto no es repositorio git.
- El plan por fases para terminar el MVP está en `docs/ROADMAP.md`.

## F1 completada (2026-11-28)

**Hechos demostrados:**

- `npm run typecheck` OK · `npm test` **28/28** (actors 7, chess 15, choreography 6) · `npm run build` OK (JS 1,27 MB, aviso de chunk pendiente para F7).
- QA en Chrome headless con clics reales (`tools/qa/capture.mjs`), escritorio 1366×900 y móvil 390×844:
  - `move`: e2-e4 con pasos; Cg8-f6 en salto con arco.
  - `castle`: rey y torre viajan, cada uno con su id; la torre lleva retardo.
  - `capture`: e4 d5 exd5 → aproximación, plano bajo sin oclusión, chispas, el defensor cae y se desvanece, historial `[e4,d5,exd5]` una sola vez.
  - `cancel`: undo a mitad de duelo → historial `[e4,d5]` y actores restaurados; doble skip → una sola confirmación, fase `idle`.
  - `select`: destinos dorados; en jaque, halo carmesí y armadura del rey pulsando, visibles por encima de los peones.
- El puente de depuración `window.__cc` no aparece en el build de producción (grep comprobado).
- Git en `main`, con commits por paso.

**No verificado:** framerate en dispositivos reales; Safari iOS; interacción táctil real (solo emulación de viewport). Swiftshader hace que los tiempos de las capturas no representen la velocidad real.

## Próximo hito inequívoco

**F2**: CC-031 (`tools/blender/cc_rig.py`) → CC-032 (peón con 6 clips, headless Blender 5.2.2) → CC-033 (`CharacterActor` con clips verificados en navegador). Ver `docs/TASKS.md`.

## Plantilla de actualización para agentes

```text
Fecha:
Tarea:
Hechos demostrados:
Comandos y resultados:
Archivos editados:
Limitaciones / no verificado:
Próxima acción:
```
