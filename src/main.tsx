import React from 'react';
import { createRoot } from 'react-dom/client';
import { GameUI } from './ui/GameUI';
import './style.css';
import { replayGame, useGameStore } from './chess/store';
import { QA_HOOKS } from './debug';
import { audio, installAudio, renderSfx } from './audio/engine';
import { startAudioDirector } from './audio/director';
import { startPersistence } from './chess/persist';
import { startCpuController } from './ai/controller';
import { shouldClockTick } from './chess/clock';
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

// Chess clock ticker (CC-190): ticks at 100ms only during live play (auto-pauses on duels, menus, promotions).
{
  let last = performance.now();
  setInterval(() => {
    const now = performance.now();
    const dt = Math.min(250, Math.max(0, now - last));
    last = now;
    const s = useGameStore.getState();
    if (s.timeControl === 'none' || s.history.length === 0) return;
    const ui = useUiStore.getState();
    if (shouldClockTick({
      timeControl: s.timeControl,
      plies: s.history.length,
      phase: s.phase,
      dueling: !!s.duel,
      promoting: !!s.promotion,
      moving: !!s.motion,
      concluded: !!s.concluded,
      ending: !!s.ending,
      menuOpen: ui.menu,
      gameOver: replayGame(s.history, s.startFen).isGameOver(),
      isPuzzle: !!s.puzzle,
      replaying: s.replayPly !== null,
    })) {
      s.tickClock(dt);
    }
  }, 100);
}

// Tactical puzzle auto-reply (CC-192): plays the opponent's scripted response once the player's move settles.
{
  let replyTimer: number | null = null;
  useGameStore.subscribe(s => {
    const ready = s.puzzle?.status === 'playing' && s.phase === 'idle' && !s.duel && !s.motion && s.history.length % 2 === 1;
    if (!ready) {
      if (replyTimer !== null) { clearTimeout(replyTimer); replyTimer = null; }
      return;
    }
    if (replyTimer !== null) return;
    replyTimer = window.setTimeout(() => {
      replyTimer = null;
      useGameStore.getState().playPuzzleReply();
    }, 450);
  });
}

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
