import React from 'react';
import { createRoot } from 'react-dom/client';
import { GameUI } from './ui/GameUI';
import './style.css';
import { useGameStore } from './chess/store';
import { QA_HOOKS } from './debug';
import { audio, installAudio, renderSfx } from './audio/engine';
import { startAudioDirector } from './audio/director';
import { startPersistence } from './chess/persist';
import { startCpuController } from './ai/controller';
import { SFX_NAMES } from './audio/sfx';
import { useAudioSettings } from './audio/settings';
import { useUiStore } from './ui/uiStore';
import { isClassic, useSettings } from './settings';
import { preloadCharacters } from './scene/characters/CharacterModel';
import { useProfiles } from './profiles';
import { navigate, routeOf } from './ui/router';

installAudio();
startAudioDirector();
startPersistence();
startCpuController();
if (!isClassic()) preloadCharacters();

if (QA_HOOKS) {
  const w = window as unknown as { __cc?: Record<string, unknown> };
  w.__cc = { ...w.__cc, profiles: useProfiles, navigate, store: useGameStore, ui: useUiStore, settings: useSettings, audio: { engine: audio, render: renderSfx, names: SFX_NAMES, settings: useAudioSettings } };
}

// Profiles exist on this device but nobody is signed in: ask who is playing first (F11).
const { profiles, active } = useProfiles.getState();
if (routeOf(location.pathname) === 'game' && profiles.length && !active && !new URLSearchParams(location.search).has('viewer')) navigate('login', true);

const root = createRoot(document.getElementById('root')!);
const viewerType = QA_HOOKS ? new URLSearchParams(location.search).get('viewer') : null;
if (viewerType) {
  // Dev-only animation viewer (/?viewer=pawn); dynamic import keeps it out of production bundles.
  const symbols: Record<string, 'p' | 'n' | 'b' | 'r' | 'q' | 'k'> = { pawn: 'p', knight: 'n', bishop: 'b', rook: 'r', queen: 'q', king: 'k' };
  const type = symbols[viewerType] ?? (viewerType as 'p');
  import('./viewer/CharacterViewer').then(({ CharacterViewer }) =>
    root.render(<React.StrictMode><CharacterViewer type={type} /></React.StrictMode>));
} else {
  root.render(<React.StrictMode><GameUI /></React.StrictMode>);
}
