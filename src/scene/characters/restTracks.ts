import { AnimationClip, InterpolateDiscrete, InterpolateLinear, NormalAnimationBlendMode, type KeyframeTrack, type Object3D } from 'three';

const bySource = new WeakMap<Object3D, { sourceClips: AnimationClip[]; result: AnimationClip[] }>();

/** Blender bakes even an unchanged transform for every bone in every action.
 * A missing channel in a normal Three mixer blends back to the original pose.
 * Keep every authored change, including constant poses away from rest, cubic
 * tangents and any channel we cannot identify unambiguously. */
export function playbackClips(source: Object3D, clips: AnimationClip[]): AnimationClip[] {
  const cached = bySource.get(source);
  if (cached?.sourceClips === clips) return cached.result;
  const nodes = new Map<string, Object3D | null>();
  source.traverse(node => nodes.set(node.name, nodes.has(node.name) ? null : node));
  const rest = (track: KeyframeTrack) => {
    const interpolation = track.getInterpolation();
    if (interpolation !== InterpolateLinear && interpolation !== InterpolateDiscrete) return false;
    const match = /^([^.]+)\.(position|quaternion|scale)$/.exec(track.name);
    if (!match) return false;
    const joint = nodes.get(match[1]);
    if (!joint) return false;
    const base = joint[match[2] as 'position' | 'quaternion' | 'scale'].toArray();
    const values = track.values;
    if (track.getValueSize() !== base.length) return false;
    for (let i = 0; i < values.length; i++) {
      if (i < base.length ? Math.fround(base[i]) !== values[i] : values[i] !== values[i % base.length]) return false;
    }
    return true;
  };
  const result = clips.map(clip => {
    if (clip.blendMode !== NormalAnimationBlendMode) return clip;
    const tracks = clip.tracks.filter(track => !rest(track));
    return tracks.length === clip.tracks.length ? clip : new AnimationClip(clip.name, clip.duration, tracks, clip.blendMode);
  });
  bySource.set(source, { sourceClips: clips, result });
  return result;
}
