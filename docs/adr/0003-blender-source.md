# ADR-0003 — Blender como fuente de verdad de assets 3D

**Estado:** aceptada, 2026-11-28.

**Decisión:** modelado, materiales y animaciones se crean/modifican en Blender por humano o agente. Mantener `.blend` y exportar `.glb`. Ofrecer dos caminos: Blender MCP con revisión visual y Blender Python en modo background reproducible.

**Motivo:** evitar renders de imagen que no pueden animarse ni editarse, mantener procedencia, consistencia y control de presupuesto web.

**Consecuencias:** contrato claro de orientación, escala, clips y nombres; scripts mantenibles; revisión visual independiente; seguridad MCP localhost/safe mode. No inferir que instalación o conectividad están confirmadas solo por incluir una config.
