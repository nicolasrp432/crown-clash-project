import { describe, expect, it } from 'vitest';
import { AnimationClip, Bone, Object3D, VectorKeyframeTrack } from 'three';
import { positionFacts, replayGame } from '../src/chess/store';
import { playbackClips } from '../src/scene/characters/restTracks';
import { CharacterAnimator } from '../src/scene/characters/CharacterAnimator';
import { catalog } from '../src/catalog';
import { armyEdition } from '../src/packs/define';
import { armyPack, assetFor } from '../src/packs/registry';
import { defineScene, SCENE_IDS, SCENES } from '../src/scene/themes';

describe('Mobile playback', () => {
  it('only removes constant rest channels and preserves the exact timed pose during a fade', () => {
    const source = new Object3D();
    const bone = new Bone();
    bone.name = 'Hand';
    source.add(bone);
    const rest = new VectorKeyframeTrack('Hand.position', [0, 1], [0, 0, 0, 0, 0, 0]);
    const bent = new VectorKeyframeTrack('Hand.position', [0, 1], [1, 0, 0, 1, 0, 0]);
    const motion = new VectorKeyframeTrack('Hand.position', [0, 0.5, 1], [0, 0, 0, 2, 0, 0, 0, 0, 0]);
    const clips = [new AnimationClip('Idle', 1, [rest]), new AnimationClip('Move', 1, [bent]), new AnimationClip('Attack', 1, [motion])];
    const compact = playbackClips(source, clips);
    expect(compact[0].tracks).toHaveLength(0);
    expect(clips[0].tracks).toHaveLength(1);
    expect(compact[1]).toBe(clips[1]);
    expect(compact[2]).toBe(clips[2]);
    const a = source.clone(), b = source.clone();
    const original = new CharacterAnimator(a, clips), fast = new CharacterAnimator(b, compact);
    for (const name of ['Move', 'Idle', 'Attack', 'Idle'] as const) {
      const wasIdle = fast.fullyIdle;
      original.play(name);
      fast.play(name);
      for (let frame = 0; frame < 80; frame++) {
        original.update(1 / 60);
        fast.update(1 / 60);
        if (name === 'Idle' && !wasIdle && frame === 0) expect(fast.fullyIdle).toBe(false);
        if (frame === 30) expect(fast.fullyIdle).toBe(name === 'Idle');
        if (name === 'Idle' && frame === 61) expect(fast.fullyIdle).toBe(true);
        expect(a.children[0].position.x).toBeCloseTo(b.children[0].position.x, 6);
      }
    }
    expect(fast.mixer.stats.actions.inUse).toBe(1);
    original.dispose();
    fast.dispose();
  });

  it('reuses turn and terminal flags for clock ticks without sharing a mutable game', () => {
    const history = ['f3','e5','g4','Qh4#'];
    const facts = positionFacts(history);
    expect(facts.mate && facts.over && facts.check).toBe(true);
    replayGame(history).undo();
    expect(positionFacts(history)).toBe(facts);
    const empty: string[] = [];
    expect(positionFacts(empty).turn).toBe('w');
    expect(positionFacts(empty, '4k3/8/8/8/8/8/8/4K3 b - - 0 1')).toMatchObject({ turn: 'b', draw: true });
    expect(positionFacts(empty)).toMatchObject({ turn: 'w', over: false });
  });
});

describe('Content editions', () => {
  it('inherits unmodified slots and powers without mutating the source pack', () => {
    const base = armyPack('legends');
    const custom = armyEdition(base, {
      id: 'alternate', name: 'Edición alternativa', shortName: 'Alterna',
      assets: { k: assetFor('medieval', 'k') },
    });
    expect(custom.assets.k).not.toBe(base.assets.k);
    expect(custom.assets.q).toBe(base.assets.q);
    expect(custom.blackAssets.n?.special?.clip).toBe('Cleave');
    expect(custom.blackAssets.k).toBe(base.blackAssets.k);
  });

  it('registers new scenes by stable ID and rejects ambiguous or invalid keys', () => {
    const edition = defineScene({ ...SCENES.nexo, id: 'jade', name: 'Jade', shortName: 'Jade', background: '#123456' });
    const scenes = catalog(SCENES.nexo, edition);
    expect(scenes.ids).toEqual(['nexo', 'jade']);
    expect(scenes.byId.jade.biome).toBe('nexo');
    expect(SCENE_IDS).toEqual(Object.keys(SCENES));
    expect(() => catalog(edition, edition)).toThrow(/duplicate/);
    expect(() => catalog({ id: '../' })).toThrow(/Invalid/);
  });
});
