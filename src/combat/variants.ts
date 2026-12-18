import { Chess, type PieceSymbol } from 'chess.js';
import { applyStep } from '../chess/portals';
import { choreographyFor, type ChoreographyId } from './choreography';
import type { CameraPlan } from './families';

/**
 * Duel variants (F9, CC-110): each family has several ways to stage a capture on top of the same
 * character clips — another camera plan, another path, another spell, another way to fall — so two
 * captures in a row rarely look the same. Pure data plus a deterministic picker (testable, no three).
 */
export type Spell = 'bolt' | 'beam' | 'runes' | 'quake' | 'boulder';

/**
 * Beat-1 defensive struggle before the decisive blow (Phase B, CC-171):
 * - parry: steel-on-shield / blade-on-blade clash with dual sparks;
 * - ward: defender raises an arcane barrier dome that cracks under pressure;
 * - brace: stone/heavy guard absorbs the first shockwave before breaking;
 * - beam-lock: opposing bishop beams collide mid-air before one overpowers the other.
 */
export type ClashStyle = 'parry' | 'ward' | 'brace' | 'beam-lock';

/**
 * Multi-beat back-and-forth fighting style (CC-210):
 * - clash: single Beat-1 parry/ward before finisher;
 * - counter: true 3-beat fight — attacker strikes (defender blocks), defender counter-attacks (attacker blocks!), then lethal finisher;
 * - flank: defender counter-swings while attacker dashes sideways around their guard and strikes the flank;
 * - vault: defender swings low while attacker leaps overhead and slams down.
 */
export type ExchangeStyle = 'clash' | 'counter' | 'flank' | 'vault';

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
  /** Beat-1 clash exchange before the finisher (undefined = single decisive blow / ambush). */
  clash?: ClashStyle;
  /** Back-and-forth exchange choreography (CC-210). */
  exchange?: ExchangeStyle;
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
  clip?: 'Bash' | 'Cleave' | 'Throw' | 'Cast' | 'Promote';
  /** Only these attacking pieces of the family stage it (the shield bash needs a shield). */
  pieces?: readonly PieceSymbol[];
  /** Matchup-specific variant (CC-172): only eligible when the defender is one of these pieces. */
  defenders?: readonly PieceSymbol[];
};

