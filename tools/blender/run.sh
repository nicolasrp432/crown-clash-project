#!/usr/bin/env bash
# Runs Blender with the given arguments. Resolution order: $BLENDER, PATH, macOS app bundle.
set -euo pipefail
BIN="${BLENDER:-}"
if [ -z "$BIN" ]; then BIN="$(command -v blender || true)"; fi
if [ -z "$BIN" ] && [ -x /Applications/Blender.app/Contents/MacOS/Blender ]; then BIN=/Applications/Blender.app/Contents/MacOS/Blender; fi
if [ -z "$BIN" ]; then echo "Blender not found. Set BLENDER=/path/to/blender" >&2; exit 1; fi
exec "$BIN" "$@"
