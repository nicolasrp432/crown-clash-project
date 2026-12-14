# Guía de autoría de ejércitos modulares (`ArmyPack`)

Esta guía explica cómo añadir un nuevo estilo visual completo a **Crown & Clash** (p. ej. *Esqueletos en Llamas*, *Guerreros Anime*, *Piedra Monumental / Wizard's Chess*, *Héroes Cómic Originales* o *Horda Zombi*) en un único PR aislado, **sin modificar `src/chess/`, `src/ai/` ni la máquina de estados de `src/combat/`**.

Referencia de arquitectura: [ADR-0009](adr/0009-modular-army-packs.md) y [ASSET_CONTRACT.md](ASSET_CONTRACT.md).

---

## 1. Anatomía de un pack

Un pack `<id>` consta únicamente de dos bloques:

1. **Activos Blender reproducibles** en `tools/blender/packs/<id>/`:
   - `_common.py` (materiales base `CC_*` + peana de radio `0.34` + helper `export_<id>`).
   - `pawn.py`, `king.py`, `queen.py`, `bishop.py`, `knight.py`, `rook.py`.
   - Salidas generadas automáticamente por `npm run blender:build -- --pack <id> all`:
     - `assets/blender/<id>/*.blend`
     - `public/models/<id>/*.glb`
     - `src/scene/characters/<id>/*.manifest.json`
2. **Registro declarativo** en `src/packs/types.ts` y `src/packs/registry.ts`:
   - Añadir `<id>` a `ArmyPackId` (`src/packs/types.ts`).
   - Registrar el objeto `ArmyPack` en `ARMY_PACKS` (`src/packs/registry.ts`) con sus paletas clara (`w`) y oscura (`b`), `arcaneLight`, `trailColor`, `shaderProfile`, `vfxProfile` y rutas `/models/<id>/<pieza>.glb`.

Al hacer esto, el nuevo ejército aparece automáticamente en la **Armería 3D**, en **Ajustes**, soporta **Mix & Match** (p. ej. Blancas = nuevo pack vs Negras = cualquier otro pack), carga sus GLB bajo demanda y hereda gratis los **20 duelos en 2 tiempos, *Hit-Stop*, cámara lenta, Ajedrez de Portales, relojes y desafíos tácticos**.

---

## 2. Contrato de esqueleto y clips (obligatorio)

Para heredar todas las animaciones y el `cc_rig.clearance` sin duplicar trabajo:

- **Peón, Rey, Reina, Alfil, Torre:** usar `cc.humanoid_bones(PROPORTIONS)` reutilizando las proporciones y anclajes de `tools/blender/pieces/<pieza>.py` (ver `tools/blender/packs/orbital/` como plantilla viva).
  - Peón: `Weapon_R`, `Shield_L`
  - Rey / Reina: `Weapon_R`, `Cape`, `Crown`
  - Alfil: `Staff_R`, `Orb`
  - Torre: `Turret_L`, `Turret_R`
- **Caballo:** usar `knight_bones()` (32 huesos con IK de cascos, `Lance_R`, `Shield_L`).
- **Materiales estables:** nombrarlos con prefijo `CC_` (`CC_Armor`, `CC_Trim`, `CC_Cloth`, `CC_Dark`, `CC_Steel`, `CC_Base`, `CC_Glow`). El runtime clona los materiales por actor y aplica `pack.factions[color].palette[name]`.
- **Presupuesto:** `≤ 8.000` triángulos por pieza, `min y = 0.000` (±2 mm), unión rígida 100 % (1 hueso por vértice), cero root motion.

---

## 3. Comandos de compilación y validación

```bash
# 1. Generar .blend, .glb y manifiestos de las 6 piezas del pack
npm run blender:build -- --pack <id> all

# 2. Validar contrato GLB en las 6 piezas
for p in pawn king queen bishop knight rook; do
  npm run assets:validate -- public/models/<id>/$p.glb || exit 1
done

# 3. Verificar tipos, tests y bundle
npm run typecheck && npm test && npm run build
```

---

## 4. Recetas rápidas para los próximos packs (Hoja de ruta)

| Pack futuro | `shaderProfile` | Identidad visual y VFX | Notas legales / IP |
|---|---|---|---|
| **Esqueletos en Llamas** | `emissive-fire` | Cráneos y costillas óseas (`CC_Armor` hueso calcinado), llama emisiva (`CC_Glow` naranja `#ff6a1a` vs azul espectral `#38bdf8`), armaduras oxidadas y chispas de brasas | 100 % diseño original |
| **Piedra Monumental (*Wizard's Chess*)** | `monumental-stone` | Estatuas góticas talladas en mármol/basalto con grietas doradas/cian, polvo denso al caer y futura fractura en fragmentos de piedra | Inspirado en estatuaria clásica; 0 marcas registradas |
| **Guerreros Anime** | `cel-anime` | Siluetas estilizadas con katanas/lanzas energéticas, `MeshToonMaterial` + borde invertido en `CharacterModel.tsx` y estelas brillantes de alta saturación | Arquetipos originales (*Samurái del Relámpago*, *Mago Estelar*) |
| **Héroes Cómic** | `standard-pbr` | Capas geométricas, emblemas pectorales luminosos, guanteletes cinéticos y paletas vibrantes de alto contraste | Arquetipos originales (*Centinela Solar*, *Sombra Nocturna*) |
| **Horda Zombi Mutante** | `emissive-fire` | Placas improvisadas, pústulas/núcleos bioluminiscentes verdes/morados (`sparkTone: 'toxic'`) | 100 % diseño original |

---

## 5. Checklist de aceptación de un nuevo pack

- [ ] `npm run blender:build -- --pack <id> all` sin fallos de `CC_CLEARANCE`.
- [ ] `npm run assets:validate` OK en las 6 piezas (triángulos `≤ 8.000`, `Block` + clips de variante presentes).
- [ ] Entrada registrada en `src/packs/types.ts` y `src/packs/registry.ts` + test en `tests/packs.test.ts`.
- [ ] Vista previa comprobada en la Armería 3D (`Blancas` y `Negras`, las 6 piezas).
- [ ] Duelo Mix & Match verificado en Chrome headless (`misplaced: []`, 0 errores de consola).
