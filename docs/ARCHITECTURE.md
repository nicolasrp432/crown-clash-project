# Arquitectura de Crown & Clash

## Capas y límites

```text
Mouse/touch/keyboard/HUD              CPU Worker (futuro)
            |                                 |
            +------------ Game Controller ---+
                              |
                   Zustand (match state)
                       |            |
                chess.js (reglas)    BattleDirector (visual)
                       |            |          |
                historial SAN   clips GSAP   AnimationMixer
                       |            |          |
                       +---------> R3F / Three.js
                                     |
                                 Blender GLBs
```

**Fuente de verdad:** `chess.js` obtenido por `replayGame(history)`.

- `src/chess/store.ts`: fase de juego, selección, promoción, duelo pendiente, historial SAN, undo/reset. Nunca importa Three.js.
- `src/chess/coords.ts`: conversión de tablero a coordenadas del mundo.
- `src/scene/ChessScene.tsx`: crea Canvas, cámara, tablero, luces y entidades visibles basadas en FEN confirmado.
- `src/scene/PieceFigure.tsx`: fallback geométrico; usa opcionalmente `BlenderPawn` si existe GLB y se activa bandera.
- `src/scene/BlenderPawn.tsx`: importación de GLB y clip Idle mediante Drei; clon por instancia de pieza.
- `src/scene/BattleStage.tsx`: coreografía de demostración genérica con GSAP. Será sustituida por BattleDirector.
- `src/ui/GameUI.tsx`: HUD, selector de promoción, navegación y acciones de usuario.
- `tools/blender/generate_pawn.py`: arte procedural de prueba, ejecutable por Blender.

## Modelo lógico de turno

Estado persistente mínimo:

```ts
type GamePhase = 'idle' | 'selecting' | 'promoting' | 'battling';
type Duel = {
  id: number;
  from: Square;
  to: Square;
  capturedSquare: Square;
  attacker: { type: PieceSymbol; color: Color };
  defender: { type: PieceSymbol; color: Color };
  san: string;
};
```

### Secuencia de una captura

1. Usuario selecciona origen y destino; controller consulta `game.moves({verbose:true})`.
2. Si hay promoción, abrir elección Q/R/B/N antes de confirmar nada.
3. Crear `Chess` temporal a partir del historial y aplicar una **jugada tentativa** para obtener SAN. El historial oficial se mantiene intacto.
4. Determinar defensor (en passant: misma columna que destino, misma fila que origen) y crear `duel` con ID único.
5. La UI entra en `battling`, bloquea nuevas jugadas y muestra los dos actores sobre la FEN anterior.
6. Coreografía: anticipación -> ataque -> impacto -> reacción -> desenlace. Puede omitirse.
7. En `finishBattle(duel.id)`, comprobar que el ID todavía corresponde al actual; anexar SAN **una sola vez**, eliminar duelo y retornar `idle`.
8. En `undo()` durante combate, cancelar la animación y conservar historial. `reset()` cancela y vuelve al principio.

**Cualquier callback anterior** debe llevar el ID del duelo; callbacks sin ID o desincronizados podrían confirmar el combate equivocado. Los efectos GSAP deben destruirse con `timeline.kill()` al desmontar/resetear.

### Movimientos que NO son capturas

Se confirman inmediatamente en el starter. Futuro: animar movimiento con estado `moving` y confirmar después, siempre desde un comando validado por `chess.js`.

### Jaque mate

Nunca invocar un combate "rey capturado". Tras comprobar `game.isCheckmate()` representar una rendición no interactiva; resultado decidido por motor.

### Regla de tablas

`chess.js` implementa diversas condiciones `isDraw()`, `isThreefoldRepetition()`, `isStalemate()`, etc. En producto final distinguir reclamaciones del jugador frente a tablas automáticas donde aplique (p.ej. tresfold / 50 movimientos) y automatizaciones (fivefold / 75). El starter muestra condición de final de librería sin selector de reclamación. **Pendiente CC-024.**

## Eventos de combate futuros

```ts
type BattleCue = 'windup' | 'attack' | 'impact' | 'reaction' | 'despawn' | 'complete';
type ChoreographyId = 'light-melee' | 'heavy-smash' | 'mounted-charge' | 'arcane' | 'queen-finisher';
type ChoreographySpec = {
  id: ChoreographyId;
  durationMs: number;
  cues: ReadonlyArray<{ atMs: number; cue: BattleCue }>;
};
```

El `BattleDirector` final seleccionará según el tipo de atacante y los recursos de animación disponibles; fallback genérico si falta clip. El `impact` desencadena sonido/VFX una vez. La lógica no se modifica al emitir un cue.

## Contrato de escena

- Tablero centrado en mundo; cada celda = 1 unidad. Superficie jugable ~y 0.08.
- `squareToWorld('a1')` -> [-3.5,0,+3.5]; `h8` -> [+3.5,0,-3.5].
- Esquina h1 clara y a1 oscura. Blancas cerca de la cámara.
- Proyección 3/4 sobre tablero; cámara estratégica inicial [9,10.5,12].
- Todos los actores, alfiles y monturas, comparten orientación local -Z; personajes negros pueden rotar π alrededor de Y.
- GLB exportado Y-up; fuente Blender Z-up.

## Trabajo simultáneo entre agentes

Agente A puede editar `src/chess/*` + `tests/chess.test.ts`.
Agente B puede editar `tools/blender/*` + `assets/blender/*` + `public/models/*`.
Agente C puede editar `src/scene/BattleStage.tsx` o futuro `src/combat/*`.
Agente D puede editar `src/ui/*` y CSS.

**No fusionar** si cambia el contrato de clips o `Duel` sin actualizar consumidores y tests. Cada agente informa cambios en `docs/STATE.md`, idealmente con ramas separadas al colaborar desde el mismo ordenador.

## Rendimiento

- Render WebGL 2 primero. DPR de escena [1,1.75] actual (a medir); luego perfiles Low/Balanced/High.
- Evitar montones de luces dinámicas y sombras de alta resolución en móvil.
- Geometrías y texturas comprimidas en runtime cuando se valide la cadena de producción.
- Cargar una vez cada GLB; clonar esqueletos por instancia si están animados, evitar compartir el mismo `scene` entre piezas.
- Animación Idle de 32 figuras: presupuestar trabajo de CPU, evitar React re-renders por frame, usar `AnimationMixer` / `useAnimations`.
- Suspender o limitar renderizado de la escena oculta cuando cambie pestaña y corregir cancelación de eventos.
- Performance debe verificarse en Android y Safari iOS reales, no asumir números.

## Evolución propuesta de carpetas

```text
src/
  chess/          store + engine + tests
  combat/         BattleDirector, choreography registry, cue scheduler
  scene/          Canvas, camera, board, lights, characters
  ui/             HUD, promotion modal, settings, game menu
  workers/        stockfish.worker.ts (futuro)
  audio/          audio bus y sincronización (futuro)
  config/         perfiles de rendimiento (futuro)
```
