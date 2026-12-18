# ADR-0009: Arquitectura modular de ejércitos (`ArmyPack`) y Mix & Match

- **Estado:** Aceptada (2026-12-14)
- **Relacionada con:** ADR-0003 (Blender como fuente), ADR-0005 (esqueletos rígidos), CC-152, CC-200..203

## Contexto

Crown & Clash nació con un solo conjunto de 6 personajes medievales (`public/models/*.glb`) y paletas fijas para Marfil y Arcana en `src/scene/characters/registry.ts`. Para escalar el producto a múltiples estilos visuales (Mechas Orbitales Sci-Fi, Esqueletos en Llamas, Guerreros Anime, Héroes Cómic Originales, Zombis Mutantes y Ajedrez Mágico Monumental) —e incluso permitir **enfrentamientos Mix & Match** (p. ej. Reino Medieval contra Mechas Orbitales en la Estación Orbital)— necesitamos desacoplar el contenido visual del motor de ajedrez (`src/chess/`) y del director de combate (`src/combat/`).

## Decisión

1. **Contrato `ArmyPack` (`src/packs/types.ts`):** cada ejército es un paquete autocontenido que declara:
   - Identidad: `id`, `name`, `tagline`, `styleTag`.
   - Perfil de sombreado: `shaderProfile` (`standard-pbr` | `cel-anime` | `emissive-fire` | `monumental-stone`).
   - Facción clara (`w`) y oscura (`b`): nombre de facción, color de muestra (`swatch`), luz de hechizo/energía (`arcaneLight`), color de estela de arma (`trailColor`) y mapa de materiales PBR por nombre estable (`CC_*`).
   - Perfil de VFX (`vfxProfile`) y banco de SFX (`sfxProfile`).
   - Rutas de activos (`assets`) a `public/models/<pack>/<pieza>.glb` y manifiestos generados por Blender.
2. **Carga bajo demanda:** `useGLTF` descarga únicamente los GLB de los packs activos en el tablero actual (`whiteArmy` y `blackArmy`). El pack medieval (`medieval`) mantiene sus rutas actuales (`public/models/*.glb`) sin coste extra.
3. **Mix & Match por bando:** `settings.ts` almacena `whiteArmy` y `blackArmy` de forma independiente por perfil. `Actors.tsx`, `CharacterModel.tsx`, `BattleDirector.tsx` y `GameUI.tsx` consultan `packFor(color)` para resolver modelo, paleta, estelas, luz arcana/plasma y nombre de facción.
4. **Tubería Blender escalable (`tools/blender/build.py --pack <id>`):** cada pack nuevo vive aislado en `tools/blender/packs/<id>/`, reutiliza `cc_rig.py` y `cc_anim.py`, exporta a `assets/blender/<id>/*.blend`, `public/models/<id>/*.glb` y `src/scene/characters/<id>/*.manifest.json`, y pasa exactamente el mismo `cc_rig.clearance` y `npm run assets:validate`.

## Ampliación CC-264 del 18 de diciembre de 2026

Cada colección declara el nombre corto y emblema que usan los menús. El registro genera la lista ordenada de identificadores. Una edición puede heredar la colección y sustituir modelos por rol y bando mediante `armyEdition`. Los materiales propios, la sincronización y el clip especial de previsualización acompañan a la pieza. Así se conservan al reutilizarla en otra edición. Los escenarios conservan por separado el identificador guardado y la familia visual `biome`.

Inicio difiere el motor 3D hasta abrir una partida o el visor de Armería. El visor pide el modelo seleccionado. El tablero solicita las figuras presentes y comparte sus recursos entre instancias. Ver [ejemplos de contenido](../CONTENT.md).

## Consecuencias

- Añadir un nuevo estilo completo no requiere tocar `src/chess/`, `src/ai/` ni la máquina de estados de `BattleDirector.tsx`.
- Todos los packs futuros heredan gratis los 20 duelos en 2 tiempos, *Hit-Stop*, cámara lenta contextual, Ajedrez de Portales, relojes y desafíos tácticos.
- El bundle inicial de JS no crece con geometría 3D: los modelos se descargan bajo demanda por HTTP desde `public/models/<pack>/`.
