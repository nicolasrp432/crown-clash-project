# Poses de contacto de El Monarca

Especificaciones de `tools/blender/pose_solve.py`. Cada archivo resuelve una pose cuyo resultado está pegado en `king_anim.py`:

| Spec | Constante en `king_anim.py` | Qué fija |
|---|---|---|
| `guard.py` | `GUARD_ARMS` | ambas manos en la espada, punta apoyada en la peana |
| `akimbo.py` | `AKIMBO_L` | puño en la cadera, codo abierto |
| `crownhand.py` | `CROWN_HAND_L` | mano sujetando la corona (Hit, Check) |
| `shouldered.py` | `SHOULDERED_R` | espada al hombro, por fuera de la cara (Move) |
| `raised.py` | `RAISED_R` | espada en alto, por fuera de la cara (Check) |
| `sword_down.py` | `SWORD_DOWN` | espada plana delante del rey arrodillado (Defeat) |
| `crown_touch.py`, `crown_lift.py`, `crown_offer.py` | `CROWN_*` | quitarse la corona y ofrecerla (Defeat) |

```bash
npm run blender:build -- king     # el .blend debe existir
bash tools/blender/run.sh -b assets/blender/king.blend -P tools/blender/pose_solve.py -- tools/blender/pieces/king_poses/guard.py
```

Si cambian las proporciones o la pose base de un clip, vuelve a resolver y pega los valores. El build comprueba la holgura (`cc_rig.clearance`).
