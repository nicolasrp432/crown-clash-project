import { useSettings } from './settings';

/**
 * Short vibrations (CC-122) on phones that support them (Android browsers; iOS Safari has no
 * Vibration API, so it stays silent there). Off with the setting or under reduced motion.
 */
export type Buzz = 'impact' | 'heavy' | 'check' | 'tap';
const PATTERNS: Readonly<Record<Buzz, number | number[]>> = { tap: 8, impact: 28, heavy: [40, 30, 25], check: [18, 60, 18] };

export function buzz(kind: Buzz): void {
  if (!useSettings.getState().haptics) return;
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  try { navigator.vibrate(PATTERNS[kind]); } catch { /* blocked: ignore */ }
}
