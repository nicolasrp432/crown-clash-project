/**
 * Synthesis primitives for the game's sound effects (CC-080). Everything is built from oscillators,
 * filtered noise and envelopes at play time: no audio files, no licences, nothing downloaded.
 * Every function takes a BaseAudioContext, so the same recipes render live and offline (QA).
 */

/**
 * Where a recipe writes its sound, and its source of variation (seeded offline, random live).
 * `until` is raised by every layer to the time it ends, so the engine knows when the voice is silent.
 */
export type Voice = { ctx: BaseAudioContext; out: AudioNode; rnd: () => number; until?: { t: number } };

const mark = (v: Voice, end: number) => { if (v.until && end > v.until.t) v.until.t = end; return end; };

const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>();

/** Two seconds of white noise per context, shared by every noise layer. */
export function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  let buffer = noiseBuffers.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let seed = 0x9e3779b9;
    for (let i = 0; i < data.length; i++) {
      seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
      data[i] = ((seed >>> 0) / 0xffffffff) * 2 - 1;
    }
    noiseBuffers.set(ctx, buffer);
  }
  return buffer;
}

/** Percussive envelope: linear attack to `peak`, exponential fall (≈ −45 dB after `decay`). */
export function perc(p: AudioParam, t: number, peak: number, attack: number, decay: number) {
  p.setValueAtTime(0, t);
  p.linearRampToValueAtTime(peak, t + attack);
  p.setTargetAtTime(0, t + attack, decay / 5);
}

/** Sustained envelope: attack, a slight sag while held for `hold`, then release. */
export function sustain(p: AudioParam, t: number, peak: number, attack: number, hold: number, release: number) {
  p.setValueAtTime(0, t);
  p.linearRampToValueAtTime(peak, t + attack);
  p.linearRampToValueAtTime(peak * 0.78, t + Math.max(attack, hold));
  p.setTargetAtTime(0, t + Math.max(attack, hold), release / 4);
}

/** A frequency given as a constant or as a curve of [seconds after t, Hz] points. */
type Sweep = number | [number, number][];

function applySweep(p: AudioParam, t: number, sweep: Sweep) {
  if (typeof sweep === 'number') { p.setValueAtTime(sweep, t); return; }
  p.setValueAtTime(sweep[0][1], t + sweep[0][0]);
  for (const [dt, f] of sweep.slice(1)) p.exponentialRampToValueAtTime(f, t + dt);
}

type ToneOptions = {
  type?: OscillatorType;
  freq: Sweep;
  gain: number;
  attack?: number;
  decay: number;
  detune?: number;
  dest?: AudioNode;
};

/** One oscillator through a percussive envelope. Returns the time it ends. */
export function tone(v: Voice, t: number, o: ToneOptions): number {
  const osc = v.ctx.createOscillator();
  osc.type = o.type ?? 'sine';
  applySweep(osc.frequency, t, o.freq);
  if (o.detune) osc.detune.value = o.detune;
  const g = v.ctx.createGain();
  const attack = o.attack ?? 0.002;
  perc(g.gain, t, o.gain, attack, o.decay);
  osc.connect(g).connect(o.dest ?? v.out);
  const end = t + attack + o.decay * 1.25;
  osc.start(t);
  osc.stop(end);
  return mark(v, end);
}

type NoiseOptions = {
  filter?: BiquadFilterType;
  freq: Sweep;
  q?: number;
  gain: number;
  attack?: number;
  decay: number;
  dest?: AudioNode;
  /** Tremolo (Hz) for crackle, rattle or cloth flutter. */
  flutter?: number;
};

/** Filtered noise through a percussive envelope. Returns the time it ends. */
export function noise(v: Voice, t: number, o: NoiseOptions): number {
  const src = v.ctx.createBufferSource();
  src.buffer = noiseBuffer(v.ctx);
  src.loop = true;
  const filter = v.ctx.createBiquadFilter();
  filter.type = o.filter ?? 'bandpass';
  applySweep(filter.frequency, t, o.freq);
  filter.Q.value = o.q ?? 1;
  const g = v.ctx.createGain();
  const attack = o.attack ?? 0.002;
  perc(g.gain, t, o.gain, attack, o.decay);
  let last: AudioNode = g;
  const end = t + attack + o.decay * 1.25;
  if (o.flutter) {
    // A square LFO opening and closing a second gain: rough, grainy movement.
    const am = v.ctx.createGain();
    am.gain.value = 0.5;
    const lfo = v.ctx.createOscillator();
    lfo.type = 'square';
    lfo.frequency.value = o.flutter;
    const depth = v.ctx.createGain();
    depth.gain.value = 0.5;
    lfo.connect(depth).connect(am.gain);
    lfo.start(t);
    lfo.stop(end);
    g.connect(am);
    last = am;
  }
  src.connect(filter).connect(g);
  last.connect(o.dest ?? v.out);
  src.start(t, v.rnd() * 1.5);
  src.stop(end);
  return mark(v, end);
}

/**
 * Struck metal (modal synthesis): sine partials at inharmonic ratios, higher ones dying first.
 * `tilt` sets how much faster each successive partial decays.
 */
export function metal(v: Voice, t: number, o: { f0: number; ratios: number[]; decay: number; gain: number; tilt?: number; dest?: AudioNode }): number {
  let end = t;
  o.ratios.forEach((r, i) => {
    end = Math.max(end, tone(v, t, {
      freq: o.f0 * r * (1 + (v.rnd() - 0.5) * 0.006),
      gain: o.gain / (1 + i * 0.55),
      attack: 0.0015,
      decay: o.decay / (1 + i * (o.tilt ?? 0.5)),
      dest: o.dest,
    }));
  });
  return end;
}

