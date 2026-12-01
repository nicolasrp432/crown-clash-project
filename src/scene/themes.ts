import type { Color } from 'chess.js';

/**
 * Scenes (F13): where the game is played. A scene sets the light, the board and its frame, the
 * colours of the markers, the finish of the classic pieces, the sounds a classic piece makes and the
 * scenery around the board. The rules, the characters and their duels are the same in every scene.
 * Add a scene by adding an entry here (and its scenery in Decor.tsx).
 */
/** The look of a classic set: lacquered wood, ceramic and metal, or whatever a scene asks for. */
export type ClassicFinish = { color: string; roughness: number; metalness: number; clearcoat: number; emissive?: string; emissiveIntensity?: number };
export type ClassicPalette = Record<Color, { body: ClassicFinish; accent: ClassicFinish }>;

/** Boxwood and ebony, with a gold band for Ivory and a teal one for the Arcane order. */
export const WOOD_PALETTE: ClassicPalette = {
  w: { body: { color: '#eadcc0', roughness: 0.36, metalness: 0, clearcoat: 0.55 }, accent: { color: '#c99a4f', roughness: 0.3, metalness: 0.85, clearcoat: 0 } },
  b: { body: { color: '#2a2f39', roughness: 0.3, metalness: 0.05, clearcoat: 0.7 }, accent: { color: '#58c4cb', roughness: 0.3, metalness: 0.6, clearcoat: 0, emissive: '#1d6a70', emissiveIntensity: 0.35 } },
};

export type SceneId = 'reino' | 'orbital';
export const SCENE_IDS: readonly SceneId[] = ['reino', 'orbital'];

type Light = { color: string; intensity: number; position: [number, number, number] };
type Former = { form: 'rect' | 'ring'; color: string; intensity: number; position: [number, number, number]; scale: number | [number, number, number] };

export type SceneTheme = {
  id: SceneId;
  name: string;
  /** One line for the settings. */
  tagline: string;
  /** Over the board, top left. */
  boardTitle: string;
  background: string;
  /** Lightformers for the reflection environment (rendered once, no HDRI download). */
  formers: Former[];
  hemisphere: [string, string, number];
  ambient: [string, number];
  key: Light;
  rim: Light;
  /** Off-screen lights: braziers flicker like fire, beacons breathe slowly. */
  accents: { kind: 'fire' | 'beacon'; color: string; base: number; position: [number, number, number] }[];
  board: {
    kind: 'stone' | 'deck';
    roughness: number; metalness: number; emissive: number;
    frame: { roughness: number; metalness: number; emissive: number };
    sides: string; lip: { color: string; metalness: number; roughness: number; emissive?: string }; plinth: string;
    floor: { kind: 'stone'; color: string } | { kind: 'grid'; color: string; opacity: number };
  };
  markers: { select: string; selectRing: string; legal: string; legalCore: string; capture: string; captureRing: string; hover: string; last: string; check: string };
  classic: ClassicPalette;
  /** Sounds of the classic pieces: set down, knocked over / taken. */
  sounds: { place: 'place' | 'dock'; taken: 'topple' | 'derez' };
  /** How a classic piece leaves the board when captured. */
  classicCapture: 'topple' | 'derez';
  /** A ring of light runs across the board from every square a piece lands on. */
  pulse: string | null;
};

