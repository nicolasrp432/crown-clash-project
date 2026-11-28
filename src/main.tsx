import React from 'react';
import { createRoot } from 'react-dom/client';
import { GameUI } from './ui/GameUI';
import './style.css';
import { useGameStore } from './chess/store';

if (import.meta.env.DEV) {
  const w = window as unknown as { __cc?: Record<string, unknown> };
  w.__cc = { ...w.__cc, store: useGameStore };
}

createRoot(document.getElementById('root')!).render(<React.StrictMode><GameUI /></React.StrictMode>);
