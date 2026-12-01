import { create } from 'zustand';

type UiState = {
  /** The start menu is open. */
  menu: boolean;
  setMenu: (open: boolean) => void;
  /** Name of the staging the running duel plays (F9), for the badge; null between duels. */
  duelTitle: string | null;
  setDuelTitle: (title: string | null) => void;
};

/** Interface state that is not the game. */
export const useUiStore = create<UiState>(set => ({
  menu: true,
  setMenu: menu => set({ menu }),
  duelTitle: null,
  setDuelTitle: duelTitle => set({ duelTitle }),
}));
