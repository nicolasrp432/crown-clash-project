import { catalog } from '../catalog';
import type { Color } from 'chess.js';

/**
 * Scenes (F13 + ADR-0010 chunky_toy_3d_game_art): floating chunky 3D beveled block diorama islands
 * set against a deep navy studio backdrop (#0B1230) with soft three-point studio lighting.
 * Stable scene IDs keep full compatibility with profiles, saved matches and tests.
 */
export type ClassicFinish = { color: string; roughness: number; metalness: number; clearcoat: number; emissive?: string; emissiveIntensity?: number };
export type ClassicPalette = Record<Color, { body: ClassicFinish; accent: ClassicFinish }>;

/** Glossy candy-clay & beveled gold classic set for the chunky_toy_3d_game_art look. */
export const WOOD_PALETTE: ClassicPalette = {
  w: { body: { color: '#F7E7C8', roughness: 0.28, metalness: 0.02, clearcoat: 0.72 }, accent: { color: '#E8A92E', roughness: 0.22, metalness: 0.82, clearcoat: 0.5 } },
  b: { body: { color: '#3A5FC0', roughness: 0.26, metalness: 0.06, clearcoat: 0.78 }, accent: { color: '#2F8BFF', roughness: 0.22, metalness: 0.55, clearcoat: 0.6, emissive: '#1D62D8', emissiveIntensity: 0.28 } },
};

export type SceneId = keyof typeof SCENES;
export type Biome = 'reino' | 'orbital' | 'cripta' | 'santuario' | 'nexo';

export function defineScene<Id extends string>(data: SceneTheme & { id: Id }) {
  return data;
}

type Light = { color: string; intensity: number; position: [number, number, number] };
type Former = { form: 'rect' | 'ring'; color: string; intensity: number; position: [number, number, number]; scale: number | [number, number, number] };

export type DioramaLook = {
  /** Top beveled block colour for light squares (h1, etc.). */
  lightTile: string;
  /** Subtle secondary light tile hue for handcrafted organic variety. */
  lightTileAlt: string;
  /** Top beveled block colour for dark squares (a1, etc.). */
  darkTile: string;
  /** Subtle secondary dark tile hue for handcrafted organic variety. */
  darkTileAlt: string;
  /** Middle cross-section soil/rock/ice/magma layer visible under the top cap. */
  subLayerA: string;
  /** Lower cross-section stone/bedrock layer at the bottom of the floating island. */
  subLayerB: string;
  /** Glossy beveled outer frame bezel holding the 8x8 island and coordinates. */
  frameColor: string;
  /** Beveled gold / neon accent band wrapping the island base. */
  accentBand: string;
  /** Emissive colour on the accent band / crevices (optional). */
  accentEmissive?: string;
  /** Coordinate lettering color on the beveled bezel. */
  coordColor: string;
  /** Top tile finish (glossy candy plastic / clay). */
  tileRoughness: number;
  tileClearcoat: number;
  tileMetalness: number;
  /** Subtle emissive glow on dark tiles (used by lava/nexus seams). */
  darkEmissive?: string;
  darkEmissiveIntensity?: number;
  /** Soft glowing studio halo underneath the floating island. */
  underGlow: string;
};

export type SceneTheme = {
  id: string;
  biome: Biome;
  shortName: string;
  name: string;
  tagline: string;
  boardTitle: string;
  background: string;
  formers: Former[];
  hemisphere: [string, string, number];
  ambient: [string, number];
  key: Light;
  rim: Light;
  accents: { kind: 'fire' | 'beacon'; color: string; base: number; position: [number, number, number] }[];
  board: {
    kind: 'stone' | 'deck' | 'volcanic' | 'marble' | 'nexus';
    roughness: number; metalness: number; emissive: number;
    frame: { roughness: number; metalness: number; emissive: number };
    sides: string; lip: { color: string; metalness: number; roughness: number; emissive?: string }; plinth: string;
    floor: { kind: 'stone'; color: string } | { kind: 'grid'; color: string; opacity: number };
  };
  diorama: DioramaLook;
  markers: { select: string; selectRing: string; legal: string; legalCore: string; capture: string; captureRing: string; hover: string; last: string; check: string };
  classic: ClassicPalette;
  sounds: { place: 'place' | 'dock'; taken: 'topple' | 'derez' };
  classicCapture: 'topple' | 'derez';
  pulse: string | null;
};