/** A church bell (hum, prime, minor-third tierce, quint, nominal and upper partials). `f` = prime. */
export function bell(v: Voice, t: number, o: { f: number; decay: number; gain: number }): number {
  const partials: [number, number, number][] = [
    // ratio, relative gain, relative decay
    [0.5, 0.55, 1.4], [1, 0.8, 1], [1.2, 0.5, 0.8], [1.5, 0.3, 0.6], [2, 0.6, 0.7],
    [2.51, 0.22, 0.4], [2.66, 0.18, 0.35], [3.01, 0.15, 0.3], [4.1, 0.1, 0.2], [5.43, 0.06, 0.14],
  ];
  let end = t;
  for (const [r, g, d] of partials) {
    end = Math.max(end, tone(v, t, { freq: o.f * r * (1 + (v.rnd() - 0.5) * 0.004), gain: o.gain * g, attack: 0.003, decay: o.decay * d }));
  }
  noise(v, t, { filter: 'bandpass', freq: o.f * 6, q: 0.8, gain: o.gain * 0.5, decay: 0.04 });
  return end;
}

/** Glassy tone: a sine with faint upper harmonics and a slow beat, for the Arcane order's light. */
export function glass(v: Voice, t: number, o: { freq: number; gain: number; decay: number; attack?: number }): number {
  const attack = o.attack ?? 0.012;
  let end = tone(v, t, { freq: o.freq, gain: o.gain, attack, decay: o.decay, detune: -4 });
  end = Math.max(end, tone(v, t, { freq: o.freq, gain: o.gain * 0.6, attack, decay: o.decay * 0.9, detune: 5 }));
  end = Math.max(end, tone(v, t, { freq: o.freq * 2, gain: o.gain * 0.18, attack, decay: o.decay * 0.5 }));
  return Math.max(end, tone(v, t, { freq: o.freq * 3, gain: o.gain * 0.07, attack, decay: o.decay * 0.3 }));
}

/**
 * A brass note: detuned saws through a low-pass whose cutoff blooms on the attack (the "blat"),
 * with a delayed vibrato. Returns the time it ends.
 */
export function brass(v: Voice, t: number, o: { freq: number; dur: number; gain: number; bright?: number; dest?: AudioNode }): number {
  const { ctx } = v;
  const bright = o.bright ?? 0.6;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.Q.value = 1.2;
  filter.frequency.setValueAtTime(o.freq * 1.2, t);
  filter.frequency.linearRampToValueAtTime(o.freq * (3 + bright * 5), t + 0.05);
  filter.frequency.setTargetAtTime(o.freq * (2.2 + bright * 2.5), t + 0.05, 0.12);
  const g = ctx.createGain();
  const release = 0.18;
  sustain(g.gain, t, o.gain, 0.035, o.dur, release);
  filter.connect(g).connect(o.dest ?? v.out);
  const end = t + o.dur + release * 1.6;
  const vibrato = ctx.createOscillator();
  vibrato.frequency.value = 5.2;
  const depth = ctx.createGain();
  depth.gain.setValueAtTime(0, t);
  depth.gain.linearRampToValueAtTime(7, t + Math.min(0.35, o.dur));
  vibrato.connect(depth);
  vibrato.start(t);
  vibrato.stop(end);
  for (const detune of [-7, 6, 0]) {
    const osc = ctx.createOscillator();
    osc.type = detune === 0 ? 'square' : 'sawtooth';
    osc.frequency.value = detune === 0 ? o.freq / 2 : o.freq;
    osc.detune.value = detune;
    depth.connect(osc.detune);
    const level = ctx.createGain();
    level.gain.value = detune === 0 ? 0.25 : 0.5;
    osc.connect(level).connect(filter);
    osc.start(t);
    osc.stop(end);
  }
  return mark(v, end);
}

/** Small grains of stone or splinters scattered over `spread` seconds. */
export function grains(v: Voice, t: number, o: { count: number; spread: number; gain: number; low?: number; high?: number }): number {
  let end = t;
  for (let i = 0; i < o.count; i++) {
    const at = t + Math.pow(v.rnd(), 1.6) * o.spread;
    const fade = 1 - (at - t) / (o.spread * 1.3);
    end = Math.max(end, noise(v, at, {
      filter: 'bandpass', freq: (o.low ?? 1400) + v.rnd() * ((o.high ?? 4200) - (o.low ?? 1400)), q: 5,
      gain: o.gain * (0.45 + v.rnd() * 0.8) * fade, decay: 0.01 + v.rnd() * 0.025,
    }));
  }
  return end;
}

/**
 * A stone-hall impulse response for the reverb send: decorrelated stereo noise with an exponential
 * tail that darkens as it decays. Generated once, locally.
 */
export function hallImpulse(ctx: BaseAudioContext, seconds = 2.2): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  const preDelay = Math.floor(ctx.sampleRate * 0.018);
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c);
    let seed = c ? 0x51ed270b : 0x2545f491, lp = 0;
    for (let i = preDelay; i < length; i++) {
      seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
      const white = ((seed >>> 0) / 0xffffffff) * 2 - 1;
      const k = (i - preDelay) / (length - preDelay);
      const coef = 0.25 + 0.7 * k;            // the tail loses its highs
      lp = lp * coef + white * (1 - coef);
      data[i] = lp * Math.exp(-k * 6.2) * (1 + (1 - k) * 0.4);
    }
  }
  return buffer;
}
