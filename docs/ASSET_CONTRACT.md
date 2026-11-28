# Contrato de personajes 3D — Blender → Three.js

Decisiones: [ADR-0003](adr/0003-blender-source.md) (Blender es la fuente) y [ADR-0005](adr/0005-rigid-rig-characters.md) (esqueletos rígidos). Implementación de referencia: el peón **El Recluta** (F2).

## Archivos y regeneración

| Qué | Ruta | Versionado |
|---|---|---|
| Toolkit del rig (reutilizable) | `tools/blender/cc_rig.py` | código |
| Modelo de la pieza | `tools/blender/pieces/<pieza>.py` | código |
| Animaciones de la pieza | `tools/blender/pieces/<pieza>_anim.py` | código |
| Fuente editable | `assets/blender/<pieza>.blend` | generado, en git |
| Runtime | `public/models/<pieza>.glb` | generado, en git |
| Manifiesto | `src/scene/characters/<pieza>.manifest.json` | generado, en git |
| Registro runtime | `src/scene/characters/registry.ts` | código |

```bash
npm run blender:build -- pawn                               # genera .blend + .glb + manifiesto (headless)
npm run assets:validate -- public/models/pawn.glb           # contrato del GLB, sin Blender
bash tools/blender/run.sh -b assets/blender/pawn.blend -P tools/blender/review.py -- <dir>   # renders de revisión
npm run qa -- viewer                                        # clips en navegador (dev server en :5199)
```

`tools/blender/run.sh` busca Blender en `$BLENDER`, en el `PATH` o en `/Applications/Blender.app`. **No edites a mano el `.blend` ni el `.glb`:** cambia el script y regenera. Un retoque hecho a mano en Blender (por ejemplo vía MCP) debe trasladarse al script.

**Reproducibilidad.** La geometría y las animaciones son deterministas. El exportador glTF de Blender 5.2 puede emitir los mismos triángulos en distinto **orden** entre builds, así que el hash del archivo varía. El validador imprime una **huella independiente del orden** (`fingerprint`), que es la que debe coincidir entre builds. El Recluta: `de76fe07e03e92ef`.

## Coordenadas, escala y orientación

- Blender: Z arriba, **+Y es el frente**, +X es la derecha del personaje. 1 unidad = 1 casilla.
- Exportación con `export_yup`: Blender +Y → Three.js **−Z**. El frente local es −Z, como todos los actores; las negras rotan π en Y desde React.
- Origen en el centro de la peana, sobre el suelo. El validador exige `min y = 0` (±2 mm).
- La peana de miniatura forma parte del modelo (hueso `Root`), con una banda del color de la facción.
- El registro aplica una escala visual por pieza (`scale`; peón 1,12). La geometría se mantiene en unidades reales.

## Esqueleto

`humanoid_bones(HumanoidProportions)` genera el esqueleto bípedo común para peón, rey, reina y alfil. Caballo y torre/gólem tendrán esqueletos propios con la misma interfaz de clips.

```text
Root ─ Hips ─┬─ Spine ─ Chest ─┬─ Neck ─ Head
             │                 ├─ Shoulder_L ─ UpperArm_L ─ Forearm_L ─┬─ Hand_L
             │                 │                                       └─ Shield_L   (anclaje)
             │                 └─ Shoulder_R ─ UpperArm_R ─ Forearm_R ─ Hand_R ─ Weapon_R (anclaje)
             ├─ Thigh_L ─ Shin_L ─ Foot_L
             └─ Thigh_R ─ Shin_R ─ Foot_R
```

- **Nombres sin `.`, `:`, `/`, `[` ni `]`.** `PropertyBinding` de Three.js elimina esos caracteres, y eso desemparejaría pistas y huesos.
- **Anclajes** (`add_anchor`): huesos de equipamiento como `Weapon_R`, `Shield_L` y futuros `Staff_R`, `Crown` o `Cape`. Las piezas se unen a ellos y se animan aparte; por ejemplo, la espada cae al suelo en `Defeat` y el escudo se contrarrota en guardia.
- **Unión rígida:** cada pieza de malla se une al 100 % a un hueso. Todas las piezas forman **una sola malla con skinning**: una draw call por material, no por pieza. `bind_parts` comprueba que cada vértice tenga exactamente un peso de 1,0.
- Rotaciones de pose en **ejes de armadura**, convertidas a cuaternión local. El roll de un hueso no cambia el significado de un ángulo. La semántica de cada eje está en la cabecera de `pawn_anim.py`.

