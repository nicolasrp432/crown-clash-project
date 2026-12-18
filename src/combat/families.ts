import type { Color, PieceSymbol } from 'chess.js';
import type { CameraShot, Vec3 } from '../scene/sceneBus';
import type { ChoreographyId } from './choreography';

/**
 * How each choreography family is staged on top of the shared cue schedule (choreography.ts):
 * where the attacker stops, how the miniature lunges, how hard the blow lands and which camera
 * plan films it. Pure data + geometry so it can be tested without three.js.
 */
export type CameraPlan = 'shoulder' | 'portal' | 'fault' | 'wide' | 'tracking' | 'low' | 'orbit';
export type BurstKind = 'sparks' | 'arcane' | 'dust';

export type Staging = {
  /** Extra distance kept at the end of the approach: the knight's charge run-up. */
  runUp: number;
  /** Root lunge during the strike (Blender characters already push their hips into the blow). */
  lunge: number;
  /** Seconds before impact the lunge starts; null = from the attack cue. */
  lungeLead: number | null;
  lungeEase: string;
  /** How far the defender is knocked back. */
  knockback: number;
  /** Camera shake at impact: intensity, seconds. */
  shake: [number, number];
  /** Impact flash colour; 'faction' = the attacker's arcane light. */
  flash: string | 'faction';
  burst: BurstKind;
  camera: CameraPlan;
  /** Ranged attack: a bolt flies from the staff's orb and lands on the impact cue. */
  bolt: boolean;
  /** Dust ring on the stone at impact. */
  dust: boolean;
};

export const STAGING: Readonly<Record<ChoreographyId, Staging>> = {
  'light-melee': { runUp: 0, lunge: 0.08, lungeLead: null, lungeEase: 'power3.in', knockback: 0.3, shake: [0.45, 0.3], flash: '#ffd892', burst: 'sparks', camera: 'shoulder', bolt: false, dust: false },
  // The bishop stays at range: the bolt does the travelling.
  arcane: { runUp: 0, lunge: 0, lungeLead: null, lungeEase: 'none', knockback: 0.26, shake: [0.35, 0.28], flash: 'faction', burst: 'arcane', camera: 'wide', bolt: true, dust: false },
  // Stops short, rears, then charges the run-up in the last 0.3 s before the lance lands.
  'mounted-charge': { runUp: 0.6, lunge: 0.08, lungeLead: 0.3, lungeEase: 'power2.in', knockback: 0.38, shake: [0.55, 0.32], flash: '#fff1c8', burst: 'sparks', camera: 'tracking', bolt: false, dust: true },
  // The golem barely moves: the board shakes instead.
  'heavy-smash': { runUp: 0, lunge: 0.05, lungeLead: 0.2, lungeEase: 'power4.in', knockback: 0.36, shake: [0.95, 0.5], flash: '#ffc98a', burst: 'dust', camera: 'low', bolt: false, dust: true },
  'queen-finisher': { runUp: 0, lunge: 0.08, lungeLead: null, lungeEase: 'power3.in', knockback: 0.34, shake: [0.6, 0.34], flash: '#ffcf86', burst: 'sparks', camera: 'orbit', bolt: false, dust: false },
};

/** The arcane light of each faction (bolt, impact flash, motes): Ivory gold, Arcane cyan. */
export const ARCANE_LIGHT: Readonly<Record<Color, string>> = { w: '#ffd27a', b: '#5fe3ea' };

/**
 * Bone segments that leave a trail at the end of the strike, in each bone's local Y (the blade axis),
 * board units before the character's scale. `lead`: seconds before impact the trail starts (only the
 * blow itself, never the windup). `strength`: 0..1 brightness. None for the bishop: his bolt is the trail.
 */
