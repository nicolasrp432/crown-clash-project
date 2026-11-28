# ADR-0005 — Personajes: Blender Python con esqueletos rígidos

**Estado:** aceptada, 2026-11-28. Amplía ADR-0003.

**Decisión:**

- Cada personaje se genera con un script de Blender Python reproducible: geometría, materiales, esqueleto, unión de mallas a huesos, acciones, guardado `.blend` y exportación `.glb`.
- **Unión rígida:** cada pieza de malla pertenece al 100 % a un hueso (o a una jerarquía de transformaciones). No se pintan pesos. Encaja con la estética de miniatura articulada y da clips esqueléticos reales y baratos de evaluar.
- Esqueleto común: `root`, `hips`, `spine`, `head`, `arm.L/R`, `hand.L/R`, `weapon`, y opcionalmente `cape` y `mount`.
- Un `.glb` por tipo de pieza. La facción se aplica en runtime cambiando materiales con nombre estable (6 GLB en lugar de 12).
- Clips obligatorios: `Idle`, `Move`, `Attack`, `Hit`, `Defeat`, `Victory`. **Cambio de contrato:** `Attack_A` pasa a llamarse `Attack`; el runtime acepta `Attack_A` como alias durante la transición.
- Blender MCP se usa para inspeccionar y ajustar proporciones y materiales cuando esté conectado. Si no lo está, se usa Blender headless (5.2.2 verificado en el Mac). El desarrollo no se bloquea por el MCP.
- No se usan generadores de IA de pago sin autorización.
- Un GLB solo está **terminado** cuando sus clips se reproducen en el navegador. Se verifica con `tools/qa`.

**Consecuencias:** las formas siguen siendo estilizadas (sin deformación orgánica). Las capas, telas y monturas se resuelven como piezas articuladas.
