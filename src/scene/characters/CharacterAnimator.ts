import { AnimationMixer, LoopOnce, LoopRepeat, type AnimationAction, type AnimationClip, type Object3D } from 'three';

/** Canonical clip names (docs/ASSET_CONTRACT.md, ADR-0005). `Check` is the king's optional alarm loop. */
/** The canonical clips, plus the variant attacks some pieces have (F9: shield bash, cleave, throw, cast). */
export type ClipName = 'Idle' | 'Move' | 'Attack' | 'Block' | 'Hit' | 'Defeat' | 'Victory' | 'Check' | VariantClip;
export type VariantClip = 'Bash' | 'Cleave' | 'Throw' | 'Cast' | 'Promote';
/** Loops a character settles into between actions. */
export type RestClip = 'Idle' | 'Check';

const LOOPING: ReadonlySet<ClipName> = new Set(['Idle', 'Move', 'Check']);
/** Legacy names still accepted while old assets exist. */
const ALIASES: Readonly<Record<string, ClipName>> = { Attack_A: 'Attack' };

export type PlayOptions = {
  /** Crossfade seconds from whatever is playing now. */
  fade?: number;
  timeScale?: number;
  /** Start offset inside the clip (seconds). */
  from?: number;
};

/**
 * Small state machine over AnimationMixer:
 * - looping clips (Idle, Move, Check) repeat; one-shots return to the REST clip when they finish,
 *   except Defeat, which holds its last pose (the actor disappears, or the king has surrendered);
 * - the rest clip is Idle, or Check while a king is in check (`setRest`);
 * - any play() interrupts the current clip with a crossfade;
 * - every actor gets its own mixer bound to its own cloned skeleton.
 */
export class CharacterAnimator {
  readonly mixer: AnimationMixer;
  private readonly actions = new Map<ClipName, AnimationAction>();
  private currentName: ClipName | null = null;
  private restName: RestClip = 'Idle';
  private readonly onFinished = (e: { action: AnimationAction }) => {
    const name = [...this.actions].find(([, a]) => a === e.action)?.[0];
    if (!name || name !== this.currentName || name === 'Defeat') return;
    this.play(this.rest, { fade: 0.25 });
  };

  constructor(root: Object3D, clips: readonly AnimationClip[], options: { idlePhase?: number } = {}) {
    this.mixer = new AnimationMixer(root);
    for (const clip of clips) {
      const name = (ALIASES[clip.name] ?? clip.name) as ClipName;
      if (this.actions.has(name) && name !== clip.name) continue; // canonical name wins over alias
      const action = this.mixer.clipAction(clip);
      const loops = LOOPING.has(name);
      action.setLoop(loops ? LoopRepeat : LoopOnce, loops ? Infinity : 1);
      action.clampWhenFinished = !loops;
      this.actions.set(name, action);
    }
    this.mixer.addEventListener('finished', this.onFinished as never);
    if (this.actions.has('Idle')) {
      this.play('Idle', { fade: 0 });
      // Desynchronise idles so a row of pawns never breathes in unison.
      const idle = this.actions.get('Idle')!;
      idle.time = (options.idlePhase ?? 0) * idle.getClip().duration;
    }
  }

  has(name: ClipName): boolean { return this.actions.has(name); }
  /** The loop to settle into after one-shots, travels and cancelled duels. */
  get rest(): RestClip { return this.restName; }

  /**
   * Changes the rest loop (falls back to Idle if the clip is missing). If the character is
   * resting it switches now; during a travel or a duel the change applies when that ends.
   */
  setRest(name: RestClip, fade = 0.3): void {
    const next: RestClip = this.actions.has(name) ? name : 'Idle';
    if (next === this.restName) return;
    const resting = this.currentName === this.restName;
    this.restName = next;
    if (resting) this.play(next, { fade });
  }
  get current(): ClipName | null { return this.currentName; }
  get fullyIdle(): boolean {
    return this.currentName === 'Idle' && this.actions.get('Idle')?.getEffectiveWeight() === 1;
  }
  get clipTime(): number { return this.currentName ? this.actions.get(this.currentName)?.time ?? 0 : 0; }
  duration(name: ClipName): number { return this.actions.get(name)?.getClip().duration ?? 0; }

  play(name: ClipName, { fade = 0.18, timeScale = 1, from = 0 }: PlayOptions = {}): boolean {
    const next = this.actions.get(name);
    if (!next) return false;
    const previous = this.currentName ? this.actions.get(this.currentName) : undefined;
    if (previous === next && LOOPING.has(name)) { next.timeScale = timeScale; return true; }
    next.reset();
    next.enabled = true;
    next.timeScale = timeScale;
    next.time = from;
    next.setEffectiveWeight(1);
    next.play();
    if (previous && previous !== next) {
      if (fade > 0) previous.crossFadeTo(next, fade, false);
      else previous.stop();
    } else if (fade > 0 && !previous) {
      next.fadeIn(fade);
    }
    this.currentName = name;
    return true;
  }

  update(delta: number): void {
    this.mixer.update(delta);
    // Fades disable actions but leave their property bindings scheduled. Once
    // disabled, release them so the mixer no longer visits old attacks at rest.
    for (const action of this.actions.values()) {
      if (!action.enabled && action.isScheduled()) action.stop();
    }
  }

  /** Freeze on an exact clip time (viewer / QA). `resume()` continues normal playback. */
  pose(name: ClipName, time: number): boolean {
    if (!this.play(name, { fade: 0 })) return false;
    const action = this.actions.get(name)!;
    this.mixer.timeScale = 1;
    action.time = Math.min(time, action.getClip().duration);
    this.mixer.update(0);
    this.mixer.timeScale = 0;
    return true;
  }

  resume(): void { this.mixer.timeScale = 1; }

  dispose(): void {
    this.mixer.removeEventListener('finished', this.onFinished as never);
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.mixer.getRoot());
  }
}
