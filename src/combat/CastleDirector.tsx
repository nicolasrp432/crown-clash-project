import { useEffect } from 'react';
import type { ActorSnapshot } from '../chess/actors';
import { squareToWorld } from '../chess/coords';
import { useGameStore } from '../chess/store';
import { actorRegistry, camera, prefersReducedMotion, type Vec3 } from '../scene/sceneBus';
import { fadeActors, occludersOf, OCCLUDER_OPACITY } from './BattleDirector';
import { useSettings } from '../settings';

/**
 * Castling (F9, CC-115): with full battles the lens comes down in front of the home rank, facing
 * the king and his golem as they change places and salute (the salute is part of their travels,
 * see Actors.tsx), then goes back to the player's view. Input stays locked until both have landed.
 */
export function CastleDirector({ snapshot }: { snapshot: ActorSnapshot }) {
  const change = useGameStore(s => s.change);

  useEffect(() => {
    const ply = snapshot.lastPly;
    if (change.kind !== 'move' || !ply?.rook || prefersReducedMotion() || useSettings.getState().battles !== 'full') return;
    const squares = [ply.from, ply.to, ply.rook.from, ply.rook.to].map(sq => squareToWorld(sq));
    const x = squares.reduce((sum, p) => sum + p[0], 0) / squares.length;
    const z = squares[0][2];
    // Into the board from the castling side's rank (White's rank is at +z, Black's at -z).
    const inward = z > 0 ? -1 : 1;
    const target: Vec3 = [x, 0.55, z];
    const position: Vec3 = [x - 0.6, 1.25, z + inward * 3.4];
    camera.setShot({ kind: 'battle', position, target }, 0.8);
    // Pieces between the lens and the ceremony (the developed knight, the pawns) step out of the shot.
    const canvas = document.querySelector('canvas');
    const aspect = canvas ? canvas.clientWidth / Math.max(1, canvas.clientHeight) : 1.4;
    const cast = [ply.moverId, ply.rook.id].map(id => actorRegistry.get(id)).filter(h => !!h);
    const hidden = occludersOf([{ position, target }], cast, aspect);
    fadeActors(hidden, OCCLUDER_OPACITY, 0.35);
    let taken = true;
    const release = (duration: number) => { taken = false; camera.setShot({ kind: 'strategic' }, duration); fadeActors(hidden, 1, 0.45); };
    const back = setTimeout(() => release(0.9), 2300);
    // Undone (or another move) mid-ceremony: hand the lens back at once.
    return () => { clearTimeout(back); if (taken) release(0.6); };
  }, [change.seq]); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}
