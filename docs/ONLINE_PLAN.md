# Plan: jugar en línea contra otra persona

Estado: **propuesta, pendiente de decisión del usuario** (2026-11-30). Nada de esto está implementado. Esto necesita un servicio en la nube y publicar el juego, y las reglas del proyecto (AGENTS.md) exigen autorización expresa para ambas cosas. Decisión de arquitectura asociada: [ADR-0008](adr/0008-online-multiplayer.md).

## Qué existe ya y sirve de base

- **Movimientos centralizados:** toda jugada pasa por el store (`src/chess/store.ts`). La máquina (F6) ya juega por ese camino con `cpuPlay`, y un rival remoto puede hacerlo igual.
- **Duelos locales:** los duelos son solo visuales (ADR-0002). Cada pantalla reproduce su propio duelo y el servidor solo guarda jugadas, nunca animaciones.
- **Partida serializable:** el historial SAN y el modo se validan con chess.js al cargar (`src/chess/persist.ts`). Ese mismo formato sirve para sincronizar con el servidor.
- **Hueco en el menú:** el menú ya tiene la opción «En línea · próximamente».

## Qué hace falta, sea cual sea la tecnología

1. **Servidor que manda.** Valida cada jugada con chess.js antes de guardarla. Un cliente modificado no puede hacer trampa ni corromper la partida.
2. **Identidad.** Saber quién juega con qué color, con al menos un apodo.
3. **Tiempo real.** La jugada del rival llega en menos de un segundo, y la partida se reanuda al recargar o tras perder la conexión.
4. **Publicar el juego.** Tu rival necesita una URL para entrar; hoy el juego solo corre en tu Mac.
5. **Privacidad.** Guardar el mínimo de datos (apodo y partidas), permitir borrar la cuenta y publicar una política de privacidad sencilla.

## Opciones

| | A. Supabase (recomendada) | B. Servidor propio | C. P2P (WebRTC) |
|---|---|---|---|
| **Cuentas** | incluidas: anónima, enlace mágico por email, Google, Apple | hay que construirlas | no hay |
| **Tiempo real** | incluido (Realtime y presencia) | WebSocket propio | directo entre navegadores |
| **Validación en servidor** | Edge Function con chess.js | sí | no (trampas fáciles) |
| **Historial y reanudar** | Postgres con reglas de acceso por fila | base de datos propia | no |
| **Mantenimiento** | bajo | alto: despliegue, seguridad y escalado | bajo, pero frágil con NAT |
| **Coste del prototipo** | plan gratuito | servidor de pago, desde unos 5 €/mes | servidor de señalización y TURN |
| **Dependencia** | de un proveedor (Postgres estándar, exportable) | ninguna | ninguna |

**Recomendación: A, en dos escalones.**
1. **Partida por enlace, sin registro.** Creas una partida, compartes el enlace y tu amigo entra con un apodo. Detrás hay una sesión anónima de Supabase, así que ya existe una identidad estable.
2. **Perfil opcional con login.** Con email o Google conservas el apodo, el historial y las partidas en curso en cualquier dispositivo. La sesión anónima se convierte en cuenta sin perder nada.

Con eso se cubre jugar con amigos, que es lo que pediste. Emparejamiento con desconocidos, ranking (ELO) y relojes quedan para después, si los quieres.

Ventaja práctica: Supabase se puede ejecutar **en local** con su CLI (Docker). Todo el multijugador se puede construir y probar en el Mac, con dos navegadores, sin crear nada en la nube. La nube solo hace falta al publicar, con tu autorización.

## Diseño propuesto (opción A)

**Datos (Postgres con RLS):**
- `profiles`: `id` (= usuario), `nickname`, `created_at`.
- `games`: `id`, `invite_code`, `white_id`, `black_id`, `status` (`waiting`, `playing` o `finished`), `history` (SAN), `fen`, `result`, `updated_at`.
- `moves`: `game_id`, `ply`, `san`, `by`, `created_at` (registro y repetición de jugadas).
- Reglas de acceso: cada jugador solo lee sus partidas, y nadie escribe jugadas directamente.

**Servidor (Edge Functions):**
- `create_game` y `join_game(invite_code)`.
- `submit_move(game_id, uci, ply)`: comprueba turno y número de jugada, valida con chess.js, guarda y detecta mate o tablas.
- `resign` y `offer_draw` / `accept_draw`.

**Cliente:**
- **Modo de juego:** `GameMode` añade `{ kind: 'online', gameId, color }`.
- **`RemoteController`,** gemelo del controlador de la CPU:
  - las jugadas del rival llegan por Realtime y entran con `remotePlay`, igual que `cpuPlay`, así que sus capturas también son duelos en tu pantalla;
  - tu jugada se envía a `submit_move` y se ve al instante; si el servidor la rechazara (no debería, porque el cliente valida igual), se recarga el estado.
- **Pantallas:** crear partida (el enlace se copia), unirse, «esperando a tu rival», «rival desconectado», y abandonar u ofrecer tablas.
- **Sin deshacer en línea:** como mucho, más adelante, «pedir deshacer» con aceptación del rival.

## Fases (cuando lo autorices)

| Fase | Entrega | Necesita la nube |
|---|---|---|
| O1 | ADR-0008 aceptado; esquema, RLS y `submit_move` en Supabase local; tests de validación (jugada ilegal, fuera de turno, doble envío) | no |
| O2 | Crear o unirse por enlace, sincronización en tiempo real, duelos en ambas pantallas, reanudar al recargar; QA con dos navegadores | no |
| O3 | Perfil: apodo; login con email o Google; historial de partidas | no (en local) |
| O4 | Abandonar, tablas, presencia del rival, reconexión | no |
| O5 | Proyecto Supabase en la nube, publicar el juego (Vercel, Netlify o Cloudflare Pages) y política de privacidad | **sí: autorización expresa** |

## Decisiones que necesito de ti

1. **Servicio:** ¿Supabase (recomendado), un servidor propio u otro?
2. **Identidad:** ¿empezar por enlace y apodo sin registro (recomendado) o exigir cuenta desde el principio? Y en ese caso, ¿con qué métodos: email, Google o Apple?
3. **Alcance:** ¿solo partidas con amigos por enlace, o también emparejamiento con desconocidos y ranking?
4. **Publicación (fase O5):** ¿dónde quieres publicar el juego? Y ¿autorizas crear el proyecto en la nube cuando lleguemos a esa fase?
