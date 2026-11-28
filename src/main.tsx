import React from 'react';
import { createRoot } from 'react-dom/client';
import { GameUI } from './ui/GameUI';
import './style.css';
import { useGameStore } from './chess/store';

if (import.meta.env.DEV) {
  const w = window as unknown as { __cc?: Record<string, unknown> };
  w.__cc = { ...w.__cc, store: useGameStore };
}

const root = createRoot(document.getElementById('root')!);
const viewerType = import.meta.env.DEV ? new URLSearchParams(location.search).get('viewer') : null;
if (viewerType) {
  // Dev-only animation viewer (/?viewer=pawn); dynamic import keeps it out of production bundles.
  const symbols: Record<string, 'p' | 'n' | 'b' | 'r' | 'q' | 'k'> = { pawn: 'p', knight: 'n', bishop: 'b', rook: 'r', queen: 'q', king: 'k' };
  const type = symbols[viewerType] ?? (viewerType as 'p');
  import('./viewer/CharacterViewer').then(({ CharacterViewer }) =>
    root.render(<React.StrictMode><CharacterViewer type={type} /></React.StrictMode>));
} else {
  root.render(<React.StrictMode><GameUI /></React.StrictMode>);
}