const REINO: SceneTheme = {
  id: 'reino',
  name: 'Reino',
  tagline: 'Sala de piedra a la luz de los braseros',
  boardTitle: 'EL CAMPO DE BATALLA REAL',
  background: '#0b1018',
  formers: [
    { form: 'rect', intensity: 2.2, color: '#ffd6a0', position: [-4, 5, 4], scale: [6, 3, 1] },
    { form: 'rect', intensity: 1.4, color: '#5fa3b0', position: [5, 3, -5], scale: [5, 2, 1] },
    { form: 'rect', intensity: 1.1, color: '#c8d4e6', position: [0, 7, 1], scale: [10, 6, 1] },
    { form: 'ring', intensity: 1.2, color: '#ff9a4a', position: [0, 6, 0], scale: 4 },
  ],
  hemisphere: ['#c9c2b0', '#1a2233', 0.55],
  ambient: ['#8fa3bd', 0.18],
  key: { color: '#ffdcae', intensity: 2.6, position: [-3.5, 11, 6.5] },
  rim: { color: '#5fa3b0', intensity: 1.1, position: [4, 5, -9] },
  accents: [
    { kind: 'fire', color: '#ff9a4a', base: 9, position: [-6.2, 2.4, 2.5] },
    { kind: 'fire', color: '#ff9a4a', base: 9, position: [6.2, 2.4, -2.5] },
  ],
  board: {
    kind: 'stone', roughness: 0.62, metalness: 0.04, emissive: 0,
    frame: { roughness: 0.7, metalness: 0.15, emissive: 0 },
    sides: '#2a221d', lip: { color: '#9c7338', metalness: 0.75, roughness: 0.36 }, plinth: '#1d1a19',
    floor: { kind: 'stone', color: '#141820' },
  },
  markers: { select: '#e8b45c', selectRing: '#ffd27a', legal: '#f2c46b', legalCore: '#fff1c9', capture: '#b8463f', captureRing: '#ff8a5c', hover: '#f3d08a', last: '#c9974b', check: '#e0413c' },
  classic: WOOD_PALETTE,
  sounds: { place: 'place', taken: 'topple' },
  classicCapture: 'topple',
  pulse: null,
};

const ORBITAL: SceneTheme = {
  id: 'orbital',
  name: 'Estación orbital',
  tagline: 'Una cubierta de acero sobre un gigante gaseoso',
  boardTitle: 'CUBIERTA DE LA ESTACIÓN ORBITAL',
  background: '#04060d',
  formers: [
    { form: 'rect', intensity: 2.4, color: '#bfe6ff', position: [-4, 5, 4], scale: [6, 3, 1] },
    { form: 'rect', intensity: 0.7, color: '#c77dff', position: [5, 3, -5], scale: [5, 2, 1] },
    { form: 'rect', intensity: 1.2, color: '#9fb3ff', position: [0, 7, 1], scale: [10, 6, 1] },
    { form: 'ring', intensity: 1.6, color: '#3fe0ff', position: [0, 6, 0], scale: 4 },
  ],
  hemisphere: ['#b9d4ff', '#0b0a1e', 0.5],
  ambient: ['#7f8fd6', 0.2],
  key: { color: '#e4f1ff', intensity: 2.4, position: [-3.5, 11, 6.5] },
  rim: { color: '#9a86ff', intensity: 1.1, position: [4, 5, -9] },
  accents: [
    { kind: 'beacon', color: '#3fe0ff', base: 7, position: [-6.2, 1.2, 2.5] },
    { kind: 'beacon', color: '#6f6bff', base: 5, position: [6.2, 1.2, -2.5] },
  ],
  board: {
    kind: 'deck', roughness: 0.4, metalness: 0.35, emissive: 1.1,
    frame: { roughness: 0.45, metalness: 0.55, emissive: 1.4 },
    sides: '#141a25', lip: { color: '#0c2a36', metalness: 0.3, roughness: 0.4, emissive: '#2ad8ff' }, plinth: '#0b0f17',
    floor: { kind: 'grid', color: '#3a6dff', opacity: 0.35 },
  },
  markers: { select: '#3fe0ff', selectRing: '#9ff6ff', legal: '#4fe6ff', legalCore: '#e6fdff', capture: '#ff2f8f', captureRing: '#ff79bd', hover: '#9ff6ff', last: '#3fb6ff', check: '#ff3b4f' },
  classic: {
    w: { body: { color: '#e9eff6', roughness: 0.26, metalness: 0.05, clearcoat: 0.85 }, accent: { color: '#7fefff', roughness: 0.3, metalness: 0.2, clearcoat: 0, emissive: '#2fdcff', emissiveIntensity: 1.8 } },
    b: { body: { color: '#2b3242', roughness: 0.3, metalness: 0.75, clearcoat: 0.4 }, accent: { color: '#ff7cc0', roughness: 0.3, metalness: 0.2, clearcoat: 0, emissive: '#ff2f8f', emissiveIntensity: 1.8 } },
  },
  sounds: { place: 'dock', taken: 'derez' },
  classicCapture: 'derez',
  pulse: '#3fe0ff',
};

export const SCENES: Readonly<Record<SceneId, SceneTheme>> = { reino: REINO, orbital: ORBITAL };