export const VARIANTS: readonly DuelVariant[] = [
  // —— Peón y Rey (light-melee) ——
  { id: 'strike', family: 'light-melee', name: 'Duelo de acero', clash: 'parry', exchange: 'counter', defeat: 'fall' },
  { id: 'duel-riposte', family: 'light-melee', name: 'Finta y estocada', clash: 'parry', exchange: 'flank', camera: 'orbit', defeat: 'fall' },
  { id: 'pawn-vault', family: 'light-melee', name: 'Salto acrobático', pieces: ['p'], clash: 'parry', exchange: 'vault', hop: 0.52, camera: 'low', defeat: 'launch' },
  { id: 'shield-bash', family: 'light-melee', name: 'Embestida', clip: 'Bash', clash: 'parry', exchange: 'counter', pieces: ['p'], camera: 'low', defeat: 'launch' },
  { id: 'royal-clash', family: 'light-melee', name: 'Duelo real', pieces: ['k'], clash: 'parry', exchange: 'counter', camera: 'orbit', defeat: 'fall' },
  { id: 'royal-cleave', family: 'light-melee', name: 'Tajo real', clip: 'Cleave', clash: 'parry', exchange: 'counter', pieces: ['k'], charge: 0.12, camera: 'low', defeat: 'fall' },
  { id: 'royal-shockwave', family: 'light-melee', name: 'Furia del trono', clip: 'Cleave', spell: 'quake', pieces: ['k'], standoff: 1.75, charge: 0.25, camera: 'wide', defeat: 'launch' },
  { id: 'leap', family: 'light-melee', name: 'Asalto aéreo', standoff: 1.3, hop: 0.42, charge: 0.12, camera: 'low', defeat: 'launch' },
  { id: 'giant-slayer', family: 'light-melee', name: 'Quiebre', clash: 'brace', exchange: 'flank', defenders: ['r'], standoff: 1.25, hop: 0.36, camera: 'low', defeat: 'fall' },
  { id: 'ambush', family: 'light-melee', name: 'Al paso', camera: 'low', ambush: true, defeat: 'fall', context: 'en-passant' },

  // —— Alfil (arcane) ——
  { id: 'bolt', family: 'arcane', name: 'Rayo arcano', spell: 'bolt', clash: 'ward', exchange: 'clash', defeat: 'fall' },
  { id: 'spell-clash', family: 'arcane', name: 'Choque arcano', spell: 'bolt', clash: 'beam-lock', exchange: 'clash', defenders: ['b'], charge: 0.25, camera: 'wide', defeat: 'disintegrate' },
  { id: 'beam', family: 'arcane', name: 'Haz de levitación', spell: 'beam', charge: 0.45, defeat: 'disintegrate' },
  { id: 'runes', family: 'arcane', name: 'Círculo rúnico', spell: 'runes', clip: 'Cast', charge: 0.4, standoff: 1.7, camera: 'wide', defeat: 'disintegrate' },

  // —— Caballo (mounted-charge) ——
  { id: 'charge', family: 'mounted-charge', name: 'Carga y choque', clash: 'parry', exchange: 'counter', defeat: 'fall' },
  { id: 'knight-feint', family: 'mounted-charge', name: 'Rodeo táctico', clash: 'parry', exchange: 'flank', runUp: 0.65, camera: 'orbit', defeat: 'fall' },
  { id: 'knight-vault', family: 'mounted-charge', name: 'Salto de guerra', clash: 'parry', exchange: 'vault', hop: 0.6, runUp: 0.55, camera: 'low', defeat: 'launch' },
  { id: 'joust', family: 'mounted-charge', name: 'Justa', clash: 'parry', exchange: 'counter', defenders: ['n'], runUp: 0.78, camera: 'tracking', defeat: 'launch' },
  { id: 'ride-by', family: 'mounted-charge', name: 'Pasada', runUp: 0.95, through: 1.2, defeat: 'launch' },

  // —— Torre (heavy-smash) ——
  { id: 'hammer', family: 'heavy-smash', name: 'Martillazo', clash: 'brace', exchange: 'counter', defeat: 'fall' },
  { id: 'boulder', family: 'heavy-smash', name: 'Roca', spell: 'boulder', clip: 'Throw', standoff: 2.4, camera: 'wide', charge: 0.6, defeat: 'launch' },
  { id: 'quake', family: 'heavy-smash', name: 'Terremoto', spell: 'quake', standoff: 2.2, camera: 'wide', charge: 0.3, defeat: 'launch' },

  // —— Dama (queen-finisher) ——
  { id: 'combo', family: 'queen-finisher', name: 'Duelo de espadas', clash: 'parry', exchange: 'counter', defeat: 'fall' },
  { id: 'queen-phantom', family: 'queen-finisher', name: 'Paso fantasma', clash: 'parry', exchange: 'flank', camera: 'orbit', defeat: 'fall' },
  { id: 'queen-vault', family: 'queen-finisher', name: 'Vuelo letal', clash: 'parry', exchange: 'vault', hop: 0.56, spin: 1, camera: 'low', defeat: 'launch' },
  { id: 'arcane-sunder', family: 'queen-finisher', name: 'Filo real', clash: 'parry', exchange: 'counter', camera: 'orbit', defeat: 'disintegrate' },
  { id: 'blade-dance', family: 'queen-finisher', name: 'Danza de acero', spin: 1, through: 0.55, camera: 'orbit', defeat: 'launch' },
  { id: 'queen-nova', family: 'queen-finisher', name: 'Nova soberana', spell: 'runes', clash: 'ward', exchange: 'clash', charge: 0.35, standoff: 1.55, camera: 'wide', defeat: 'disintegrate' },
];

export function variantById(id: string): DuelVariant {
  const v = VARIANTS.find(x => x.id === id);
  if (!v) throw new Error(`unknown duel variant ${id}`);
  return v;
}

/** Resolves the visual clash exchange style for this variant + defending piece (CC-171). */
export function clashStyleFor(variant: DuelVariant, defender?: PieceSymbol): ClashStyle | undefined {
  if (variant.ambush || !variant.clash) return undefined;
  if (variant.clash === 'beam-lock') return 'beam-lock';
  if (defender === 'b') return 'ward';
  if (defender === 'r') return 'brace';
  return variant.clash;
}

