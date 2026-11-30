# Poses de contacto de El Jinete

Especificaciones de `tools/blender/pose_solve.py`. Cada archivo resuelve una pose cuyo resultado está pegado en `knight_anim.py`. El caballo no entra en las variables: cada spec fija su estado (cabeceo y desplazamiento) en `BASE` y `BASE_OFFSETS`, para que la pose del jinete sea correcta sobre ese caballo.

| Spec | Constante en `knight_anim.py` | Qué fija |
|---|---|---|
| `guard.py` | `UPRIGHT_R`, `REINS_L` | lanza vertical en el puño derecho; mano izquierda en las riendas y escudo de pie hacia fuera |
| `couch.py` | `COUCH_R`, `COUCH_L` | impacto: lanza en ristre bajo el brazo, cruzando el cuello del caballo hacia el pecho del enemigo; escudo al frente (sobre `CHARGE_HORSE`) |
| `raised.py` | `RAISED_R`, `REAR_L` | lanza en alto con el caballo encabritado (sobre `REAR_HORSE`; Attack y Victory) |
| `lance_down.py` | `LANCE_DOWN` | derrota: la lanza tendida en la peana junto al caballo caído, la punta asomando (sobre `DOWN_HORSE`) |

```bash
npm run blender:build -- knight     # el .blend debe existir
bash tools/blender/run.sh -b assets/blender/knight.blend -P tools/blender/pose_solve.py -- tools/blender/pieces/knight_poses/couch.py
```

`_common.py` aporta `lance(fk)` (empuñadura, dirección, regatón y punta), `delta`, `shield_cost` (escudo de pie, cara hacia una dirección y fuera del cuerpo), `horse()` y las variables de ambos brazos. Si cambian el esqueleto, el cuerpo del jinete (`RIDER`, `CHARGE_BODY`, `REAR_BODY`, `SLUMP_BODY`) o el estado del caballo de una pose, vuelve a resolver y pega los valores.

Las patas del caballo no se resuelven aquí: `hoof_ik` y `folded` (en `knight_anim.py`) las calculan analíticamente en cada clave y en cada fotograma intermedio.