## Materiales

Nombres estables; el runtime cambia la paleta de facción por nombre (`FACTION_PALETTES`):

`CC_Armor`, `CC_Trim`, `CC_Cloth`, `CC_Leather`, `CC_Skin`, `CC_Wood`, `CC_Base`, `CC_Dark`, `CC_Steel`.

- Los valores por defecto del GLB corresponden a **Marfil**. **Arcana** cambia armadura, metal de los adornos, tela, cuero, madera, peana y piel.
- `CC_Steel` (hoja) y `CC_Dark` (ojos) son comunes a ambas facciones.
- Cada actor recibe **sus propias copias** de los materiales: los fundidos, los destellos de golpe y el tinte de jaque nunca se propagan a otras piezas.
- PBR simple sin texturas. Los metales necesitan el entorno de reflejos de la escena (`Environment` + `Lightformer`, local).

## Clips

| Clip | Bucle | El Recluta | Notas |
|---|---|---|---|
| `Idle` | sí | 2,00 s | respiración, peso, escudo; fase aleatoria por actor |
| `Move` | sí | 0,67 s | pasos cortos; se reproduce a ×1,25 durante el viaje |
| `Attack` | no | 0,92 s | **`impactTime` 0,375 s** (fotograma 9) en el manifiesto |
| `Hit` | no | 0,58 s | retroceso y escudo desplazado |
| `Defeat` | no | 1,33 s | retroceso, rodillas, desplome; la espada cae; **mantiene la pose final** |
| `Victory` | no | 1,17 s | espada al cielo; vuelve a `Idle` |

- **Nunca hay root motion.** `Root` no se anima; el desplazamiento entre casillas pertenece a R3F. La cadera puede moverse *in place*.
- Cada clip anima todos los huesos en cada clave (pose de reposo si no se especifica), así los fundidos no arrastran pistas de otro clip.
- `Attack_A` se acepta como alias transitorio de `Attack` en el runtime (`CharacterAnimator`).
- Opcionales futuros: `Check` (rey), `Promote`, `Block`.

## Integración en runtime

- `CharacterModel`:
  - clona el GLB por actor y hace que todas sus primitivas compartan **un solo esqueleto**;
  - aplica los materiales de la facción y crea un `CharacterAnimator`, es decir, un `AnimationMixer` por actor;
  - mientras carga, o si el GLB falla, muestra la figura procedural.
- `ActorHandle.anim` expone los clips al resto de sistemas:
  - `motion.ts` reproduce `Move` e `Idle`;
  - `BattleDirector` reproduce `Attack` (alineado con el cue `impact`), `Hit` → `Defeat`, y `Victory` tras el commit.
- Picking: un cilindro invisible por actor. Nunca se hace raycast sobre geometría con skinning.

## Presupuestos y medición (El Recluta)

| Métrica | Presupuesto | Medido |
|---|---|---|
| Triángulos por personaje | ≤ 8.000 | 7.774 |
| GLB | — | 396 KiB (sin comprimir; meshopt o Draco quedan para F7) |
| Huesos | — | 22 |
| Materiales / draw calls por personaje | — | 9 |
| Escena completa con 16 peones (escritorio) | medir | 244 draw calls, 127.736 triángulos, 11 programas, 23 texturas (`renderInfo()`) |

La validación en GPU real (FPS en escritorio, Android e iOS) está pendiente (F7). Riesgo anotado: con 32 personajes de unos 8 mil triángulos más la pasada de sombras, se superan los 500 mil triángulos. Habrá que valorar un LOD bajo para la cámara estratégica.

## Lista de aceptación de un personaje

1. `npm run blender:build -- <pieza>` sin errores. El script verifica la unión rígida.
2. `npm run assets:validate` en OK:
   - skin único y jerarquía bajo `Root`;
   - pesos rígidos;
   - apoyo en el suelo;
   - 6 clips con duración > 0 y sin root motion;
   - presupuesto de triángulos;
   - huella.
3. Renders de `review.py`: silueta en guardia y desde el ángulo estratégico, y poses clave de cada clip.
4. `npm run qa -- viewer`: los 6 clips se posan en el navegador con ambas facciones.
5. `npm run qa -- move|capture|cancel|castle|select` y `capture --mobile` sin errores.
6. Registrar la pieza en `registry.ts` (URL, manifiesto, escala) y anotar las cifras en esta página.

**Nunca** usar imágenes o modelos de terceros sin licencia verificada, ni copiar personajes de Battle Chess o Pawned Souls.