/** The variants a piece picks from at random (context-only excluded; matchup variants require `defender`). */
export function variantsOf(family: ChoreographyId, piece?: PieceSymbol, defender?: PieceSymbol): DuelVariant[] {
  return VARIANTS.filter(v =>
    v.family === family
    && !v.context
    && (!piece || !v.pieces || v.pieces.includes(piece))
    && (!v.defenders || (defender !== undefined && v.defenders.includes(defender))),
  );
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
  /** Captured piece type, when known (enables matchup-specific choreography, CC-172). */
  defender?: PieceSymbol;
  /** The captured piece stood elsewhere than `to`. */
  enPassant: boolean;
};

// The two pieces of each kind share a repertoire. Only committed captures count,
// so a cancelled duel never consumes the next special, including on a replay.
const GUARD_MOVES: Record<'n' | 'b' | 'r', readonly DuelVariant[]> = {
  n: [
    { id: 'emerald-charge', name: 'Carga esmeralda', family: 'mounted-charge', camera: 'tracking',
      runUp: .74, standoff: .91, defeat: 'fall' },
    { id: 'emerald-sweep', name: 'Barrido de jade', family: 'mounted-charge', camera: 'low',
      clip: 'Cleave', runUp: .64, standoff: .89, charge: .21, hop: .32, defeat: 'launch' },
  ],
  b: [
    { id: 'oracle-bolt', name: 'Rayo del oráculo', family: 'arcane', camera: 'portal',
      spell: 'bolt', charge: .26, standoff: 1.55, defeat: 'fall' },
    { id: 'oracle-seal', name: 'Sello del vacío', family: 'arcane', camera: 'portal',
      spell: 'runes', clip: 'Cast', charge: .61, standoff: 1.86, defeat: 'disintegrate' },
  ],
  r: [
    { id: 'reactor-fist', name: 'Puño de ámbar', family: 'heavy-smash', camera: 'low',
      standoff: .74, defeat: 'fall' },
    { id: 'reactor-quake', name: 'Falla sísmica', family: 'heavy-smash', camera: 'fault',
      clip: 'Bash', spell: 'quake', standoff: 1.86, charge: .63, defeat: 'launch' },
  ],
};

export function guardVariant(type: 'n' | 'b' | 'r', ply: number, earlier: readonly CaptureFacts[], reduced: boolean) {
  const count = earlier.filter(c => c.attacker === type && c.ply < ply && c.ply % 2 === ply % 2).length;
  return GUARD_MOVES[type][reduced ? 0 : count % 2];
}

// All eight bots share a sequence derived from the committed moves. En passant
// keeps its own approach to the empty destination and does not advance this cycle.
export function doombotVariant(ply: number, earlier: readonly CaptureFacts[], reduced: boolean, enPassant: boolean): DuelVariant {
  if (enPassant) return { ...variantById('ambush'), clip: 'Bash', charge: .12 };
  const family = 'light-melee';
  const count = earlier.filter(c => c.attacker === 'p' && c.ply < ply && c.ply % 2 === ply % 2 && !c.enPassant).length;
  switch (reduced ? 2 : count % 3) {
    case 0:
      return { id: 'bot-pulse', family, name: 'Disparo de plasma', spell: 'bolt',
        camera: 'portal', charge: .66, standoff: 1.39, defeat: 'fall' };
    case 1:
      return { id: 'bot-salvo', family, name: 'Salva doble', spell: 'bolt', clip: 'Throw',
        camera: 'portal', charge: .78, standoff: 1.39, defeat: 'launch' };
    default:
      return { id: 'bot-bash', family, name: 'Golpe de acero', clip: 'Bash',
        camera: 'low', charge: .14, standoff: .69, defeat: 'fall' };
  }
}

// Only count the current side's queen captures. Undo and replay restore the same power.
function queenCaptures(ply: number, earlier: readonly CaptureFacts[]): number {
  return earlier.filter(c => c.attacker === 'q' && c.ply < ply && c.ply % 2 === ply % 2).length;
}

export function scarletVariant(ply: number, earlier: readonly CaptureFacts[], reduced: boolean): DuelVariant {
  const family = 'queen-finisher';
  switch (reduced ? 2 : queenCaptures(ply, earlier) % 3) {
    case 0:
      return { id: 'scarlet-chaos', family, name: 'Magia del caos', spell: 'runes', clip: 'Cast',
        camera: 'portal', charge: .65, standoff: 1.65, defeat: 'disintegrate' };
    case 1:
      return { id: 'scarlet-orb', family, name: 'Orbe carmesí', spell: 'bolt', clip: 'Throw',
        camera: 'portal', charge: .31, standoff: 1.6, defeat: 'launch' };
    default:
      return { id: 'scarlet-strike', family, name: 'Descarga escarlata', spell: 'bolt',
        camera: 'portal', standoff: 1.45, defeat: 'fall' };
  }
}

