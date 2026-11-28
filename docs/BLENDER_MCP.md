# Flujo de Blender para agentes: MCP + scripts reproducibles

## Objetivo

Que cualquier agente compatible con MCP pueda trabajar con Blender de forma visual (crear/editar objetos, materiales, animaciones, renderizar y revisar) y que el repositorio conserve **fuentes editables y automatización**.

**Integración propuesta:** [ahujasid/mcp-for-blender](https://github.com/ahujasid/mcp-for-blender) — proyecto comunitario independiente de Blender Foundation. El servidor MCP se conecta al addon de Blender mediante socket local; por diseño puede ejecutar Python dentro de Blender. Lee las advertencias de seguridad antes de usar.

## Requisitos recomendados

- macOS / Windows / Linux con Blender instalado (Blender 4.2+ recomendado en nuestro proyecto).
- `uv` / `uvx` (para gestionar el servidor MCP).
- Cliente MCP: Codex, Claude Code, Cursor, VS Code u otro compatible.
- Repositorio Crown & Clash abierto en el mismo equipo.

## Configuración inicial (macOS)

1. Instala Blender desde `https://www.blender.org/download/` (si no lo tienes).
2. Instala `uv`: `brew install uv`.
3. Abre un terminal y ejecuta `uvx mcp-for-blender setup`. El instalador oficial del proyecto te ofrece configurar clientes y addon. **Revisa los cambios propuestos antes de aceptar**.
4. Abre Blender y revisa `Edit → Preferences → Add-ons` para confirmar "MCP for Blender".
5. En una ventana 3D pulsa `N`, entra en el panel `MCP for Blender` e inicia el servidor si no se inició automáticamente.
6. Reinicia completamente Cursor/Codex/Claude/VS Code; solo usa un cliente conectado a Blender a la vez.
7. Pide una prueba de conexión: "Usa Blender MCP para consultar versión y lista de objetos de la escena; no modifiques nada". El agente debe usar herramientas reales y devolver la respuesta.

## Configuración manual, sin instalador de terceros

El repo incluye `.cursor/mcp.json` y `.mcp.json` con:

```json
{
  "mcpServers": {
    "blender": {
      "command": "uvx",
      "args": ["mcp-for-blender"],
      "env": {
        "BLENDER_HOST": "localhost",
        "BLENDER_PORT": "9876",
        "BLENDER_MCP_SAFE_MODE": "1",
        "DISABLE_TELEMETRY": "true"
      }
    }
  }
}
```

**Cursor:** usa `.cursor/mcp.json` dentro del proyecto. Confirmar en Settings → MCP que el servidor se detecta.

**Claude Code:** suele cargar `.mcp.json` en la raíz del proyecto; en caso necesario registra manualmente: `claude mcp add blender uvx mcp-for-blender` y configura variables de entorno de seguridad.

**Codex:** el fichero `.codex/config.toml.example` muestra configuración para `~/.codex/config.toml`; o bien registra:

```bash
codex mcp add blender --env BLENDER_MCP_SAFE_MODE=1 --env DISABLE_TELEMETRY=true -- uvx mcp-for-blender
codex mcp list
```

**VS Code:** `.vscode/mcp.json` utiliza el esquema `servers` y transporte `stdio`; revisar detección y permisos en la versión de VS Code instalada.

**Importante:** la presencia de un JSON de MCP NO demuestra que el addon esté instalado, que el servidor esté iniciado ni que el agente pueda conectarse. La prueba real requiere respuesta de `get_addon_status` / `get_scene_info`.

## Problemas frecuentes

- `uvx` no encontrado por una aplicación gráfica: usar la ruta absoluta obtenida con `which uvx`, reiniciar completamente cliente.
- Servidor no conecta: verificar Blender abierto, addon habilitado, servidor iniciado, `localhost` y puerto 9876.
- Conflicto de puerto: cerrar el otro cliente que inició MCP; no levantar varias conexiones al mismo addon.
- Comando Python bloqueado: safe mode protege contra scripts no seguros; dividir tareas en operaciones Blender normales, revisar antes de desactivar protección.
- Los nuevos modelos no aparecen: exportar `.glb` a `public/models/`, activar `.env`, reiniciar Vite y comprobar consola de red.
- Clips ausentes: revisar NLA/action naming, versión del exportador glTF y el visor GLB.

## Seguridad

- **Nunca expongas el socket MCP a Internet o a `0.0.0.0`.** Mantener `BLENDER_HOST=localhost` y addon escuchando en loopback.
- Usar `BLENDER_MCP_SAFE_MODE=1`. El servidor también admite `DISABLE_TELEMETRY=true`.
- No compartir tokens/keys en prompts ni guardar secretos en Git; generadores comerciales externos son OPCIONALES.
- Evitar instalar addons desconocidos o ejecutar scripts descargados sin revisarlos.
- Un agente puede borrar/alterar la escena actual. Trabajar sobre copia, guardar `.blend` con versionado y verificar antes de sobrescribir.
- MCP no garantiza modelado profesional por sí mismo; revisión visual, topología y rendimiento siguen siendo necesarios.


## Flujo de producción (verificado en F2)

**La fuente de verdad son los scripts. El MCP es una herramienta de inspección.**

1. Modelo y animaciones en `tools/blender/pieces/<pieza>.py` y `<pieza>_anim.py`, sobre el toolkit `tools/blender/cc_rig.py`.
2. Build headless reproducible: `npm run blender:build -- pawn` genera `assets/blender/pawn.blend`, `public/models/pawn.glb` y `src/scene/characters/pawn.manifest.json`.
3. Validación sin Blender: `npm run assets:validate -- public/models/pawn.glb`.
4. Revisión visual sin MCP: `bash tools/blender/run.sh -b assets/blender/pawn.blend -P tools/blender/review.py -- <dir>`, con renders EEVEE de la guardia, el ángulo estratégico y las poses clave de cada clip.
5. Revisión en navegador: `npm run qa -- viewer`.

Contrato completo en [ASSET_CONTRACT.md](ASSET_CONTRACT.md).

## Uso del MCP: lecciones comprobadas (2026-11-28, Blender 5.2.2, addon 2.0)

- `get_addon_status` y `get_scene_info` responden cuando Blender está abierto con el servidor del addon iniciado. Comprobado.
- **No llames a `bpy.ops.wm.open_mainfile` desde `execute_blender_code`.** Cargar un archivo reinicia los manejadores del addon: la llamada agota el tiempo de espera y el servidor deja de responder ("Not connected"). Hay que reiniciarlo a mano (panel N → MCP → Start). Lo mismo ocurrió justo después con `bpy.data.libraries.load`, aunque probablemente fue un efecto del fallo anterior.
- Para inspeccionar un personaje en vivo, **reconstrúyelo en la escena actual**: importa `cc_rig` y la pieza y llama a sus funciones, o enlaza el `.blend` desde una sesión recién iniciada. Nunca sustituyas la escena del usuario sin confirmación.
- Si el MCP no responde, el flujo headless cubre todo el proceso: build, validación, renders y QA. No bloquees el trabajo por el MCP.
- Cualquier ajuste hecho en vivo (proporciones, materiales, poses) se traslada al script y se regenera. Un `.blend` retocado a mano se perdería en el siguiente build.

## Prompt de ejemplo para un agente conectado

> Lee AGENTS.md y docs/ASSET_CONTRACT.md. Confirma la conexión con get_addon_status y get_scene_info. Revisa El Recluta: reconstrúyelo en una escena nueva importando tools/blender/cc_rig.py y tools/blender/pieces/pawn.py, inspecciona huesos y poses con `look`, propone ajustes de proporciones o materiales, y aplícalos EN LOS SCRIPTS. Regenera con `npm run blender:build -- pawn` y valida con `npm run assets:validate`. No abras archivos con open_mainfile vía MCP.

Para tareas largas consulta `docs/prompts/BLENDER_AGENT.md`.

## Documentación consultada

- https://github.com/ahujasid/mcp-for-blender
- https://docs.blender.org/api/current/bpy.ops.export_scene.html
- https://docs.blender.org/manual/en/latest/addons/import_export/scene_gltf2.html
- https://r3f.docs.pmnd.rs/getting-started/installation
