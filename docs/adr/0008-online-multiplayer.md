# ADR-0008 — Multijugador en línea: servidor que manda, duelos locales

**Estado:** propuesta, 2026-11-30. Pendiente de la decisión del usuario sobre servicio, identidad y publicación (ver [ONLINE_PLAN.md](../ONLINE_PLAN.md)).

**Contexto:** el usuario quiere jugar contra otra persona a distancia, con perfil o login. Hoy el juego es solo local: dos jugadores en un dispositivo o contra la CPU (F6). AGENTS.md prohíbe servicios en la nube, telemetría y publicar sin autorización expresa.

**Decisión propuesta:**

- **Servidor que manda:** valida cada jugada con chess.js y guarda el historial SAN. Ningún cliente escribe jugadas directamente.
- **Duelos locales:** siguen siendo solo visuales (ADR-0002). Cada pantalla reproduce el duelo de la jugada recibida, y por la red solo viajan jugadas.
- **Rival remoto:** entra por el mismo store que el jugador y la CPU, con un `RemoteController` gemelo del controlador de la CPU.
- **Proveedor e identidad:** Supabase (Auth, Postgres con RLS, Realtime y Edge Functions). Primero sesión anónima con apodo y partida por enlace; después, cuenta con email o Google opcional.
- **Desarrollo y nube:** todo se construye y prueba con Supabase local (CLI). Crear el proyecto en la nube y publicar el juego solo con autorización expresa.

**Consecuencias:** una dependencia de proveedor acotada (Postgres estándar, exportable); datos personales mínimos (apodo, partidas) con política de privacidad; en línea no hay deshacer libre.