export type TrailSpec = { bone: string; from: number; to: number; lead: number; strength: number; color: string };
const BLADE = { lead: 0.26, strength: 0.38, color: '#fff0d0' };
export const TRAILS: Readonly<Partial<Record<PieceSymbol, TrailSpec[]>>> = {
  p: [{ bone: 'Weapon_R', from: 0.09, to: 0.33, ...BLADE }],
  k: [{ bone: 'Weapon_R', from: 0.1, to: 0.41, ...BLADE }],
  // Only the final lunge: the pirouette before it would sweep a whole disc.
  q: [{ bone: 'Weapon_R', from: 0.08, to: 0.46, ...BLADE, lead: 0.14 }],
  n: [{ bone: 'Lance_R', from: 0.42, to: 0.62, lead: 0.16, strength: 0.45, color: '#fff0d0' }],
  r: [{ bone: 'Hand_R', from: 0.02, to: 0.09, lead: 0.22, strength: 0.3, color: '#d9bc8f' },
      { bone: 'Hand_L', from: 0.02, to: 0.09, lead: 0.22, strength: 0.3, color: '#d9bc8f' }],
};

export type DuelGeometry = {
  /** Attacker's stand point at the end of the approach (x, z). */
  stand: [number, number];
  /** Defender (x, z). */
  defender: [number, number];
  /** Unit direction attacker → defender (x, z). */
  dir: [number, number];
  /** +1 / -1: which side of the attack line the camera films from. */
  side: 1 | -1;
  /** Extra camera height to look over pieces standing in the way (0 = the plan's own height). */
  lift?: number;
  /** Lens distance multiplier: > 1 on a narrow (portrait) canvas so both duellists stay in frame. */
  reach?: number;
};

/**
 * The duel shots are composed for a landscape canvas. On a phone held upright the horizontal field
 * of view is less than half as wide, so the lens backs off along its own line of sight.
 */
export function reachFor(aspect: number): number {
  return Math.min(2.1, Math.max(1, Math.pow(1.3 / Math.max(0.3, aspect), 0.75)));
}

/** Camera heights tried, lowest first, when pieces stand between the lens and the fight. */
export const CAMERA_LIFTS = [0, 0.9, 1.8] as const;

export type ShotTimes = { approach: number; attack: number; impact: number; lungeStart: number };
export type PlannedShot = { at: number; duration: number; shot: CameraShot };

const v3 = (x: number, y: number, z: number): Vec3 => [x, y, z];

/** Every framing of a plan for one side and height: used to pick the framing with fewer pieces in the way. */
export function planFramings(plan: CameraPlan, g: DuelGeometry): { position: Vec3; target: Vec3 }[] {
  return planShots(plan, g, { approach: 0.6, attack: 1, impact: 1.4, lungeStart: 1 }).map(s => s.shot as { position: Vec3; target: Vec3 });
}

/** The camera moves of one duel, absolute times on the duel timeline. */
export function planShots(plan: CameraPlan, g: DuelGeometry, t: ShotTimes): PlannedShot[] {
  const lift = g.lift ?? 0, baseReach = g.reach ?? 1;
  // The shockwave pushes the victim away while the impact zoom narrows the lens.
  // Reserve room on tall screens without changing the landscape composition.
  const reach = plan === 'fault' ? baseReach + 0.6 * Math.max(0, baseReach - 1) : baseReach;
  if (!lift && reach === 1) return planLevelShots(plan, g, t);
  return planLevelShots(plan, g, t).map(s => {
    if (s.shot.kind !== 'battle') return s;
    const [px, py, pz] = s.shot.position, [tx, ty, tz] = s.shot.target;
    const position: Vec3 = [tx + (px - tx) * reach, ty + (py - ty) * reach + lift, tz + (pz - tz) * reach];
    return { ...s, shot: { ...s.shot, position } };
  });
}

