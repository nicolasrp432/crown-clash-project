import type { Color } from 'chess.js';
import { bell, brass, glass, grains, metal, noise, tone, type Voice } from './synth';

/**
 * The game's sound effects (CC-080), each a small synthesis recipe. A recipe schedules its layers
 * from time `t` and returns when its last layer ends. `wet` is the send to the stone-hall reverb.
 */
export type SfxParams = {
  /** Faction flavour: Ivory is warm brass and gold, Arcane is glass and cold light. */
  color?: Color;
  /** Body weight of whoever falls or hits (1 = a soldier, 1.6 = the stone golem). */
  weight?: number;
  /** Length for sounds that follow an action (a glide, a spell's charge). */
  duration?: number;
};

export type SfxRecipe = { wet: number; play: (v: Voice, t: number, p: SfxParams) => number };
// (The returned time is a hint; every layer also raises `v.until`, which is what the engine trusts.)

// Equal temperament helper: semitones above A4.
const note = (semitones: number) => 440 * Math.pow(2, semitones / 12);
const jitter = (v: Voice, amount = 0.05) => 1 + (v.rnd() - 0.5) * 2 * amount;

/** A hoof on stone: a hollow knock with a little ring. */
function clop(v: Voice, t: number, gain: number): number {
  const j = jitter(v, 0.06);
  noise(v, t, { filter: 'bandpass', freq: 1150 * j, q: 2.5, gain: 0.32 * gain, decay: 0.028 });
  tone(v, t, { freq: [[0, 330 * j], [0.05, 200 * j]], gain: 0.3 * gain, decay: 0.05 });
  return tone(v, t, { freq: [[0, 95], [0.08, 55]], gain: 0.3 * gain, decay: 0.08 });
}

/** A blade cutting the air. */
function swish(v: Voice, t: number, gain: number, length = 0.2): number {
  const j = jitter(v, 0.08);
  tone(v, t + length * 0.3, { freq: [[0, 900 * j], [length * 0.5, 1500 * j]], gain: 0.025 * gain, attack: 0.03, decay: length * 0.5 });
  return noise(v, t, { filter: 'bandpass', freq: [[0, 600 * j], [length * 0.45, 3300 * j], [length, 1300 * j]], q: 3, gain: 0.34 * gain, attack: length * 0.4, decay: length * 0.6 });
}

/** Armour plates shaken: a few small bright metal ticks. */
function rattle(v: Voice, t: number, count: number, spread: number, gain: number): number {
  let end = t;
  for (let i = 0; i < count; i++) {
    const at = t + (i / count) * spread + v.rnd() * 0.012;
    end = Math.max(end, tone(v, at, { freq: 2300 + v.rnd() * 2600, gain: gain * (1 - (i / count) * 0.6), decay: 0.04 + v.rnd() * 0.07 }));
  }
  return end;
}

/** A timpani stroke. */
function timpani(v: Voice, t: number, f: number, gain: number): number {
  noise(v, t, { filter: 'lowpass', freq: 320, gain: gain * 0.5, decay: 0.07 });
  tone(v, t, { freq: f * 2.02, gain: gain * 0.2, decay: 0.35 });
  return tone(v, t, { freq: [[0, f * 1.04], [0.25, f]], gain, decay: 1.1 });
}

const ARCANE_SCALE = [note(17), note(15), note(12), note(10), note(8), note(5)];   // D7 C7 A6 G6 F6 D6
const IVORY_SCALE = [note(19), note(17), note(14), note(12), note(10), note(7)];   // E7 D7 B6 A6 G6 E6