/** Soft studio three-point Lightformers shared as the signature glossy toy-diorama look. */
const STUDIO_FORMERS = (warmTint: string, coolRim: string, ringTint: string): Former[] => [
  { form: 'rect', intensity: 2.6, color: warmTint, position: [-5, 7, 5], scale: [8, 4.5, 1] },
  { form: 'rect', intensity: 1.9, color: coolRim, position: [6, 4.5, -6], scale: [6, 3.5, 1] },
  { form: 'rect', intensity: 1.5, color: '#EEF4FF', position: [0, 9.5, 1], scale: [12, 7, 1] },
  { form: 'ring', intensity: 1.4, color: ringTint, position: [0, 7, 0], scale: 4.5 },
];

const REINO = defineScene({
  id: 'reino', biome: 'reino', shortName: 'Pradera',
  name: 'Pradera del Reino',
  tagline: 'Isla diorama de pradera, arena cálida y torres de castillo',
  boardTitle: 'PRADERA DEL REINO',
  background: '#0B1230',
  formers: STUDIO_FORMERS('#FFF5E0', '#7AB4FF', '#FFE39E'),
  hemisphere: ['#FFF5E6', '#1B2A4A', 0.68],
  ambient: ['#A8C2F0', 0.22],
  key: { color: '#FFF2DC', intensity: 2.25, position: [-5.5, 12.5, 7.5] },
  rim: { color: '#5DAEFF', intensity: 1.45, position: [6.0, 6.5, -9.5] },
  accents: [
    { kind: 'fire', color: '#FFB84D', base: 4.5, position: [-5.6, 2.2, -5.2] },
    { kind: 'fire', color: '#FFB84D', base: 4.5, position: [5.6, 2.2, -5.2] },
  ],
  board: {
    kind: 'stone', roughness: 0.34, metalness: 0.04, emissive: 0,
    frame: { roughness: 0.42, metalness: 0.08, emissive: 0 },
    sides: '#8A5A3C', lip: { color: '#E8A92E', metalness: 0.72, roughness: 0.24 }, plinth: '#4A3832',
    floor: { kind: 'stone', color: '#0B1230' },
  },
  diorama: {
    lightTile: '#FCE7C3',
    lightTileAlt: '#F6DCAC',
    darkTile: '#4CA816',
    darkTileAlt: '#409412',
    subLayerA: '#8A5A3C',
    subLayerB: '#5A4136',
    frameColor: '#6C4730',
    accentBand: '#E8A92E',
    coordColor: '#FFF4D6',
    tileRoughness: 0.28,
    tileClearcoat: 0.72,
    tileMetalness: 0.02,
    underGlow: '#2F8BFF',
  },
  markers: { select: '#FFD25A', selectRing: '#FFF1A8', legal: '#FFE066', legalCore: '#FFFFFF', capture: '#D9534F', captureRing: '#FF8A84', hover: '#FFE89E', last: '#E8A92E', check: '#FF3B4F' },
  classic: WOOD_PALETTE,
  sounds: { place: 'place', taken: 'topple' },
  classicCapture: 'topple',
  pulse: null,
});

