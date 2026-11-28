#!/usr/bin/env bash
set -u
printf '\nCROWN & CLASH — Diagnóstico local\n'
for command in node npm blender uvx; do
  if command -v "$command" >/dev/null 2>&1; then
    printf '  ✓ %-8s %s\n' "$command" "$(command -v "$command")"
  else
    printf '  · %-8s no detectado\n' "$command"
  fi
done
if command -v node >/dev/null 2>&1; then node --version; fi
if [ -f public/models/pawn-ivory.glb ]; then
  printf '  ✓ Modelo pawn-ivory.glb presente\n'
else
  printf '  · Aún no hay GLB exportado. Ejecuta npm run blender:pawn con Blender instalado.\n'
fi
if [ -d node_modules ]; then printf '  ✓ node_modules presente\n'; else printf '  · npm install todavía no ejecutado\n'; fi
