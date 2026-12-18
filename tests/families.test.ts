import { describe, expect, it } from 'vitest';
import { CHOREOGRAPHIES } from '../src/combat/choreography';
import { PerspectiveCamera, Vector3 } from 'three';
import { planShots, reachFor, STAGING, TRAILS, type CameraPlan, type DuelGeometry } from '../src/combat/families';
import { CHARACTER_ASSETS } from '../src/scene/characters/registry';

const ids = Object.keys(CHOREOGRAPHIES) as (keyof typeof CHOREOGRAPHIES)[];

describe('family staging (CC-041)', () => {
  it('stages every choreography family', () => {
    expect(Object.keys(STAGING).sort()).toEqual([...ids].sort());
  });

  it("starts each family's lunge inside its strike window", () => {
    for (const id of ids) {
      const { cues } = CHOREOGRAPHIES[id];
      const lead = STAGING[id].lungeLead;
      if (lead !== null) {
        expect(lead).toBeGreaterThan(0);
        expect(lead).toBeLessThanOrEqual(cues.impact - cues.windup);
      }
    }
  });

  it('gives the knight a charge run-up and the bishop a bolt instead of a lunge', () => {
    expect(STAGING['mounted-charge'].runUp).toBeGreaterThan(0);
    expect(STAGING.arcane.bolt).toBe(true);
    expect(STAGING.arcane.lunge).toBe(0);
  });

  it('never starts a weapon trail before the Attack clip does', () => {
    for (const [type, trails] of Object.entries(TRAILS)) {
      const impact = CHARACTER_ASSETS[type as keyof typeof CHARACTER_ASSETS]?.manifest.clips.Attack?.impactTime;
      expect(impact).toBeDefined();
      for (const t of trails!) {
        expect(t.lead).toBeLessThan(impact!);
        expect(t.to).toBeGreaterThan(t.from);
      }
    }
  });

  it('keeps the edges of both figures in the portrait quake shot during impact zoom', () => {
    const aspect = 390 / 844;
    const g: DuelGeometry = { stand: [0, 1.86], defender: [0, 0], dir: [0, -1], side: 1, reach: reachFor(aspect) };
    const camera = new PerspectiveCamera(36 - 2.8, aspect, 0.01, 100);
    const shots = planShots('fault', g, { approach: 0.7, attack: 1, impact: 2, lungeStart: 1 });
    for (const { shot } of shots) {
      if (shot.kind !== 'battle') throw new Error('expected a battle shot');
      camera.position.set(...shot.position);
      camera.lookAt(...shot.target);
      camera.updateMatrixWorld();
      for (const z of [-0.38, 1.86 + 0.38]) {
        expect(Math.abs(new Vector3(0, 0.8, z).project(camera).x)).toBeLessThan(1);
      }
    }
  });

  it.each(['shoulder', 'portal', 'fault', 'wide', 'tracking', 'low', 'orbit'] as CameraPlan[])('plans finite, ordered %s shots on both sides', plan => {
    for (const side of [1, -1] as const) {
      const g: DuelGeometry = { stand: [0, 1.2], defender: [0, -0.5], dir: [0, -1], side };
      const shots = planShots(plan, g, { approach: 0.7, attack: 1.05, impact: 1.4, lungeStart: 1.1 });
      expect(shots.length).toBeGreaterThan(0);
      expect(shots[0].at).toBe(0);
      for (let i = 1; i < shots.length; i++) expect(shots[i].at).toBeGreaterThan(shots[i - 1].at);
      for (const { shot, duration } of shots) {
        expect(duration).toBeGreaterThan(0);
        if (shot.kind !== 'battle') throw new Error('expected a battle shot');
        for (const v of [...shot.position, ...shot.target]) expect(Number.isFinite(v)).toBe(true);
        expect(shot.position[1]).toBeGreaterThan(0.3);    // the lens never dips under the bases
      }
    }
  });
});