const ORBITAL = defineScene({
  id: 'orbital', biome: 'orbital', shortName: 'Base Lunar',
  name: 'Base Lunar',
  tagline: 'Plataforma lunar de porcelana, azul real y cúpulas espaciales',
  boardTitle: 'BASE LUNAR ORBITAL',
  background: '#0B1230',
  formers: STUDIO_FORMERS('#F0F7FF', '#2F8BFF', '#8CD2FF'),
  hemisphere: ['#E8F2FF', '#1C2C54', 0.9],
  ambient: ['#B5CEFF', 0.3],
  key: { color: '#F5FAFF', intensity: 2.65, position: [-5.5, 12.5, 7.5] },
  rim: { color: '#4CA6FF', intensity: 1.6, position: [6.0, 6.5, -9.5] },
  accents: [
    { kind: 'beacon', color: '#2F8BFF', base: 6.5, position: [-5.8, 2.0, -5.0] },
    { kind: 'beacon', color: '#78C8FF', base: 5.5, position: [5.8, 2.0, -5.0] },
  ],
  board: {
    kind: 'deck', roughness: 0.24, metalness: 0.16, emissive: 0.55,
    frame: { roughness: 0.3, metalness: 0.35, emissive: 0.8 },
    sides: '#31456E', lip: { color: '#2F8BFF', metalness: 0.45, roughness: 0.22, emissive: '#2F8BFF' }, plinth: '#1B2A4A',
    floor: { kind: 'grid', color: '#2F8BFF', opacity: 0.16 },
  },
  diorama: {
    lightTile: '#F4F8FF',
    lightTileAlt: '#E8EFFC',
    darkTile: '#2649A8',
    darkTileAlt: '#1E3F99',
    subLayerA: '#55698F',
    subLayerB: '#28385E',
    frameColor: '#25365E',
    accentBand: '#2F8BFF',
    accentEmissive: '#2F8BFF',
    coordColor: '#DDF0FF',
    tileRoughness: 0.2,
    tileClearcoat: 0.88,
    tileMetalness: 0.12,
    underGlow: '#2F8BFF',
  },
  markers: { select: '#2F8BFF', selectRing: '#A8DCFF', legal: '#54B4FF', legalCore: '#FFFFFF', capture: '#FF4F7B', captureRing: '#FF9BB8', hover: '#9FD6FF', last: '#2F8BFF', check: '#FF3B4F' },
  classic: {
    w: { body: { color: '#F4F8FF', roughness: 0.2, metalness: 0.08, clearcoat: 0.92 }, accent: { color: '#E8A92E', roughness: 0.2, metalness: 0.82, clearcoat: 0.5 } },
    b: { body: { color: '#2F52B8', roughness: 0.22, metalness: 0.22, clearcoat: 0.88 }, accent: { color: '#5FD6FF', roughness: 0.2, metalness: 0.35, clearcoat: 0.6, emissive: '#2F8BFF', emissiveIntensity: 1.2 } },
  },
  sounds: { place: 'dock', taken: 'derez' },
  classicCapture: 'derez',
  pulse: '#2F8BFF',
});

