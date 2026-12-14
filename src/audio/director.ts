import { buzz } from '../haptics';
import type { Square } from 'chess.js';
import { squareToWorld } from '../chess/coords';
import { replayGame, useGameStore } from '../chess/store';
import type { Vec3 } from '../scene/sceneBus';
import { audio } from './engine';

const at = (square: Square): Vec3 => { const [x, , z] = squareToWorld(square); return [x, 0.4, z]; };

/**
 * Sounds that follow the game state rather than an animation (CC-080): picking a piece up and
 * putting it down, check once the move has played, and the rewind of an undo or a new game.
 * Movement and duel sounds are scheduled on their own timelines (motion.ts, BattleDirector).
 */
export function startAudioDirector(): () => void {
  return useGameStore.subscribe((s, prev) => {
    const rewound = s.change !== prev.change && (s.change.kind === 'undo' || s.change.kind === 'reset');
    // Undo during a duel cancels it without touching the history.
    const cancelled = !!prev.duel && !s.duel && !prev.duel.committed && s.history === prev.history;
    if (rewound || cancelled) audio.play('rewind');

    if (s.selected !== prev.selected) {
      if (s.selected) {
        const piece = replayGame(s.history, s.startFen).get(s.selected);
        audio.play('select', { color: piece?.color, at: at(s.selected) });
      } else if (prev.selected && s.history === prev.history && !s.duel && !s.promotion && !s.portal && s.change === prev.change) {
        audio.play('deselect', { at: at(prev.selected) });
      }
    }

    // Portal prompt opened: crystalline arcane chime.
    if (s.portal && !prev.portal) audio.play('arcaneCharge', { color: s.portal.color, duration: 0.25, at: at(s.portal.via) });

    // Check lands when the move has finished playing; checkmate has its own ceremony.
    const settled = s.phase === 'idle' && prev.phase !== 'idle' && prev.phase !== 'selecting';
    if (settled && (s.change.kind === 'move' || s.change.kind === 'capture')) {
      const game = replayGame(s.history, s.startFen);
      if (game.inCheck() && !game.isCheckmate()) {
        const king = game.board().flat().find(p => p?.type === 'k' && p.color === game.turn());
        audio.play('check', { at: king ? at(king.square) : undefined });
        buzz('check');
      }
    }
  });
}
