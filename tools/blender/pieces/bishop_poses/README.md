# Poses de contacto de El Arcanista

Especificaciones de `tools/blender/pose_solve.py`. Cada archivo resuelve una pose cuyo resultado está pegado en `bishop_anim.py`:

| Spec | Constante en `bishop_anim.py` | Qué fija |
|---|---|---|
| `guard.py` | `GUARD_R`, `CHANNEL_L` | báculo vertical en el puño derecho y palma izquierda hacia arriba ante la cintura (canalización) |
| `beard.py` | `BEARD_L` | la mano izquierda en la barba (Idle) |
| `gather.py` | `RAISE_R`, `GATHER_L` | carga del ataque: báculo alto y abierto sobre el hombro derecho, mano izquierda ante el pecho |
| `cast.py` | `POINT_R`, `PUSH_L` | impacto: báculo nivelado hacia el enemigo como una lanza y palma izquierda adelantada |
| `exalt.py` | `EXALT_R`, `OPEN_L` | victoria: báculo vertical en alto y mano izquierda abierta hacia el orbe |
| `lean.py` | `LEAN`, `LEAN_STAFF` | derrota: caído sobre la peana, se apoya en el báculo plantado; el báculo se desliza por el puño (offset de `Staff_R`) |
| `staff_down.py` | `STAFF_DOWN`, `ORB_ROLL` (y `STAFF_TIP` con `POSE=tip`) | el báculo cae a su derecha, apoyado en el borde de la peana y con la cabeza en el tablero; imprime los offsets del orbe que salta y rueda |

```bash
npm run blender:build -- bishop     # el .blend debe existir
bash tools/blender/run.sh -b assets/blender/bishop.blend -P tools/blender/pose_solve.py -- tools/blender/pieces/bishop_poses/guard.py
POSE=tip bash tools/blender/run.sh -b assets/blender/bishop.blend -P tools/blender/pose_solve.py -- tools/blender/pieces/bishop_poses/staff_down.py
```

`_common.py` aporta `Vector`, `v()`, `elbows_out` y la geometría del báculo: `staff(fk)` devuelve empuñadura, dirección, pie y orbe; `delta(fk, hueso)` da la rotación posada respecto al reposo, y `on_line` mide la distancia de una mano a la línea del báculo.

**El orbe** (`Orb`, hijo de `Staff_R`) se desplaza en el marco del báculo. Por eso rueda solo cuando el báculo ya está quieto en el suelo: interpolar sus offsets mientras el padre gira lo haría volar en arco.

Si cambian las proporciones, `FALLEN_HIPS` o el cuerpo base de una pose (`BODY`, `RAISE_BODY`, `CAST_BODY`, `EXALT_BODY`, `SAGGED`, `SLUMPED`), vuelve a resolver y pega los valores. El build comprueba la holgura (`cc_rig.clearance`).