const CRIPTA = defineScene({
  id: 'cripta', biome: 'cripta', shortName: 'Volcán',
  name: 'Volcán de Lava',
  tagline: 'Isla volcánica con bloques de basalto y cascadas de magma brillante',
  boardTitle: 'VOLCÁN DE LAVA',
  background: '#0B1230',
  formers: STUDIO_FORMERS('#FFE2C4', '#FF784F', '#FFB84D'),
  hemisphere: ['#FFE6D4', '#2A1D3D', 0.85],
  ambient: ['#D9A6A0', 0.26],
  key: { color: '#FFEBD6', intensity: 2.65, position: [-5.5, 12.5, 7.5] },
  rim: { color: '#FF7043', intensity: 1.55, position: [6.0, 6.0, -9.5] },
  accents: [
    { kind: 'fire', color: '#FF6B2B', base: 8.5, position: [-5.6, 2.2, -5.2] },
    { kind: 'fire', color: '#FF9A3C', base: 8.5, position: [5.6, 2.2, -5.2] },
  ],
  board: {
    kind: 'volcanic', roughness: 0.32, metalness: 0.08, emissive: 0.45,
    frame: { roughness: 0.4, metalness: 0.16, emissive: 0 },
    sides: '#423347', lip: { color: '#FF7D3B', metalness: 0.32, roughness: 0.24, emissive: '#FF5A26' }, plinth: '#261C2E',
    floor: { kind: 'stone', color: '#0B1230' },
  },
  diorama: {
    lightTile: '#FFCA85',
    lightTileAlt: '#F8BC70',
    darkTile: '#2E233D',
    darkTileAlt: '#251B33',
    subLayerA: '#6E3B4A',
    subLayerB: '#31233B',
    frameColor: '#3A2E47',
    accentBand: '#FF7B2E',
    accentEmissive: '#FF5E1F',
    coordColor: '#FFE8C7',
    tileRoughness: 0.26,
    tileClearcoat: 0.78,
    tileMetalness: 0.06,
    darkEmissive: '#2E110C',
    darkEmissiveIntensity: 0.22,
    underGlow: '#FF6A2E',
  },
  markers: { select: '#FFB84D', selectRing: '#FFE6A3', legal: '#FF9442', legalCore: '#FFF5D6', capture: '#FF3B5C', captureRing: '#FF94A8', hover: '#FFD08A', last: '#FF7A33', check: '#FF2E43' },
  classic: {
    w: { body: { color: '#FCE8CE', roughness: 0.26, metalness: 0.04, clearcoat: 0.75 }, accent: { color: '#FF8C32', roughness: 0.22, metalness: 0.72, clearcoat: 0.4 } },
    b: { body: { color: '#3B2F4A', roughness: 0.24, metalness: 0.14, clearcoat: 0.82 }, accent: { color: '#FF5238', roughness: 0.22, metalness: 0.5, clearcoat: 0.4, emissive: '#FF4524', emissiveIntensity: 0.65 } },
  },
  sounds: { place: 'place', taken: 'topple' },
  classicCapture: 'topple',
  pulse: '#FF7B2E',
});

const SANTUARIO = defineScene({
  id: 'santuario', biome: 'santuario', shortName: 'Invierno',
  name: 'Santuario Invernal',
  tagline: 'Isla nevada con bloques de hielo azul, pinos e iglú encantado',
  boardTitle: 'SANTUARIO INVERNAL',
  background: '#0B1230',
  formers: STUDIO_FORMERS('#FFFFFF', '#6BC4FF', '#B5E4FF'),
  hemisphere: ['#E8F4FF', '#1C366B', 0.72],
  ambient: ['#B5D8FF', 0.24],
  key: { color: '#F7FBFF', intensity: 2.2, position: [-5.5, 12.5, 7.5] },
  rim: { color: '#45AEFF', intensity: 1.5, position: [6.0, 6.5, -9.5] },
  accents: [
    { kind: 'fire', color: '#FFD278', base: 4.5, position: [-5.6, 2.2, -5.2] },
    { kind: 'fire', color: '#FFD278', base: 4.5, position: [5.6, 2.2, -5.2] },
  ],
  board: {
    kind: 'marble', roughness: 0.24, metalness: 0.04, emissive: 0,
    frame: { roughness: 0.34, metalness: 0.12, emissive: 0 },
    sides: '#2D67BA', lip: { color: '#8CD8FF', metalness: 0.4, roughness: 0.22 }, plinth: '#1C3F7A',
    floor: { kind: 'stone', color: '#0B1230' },
  },
  diorama: {
    lightTile: '#F8FBFF',
    lightTileAlt: '#EEF5FF',
    darkTile: '#227CE0',
    darkTileAlt: '#1A6ED1',
    subLayerA: '#2D6EC8',
    subLayerB: '#1E4387',
    frameColor: '#25529E',
    accentBand: '#9EE0FF',
    coordColor: '#FFFFFF',
    tileRoughness: 0.2,
    tileClearcoat: 0.88,
    tileMetalness: 0.02,
    underGlow: '#4BB4FF',
  },
  markers: { select: '#FFD55E', selectRing: '#FFF4B8', legal: '#4CE0B3', legalCore: '#FFFFFF', capture: '#FF4F64', captureRing: '#FF9AA8', hover: '#A6E1FF', last: '#2F8BFF', check: '#FF364E' },
  classic: {
    w: { body: { color: '#F7FAFF', roughness: 0.2, metalness: 0.04, clearcoat: 0.88 }, accent: { color: '#E8A92E', roughness: 0.2, metalness: 0.85, clearcoat: 0.5 } },
    b: { body: { color: '#244A99', roughness: 0.22, metalness: 0.1, clearcoat: 0.85 }, accent: { color: '#7CE4FF', roughness: 0.2, metalness: 0.45, clearcoat: 0.6, emissive: '#38B6FF', emissiveIntensity: 0.45 } },
  },
  sounds: { place: 'place', taken: 'topple' },
  classicCapture: 'topple',
  pulse: null,
});

