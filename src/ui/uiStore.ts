import { create } from 'zustand';

/** Interface state that is not the game: whether the start menu is open. */
export const useUiStore = create<{ menu: boolean; setMenu: (open: boolean) => void }>(set => ({
  menu: true,
  setMenu: menu => set({ menu }),
}));
