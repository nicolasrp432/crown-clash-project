import { useSettings } from '../settings';
import { SCENES, type SceneTheme } from './themes';

/** The scene chosen in the settings (F13). */
export const useTheme = (): SceneTheme => SCENES[useSettings(s => s.scene)];
/** The same, outside React (timelines, sounds). */
export const currentTheme = (): SceneTheme => SCENES[useSettings.getState().scene];
