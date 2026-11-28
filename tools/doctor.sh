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
found=0
for glb in public/models/*.glb; do
  [ -f "$glb" ] || continue
  found=1
  name=$(basename "$glb")
  node tools/blender/validate_glb.mjs "$glb" >/dev/null && printf '  ✓ %s cumple el contrato\n' "$name" || printf '  ✗ %s NO cumple el contrato (npm run assets:validate -- %s)\n' "$name" "$glb"
done
[ "$found" = 1 ] || printf '  · Aún no hay GLB. Ejecuta: npm run blender:build -- pawn king\n'
if [ -d node_modules ]; then printf '  ✓ node_modules presente\n'; else printf '  · npm install todavía no ejecutado\n'; fi
