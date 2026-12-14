import { onProfileSwitch, scopedKey, useProfiles } from '../profiles';
import { create } from 'zustand';

/**
 * Curated local tactical challenges (CC-192):
 * 20 positions spanning Mate in 1, Mate in 2 and decisive tactical captures,
 * played right on the 3D animated battlefield with duels and checkmate ceremonies.
 */
export type PuzzleCategory = 'mate-1' | 'mate-2' | 'tactic';

export type Puzzle = {
  id: string;
  title: string;
  category: PuzzleCategory;
  difficulty: 1 | 2 | 3;
  fen: string;
  /** Solution in SAN, alternating player move → opponent reply → player move... */
  solution: readonly string[];
  hint: string;
};

export const PUZZLES: readonly Puzzle[] = [
  // —— Mate en 1 (8) ——
  {
    id: 'm1-backrank',
    title: 'Pasillo real',
    category: 'mate-1',
    difficulty: 1,
    fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
    solution: ['Rd8#'],
    hint: 'El rey negro está atrapado detrás de sus propios peones.',
  },
  {
    id: 'm1-kiss',
    title: 'El beso de la Soberana',
    category: 'mate-1',
    difficulty: 1,
    fen: '6k1/5p1p/6p1/8/8/2B5/5PPP/4Q1K1 w - - 0 1',
    solution: ['Qe8#'],
    hint: 'Lleva la reina hasta la última fila para cerrar el mate.',
  },
  {
    id: 'm1-battery',
    title: 'Batería real',
    category: 'mate-1',
    difficulty: 1,
    fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
    solution: ['Qxf7#'],
    hint: 'La reina y el alfil apuntan juntos al punto más débil: f7.',
  },
  {
    id: 'm1-smothered',
    title: 'Mate de la coz',
    category: 'mate-1',
    difficulty: 2,
    fen: '6rk/6pp/7N/8/8/8/5PPP/6K1 w - - 0 1',
    solution: ['Nf7#'],
    hint: 'El caballo salta a f7 y ahoga al rey en la esquina.',
  },
  {
    id: 'm1-arabian',
    title: 'Mate árabe',
    category: 'mate-1',
    difficulty: 1,
    fen: '7k/5N2/8/8/8/8/7R/6K1 w - - 0 1',
    solution: ['Rh8#'],
    hint: 'El caballo controla la fuga en g8 y defiende a la torre.',
  },
  {
    id: 'm1-anastasia',
    title: 'Mate de Anastasia',
    category: 'mate-1',
    difficulty: 2,
    fen: '8/4Nppk/8/8/8/R7/5PPP/6K1 w - - 0 1',
    solution: ['Rh3#'],
    hint: 'El caballo ya corta g8 y g6: desliza la torre a la columna h.',
  },
  {
    id: 'm1-queen-support',
    title: 'Asedio en g7',
    category: 'mate-1',
    difficulty: 1,
    fen: '5rk1/5ppp/8/8/8/2B3Q1/5PPP/6K1 w - - 0 1',
    solution: ['Qxg7#'],
    hint: 'El alfil protege la entrada letal de la reina en g7.',
  },
  {
    id: 'm1-black-strike',
    title: 'Golpe de la Orden',
    category: 'mate-1',
    difficulty: 1,
    fen: 'rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2',
    solution: ['Qh4#'],
    hint: 'La diagonal del rey blanco está completamente abierta.',
  },

  // —— Mate en 2 (7) ——
  {
    id: 'm2-opera',
    title: 'Sacrificio de la Ópera',
    category: 'mate-2',
    difficulty: 2,
    fen: '4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 1 16',
    solution: ['Qb8+', 'Nxb8', 'Rd8#'],
    hint: 'Sacrifica la reina en b8 para desviar al caballo defensor.',
  },
  {
    id: 'm2-backrank-decoy',
    title: 'Doble torre imparable',
    category: 'mate-2',
    difficulty: 2,
    fen: '3r2k1/5ppp/8/8/8/8/4RPPP/4R1K1 w - - 0 1',
    solution: ['Re8+', 'Rxe8', 'Rxe8#'],
    hint: 'Elimina al único guardián de la octava fila.',
  },
  {
    id: 'm2-queen-sac',
    title: 'Trono quebrado',
    category: 'mate-2',
    difficulty: 2,
    fen: '3r2k1/5ppp/8/8/8/8/4QPPP/4R1K1 w - - 0 1',
    solution: ['Qe8+', 'Rxe8', 'Rxe8#'],
    hint: 'Entrega la reina en e8 para que la torre remate el pasillo.',
  },
  {
    id: 'm2-rook-lift',
    title: 'Cerco del Gólem',
    category: 'mate-2',
    difficulty: 2,
    fen: '2r3k1/5ppp/8/8/8/8/4RPPP/4R1K1 w - - 0 1',
    solution: ['Re8+', 'Rxe8', 'Rxe8#'],
    hint: 'Entra con jaque en e8 con respaldo de la segunda torre.',
  },
  {
    id: 'm2-smother-setup',
    title: 'Asfixia real',
    category: 'mate-2',
    difficulty: 3,
    fen: 'r6k/6pp/7N/8/8/1Q6/6PP/7K w - - 0 1',
    solution: ['Qg8+', 'Rxg8', 'Nf7#'],
    hint: 'Sacrifica la reina en g8 para obligar a la torre a encerrar a su propio rey.',
  },
  {
    id: 'm2-diagonal-trap',
    title: 'Emboscada arcana',
    category: 'mate-2',
    difficulty: 2,
    fen: '5qk1/5p1p/5BpQ/8/8/8/5PPP/4R1K1 w - - 0 1',
    solution: ['Re8', 'Qxe8', 'Qg7#'],
    hint: 'Clava y desvía a la reina defensora en e8 antes de entrar en g7.',
  },
  {
    id: 'm2-king-march',
    title: 'Duelo en la octava',
    category: 'mate-2',
    difficulty: 2,
    fen: '3qr1k1/5ppp/8/8/8/8/4QPPP/4R1K1 w - - 0 1',
    solution: ['Qxe8+', 'Qxe8', 'Rxe8#'],
    hint: 'Rompe la defensa en e8 con la reina y remata con la torre.',
  },

  // —— Tácticas y capturas épicas (5) ——
  {
    id: 'tac-royal-fork',
    title: 'Horquilla real',
    category: 'tactic',
    difficulty: 1,
    fen: '4k3/8/8/3q4/8/2N5/8/4K3 w - - 0 1',
    solution: ['Nxd5'],
    hint: 'El caballo salta directo sobre la reina enemiga.',
  },
  {
    id: 'tac-skewer',
    title: 'Enfilada de torre',
    category: 'tactic',
    difficulty: 1,
    fen: '4k3/8/8/4q3/8/8/8/4R1K1 w - - 0 1',
    solution: ['Rxe5+'],
    hint: 'La reina está clavada delante de su propio rey.',
  },
  {
    id: 'tac-knight-fork',
    title: 'Salto del Jinete',
    category: 'tactic',
    difficulty: 2,
    fen: 'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1',
    solution: ['Nc7+'],
    hint: 'Ataca al rey y a la torre en el mismo salto.',
  },
  {
    id: 'tac-bishop-pin',
    title: 'Rayo en la diagonal',
    category: 'tactic',
    difficulty: 1,
    fen: '6k1/5p2/4q3/8/2B5/8/5PPP/6K1 w - - 0 1',
    solution: ['Bxe6'],
    hint: 'El Arcanista tiene tiro limpio sobre la reina rival.',
  },
  {
    id: 'tac-promotion-mate',
    title: 'Ascenso del Recluta',
    category: 'tactic',
    difficulty: 2,
    fen: '7k/3P3p/6p1/8/8/8/8/6K1 w - - 0 1',
    solution: ['d8=Q+'],
    hint: 'Corona el peón en reina con jaque inmediato.',
  },
];

export const PUZZLE_CATEGORY_LABEL: Readonly<Record<PuzzleCategory, string>> = {
  'mate-1': 'Mate en 1',
  'mate-2': 'Mate en 2',
  tactic: 'Táctica',
};

const KEY = 'crown-clash.puzzles';
const puzzlesKey = () => scopedKey(KEY, useProfiles.getState().active);

function loadSolved(): string[] {
  try {
    const raw = globalThis.localStorage?.getItem(puzzlesKey());
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

type PuzzleProgressStore = {
  solved: string[];
  markSolved: (id: string) => void;
};

export const usePuzzleProgress = create<PuzzleProgressStore>((set, get) => ({
  solved: loadSolved(),
  markSolved(id) {
    if (get().solved.includes(id)) return;
    const next = [...get().solved, id];
    set({ solved: next });
    try { globalThis.localStorage?.setItem(puzzlesKey(), JSON.stringify(next)); } catch { /* ignored */ }
  },
}));

onProfileSwitch(() => usePuzzleProgress.setState({ solved: loadSolved() }));