export const SFX = {
  // —— Player gestures ————————————————————————————————————————————————
  /** Picking a piece up: the base taps the stone, a small chime in the faction's voice. */
  select: { wet: 0.12, play(v, t, p) {
    const j = jitter(v, 0.03);
    noise(v, t, { filter: 'bandpass', freq: 2300 * j, q: 3, gain: 0.22, decay: 0.03 });
    tone(v, t, { freq: [[0, 430 * j], [0.06, 360 * j]], gain: 0.24, decay: 0.07 });
    if (p.color === 'b') {
      glass(v, t + 0.012, { freq: note(22), gain: 0.07, decay: 0.5 });           // G6
      return glass(v, t + 0.05, { freq: note(29), gain: 0.04, decay: 0.4 });     // D7
    }
    tone(v, t + 0.012, { type: 'triangle', freq: note(19), gain: 0.07, decay: 0.38 });  // E6
    return tone(v, t + 0.05, { type: 'triangle', freq: note(26), gain: 0.035, decay: 0.3 }); // B6
  } },
  /** Putting it back down. */
  deselect: { wet: 0.08, play(v, t) {
    noise(v, t, { filter: 'bandpass', freq: 1700, q: 3, gain: 0.16, decay: 0.03 });
    return tone(v, t, { freq: [[0, 330], [0.06, 260]], gain: 0.18, decay: 0.07 });
  } },
  /** Undo / reset: the moment winds back. */
  rewind: { wet: 0.2, play(v, t) {
    tone(v, t, { freq: [[0, 1100], [0.28, 320]], gain: 0.03, attack: 0.18, decay: 0.12 });
    return noise(v, t, { filter: 'bandpass', freq: [[0, 2400], [0.3, 380]], q: 1.4, gain: 0.25, attack: 0.22, decay: 0.1 });
  } },

  // —— Movement ——————————————————————————————————————————————————————
  /** A boot on stone (recruits, the king). */
  step: { wet: 0.08, play(v, t) {
    const j = jitter(v, 0.08);
    noise(v, t, { filter: 'lowpass', freq: 750 * j, gain: 0.3, decay: 0.06 });
    noise(v, t + 0.004, { filter: 'bandpass', freq: 2700 * j, q: 1.4, gain: 0.09, decay: 0.02 });
    return tone(v, t, { freq: [[0, 125 * j], [0.07, 72]], gain: 0.22, decay: 0.07 });
  } },
  /** The golem's footfall: a low stone thud and a scatter of gravel. */
  stepHeavy: { wet: 0.16, play(v, t) {
    const j = jitter(v, 0.06);
    tone(v, t, { freq: [[0, 64 * j], [0.25, 34]], gain: 0.75, decay: 0.32 });
    noise(v, t, { filter: 'lowpass', freq: 380, gain: 0.45, decay: 0.22 });
    return grains(v, t + 0.012, { count: 9, spread: 0.16, gain: 0.08 });
  } },
  /** The knight pushes off: a hoof and a rush of air. */
  leap: { wet: 0.1, play(v, t) {
    clop(v, t, 0.8);
    return noise(v, t + 0.05, { filter: 'bandpass', freq: [[0, 500], [0.25, 1600]], q: 1.3, gain: 0.13, attack: 0.12, decay: 0.16 });
  } },
  /** The horse lands: two hooves. */
  hoof: { wet: 0.12, play(v, t) {
    clop(v, t, 1);
    return clop(v, t + 0.085, 0.75);
  } },
  /** The knight's charge: hooves accelerating over `duration`. */
  gallop: { wet: 0.12, play(v, t, p) {
    const d = p.duration ?? 0.3;
    let end = t;
    for (let i = 0; i < 5; i++) end = Math.max(end, clop(v, t + d * Math.pow(i / 5, 0.85), 0.7 + i * 0.08));
    return end;
  } },
  /** The horse rears: a snort through the nostrils, a stamp. */
  rear: { wet: 0.14, play(v, t) {
    noise(v, t, { filter: 'bandpass', freq: [[0, 420], [0.22, 300]], q: 1.4, gain: 0.3, attack: 0.025, decay: 0.24 });
    noise(v, t, { filter: 'bandpass', freq: 1050, q: 2.2, gain: 0.12, attack: 0.02, decay: 0.18, flutter: 38 });
    return clop(v, t + 0.3, 0.6);
  } },
  /** The arcanist rises and glides: air and a faint shimmer of his order. */
  glide: { wet: 0.25, play(v, t, p) {
    const d = p.duration ?? 0.6;
    const scale = p.color === 'b' ? ARCANE_SCALE : IVORY_SCALE;
    glass(v, t + d * 0.15, { freq: scale[3] / 2, gain: 0.025, attack: d * 0.3, decay: d * 0.7 });
    return noise(v, t, { filter: 'bandpass', freq: [[0, 480], [d * 0.5, 1500], [d, 700]], q: 0.9, gain: 0.12, attack: d * 0.4, decay: d * 0.6 });
  } },
  /** The queen's dash: a swift rush and cloth snapping. */
  dash: { wet: 0.1, play(v, t) {
    noise(v, t, { filter: 'lowpass', freq: 1300, gain: 0.07, attack: 0.05, decay: 0.2, flutter: 27 });
    return noise(v, t, { filter: 'bandpass', freq: [[0, 420], [0.12, 2500], [0.26, 900]], q: 1.6, gain: 0.22, attack: 0.06, decay: 0.2 });
  } },
  /** A light landing (the bishop's descent, the queen's stop). */
  land: { wet: 0.08, play(v, t) {
    noise(v, t, { filter: 'lowpass', freq: 600, gain: 0.13, decay: 0.045 });
    return tone(v, t, { freq: [[0, 145], [0.06, 82]], gain: 0.15, decay: 0.06 });
  } },

  /** A classic piece set down on the board (F12): a dry wooden knock on the felt. */
  place: { wet: 0.06, play(v, t) {
    const j = jitter(v, 0.07);
    noise(v, t, { filter: 'bandpass', freq: 1900 * j, q: 3.2, gain: 0.2, decay: 0.016 });
    tone(v, t, { freq: [[0, 480 * j], [0.03, 330 * j]], gain: 0.16, decay: 0.035 });
    return tone(v, t, { freq: [[0, 150 * j], [0.05, 95]], gain: 0.2, decay: 0.05 });
  } },
  /** A classic piece knocked over (F12): it tips, strikes the board, rocks and rolls a little. */
  topple: { wet: 0.12, play(v, t) {
    const j = jitter(v, 0.06);
    const knock = (at: number, gain: number) => {
      noise(v, at, { filter: 'bandpass', freq: 1500 * j, q: 2.6, gain: 0.22 * gain, decay: 0.02 });
      return tone(v, at, { freq: [[0, 300 * j], [0.05, 190 * j]], gain: 0.24 * gain, decay: 0.06 });
    };
    knock(t, 1);
    knock(t + 0.11, 0.45);
    knock(t + 0.17, 0.22);
    return noise(v, t + 0.05, { filter: 'bandpass', freq: 700, q: 1.2, gain: 0.05, attack: 0.04, decay: 0.28, flutter: 21 });
  } },

  /** A piece docking on the orbital deck (F13): a magnetic clunk and a short rising blip. */
  dock: { wet: 0.1, play(v, t) {
    const j = jitter(v, 0.05);
    tone(v, t, { freq: [[0, 90 * j], [0.06, 60]], gain: 0.24, decay: 0.07 });
    noise(v, t, { filter: 'bandpass', freq: 2400 * j, q: 4, gain: 0.08, decay: 0.012 });
    return tone(v, t + 0.03, { freq: [[0, 1320 * j], [0.07, 1980 * j]], gain: 0.045, attack: 0.005, decay: 0.07 });
  } },
  /** A piece teleported off the deck (F13): a falling digital sweep that breaks into static. */
  derez: { wet: 0.3, play(v, t) {
    tone(v, t, { freq: [[0, 1700], [0.4, 140]], gain: 0.09, decay: 0.42 });
    tone(v, t + 0.01, { freq: [[0, 2550], [0.4, 210]], gain: 0.035, decay: 0.4 });
    noise(v, t + 0.12, { filter: 'bandpass', freq: [[0, 5200], [0.35, 1800]], q: 1.5, gain: 0.09, attack: 0.02, decay: 0.34, flutter: 46 });
    return glass(v, t + 0.38, { freq: note(19), gain: 0.03, decay: 0.3, attack: 0.004 });
  } },

  // —— Combat ——————————————————————————————————————————————————————
  /** A sword swing. */
  swing: { wet: 0.1, play(v, t) { return swish(v, t, 1); } },
  /** Steel on armour: the bite, the ring, the weight of the blow. `weight` > 1 rings longer (the queen). */
  clash: { wet: 0.22, play(v, t, p) {
    const w = p.weight ?? 1;
    const f0 = 1180 * jitter(v, 0.04);
    noise(v, t, { filter: 'highpass', freq: 3600, gain: 0.34, decay: 0.025 });
    noise(v, t, { filter: 'lowpass', freq: 950, gain: 0.3, decay: 0.08 });
    tone(v, t, { freq: [[0, 175], [0.1, 88]], gain: 0.36, decay: 0.1 });
    return metal(v, t, { f0, ratios: [1, 1.414, 2.13, 2.87, 3.73, 4.86, 6.1], decay: 0.5 * w, gain: 0.19, tilt: 0.6 });
  } },
  /** Beat-1 steel/shield parry (Phase B, CC-171): crisp high-pitched blade lock and metallic shimmer. */
  parry: { wet: 0.2, play(v, t, p) {
    const w = p.weight ?? 1;
    const f0 = (1620 / Math.sqrt(w)) * jitter(v, 0.04);
    noise(v, t, { filter: 'highpass', freq: 4400, gain: 0.28, decay: 0.022 });
    tone(v, t, { freq: [[0, 260 / w], [0.06, 130 / w]], gain: 0.22, decay: 0.07 });
    return metal(v, t, { f0, ratios: [1, 1.49, 2.28, 3.31, 4.7], decay: 0.36, gain: 0.17, tilt: 0.8 });
  } },
  /** Beat-1 arcane ward catch (Phase B, CC-171): crystalline barrier flare that cracks under impact. */
  ward: { wet: 0.34, play(v, t, p) {
    const f = p.color === 'b' ? note(22) : note(19);
    noise(v, t, { filter: 'highpass', freq: 3400, gain: 0.18, decay: 0.1 });
    tone(v, t, { freq: [[0, f * 0.5], [0.16, f * 0.75]], gain: 0.12, decay: 0.18 });
    return glass(v, t, { freq: f, gain: 0.16, decay: 0.42, attack: 0.004 });
  } },
  /** The lance strikes home: a heavy crunch, wood cracking, a clank of iron. */
  lanceHit: { wet: 0.2, play(v, t) {
    tone(v, t, { freq: [[0, 112], [0.22, 48]], gain: 0.52, decay: 0.25 });
    noise(v, t, { filter: 'lowpass', freq: 1400, gain: 0.34, decay: 0.16 });
    noise(v, t, { filter: 'bandpass', freq: 1850, q: 1.5, gain: 0.34, decay: 0.03 });
    noise(v, t, { filter: 'highpass', freq: 4200, gain: 0.18, decay: 0.022 });
    grains(v, t + 0.01, { count: 6, spread: 0.1, gain: 0.09, low: 900, high: 2600 });
    return metal(v, t, { f0: 610 * jitter(v, 0.04), ratios: [1, 1.5, 2.24, 3.1], decay: 0.35, gain: 0.13 });
  } },
  /** The golem gathers itself: grinding stone, a rumble rising under it. */
  golemWindup: { wet: 0.2, play(v, t, p) {
    const d = p.duration ?? 0.45;
    noise(v, t, { filter: 'bandpass', freq: [[0, 220], [d, 330]], q: 3, gain: 0.26, attack: d * 0.75, decay: d * 0.5, flutter: 13 });
    tone(v, t, { freq: [[0, 44], [d, 52]], gain: 0.26, attack: d * 0.7, decay: 0.35 });
    return grains(v, t, { count: 5, spread: d, gain: 0.05, low: 900, high: 2600 });
  } },
  /** The golem's hammer blow: a sub boom, a crack, rubble, dust. */
  smash: { wet: 0.32, play(v, t) {
    tone(v, t, { freq: [[0, 58], [0.5, 28]], gain: 0.6, decay: 0.65 });
    tone(v, t, { freq: [[0, 135], [0.15, 60]], gain: 0.3, decay: 0.18 });
    noise(v, t, { filter: 'lowpass', freq: 300, gain: 0.4, decay: 0.45 });
    noise(v, t, { filter: 'highpass', freq: 1800, gain: 0.22, decay: 0.04 });
    noise(v, t + 0.02, { filter: 'bandpass', freq: 900, q: 0.8, gain: 0.1, attack: 0.02, decay: 0.5 });
    return grains(v, t + 0.03, { count: 16, spread: 0.55, gain: 0.09 });
  } },
  /** The arcanist's spell gathers: a chord rising an octave, trembling faster and faster. */
  arcaneCharge: { wet: 0.35, play(v, t, p) {
    const d = Math.max(0.12, p.duration ?? 0.3);
    const { ctx } = v;
    const root = p.color === 'b' ? note(-2) : note(0);     // G4 or A4
    const trem = ctx.createGain();
    trem.gain.value = 0.55;
    const lfo = ctx.createOscillator();
    lfo.frequency.setValueAtTime(7, t);
    lfo.frequency.exponentialRampToValueAtTime(30, t + d);
    const depth = ctx.createGain();
    depth.gain.value = 0.45;
    lfo.connect(depth).connect(trem.gain);
    trem.connect(v.out);
    const end = t + d + 0.25;
    lfo.start(t); lfo.stop(end);
    for (const [r, g] of [[1, 0.07], [1.5, 0.05], [2, 0.04]] as const) {
      tone({ ...v, out: trem }, t, { type: r === 1 ? 'triangle' : 'sine', freq: [[0, root * r], [d, root * r * 2]], gain: g, attack: d * 0.85, decay: 0.16 });
    }
    noise(v, t, { filter: 'highpass', freq: 6000, gain: 0.05, attack: d * 0.9, decay: 0.12 });
    return end;
  } },
  /** The bolt leaves the orb: a falling zap with crackle. `duration` = flight time. */
  arcaneBolt: { wet: 0.3, play(v, t, p) {
    const d = p.duration ?? 0.2;
    const { ctx } = v;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass'; band.frequency.value = 1900; band.Q.value = 1.1;
    band.connect(v.out);
    tone({ ...v, out: band }, t, { type: 'sawtooth', freq: [[0, 2600], [d + 0.05, 240]], gain: 0.3, decay: d + 0.08 });
    noise(v, t, { filter: 'highpass', freq: 3200, gain: 0.2, decay: d + 0.05, flutter: 70 });
    return tone(v, t, { freq: [[0, p.color === 'b' ? note(15) : note(12)], [0.25, note(3)]], gain: 0.07, decay: 0.22 });
  } },
  /** The bolt lands: a burst of light, a glassy bell in the caster's colour, sparks. */
  arcaneImpact: { wet: 0.38, play(v, t, p) {
    const f = p.color === 'b' ? note(27) : note(24);       // C7 or A6
    noise(v, t, { filter: 'highpass', freq: 2600, gain: 0.3, decay: 0.2 });
    tone(v, t, { freq: [[0, 165], [0.18, 62]], gain: 0.36, decay: 0.2 });
    metal(v, t, { f0: f / 2, ratios: [1, 2.32, 4.25, 6.63], decay: 1.1, gain: 0.12, tilt: 0.9 });
    let end = t + 1.2;
    for (let i = 0; i < 8; i++) end = Math.max(end, tone(v, t + 0.03 + v.rnd() * 0.4, { freq: f * (0.8 + v.rnd() * 1.2), gain: 0.035, decay: 0.08 }));
    return end;
  } },
  /** A defender takes the blow: a body thud and a shiver of armour. */
  hurt: { wet: 0.12, play(v, t, p) {
    const w = p.weight ?? 1;
    tone(v, t, { freq: [[0, 150 / w], [0.09, 85 / w]], gain: 0.38, decay: 0.09 });
    noise(v, t, { filter: 'lowpass', freq: 700 / w, gain: 0.28, decay: 0.07 });
    return rattle(v, t + 0.015, 4, 0.08, 0.035);
  } },
  /** The defeated collapses: a heavy thud, a smaller bounce, armour clattering on stone. */
  fall: { wet: 0.2, play(v, t, p) {
    const w = p.weight ?? 1;
    tone(v, t, { freq: [[0, 112 / w], [0.2, 46 / w]], gain: 0.5 + 0.15 * (w - 1), decay: 0.28 * w });
    noise(v, t, { filter: 'lowpass', freq: 460 / Math.sqrt(w), gain: 0.42, decay: 0.2 });
    tone(v, t + 0.16, { freq: [[0, 95 / w], [0.1, 50 / w]], gain: 0.2, decay: 0.12 });
    if (w > 1.4) grains(v, t, { count: 12, spread: 0.4, gain: 0.09 });
    return rattle(v, t + 0.02, 7, 0.3, 0.05);
  } },
  /** The fallen piece dissolves into motes: a descending sparkle in its own colour. */
  dissolve: { wet: 0.42, play(v, t, p) {
    const scale = p.color === 'b' ? ARCANE_SCALE : IVORY_SCALE;
    noise(v, t, { filter: 'highpass', freq: 5200, gain: 0.05, attack: 0.3, decay: 0.6 });
    let end = t;
    scale.forEach((f, i) => {
      end = Math.max(end, glass(v, t + i * 0.105 + v.rnd() * 0.02, { freq: f, gain: 0.045 * (1 - i / 8), decay: 0.32, attack: 0.006 }));
    });
    return end;
  } },
  /** The victor's flourish: two short notes. */
  triumph: { wet: 0.3, play(v, t, p) {
    if (p.color === 'b') {
      glass(v, t, { freq: note(0), gain: 0.05, decay: 0.3 });
      return glass(v, t + 0.13, { freq: note(7), gain: 0.06, decay: 0.6 });
    }
    brass(v, t, { freq: note(-2), dur: 0.1, gain: 0.07, bright: 0.4 });
    return brass(v, t + 0.13, { freq: note(3), dur: 0.32, gain: 0.08, bright: 0.45 });
  } },

  // —— The game ——————————————————————————————————————————————————————
  /** Check: a timpani stroke under a tense tritone stab. */
  check: { wet: 0.32, play(v, t) {
    timpani(v, t, 73.4, 0.55);                                     // D2
    let end = t;
    for (const f of [note(-31), note(-25), note(-19)]) end = Math.max(end, brass(v, t + 0.01, { freq: f, dur: 0.3, gain: 0.075, bright: 0.65 })); // D3 G#3 D4
    return end;
  } },
  /** The mated king's surrender: one deep bell. */
  toll: { wet: 0.5, play(v, t) { return bell(v, t, { f: 98, decay: 4.2, gain: 0.2 }); } },
  /** The winner's fanfare: Ivory brass in C, the Arcane order in D with glass. */
  fanfare: { wet: 0.4, play(v, t, p) {
    const arcane = p.color === 'b';
    const k = arcane ? 2 : 0;                                       // transpose a tone up for the Arcane order
    const lead: [number, number, number][] = [                      // [start, semitones from A4, length]
      [0, -2 + k, 0.09], [0.12, -2 + k, 0.09], [0.24, -2 + k, 0.09], [0.36, 3 + k, 0.24], [0.62, 7 + k, 0.24], [0.88, 10 + k, 1.1],
    ];
    for (const [at, semi, len] of lead) brass(v, t + at, { freq: note(semi), dur: len, gain: 0.085, bright: 0.75 });
    // The full chord under the held note; the Arcane order adds the ninth and lydian colour.
    const chord = arcane ? [-19 + k, -15 + k, -12 + k, -7 + k, -3 + k] : [-21, -17, -14, -9, -5];
    let end = t;
    for (const semi of chord) end = Math.max(end, brass(v, t + 0.88, { freq: note(semi), dur: 1.2, gain: 0.05, bright: 0.45 }));
    for (let i = 0; i < 10; i++) timpani(v, t + 0.6 + i * 0.03, arcane ? 73.4 : 65.4, 0.07 + i * 0.03);
    timpani(v, t + 0.88, arcane ? 73.4 : 65.4, 0.55);
    noise(v, t + 0.5, { filter: 'highpass', freq: 6500, gain: 0.07, attack: 0.38, decay: 1.3 });
    if (arcane) for (let i = 0; i < 6; i++) glass(v, t + 0.95 + i * 0.13, { freq: note(15 + k + [0, 4, 7, 11, 14, 19][i]), gain: 0.03, decay: 0.7 });
    return Math.max(end, t + 2.6);
  } },
  /** A draw: two soft horn chords that settle without resolving to either side. */
  draw: { wet: 0.45, play(v, t) {
    let end = t;
    for (const semi of [-28, -24, -21]) brass(v, t, { freq: note(semi), dur: 0.8, gain: 0.05, bright: 0.2 });           // F3 A3 C4
    for (const semi of [-33, -26, -21, -17]) end = Math.max(end, brass(v, t + 0.85, { freq: note(semi), dur: 1.1, gain: 0.045, bright: 0.2 })); // C3 G3 C4 E4
    return end;
  } },
  /** An undone capture: the piece comes back in a small rising shimmer. */
  appear: { wet: 0.3, play(v, t) {
    let end = t;
    [note(12), note(16), note(19), note(24)].forEach((f, i) => { end = Math.max(end, glass(v, t + i * 0.05, { freq: f, gain: 0.03, decay: 0.25, attack: 0.004 })); });
    return end;
  } },
} satisfies Record<string, SfxRecipe>;

export type SfxName = keyof typeof SFX;
export const SFX_NAMES = Object.keys(SFX) as SfxName[];
