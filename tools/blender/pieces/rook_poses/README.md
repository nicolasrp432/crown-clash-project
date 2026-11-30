# Poses de contacto de El Guardián

Especificaciones de `tools/blender/pose_solve.py`. Cada archivo resuelve una pose cuyo resultado está pegado en `rook_anim.py`:

| Spec | Constante en `rook_anim.py` | Qué fija |
|---|---|---|
| `hammer.py` | `HAMMER_R`, `HAMMER_L` | los dos puños juntos sobre la cabeza, codos abiertos, echado atrás (carga del Attack) |
| `slam.py` | `SLAM_R`, `SLAM_L` | final del martillazo: puños juntos, bajos y adelantados, nudillos por delante (impacto) |
| `beat.py` | `BEAT_R` (`BEAT_L` es su espejo) | el puño contra la placa del pecho (Victory) |
| `fists_down.py` | `PLANTED` | derrota: de rodilla y volcado hacia delante sobre los dos puños apoyados en la peana |
| `turret_down.py` | `TURRET_DOWN_R`, `TURRET_DOWN_L` (`SIDE=L`) | las torrecillas de los hombros tumbadas de lado en la peana, detrás de él |

```bash
npm run blender:build -- rook     # el .blend debe existir
bash tools/blender/run.sh -b assets/blender/rook.blend -P tools/blender/pose_solve.py -- tools/blender/pieces/rook_poses/slam.py
SIDE=L bash tools/blender/run.sh -b assets/blender/rook.blend -P tools/blender/pose_solve.py -- tools/blender/pieces/rook_poses/turret_down.py
```

`_common.py` aporta `Vector`, `v()`, `ARM(lado)` (variables de un brazo), `mirror()` (pose del brazo derecho → izquierdo: X igual, Y y Z negados) y `delta`.

**Alcance:** el gólem tiene piernas cortas y el hombro alto; ni inclinado alcanza la peana con los brazos de un humano. Por eso sus antebrazos son largos (`forearm` 0,155) y en el suelo se vuelca mucho (`FALLEN_BODY`: −42° y −32°). Si cambian las proporciones, `SLAM_HIPS`, `KNEEL_HIPS` o un cuerpo base, vuelve a resolver y pega los valores. El build comprueba la holgura (`cc_rig.clearance`).
