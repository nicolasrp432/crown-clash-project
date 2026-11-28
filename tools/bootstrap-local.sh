#!/usr/bin/env bash
# Safe, repeatable first-run setup for Mac/Linux. Does not modify any global MCP config.
set -euo pipefail
cd "$(dirname "$0")/.."

if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo 'Falta Node.js/npm. Instala Node LTS (Vite 7 requiere Node >=20.19 o >=22.12).'
  exit 1
fi
if [ ! -f .env ]; then
  cp .env.example .env
  echo 'Creado .env desde .env.example (GLB desactivado hasta que exista).'
fi
npm install --no-audit --no-fund
npm run typecheck
npm test
npm run build
printf '\nConfiguración terminada. Ejecuta: npm run dev\n'
printf 'Para Blender: consulta docs/BLENDER_MCP.md, luego npm run blender:build -- pawn.\n'
