# Poses de contacto de La Soberana

Especificaciones de `tools/blender/pose_solve.py`. Cada archivo resuelve una pose cuyo resultado está pegado en `queen_anim.py`:

| Spec | Constante en `queen_anim.py` | Qué fija |
|---|---|---|
| `guard.py` | `READY_R`, `AKIMBO_L` | guardia baja (espada hacia abajo, delante y afuera) y puño en la cadera |
| `heart.py` | `HEART_L` | palma sobre el corazón, codo bajo (Hit, Defeat) |
| `backhand.py` | `BACKHAND_R` | final del revés: mano alta y a la derecha, hoja por fuera de la cara (Attack) |
| `thrust.py` | `THRUST_R` | estocada a fondo, brazo extendido y hoja nivelada (impacto de Attack) |
| `salute.py` | `SALUTE_R` | saludo: empuñadura ante la barbilla, hoja vertical (Victory) |
| `sword_down.py` | `SWORD_DOWN` | espada plana en diagonal delante de la rodilla (Defeat) |

```bash
npm run blender:build -- queen     # el .blend debe existir
bash tools/blender/run.sh -b assets/blender/queen.blend -P tools/blender/pose_solve.py -- tools/blender/pieces/queen_poses/guard.py
```

`_common.py` aporta `Vector`, `v()` y la penalización `elbows_out`. Si cambian las proporciones, `KNEEL_HIPS` o la pose base de un clip, vuelve a resolver y pega los valores. El build comprueba la holgura (`cc_rig.clearance`).
