import { create } from 'zustand';

export type MenuTab = 'main' | 'armory' | 'puzzles' | 'profile';

type UiState = {
  /** The start menu is open. */
  menu: boolean;
  /** Opened on the board, including before the first move. */
  fromBoard: boolean;
  openBoardMenu: (tab: MenuTab) => void;
  /** Which top-level tab opens when the menu is opened (Jugar / Armería / Retos / Perfil). */
  menuTab: MenuTab;
  setMenu: (open: boolean, tab?: MenuTab) => void;
  /** Name of the staging the running duel plays (F9), for the badge; null between duels. */
  duelTitle: string | null;
  setDuelTitle: (title: string | null) => void;
};

/** Interface state that is not the game. */
export const useUiStore = create<UiState>(set => ({
  menu: true,
  fromBoard: false,
  openBoardMenu: menuTab => set({ menu: true, fromBoard: true, menuTab }),
  menuTab: 'main',
  setMenu: (menu, tab) => set(s => ({ menu, fromBoard: false, menuTab: tab ?? (menu ? 'main' : s.menuTab) })),
  duelTitle: null,
  setDuelTitle: duelTitle => set({ duelTitle }),
}));
