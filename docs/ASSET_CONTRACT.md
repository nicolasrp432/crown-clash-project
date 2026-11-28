# Contrato de personajes 3D — Blender → Three.js

## Formato y ubicación

**Fuente de verdad de geometría:** `assets/blender/<piece>-<faction>.blend`.

**Paquete para navegador:** `public/models/<piece>-<faction>.glb` (glTF 2.0 binario).

**Convención:** `pawn-ivory`, `pawn-arcane`, `knight-ivory`, etc. Para optimizar se pueden compartir mallas/rig y cambiar materiales según facción, pero documentar la decisión. Nunca depender de un FBX sin fuente Blender.

## Coordenadas, escala y jerarquía

- Tablero: cada casilla mide 1×1 en XZ de Three.js; Y vertical.
- En Blender: Z vertical y +Y frontal; tras exportar glTF con `export_yup=True`, en Three.js Y arriba y **-Z frontal**.
- Origen del personaje en el centro de su base sobre el suelo. Escala 1.0 en motor salvo ajuste documentado.
- Piezas deben caber en una casilla sin que escudos/armas se solapen permanentemente; superar casilla solo durante combate.
- Peón proxy: altura ~1.4 unidades, radio de base <0.4; demás alturas proporcionales hasta ~1.8, revisables por legibilidad.
- Un nodo raíz fácil de animar, `CC_<Piece>_Root`; opcionales subcontroles (mano, espada, capa, montura).
- Evitar normales invertidas, n-gons problemáticos, dependencias externas o texturas no empaquetadas.
- La orientación del ejército contrario puede invertir 180º en Y desde React.

## Animaciones exportadas

Nombres EXACTOS con mayúsculas (contrato runtime):

| Clip | Ciclo | Función |
|---|---|---|
| `Idle` | sí | respiración/espera; bajo coste |
| `Move` | sí | desplazamiento sin mover el origen lógicamente |
| `Attack` | no | ataque principal (alias transitorio aceptado: `Attack_A`, ver ADR-0005) |
| `Hit` | no | reacción al impacto |
| `Defeat` | no | retirada/desmayo al perder |
| `Victory` | no | celebración breve |
| `Attack_B` | opcional | variación |
| `Block` | opcional | defensa visual |
| `Check` | opcional | reacción del rey al jaque |
| `Promote` | opcional | transformación del peón |

El script `tools/blender/generate_pawn.py` crea **transformaciones provisionales** nombradas con NLA tracks, no un rig esquelético final. Antes de reemplazar el fallback, abrir GLB en visor/Blender y comprobar los clips realmente exportados. Si faltan, corregir `export_animation_mode` / NLA y el script para esa versión, no fingir que el asset está terminado.

### Convención de eventos sincronizados

`BattleDirector` no debe inferir contacto por choque físico. Cada coreografía declara `windup`, `attack`, `impact`, `reaction`, `despawn`, `complete` en milisegundos desde inicio; los clips se mezclan según esos tiempos. Anotar en el manifiesto de asset la ventana recomendada de impacto y si admite mirroring.

## Materiales y texturas

Paleta de `docs/PROJECT_CONTEXT.md`. Preferir materiales PBR simples, texturas compactas y atlas compartidos. Dejar `metalness/roughness` estables entre facciones; evitar texturas 4K por pieza. La calidad de sombras e iluminación se controla en runtime, no hornear luces especulares imposibles de cambiar.

Objetivos preliminares de presupuestos (a medir, no límites validados): peones ~2–8k triángulos cada uno, héroes ~8–20k, texturas mayormente 512/1024, pocas variantes de materiales. Documentar cifras reales de GLB antes de aprobar.

## Procedimiento de exportación y validación

1. Guardar el `.blend` y comprobar colección de objetos, pivote, materiales y nomenclatura.
2. Aplicar transformaciones a mallas estáticas cuando corresponda, preservando el rig.
3. Crear NLA tracks/actions con clips establecidos.
4. Exportar `.glb` con animaciones e inspeccionar nombres (no basta con que Blender los reproduzca).
5. Probar en `src/scene/BlenderPawn.tsx` con `.env: VITE_USE_GLB_PAWN=true`.
6. Verificar frente, escala, silueta, ocho peones a la vez, memoria, sombras y al menos un clip.
7. Reportar `polycount`, tamaño de GLB, clips, versión de Blender, licencia/procedencia y advertencias.

## Entrega que acepta otro agente

```text
Asset: pawn-ivory
Fuente: assets/blender/pawn-ivory.blend
Export: public/models/pawn-ivory.glb
Blender: versión x.y
Escala y orientación: verificados / no verificados
Animaciones encontradas: [...]
GLB bytes: ...
Triángulos / materiales: ...
Integración R3F: probada / pendiente
Siguiente mejora: ...
```

**Nunca** subir imágenes de referencia como textura sin verificar derechos; no generar modelos basados en copia exacta de sprites o personajes de terceros.
