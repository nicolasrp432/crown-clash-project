import { describe, expect, it } from 'vitest';
import { AnimationClip, Bone, NumberKeyframeTrack, Object3D } from 'three';
import { CharacterAnimator } from '../src/scene/characters/CharacterAnimator';

function rig() {
  const root = new Object3D();
  const bone = new Bone();
  bone.name = 'Head';
  root.add(bone);
  const clip = (name: string, duration: number, value: number) =>
    new AnimationClip(name, duration, [new NumberKeyframeTrack('Head.position[x]', [0, duration], [value, value])]);
  return {
    root, bone,
    clips: [clip('Idle', 2, 0), clip('Move', 0.6, 1), clip('Attack_A', 0.9, 2), clip('Hit', 0.5, 3), clip('Defeat', 1.3, 4), clip('Victory', 1.1, 5)],
  };
}

describe('CharacterAnimator', () => {
  it('starts in Idle and accepts the legacy Attack_A name as Attack', () => {
    const { root, clips } = rig();
    const a = new CharacterAnimator(root, clips);
    expect(a.current).toBe('Idle');
    expect(a.has('Attack')).toBe(true);
    expect(a.duration('Attack')).toBeCloseTo(0.9);
  });

  it('crossfades and returns to Idle after a one-shot', () => {
    const { root, bone, clips } = rig();
    const a = new CharacterAnimator(root, clips);
    a.play('Hit', { fade: 0 });
    a.update(0.1);
    expect(bone.position.x).toBeCloseTo(3);
    a.update(0.5); // Hit finished → back to Idle (with fade)
    expect(a.current).toBe('Idle');
    a.update(0.5);
    expect(bone.position.x).toBeCloseTo(0);
  });

  it('can be interrupted at any time', () => {
    const { root, bone, clips } = rig();
    const a = new CharacterAnimator(root, clips);
    a.play('Attack', { fade: 0 });
    a.update(0.2);
    a.play('Hit', { fade: 0 });
    a.update(0.05);
    expect(a.current).toBe('Hit');
    expect(bone.position.x).toBeCloseTo(3);
  });

  it('holds the last Defeat pose instead of returning to Idle', () => {
    const { root, bone, clips } = rig();
    const a = new CharacterAnimator(root, clips);
    a.play('Defeat', { fade: 0 });
    a.update(2);
    a.update(1);
    expect(a.current).toBe('Defeat');
    expect(bone.position.x).toBeCloseTo(4);
  });

  it('keeps looping Move without restarting when asked again', () => {
    const { root, clips } = rig();
    const a = new CharacterAnimator(root, clips);
    a.play('Move', { fade: 0 });
    a.update(1.0);
    a.play('Move');
    expect(a.current).toBe('Move');
    expect(a.play('Victory' as never)).toBe(true);
    expect(a.play('Nope' as never)).toBe(false);
  });

  it('settles into Check while a king is in check, and back to Idle after', () => {
    const { root, bone, clips } = rig();
    const check = new AnimationClip('Check', 1.5, [new NumberKeyframeTrack('Head.position[x]', [0, 1.5], [7, 7])]);
    const a = new CharacterAnimator(root, [...clips, check]);
    a.setRest('Check', 0);
    expect(a.current).toBe('Check');
    a.update(0.1);
    expect(bone.position.x).toBeCloseTo(7);
    a.play('Attack', { fade: 0 });
    a.update(1.0); // one-shot over → returns to the REST loop, not Idle
    expect(a.current).toBe('Check');
    a.update(3); // loops
    expect(a.current).toBe('Check');
    a.setRest('Idle', 0);
    expect(a.current).toBe('Idle');
  });

  it('defers a rest change while busy and ignores a missing Check clip', () => {
    const { root, clips } = rig();
    const plain = new CharacterAnimator(root, clips);
    plain.setRest('Check');
    expect(plain.rest).toBe('Idle'); // pawns have no Check clip

    const check = new AnimationClip('Check', 1.5, [new NumberKeyframeTrack('Head.position[x]', [0, 1.5], [7, 7])]);
    const a = new CharacterAnimator(new Object3D().add(new Bone()), [...clips, check]);
    a.play('Move', { fade: 0 });
    a.setRest('Check');
    expect(a.current).toBe('Move'); // the travel is not interrupted
    expect(a.rest).toBe('Check');
  });
});
