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

export type SceneId = 'reino' | 'orbital' | 'cripta' | 'santuario';
export const SCENE_IDS: readonly SceneId[] = ['reino', 'orbital', 'cripta', 'santuario'];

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
    kind: 'stone' | 'deck' | 'volcanic' | 'marble';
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

const CRIPTA: SceneTheme = {
  id: 'cripta',
  name: 'Cripta volcánica',
  tagline: 'Obsidiana y lava ardiente bajo columnas de basalto',
  boardTitle: 'LA CRIPTA VOLCÁNICA',
  background: '#11080a',
  formers: [
    { form: 'rect', intensity: 2.6, color: '#ff8a4c', position: [-4, 4, 4], scale: [6, 3, 1] },
    { form: 'rect', intensity: 1.8, color: '#ff3b2f', position: [5, 2.5, -5], scale: [6, 2.5, 1] },
    { form: 'rect', intensity: 0.9, color: '#d4a694', position: [0, 7, 1], scale: [10, 6, 1] },
    { form: 'ring', intensity: 1.8, color: '#ff6224', position: [0, 5.5, 0], scale: 4.2 },
  ],
  hemisphere: ['#e0a68a', '#260b0a', 0.52],
  ambient: ['#c96f55', 0.2],
  key: { color: '#ffbe94', intensity: 2.5, position: [-3.5, 11, 6.5] },
  rim: { color: '#ff4b2b', intensity: 1.45, position: [4, 4.5, -9] },
  accents: [
    { kind: 'fire', color: '#ff521b', base: 11, position: [-6.2, 2.2, 2.5] },
    { kind: 'fire', color: '#ff7b24', base: 11, position: [6.2, 2.2, -2.5] },
  ],
  board: {
    kind: 'volcanic', roughness: 0.56, metalness: 0.14, emissive: 0.9,
    frame: { roughness: 0.65, metalness: 0.25, emissive: 0 },
    sides: '#1d1112', lip: { color: '#ff5a1f', metalness: 0.35, roughness: 0.35, emissive: '#ff4d1a' }, plinth: '#140b0c',
    floor: { kind: 'grid', color: '#ff4818', opacity: 0.28 },
  },
  markers: { select: '#ff9442', selectRing: '#ffd08a', legal: '#ff7a33', legalCore: '#ffe6bd', capture: '#ff2b4a', captureRing: '#ff7a8a', hover: '#ffb266', last: '#e85e24', check: '#ff2626' },
  classic: {
    w: { body: { color: '#dfd2c0', roughness: 0.34, metalness: 0.08, clearcoat: 0.5 }, accent: { color: '#ff7b29', roughness: 0.28, metalness: 0.65, clearcoat: 0, emissive: '#e84d18', emissiveIntensity: 0.9 } },
    b: { body: { color: '#21171a', roughness: 0.28, metalness: 0.25, clearcoat: 0.7 }, accent: { color: '#ff3b2f', roughness: 0.28, metalness: 0.55, clearcoat: 0, emissive: '#d92626', emissiveIntensity: 0.85 } },
  },
  sounds: { place: 'place', taken: 'topple' },
  classicCapture: 'topple',
  pulse: '#ff6a26',
};

const SANTUARIO: SceneTheme = {
  id: 'santuario',
  name: 'Santuario mármol',
  tagline: 'Salón gótico iluminado por velas flotantes y luna',
  boardTitle: 'EL SANTUARIO DE MÁRMOL',
  background: '#081112',
  formers: [
    { form: 'rect', intensity: 2.3, color: '#e6f5ef', position: [-4, 5.5, 4], scale: [6, 3, 1] },
    { form: 'rect', intensity: 1.4, color: '#34d399', position: [5, 3, -5], scale: [5, 2, 1] },
    { form: 'rect', intensity: 1.2, color: '#ffe8b8', position: [0, 7, 1], scale: [10, 6, 1] },
    { form: 'ring', intensity: 1.3, color: '#ffd98a', position: [0, 6, 0], scale: 4 },
  ],
  hemisphere: ['#d9eee6', '#102220', 0.62],
  ambient: ['#9dc7bc', 0.22],
  key: { color: '#f3f9f5', intensity: 2.55, position: [-3.5, 11, 6.5] },
  rim: { color: '#34d399', intensity: 1.15, position: [4, 5, -9] },
  accents: [
    { kind: 'fire', color: '#ffd078', base: 8.5, position: [-6.0, 2.8, 2.2] },
    { kind: 'fire', color: '#ffd078', base: 8.5, position: [6.0, 2.8, -2.2] },
  ],
  board: {
    kind: 'marble', roughness: 0.42, metalness: 0.08, emissive: 0,
    frame: { roughness: 0.52, metalness: 0.22, emissive: 0 },
    sides: '#172725', lip: { color: '#c49d56', metalness: 0.82, roughness: 0.28 }, plinth: '#101d1c',
    floor: { kind: 'stone', color: '#0c1716' },
  },
  markers: { select: '#34d399', selectRing: '#a7f3d0', legal: '#52e0aa', legalCore: '#e6fff4', capture: '#e04f4f', captureRing: '#ff9494', hover: '#7eeec0', last: '#2ea87e', check: '#f03e3e' },
  classic: {
    w: { body: { color: '#eef2ee', roughness: 0.28, metalness: 0.04, clearcoat: 0.7 }, accent: { color: '#d4af64', roughness: 0.26, metalness: 0.88, clearcoat: 0 } },
    b: { body: { color: '#1b3430', roughness: 0.26, metalness: 0.12, clearcoat: 0.72 }, accent: { color: '#45dba4', roughness: 0.3, metalness: 0.55, clearcoat: 0, emissive: '#1e8a64', emissiveIntensity: 0.5 } },
  },
  sounds: { place: 'place', taken: 'topple' },
  classicCapture: 'topple',
  pulse: null,
};

export const SCENES: Readonly<Record<SceneId, SceneTheme>> = { reino: REINO, orbital: ORBITAL, cripta: CRIPTA, santuario: SANTUARIO };
