import type { Vec3 } from '../scene/sceneBus';
import { hallImpulse, type Voice } from './synth';
import { SFX, type SfxName, type SfxParams } from './sfx';
import { useAudioSettings } from './settings';

/**
 * WebAudio engine (CC-080). The context is created on the player's first gesture (browsers keep
 * audio locked until then; sounds asked for before are simply dropped). Voices go through a stereo
 * panner placed by the camera, a shared stone-hall reverb, the volume and a limiter.
 *
 *   voice → panner → distance gain → [scope] → bus → master (volume) → limiter → speakers
 *                  ↘ reverb send → hall convolver ↗
 */
export type PlayOptions = SfxParams & {
  /** World position of the source: pans it and brings it closer as the camera does. */
  at?: Vec3;
  /** Extra gain for this play (1 = the recipe's own level). */
  gain?: number;
  /** Seconds from now. */
  delay?: number;
};

/** Where a world point sits for the listener: stereo pan (−1..1) and a closeness gain. */
export type Spatializer = (at: Vec3) => { pan: number; gain: number };

/** A group of sounds that can be silenced together (a duel cancelled mid-swing). */
export type AudioScope = { play: (name: SfxName, options?: PlayOptions) => void; release: (fade?: number) => void };

/** Same sound asked for again within this window is dropped (two footfalls on one frame). */
const RETRIGGER = 0.025;

class AudioEngine {
  private ctx: AudioContext | null = null;
  private bus: GainNode | null = null;
  private master: GainNode | null = null;
  private send: ConvolverNode | null = null;
  private spatial: Spatializer | null = null;
  private last = new Map<SfxName, number>();
  private hidden = false;
  /** QA trace of every play request (performance.now ms), kept short. */
  readonly trace: { name: SfxName; at: number; played: boolean }[] = [];

  /** Creates or resumes the context; call from a user gesture. */
  unlock() {
    if (typeof window === 'undefined') return;
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    if (!this.ctx) {
      const ctx = new Ctor({ latencyHint: 'interactive' });
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -12;
      limiter.knee.value = 8;
      limiter.ratio.value = 6;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.2;
      limiter.connect(ctx.destination);
      const master = ctx.createGain();
      master.connect(limiter);
      const bus = ctx.createGain();
      bus.connect(master);
      const hall = ctx.createConvolver();
      hall.buffer = hallImpulse(ctx);
      const hallReturn = ctx.createGain();
      hallReturn.gain.value = 0.55;
      hall.connect(hallReturn).connect(master);
      this.ctx = ctx; this.bus = bus; this.master = master; this.send = hall;
      this.applySettings(true);
    }
    if (this.ctx.state === 'suspended' && !document.hidden) void this.ctx.resume();
  }

  /** Lets the scene place sounds relative to the camera. */
  setSpatializer(fn: Spatializer | null) { this.spatial = fn; }

  get running() { return this.ctx?.state === 'running'; }

  /** Volume curve: perceptual (squared), muted = silence. */
  applySettings(immediate = false) {
    const { volume, muted } = useAudioSettings.getState();
    if (!this.ctx || !this.master) return;
    const level = muted ? 0 : volume * volume;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    if (immediate) this.master.gain.setValueAtTime(level, now);
    else this.master.gain.setTargetAtTime(level, now, 0.04);
  }

  /** Tab hidden: stop the audio clock; back: resume. */
  onVisibility(hidden: boolean) {
    this.hidden = hidden;
    if (!this.ctx) return;
    if (hidden) void this.ctx.suspend();
    else void this.ctx.resume();
  }