// Promote is the authored veil clip, independent of chess promotion.
export function sueVariant(ply: number, earlier: readonly CaptureFacts[], reduced: boolean): DuelVariant {
  const count = queenCaptures(ply, earlier);
  const family = 'queen-finisher';
  switch (reduced ? 2 : count % 3) {
    case 0:
      return { id: 'sue-veil', family, name: 'Paso invisible', spell: 'bolt', clip: 'Promote',
        camera: 'portal', charge: 1.05, standoff: 1.55, defeat: 'disintegrate' };
    case 1:
      return { id: 'sue-field', family, name: 'Campo de fuerza', spell: 'beam', clip: 'Cast',
        camera: 'portal', charge: 0.4, standoff: 1.55, defeat: 'launch' };
    default:
      return { id: 'sue-pulse', family, name: 'Impulso cinético', spell: 'bolt',
        camera: 'portal', standoff: 1.42, defeat: 'launch' };
  }
}

/** The variant a capture would get by its seed alone. */
function seeded(c: CaptureFacts): DuelVariant {
  const list = variantsOf(choreographyFor(c.attacker).id, c.attacker, c.defender);
  // Iconic matchup variants (e.g. Bishop vs Bishop beam-lock, Knight vs Knight joust) get priority
  // whenever they match, unless the previous capture already used them.
  const matchup = c.defender ? list.filter(v => v.defenders?.includes(c.defender!)) : [];
  if (matchup.length) return matchup[hash(`${c.ply}:${c.from}${c.to}:${c.san}`) % matchup.length];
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
  const list = variantsOf(family, capture.attacker, capture.defender);
  return list[(list.indexOf(pick) + 1) % list.length];
}

/**
 * A capture that mates, checks, or slays the enemy Queen plays in cinematic slow motion around
 * the lethal blow (CC-195).
 */
export function slowMotionFor(san: string, defender?: PieceSymbol): number {
  if (san.endsWith('#')) return 0.24;
  if (san.endsWith('+') || defender === 'q') return 0.38;
  return 1;
}

const HEAVY_FINISHERS = new Set(['spell-clash', 'joust', 'blade-dance', 'royal-cleave', 'royal-shockwave', 'queen-vault', 'knight-vault', 'giant-slayer', 'boulder', 'quake', 'hammer']);

export type ImpactDrama = {
  /** Full slow-motion ramp factor (< 1 for mate / check / Queen capture). */
  slow: number;
  /** Freeze-frame hit-stop in ms on standard/heavy contact. */
  hitStopMs: number;
  /** Optional short post-hit-stop slow follow-through (gives heavy swings real momentum). */
  followSlow?: number;
  /** Brief lens FOV tighten in degrees (negative = punch in on impact). */
  fovPunch: number;
};

/** Calibrates slow-mo, hit-stop and camera FOV punch to the dramatic stakes of a capture (CC-195). */
export function impactDramaFor(san: string, defender?: PieceSymbol, variantId?: string): ImpactDrama {
  const slow = slowMotionFor(san, defender);
  if (san.endsWith('#')) return { slow, hitStopMs: 0, fovPunch: -4.5 };
  if (slow < 1) return { slow, hitStopMs: 0, fovPunch: -3.5 };
  if (variantId && HEAVY_FINISHERS.has(variantId)) {
    return { slow: 1, hitStopMs: 72, followSlow: 0.56, fovPunch: -2.8 };
  }
  return { slow: 1, hitStopMs: 55, fovPunch: -1.6 };
}

/** Every capture of a game (in SAN / Portal steps), as the variant picker sees them. */
export function capturesIn(history: readonly string[], startFen?: string | null): CaptureFacts[] {
  const game = startFen ? new Chess(startFen) : new Chess();
  const out: CaptureFacts[] = [];
  history.forEach((step, ply) => {
    const { move: m } = applyStep(game, step);
    if (m.captured) out.push({ ply, san: m.san, from: m.from, to: m.to, attacker: m.piece, defender: m.captured, enPassant: m.isEnPassant() });
  });
  return out;
}