function planLevelShots(plan: CameraPlan, g: DuelGeometry, t: ShotTimes): PlannedShot[] {
  const [sx, sz] = g.stand, [tx, tz] = g.defender, [dx, dz] = g.dir;
  const nx = -dz * g.side, nz = dx * g.side;          // side vector
  const mx = (sx + tx) / 2, mz = (sz + tz) / 2;       // midpoint
  const first = Math.min(0.72, Math.max(0.46, t.approach + 0.14));
  const battle = (position: Vec3, target: Vec3, path?: 'arc' | 'orbit', ease?: 'out' | 'inOut'): CameraShot =>
    ({ kind: 'battle', position, target, ...(path ? { path } : {}), ...(ease ? { ease } : {}) });
  switch (plan) {
    case 'portal':
      // Face the casting hand first, then widen to include the rune circle under the target.
      return [
        { at: 0, duration: first, shot: battle(v3(sx + nx * 1.03 + dx * 2.08, 1.17, sz + nz * 1.03 + dz * 2.08), v3(sx + dx * 0.16, 0.61, sz + dz * 0.16), 'arc', 'out') },
        { at: t.attack + 0.16, duration: t.impact - t.attack + 0.26, shot: battle(v3(mx + nx * 3.1 + dx * 1.55, 1.32, mz + nz * 3.1 + dz * 1.55), v3(mx, 0.55, mz), 'arc', 'inOut') },
      ];
    case 'fault':
      // Stay over the midpoint. The entire fissure, both gauntlets and the victim
      // must remain visible together, even during the push-in on a phone.
      return [
        { at: 0, duration: first, shot: battle(v3(mx + nx * 3.8 - dx * .8, 1.72, mz + nz * 3.8 - dz * .8), v3(mx, .52, mz), 'arc', 'out') },
        { at: t.attack, duration: t.impact - t.attack + .18, shot: battle(v3(mx + nx * 3.7 + dx * .66, 1.27, mz + nz * 3.7 + dz * .66), v3(mx, .48, mz), 'arc', 'inOut') },
      ];
    case 'wide':
      // Both duellists in frame across the gap; push in along the bolt as it flies.
      return [
        { at: 0, duration: first, shot: battle(v3(mx + nx * 3.9 - dx * 0.3, 1.6, mz + nz * 3.9 - dz * 0.3), v3(mx, 0.6, mz), 'arc', 'out') },
        { at: t.attack, duration: t.impact - t.attack + 0.2, shot: battle(v3(mx + nx * 3.1 + dx * 0.3, 1.2, mz + nz * 3.1 + dz * 0.3), v3(mx + dx * 0.35, 0.55, mz + dz * 0.35), 'arc', 'inOut') },
      ];
    case 'tracking':
      // Low beside the horse as it rears, then racing alongside the charge into the target.
      return [
        { at: 0, duration: first, shot: battle(v3(sx + nx * 2.4 - dx * 0.5, 0.95, sz + nz * 2.4 - dz * 0.5), v3(sx + dx * 0.5, 0.6, sz + dz * 0.5), 'arc', 'out') },
        { at: t.lungeStart, duration: t.impact - t.lungeStart + 0.12, shot: battle(v3(tx + nx * 2.3 - dx * 0.55, 0.85, tz + nz * 2.3 - dz * 0.55), v3(tx - dx * 0.25, 0.55, tz - dz * 0.25), 'arc', 'inOut') },
      ];
    case 'low':
      // From the defender's side, low, looking up at the golem raising both fists.
      return [
        { at: 0, duration: first, shot: battle(v3(mx + nx * 2.6 + dx * 0.7, 0.62, mz + nz * 2.6 + dz * 0.7), v3(sx + dx * 0.2, 0.72, sz + dz * 0.2), 'arc', 'out') },
        { at: t.impact - 0.05, duration: 0.55, shot: battle(v3(mx + nx * 2.9 + dx * 0.5, 0.8, mz + nz * 2.9 + dz * 0.5), v3(mx, 0.5, mz), 'arc', 'out') },
      ];
    case 'orbit':
      // Over her shoulder, then circling round to a low side view through the combo (never past the
      // defender: the far side is the enemy ranks).
      return [
        { at: 0, duration: first, shot: battle(v3(mx + nx * 3.0 - dx * 1.2, 1.7, mz + nz * 3.0 - dz * 1.2), v3(mx + dx * 0.1, 0.55, mz + dz * 0.1), 'arc', 'out') },
        { at: t.attack, duration: t.impact - t.attack + 0.1, shot: battle(v3(mx + nx * 2.8 + dx * 0.25, 1.2, mz + nz * 2.8 + dz * 0.25), v3(mx, 0.55, mz), 'orbit', 'inOut') },
      ];
    case 'shoulder':
    default:
      return [{ at: 0, duration: first, shot: battle(v3(mx + nx * 3.3 - dx * 1.3, 1.9, mz + nz * 3.3 - dz * 1.3), v3(mx + dx * 0.1, 0.55, mz + dz * 0.1), 'arc', 'out') }];
  }
}
