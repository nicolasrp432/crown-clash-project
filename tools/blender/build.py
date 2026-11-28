"""Build one or more Crown & Clash characters headlessly.

    /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P tools/blender/build.py -- pawn
    npm run blender:build -- pawn

Each piece module in tools/blender/pieces/ exposes build() -> manifest dict.
"""
import importlib
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE / 'pieces')]

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
if not args:
    raise SystemExit('usage: build.py -- <piece> [piece...]')

for name in args:
    module = importlib.import_module(name)
    manifest = module.build()
    clips = ', '.join(f"{k} {v['duration']:.2f}s" for k, v in manifest['clips'].items())
    print(f"[cc] {manifest['asset']}: {manifest['triangles']} tris, {manifest['glbBytes'] / 1024:.0f} KiB, {len(manifest['bones'])} bones, clips: {clips}")
