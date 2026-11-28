# Estado vivo y verificación del proyecto

Actualizado: 2026-11-28 (cierre del peón de F2). Este documento separa **verificado** (con comando o captura) de **no verificado**.

## Entorno verificado (Mac del usuario)

- Node v24.18.0. Blender 5.2.2 LTS en `/Applications/Blender.app`, accesible con `tools/blender/run.sh`. `uvx` disponible.
- MCP de Blender: conectado y respondiendo a `get_addon_status` y `get_scene_info`. Dejó de responder al intentar `open_mainfile` desde el addon (ver `docs/BLENDER_MCP.md`); para reanudarlo hay que reiniciar su servidor en Blender. El flujo de producción es headless.
- Git en `main`, sin remoto. Git LFS no instalado; los binarios actuales son pequeños (`.blend` 290 KiB, `.glb` 396 KiB).

## Fases

| Fase | Estado |
|---|---|
| F1 Tablero vivo | ✅ hecho y verificado (ver ADR-0007, `docs/review/` de F1 en el historial de QA) |
| F2 Personajes | 🟡 **El Recluta (peón) hecho y verificado**; faltan caballo, alfil, torre, reina y rey |
| F3–F7 | pendientes (`docs/ROADMAP.md`) |

## F2: El Recluta (hechos demostrados)

**Rig (CC-031):** `tools/blender/cc_rig.py`.
- Esqueleto humanoide de 22 huesos generado desde proporciones, con anclajes `Weapon_R` y `Shield_L`.
- Unión rígida comprobada por script: cada vértice pesa 1,0 en un hueso.
- Una sola malla con skinning (9 primitivas o materiales).
- Clips sin root motion; geometría determinista con huella de comprobación.

**Personaje y clips:** `tools/blender/pieces/pawn.py` + `pawn_anim.py`.
- 7.774 triángulos, 396 KiB.
- `Idle` 2,00 s, `Move` 0,67 s, `Attack` 0,92 s (impacto a 0,375 s), `Hit` 0,58 s, `Defeat` 1,33 s, `Victory` 1,17 s.
- Renders de revisión en `docs/review/f2-pawn-blender.jpg`.
- Direcciones de huesos medidas por fotograma; se corrigieron el ángulo de la hoja y la orientación del escudo.

**Validación GLB** (`npm run assets:validate -- public/models/pawn.glb`): OK.
- Skin único y jerarquía válida bajo `Root`.
- Pesos rígidos.
- Apoyo exacto en el suelo.
- 6 clips con duración > 0 y 66 canales cada uno.
- Sin root motion.
- Dentro del presupuesto de triángulos.
- Huella `de76fe07e03e92ef`, estable en 3 builds. Los bytes del GLB varían por el orden de índices del exportador; el conjunto de triángulos es idéntico.

**Integración (CC-033/034).**
- `CharacterModel` con un esqueleto compartido por personaje y materiales de facción por actor.
- `CharacterAnimator` con fundidos, interrupción, retorno a `Idle` y `Defeat` congelado.
- `Move` en los viajes.
- Duelo: `Attack` alineado con el cue `impact`; `Hit` → `Defeat` en el defensor; `Victory` tras el commit.
- Figura procedural como fallback.

**Comprobaciones ejecutadas:**
- `npm run typecheck` OK.
- `npm test` **34/34**: actors 7, chess 15, choreography 7, animator 5.
- `npm run build` OK: JS 1,41 MB, sin el visor ni `__cc` en el bundle; `dist/models/pawn.glb` valida.
- QA en Chrome headless con clics reales:
  - `viewer`: los 6 clips presentes y posados en el navegador, en ambas facciones (`docs/review/f2-pawn-browser-clips.jpg`).
  - `move`, `castle` y `select`: OK.
  - `capture`: historial `[e4,d5,exd5]` una sola vez.
  - `cancel`: undo `[e4,d5]`; doble skip, un solo commit.
  - `capture --mobile` (390×844): OK (`docs/review/f2-duel-mobile.jpg`).
- Medición del renderer con 16 peones (`renderInfo()`): 244 draw calls, 127.736 triángulos, 11 programas, 23 texturas. Bajó de 151 texturas al compartir el esqueleto.

**Corregido durante la verificación:**
- La hoja de la espada se horneaba en el origen por un `matrix_world` obsoleto; lo detectó el validador.
- 19,8 mil triángulos reducidos a 7,8 mil.
- El escudo quedaba horizontal en guardia.
- Peanas solapadas en el duelo.
- Metales Arcanos negros por falta de entorno de reflejos.
- Caras en sombra bajo el ala del casco.
- Un peón propio delante de un destino legal robaba el clic (regresión del cilindro de picking).

## No verificado

- FPS en GPU real (escritorio, Android, iOS). Los fotogramas de swiftshader no representan la velocidad real.
- Interacción táctil real; solo se emuló el viewport.
- Inspección del rig en vivo vía MCP: se perdió la conexión. Se sustituyó por renders headless y mediciones por script.

## Cómo retomar

```bash
npm install && npm run typecheck && npm test && npm run build
npm run dev -- --port 5199 --strictPort        # juego; /?viewer=pawn para el visor
npm run qa -- all                              # en otra terminal; capturas en qa-shots/
npm run blender:build -- pawn && npm run assets:validate -- public/models/pawn.glb
```

## Próximo hito recomendado

**Seguir con F2, un personaje cada vez, con el mismo estándar.** Orden sugerido:
1. **Rey**: reutiliza el esqueleto humanoide y lo necesita F3 para el mate (`Check` y rendición en `Defeat`).
2. **Reina.**
3. **Alfil.**
4. **Caballo** y **torre**, con esqueletos propios.

Después, F3: coreografías por familia y VFX.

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
