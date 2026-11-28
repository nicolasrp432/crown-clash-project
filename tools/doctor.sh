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
if [ -f public/models/pawn.glb ]; then
  printf '  ✓ Modelo pawn.glb presente\n'
  node tools/blender/validate_glb.mjs public/models/pawn.glb >/dev/null && printf '  ✓ pawn.glb cumple el contrato\n' || printf '  ✗ pawn.glb NO cumple el contrato (npm run assets:validate -- public/models/pawn.glb)\n'
else
  printf '  · Aún no hay GLB. Ejecuta: npm run blender:build -- pawn\n'
fi
if [ -d node_modules ]; then printf '  ✓ node_modules presente\n'; else printf '  · npm install todavía no ejecutado\n'; fi