const NEXO = defineScene({
  id: 'nexo', biome: 'nexo', shortName: 'Nexo',
  name: 'Isla del Nexo',
  tagline: 'Mármol, faroles y un palacio suspendido sobre las nubes',
  boardTitle: 'ISLA DEL NEXO',
  background: '#0B1230',
  formers: STUDIO_FORMERS('#FFF7E6', '#8CCEFF', '#FFE2A4'),
  hemisphere: ['#F5F7FF', '#1E3066', 0.79],
  ambient: ['#E0E7FF', 0.26],
  key: { color: '#FFF1D6', intensity: 2.5, position: [-5.5, 12.5, 7.5] },
  rim: { color: '#8ABFFF', intensity: 1.2, position: [6.0, 6.5, -9.5] },
  accents: [
    { kind: 'beacon', color: '#44FFD5', base: 5.5, position: [-5.8, 2.2, -5.0] },
    { kind: 'beacon', color: '#FFDA97', base: 6, position: [5.8, 2.2, -5.0] },
  ],
  board: {
    kind: 'nexus', roughness: 0.24, metalness: 0.12, emissive: 0.55,
    frame: { roughness: 0.3, metalness: 0.3, emissive: 0 },
    sides: '#1D3366', lip: { color: '#E8A92E', metalness: 0.72, roughness: 0.22, emissive: '#2CE8A8' }, plinth: '#132147',
    floor: { kind: 'grid', color: '#2CE8A8', opacity: 0.14 },
  },
  diorama: {
    lightTile: '#E8CFA5',
    lightTileAlt: '#F0D8B8',
    darkTile: '#075341',
    darkTileAlt: '#126254',
    subLayerA: '#182957',
    subLayerB: '#0C1636',
    frameColor: '#101D43',
    accentBand: '#EABC72',
    coordColor: '#FFE6AF',
    tileRoughness: 0.35,
    tileClearcoat: 0.42,
    tileMetalness: 0.06,
    underGlow: '#43BCEE',
  },
  markers: { select: '#2CE8A8', selectRing: '#B3FFE2', legal: '#45C4FF', legalCore: '#FFFFFF', capture: '#FF4B64', captureRing: '#FF96A8', hover: '#94FFD4', last: '#E8A92E', check: '#FF364E' },
  classic: {
    w: { body: { color: '#F9F2DF', roughness: 0.2, metalness: 0.08, clearcoat: 0.9 }, accent: { color: '#E8A92E', roughness: 0.2, metalness: 0.8, clearcoat: 0.5 } },
    b: { body: { color: '#1F3B7A', roughness: 0.22, metalness: 0.18, clearcoat: 0.9 }, accent: { color: '#2CE8A8', roughness: 0.2, metalness: 0.5, clearcoat: 0.5, emissive: '#20D896', emissiveIntensity: 0.75 } },
  },
  sounds: { place: 'dock', taken: 'derez' },
  classicCapture: 'derez',
  pulse: '#2CE8A8',
});

export const { byId: SCENES, ids: SCENE_IDS } = catalog(REINO, ORBITAL, CRIPTA, SANTUARIO, NEXO);
