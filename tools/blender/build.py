"""Build one or more Crown & Clash characters headlessly.

    npm run blender:build -- pawn
    npm run blender:build -- --pack orbital pawn king queen bishop knight rook
    npm run blender:build -- --pack orbital all

Each piece module in tools/blender/pieces/ (or tools/blender/packs/<pack>/) exposes build() -> manifest dict.
"""
import importlib
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ALL_PIECES = ['pawn', 'king', 'queen', 'bishop', 'knight', 'rook']

raw = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
pack = None
names = []
i = 0
while i < len(raw):
    if raw[i] == '--pack' and i + 1 < len(raw):
        pack = raw[i + 1]
        i += 2
    else:
        names.append(raw[i])
        i += 1

if not names:
    raise SystemExit('usage: build.py -- [--pack <id>] <piece|all> [piece...]')
if names == ['all']:
    names = list(ALL_PIECES)

if pack:
    pack_dir = HERE / 'packs' / pack
    if not pack_dir.is_dir():
        raise SystemExit(f'unknown pack directory: {pack_dir}')
    sys.path[:0] = [str(pack_dir), str(HERE), str(HERE / 'pieces')]
else:
    sys.path[:0] = [str(HERE), str(HERE / 'pieces')]

for name in names:
    module = importlib.import_module(name)
    manifest = module.build()
    clips = ', '.join(f"{k} {v['duration']:.2f}s" for k, v in manifest['clips'].items())
    print(f"[cc] {manifest['asset']}: {manifest['triangles']} tris, {manifest['glbBytes'] / 1024:.0f} KiB, {len(manifest['bones'])} bones, clips: {clips}")