  play(name: SfxName, options: PlayOptions = {}, into?: AudioNode) {
    const ctx = this.ctx, bus = this.bus;
    // A context made on this very gesture may still be resuming: its sounds start when it does.
    // While the tab is hidden nothing is queued (it would all burst out on return).
    const playable = !!ctx && !!bus && ctx.state !== 'closed' && !this.hidden && !useAudioSettings.getState().muted;
    this.record(name, playable);
    if (!playable || !ctx || !bus) return;
    const t = ctx.currentTime + 0.004 + (options.delay ?? 0);
    const previous = this.last.get(name);
    if (previous !== undefined && Math.abs(t - previous) < RETRIGGER) return;
    this.last.set(name, t);

    const recipe = SFX[name];
    const out = ctx.createGain();
    const panner = ctx.createStereoPanner();
    const level = ctx.createGain();
    const place = options.at && this.spatial ? this.spatial(options.at) : { pan: 0, gain: 1 };
    panner.pan.value = Math.max(-1, Math.min(1, place.pan));
    level.gain.value = place.gain * (options.gain ?? 1);
    out.connect(panner).connect(level).connect(into ?? bus);
    let wet: GainNode | null = null;
    if (recipe.wet > 0 && this.send) {
      wet = ctx.createGain();
      wet.gain.value = recipe.wet * place.gain * (options.gain ?? 1);
      panner.connect(wet).connect(this.send);
    }
    const voice: Voice = { ctx, out, rnd: Math.random, until: { t } };
    const end = Math.max(recipe.play(voice, t, options), voice.until!.t);
    // Free the voice's fixed nodes once its sources have stopped.
    const ms = (end - ctx.currentTime + 0.3) * 1000;
    setTimeout(() => { out.disconnect(); panner.disconnect(); level.disconnect(); wet?.disconnect(); }, Math.max(0, ms));
  }

  scope(): AudioScope {
    let gain: GainNode | null = null;
    let released = false;
    return {
      play: (name, options) => {
        if (released) return;
        if (!gain && this.ctx && this.bus) { gain = this.ctx.createGain(); gain.connect(this.bus); }
        this.play(name, options, gain ?? undefined);
      },
      release: (fade = 0.08) => {
        released = true;
        if (!gain || !this.ctx) return;
        const g = gain;
        g.gain.setTargetAtTime(0, this.ctx.currentTime, fade / 3);
        setTimeout(() => g.disconnect(), fade * 1000 + 200);
      },
    };
  }

  private record(name: SfxName, played: boolean) {
    this.trace.push({ name, at: performance.now(), played });
    if (this.trace.length > 400) this.trace.splice(0, this.trace.length - 400);
  }
}

export const audio = new AudioEngine();

/** Unlock on the first gesture, follow the settings and the tab's visibility. Call once at startup. */
export function installAudio() {
  if (typeof window === 'undefined') return;
  const unlock = () => audio.unlock();
  for (const type of ['pointerdown', 'keydown', 'touchend', 'click'] as const) window.addEventListener(type, unlock, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => audio.onVisibility(document.hidden));
  useAudioSettings.subscribe(() => audio.applySettings());
}

/**
 * Renders one effect offline (QA): peak, RMS and where it falls silent, plus the samples.
 * Deterministic: variation comes from a seeded generator.
 */
export async function renderSfx(name: SfxName, params: SfxParams = {}, seconds = 3, sampleRate = 44100) {
  const ctx = new OfflineAudioContext(1, Math.ceil(seconds * sampleRate), sampleRate);
  const out = ctx.createGain();
  out.connect(ctx.destination);
  let seed = 12345;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 0x100000000; };
  const voice: Voice = { ctx, out, rnd, until: { t: 0 } };
  const end = Math.max(SFX[name].play(voice, 0.01, params), voice.until!.t);
  const buffer = await ctx.startRendering();
  const data = buffer.getChannelData(0);
  let peak = 0, sum = 0, lastLoud = 0, nonFinite = 0;
  for (let i = 0; i < data.length; i++) {
    const a = Math.abs(data[i]);
    if (!Number.isFinite(a)) { nonFinite++; continue; }
    if (a > peak) peak = a;
    sum += a * a;
    if (a > 0.001) lastLoud = i;
  }
  return { name, peak, rms: Math.sqrt(sum / data.length), audible: lastLoud / sampleRate, end, nonFinite, data };
}
