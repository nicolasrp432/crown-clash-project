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

export type Vec3 = [number, number, number];

/**
 * `orbit` battle shots travel around `target` (angle, radius and height interpolated) instead of
 * cutting straight across, for the queen's circling combo and tracking shots.
 */
export type CameraShot =
  | { kind: 'strategic' }
  | { kind: 'battle'; position: Vec3; target: Vec3; path?: 'arc' | 'orbit'; ease?: 'out' | 'inOut' };

type CameraApi = {
  setShot: (shot: CameraShot, duration?: number) => void;
  shake: (intensity: number, duration?: number) => void;
  /** Brief cinematic FOV pulse (negative = tighten into impact), auto-recovers to CAMERA_FOV. */
  fovPunch: (deltaDeg: number, holdSec?: number, recoverSec?: number) => void;
  /**
   * Player view: fly to look at a point from close. `front` (azimuth the subject faces, around +Y
   * with 0 = +Z) turns the lens to a three-quarter front view; otherwise the bearing is kept.
   * Ignored during battles.
   */
  focus: (point: Vec3, distance?: number, front?: number) => void;
  /** Player view: back to the whole-board view. */
  home: () => void;
  /** Player view: dolly in (< 1) or out (> 1). */
  zoom: (factor: number) => void;
};

let cameraApi: CameraApi | null = null;
export const camera = {
  bind(api: CameraApi | null) { cameraApi = api; },
  setShot(shot: CameraShot, duration?: number) { cameraApi?.setShot(shot, duration); },
  shake(intensity: number, duration?: number) { cameraApi?.shake(intensity, duration); },
  fovPunch(deltaDeg: number, holdSec?: number, recoverSec?: number) { cameraApi?.fovPunch(deltaDeg, holdSec, recoverSec); },
  focus(point: Vec3, distance?: number, front?: number) { cameraApi?.focus(point, distance, front); },
  home() { cameraApi?.home(); },
  zoom(factor: number) { cameraApi?.zoom(factor); },
};

// Reading .matches stays live. Allocating a MediaQueryList for every actor on
// every animation frame is especially expensive on phones.
let reducedMotion: MediaQueryList | undefined;
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  reducedMotion ??= window.matchMedia?.('(prefers-reduced-motion: reduce)');
  return !!reducedMotion?.matches;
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
