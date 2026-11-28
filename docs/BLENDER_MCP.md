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

## Alternativa 100% local / sin MCP

El script `tools/blender/generate_pawn.py` crea un peón estilizado como modelo geométrico original, materiales y clips de transformaciones para previsualizar. Es un punto de partida reproducible, no un modelo terminado de producción.

```bash
blender --background --python tools/blender/generate_pawn.py
# Si Blender no está en PATH en macOS:
/Applications/Blender.app/Contents/MacOS/Blender --background --python tools/blender/generate_pawn.py
```

Salidas esperadas:

- `assets/blender/pawn-ivory.blend`
- `public/models/pawn-ivory.glb`

Después de validar GLB, `cp .env.example .env`, cambia `VITE_USE_GLB_PAWN=true` y ejecuta `npm run dev`. La aplicación usa `BlenderPawn.tsx`, clona cada escena GLB y arranca el clip `Idle` si está presente.

## Prompt de ejemplo para un agente conectado

> Usa el MCP de Blender para modelar el peón del Reino de Marfil de Crown & Clash. Lee AGENTS.md, docs/ASSET_CONTRACT.md y docs/GAME_DESIGN.md. Primero confirma conexión y versión de Blender. Trabaja en una escena nueva. Crea un peón compacto, casco redondeado grande, escudo carmesí, espada corta y base pequeña; pivote de suelo y frente local -Z al exportar. Guarda un .blend editable, exporta GLB y verifica posición, silueta y clips Idle/Move/Attack/Hit/Defeat/Victory. No importes assets de pago ni imágenes con derechos dudosos. Entrega las rutas, versión de Blender, lista de clips realmente exportados y una imagen de revisión, sin afirmar éxito si alguna fase falló.

Para tareas largas consulta `docs/prompts/BLENDER_AGENT.md`.

## Documentación consultada

- https://github.com/ahujasid/mcp-for-blender
- https://docs.blender.org/api/current/bpy.ops.export_scene.html
- https://r3f.docs.pmnd.rs/getting-started/installation

**Estado real al preparar este repositorio:** Blender NO está instalado en el entorno de empaquetado. Ni el addon ni la conexión MCP se han ejecutado. Sus archivos de configuración y script están listos para que los ejecutes en tu Mac.
