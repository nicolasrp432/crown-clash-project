import { Chess, type PieceSymbol } from 'chess.js';
import { choreographyFor, type ChoreographyId } from './choreography';
import type { CameraPlan } from './families';

/**
 * Duel variants (F9, CC-110): each family has several ways to stage a capture on top of the same
 * character clips — another camera plan, another path, another spell, another way to fall — so two
 * captures in a row rarely look the same. Pure data plus a deterministic picker (testable, no three).
 */
export type Spell = 'bolt' | 'beam' | 'runes' | 'quake' | 'boulder';

/** How the defender leaves the board. */
export type DefeatStyle =
  /** Hit, then the Defeat clip (or a procedural topple), then a fade. */
  | 'fall'
  /** Thrown back through the air, tumbling, and gone before it lands. */
  | 'launch'
  /** Lifted off its base and unmade into motes of the attacker's light. */
  | 'disintegrate';

export type DuelVariant = {
  id: string;
  family: ChoreographyId;
  /** Shown in the duel badge. */
  name: string;
  /** Overrides of the family staging. */
  camera?: CameraPlan;
  standoff?: number;
  runUp?: number;
  /** Ranged attack, instead of the family's own (only the bishop's bolt by default). */
  spell?: Spell;
  /** At impact the attacker carries on through the defender's square by this much (board units). */
  through?: number;
  /** Height of a leap during the lunge. */
  hop?: number;
  /** Turns about its own axis during the lunge. */
  spin?: number;
  /** Extra seconds between attack and impact: a spell that has to gather. */
  charge?: number;
  defeat: DefeatStyle;
  /** Strikes from behind: the defender never turns to face the blow. */
  ambush?: boolean;
  /** Only picked in this context (never at random). */
  context?: 'en-passant';
  /** Its own attack clip (CC-116) instead of `Attack`; falls back to `Attack` if the model lacks it. */
  clip?: 'Bash' | 'Cleave' | 'Throw' | 'Cast';
  /** Only these pieces of the family stage it (the shield bash needs a shield). */
  pieces?: readonly PieceSymbol[];
};

export const VARIANTS: readonly DuelVariant[] = [
  { id: 'strike', family: 'light-melee', name: 'Estocada', defeat: 'fall' },
  { id: 'leap', family: 'light-melee', name: 'Salto', standoff: 1.3, hop: 0.42, charge: 0.12, camera: 'low', defeat: 'launch' },
  { id: 'shield-bash', family: 'light-melee', name: 'Embestida', clip: 'Bash', pieces: ['p'], camera: 'low', defeat: 'launch' },
  { id: 'royal-cleave', family: 'light-melee', name: 'Tajo real', clip: 'Cleave', pieces: ['k'], charge: 0.15, camera: 'low', defeat: 'fall' },
  { id: 'ambush', family: 'light-melee', name: 'Al paso', camera: 'low', ambush: true, defeat: 'fall', context: 'en-passant' },

  { id: 'bolt', family: 'arcane', name: 'Rayo arcano', spell: 'bolt', defeat: 'fall' },
  { id: 'beam', family: 'arcane', name: 'Haz de levitación', spell: 'beam', charge: 0.45, defeat: 'disintegrate' },
  { id: 'runes', family: 'arcane', name: 'Círculo rúnico', spell: 'runes', clip: 'Cast', charge: 0.4, standoff: 1.7, camera: 'wide', defeat: 'disintegrate' },

  { id: 'charge', family: 'mounted-charge', name: 'Carga', defeat: 'fall' },
  { id: 'ride-by', family: 'mounted-charge', name: 'Pasada', runUp: 0.95, through: 1.2, defeat: 'launch' },

  { id: 'hammer', family: 'heavy-smash', name: 'Martillazo', defeat: 'fall' },
  { id: 'boulder', family: 'heavy-smash', name: 'Roca', spell: 'boulder', clip: 'Throw', standoff: 2.4, camera: 'wide', charge: 0.6, defeat: 'launch' },
  { id: 'quake', family: 'heavy-smash', name: 'Terremoto', spell: 'quake', standoff: 2.2, camera: 'wide', charge: 0.3, defeat: 'launch' },

  { id: 'combo', family: 'queen-finisher', name: 'Combinación', defeat: 'fall' },
  { id: 'blade-dance', family: 'queen-finisher', name: 'Danza de acero', spin: 1, through: 0.55, camera: 'orbit', defeat: 'launch' },
];

export function variantById(id: string): DuelVariant {
  const v = VARIANTS.find(x => x.id === id);
  if (!v) throw new Error(`unknown duel variant ${id}`);
  return v;
}

/** The variants a piece picks from at random (context-only ones excluded). */
export function variantsOf(family: ChoreographyId, piece?: PieceSymbol): DuelVariant[] {
  return VARIANTS.filter(v => v.family === family && !v.context && (!piece || !v.pieces || v.pieces.includes(piece)));
}

/** FNV-1a: a small stable hash, so the same capture always gets the same variant. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

export type CaptureFacts = {
  /** Ply index of the capture in the game (0-based). */
  ply: number;
  san: string;
  from: string;
  to: string;
  attacker: PieceSymbol;
  /** The captured piece stood elsewhere than `to`. */
  enPassant: boolean;
};

/** The variant a capture would get by its seed alone. */
function seeded(c: CaptureFacts): DuelVariant {
  const list = variantsOf(choreographyFor(c.attacker).id, c.attacker);
  return list[hash(`${c.ply}:${c.from}${c.to}:${c.san}`) % list.length];
}

/**
 * The variant for a capture, given the earlier captures of the game. Deterministic (redoing the
 * same move stages it the same way) and never the same as the previous capture of its family.
 */
export function pickVariant(capture: CaptureFacts, earlier: readonly CaptureFacts[]): DuelVariant {
  if (capture.enPassant && capture.attacker === 'p') return variantById('ambush');
  const family = choreographyFor(capture.attacker).id;
  const pick = seeded(capture);
  // Never the same staging twice running for the same kind of piece.
  const previous = [...earlier].reverse().find(c => c.ply < capture.ply && !c.enPassant && c.attacker === capture.attacker);
  if (!previous || pickVariant(previous, earlier).id !== pick.id) return pick;
  const list = variantsOf(family, capture.attacker);
  return list[(list.indexOf(pick) + 1) % list.length];
}

/** A capture that checks or mates is played in slow motion around the impact. */
export function slowMotionFor(san: string): number {
  return san.endsWith('#') ? 0.28 : san.endsWith('+') ? 0.45 : 1;
}

/** Every capture of a game (in SAN), as the variant picker sees them. */
export function capturesIn(history: readonly string[]): CaptureFacts[] {
  const game = new Chess();
  const out: CaptureFacts[] = [];
  history.forEach((san, ply) => {
    const m = game.move(san);
    if (m.captured) out.push({ ply, san: m.san, from: m.from, to: m.to, attacker: m.piece, enPassant: m.isEnPassant() });
  });
  return out;
}
