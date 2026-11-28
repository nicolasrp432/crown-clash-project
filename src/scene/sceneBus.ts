import type { Group } from 'three';
import type { Actor, ActorId } from '../chess/actors';
import type { CharacterAnimator } from './characters/CharacterAnimator';

/**
 * Imperative bridge between scene systems (actors, camera, battle director).
 * Lives outside React state on purpose: these are per-frame transforms, not UI state.
 */

export type ActorHandle = {
  actor: Actor;
  /** Positioned on the board; travel tweens move this group. */
  root: Group;
  /** Child used for lean, squash, topple. Neutral = identity transform. */
  body: Group;
  /** Rotation Y that faces the enemy side (white 0, black π). */
  facing: number;
  /** Present when the actor is a Blender character with clips (F2). */
  anim?: CharacterAnimator;
};

const actors = new Map<ActorId, ActorHandle>();

export const actorRegistry = {
  register(handle: ActorHandle) { actors.set(handle.actor.id, handle); },
  update(id: ActorId, actor: Actor) { const h = actors.get(id); if (h) h.actor = actor; },
  unregister(id: ActorId, root: Group) { if (actors.get(id)?.root === root) actors.delete(id); },
  get(id: ActorId) { return actors.get(id); },
  all() { return [...actors.values()]; },
};

export type CameraShot =
  | { kind: 'strategic' }
  | { kind: 'battle'; position: [number, number, number]; target: [number, number, number] };

type CameraApi = {
  setShot: (shot: CameraShot, duration?: number) => void;
  shake: (intensity: number, duration?: number) => void;
};

let cameraApi: CameraApi | null = null;
export const camera = {
  bind(api: CameraApi | null) { cameraApi = api; },
  setShot(shot: CameraShot, duration?: number) { cameraApi?.setShot(shot, duration); },
  shake(intensity: number, duration?: number) { cameraApi?.shake(intensity, duration); },
};

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/** Front of every actor is local -Z (asset contract). Returns rotation.y facing direction (dx, dz). */
export function headingTowards(dx: number, dz: number): number {
  return Math.atan2(-dx, -dz);
}

/** Closest equivalent of `target` to `current`, so turns never spin the long way round. */
export function nearestAngle(current: number, target: number): number {
  const twoPi = Math.PI * 2;
  let delta = (target - current) % twoPi;
  if (delta > Math.PI) delta -= twoPi;
  if (delta < -Math.PI) delta += twoPi;
  return current + delta;
}
