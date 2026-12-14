import type { Color, PieceSymbol } from 'chess.js';
import type { ArmyPack, ArmyPackId, CharacterAsset, CharacterManifest, FactionVisual, UpcomingPack } from './types';

// Medieval pack manifests (default, zero extra download when playing medieval).
import pawnManifest from '../scene/characters/pawn.manifest.json';
import kingManifest from '../scene/characters/king.manifest.json';
import queenManifest from '../scene/characters/queen.manifest.json';
import bishopManifest from '../scene/characters/bishop.manifest.json';
import knightManifest from '../scene/characters/knight.manifest.json';
import rookManifest from '../scene/characters/rook.manifest.json';

// Orbital Sci-Fi Mechs pack manifests (CC-202, GLBs loaded on demand from /models/orbital/*.glb).
import orbitalPawnManifest from '../scene/characters/orbital/pawn.manifest.json';
import orbitalKingManifest from '../scene/characters/orbital/king.manifest.json';
import orbitalQueenManifest from '../scene/characters/orbital/queen.manifest.json';
import orbitalBishopManifest from '../scene/characters/orbital/bishop.manifest.json';
import orbitalKnightManifest from '../scene/characters/orbital/knight.manifest.json';
import orbitalRookManifest from '../scene/characters/orbital/rook.manifest.json';

// Infernal Flaming Skeletons pack manifests (CC-212, GLBs loaded on demand from /models/infernal/*.glb).
import infernalPawnManifest from '../scene/characters/infernal/pawn.manifest.json';
import infernalKingManifest from '../scene/characters/infernal/king.manifest.json';
import infernalQueenManifest from '../scene/characters/infernal/queen.manifest.json';
import infernalBishopManifest from '../scene/characters/infernal/bishop.manifest.json';
import infernalKnightManifest from '../scene/characters/infernal/knight.manifest.json';
import infernalRookManifest from '../scene/characters/infernal/rook.manifest.json';

// Monumental Stone Statues pack manifests (CC-212, Wizard's Chess inspired, /models/monumental/*.glb).
import monumentalPawnManifest from '../scene/characters/monumental/pawn.manifest.json';
import monumentalKingManifest from '../scene/characters/monumental/king.manifest.json';
import monumentalQueenManifest from '../scene/characters/monumental/queen.manifest.json';
import monumentalBishopManifest from '../scene/characters/monumental/bishop.manifest.json';
import monumentalKnightManifest from '../scene/characters/monumental/knight.manifest.json';
import monumentalRookManifest from '../scene/characters/monumental/rook.manifest.json';

export const BOARD_SCALE = 1.12;

export const ARMY_PACK_IDS: readonly ArmyPackId[] = ['medieval', 'orbital', 'infernal', 'monumental'];

const MEDIEVAL_PACK: ArmyPack = {
  id: 'medieval',
  name: 'Reino Medieval',
  tagline: 'Caballeros de marfil y orden arcana con acero, piedra y runas',
  styleTag: 'Fantasía',
  shaderProfile: 'standard-pbr',
  vfxProfile: { sparkTone: 'steel', dissolveMode: 'motes' },
  sfxProfile: 'medieval',
  factions: {
    w: {
      name: 'Reino de Marfil',
      shortName: 'Marfil',
      swatch: '#e8c47a',
      arcaneLight: '#ffd27a',
      trailColor: '#fff0d0',
      palette: {},
    },
    b: {
      name: 'Orden Arcana',
      shortName: 'Arcana',
      swatch: '#46c6cf',
      arcaneLight: '#5fe3ea',
      trailColor: '#d9fbff',
      palette: {
        CC_Armor: { color: '#7d94aa', metalness: 0.62, roughness: 0.34 },
        CC_Trim: { color: '#c4ccd4', metalness: 0.95, roughness: 0.28 },
        CC_Cloth: { color: '#1f7d86', roughness: 0.8 },
        CC_Leather: { color: '#2a2b33', roughness: 0.62 },
        CC_Wood: { color: '#3a302b', roughness: 0.72 },
        CC_Base: { color: '#1c222c', roughness: 0.78 },
        CC_Skin: { color: '#e0c3b2', roughness: 0.58 },
        CC_Fur: { color: '#b9c0ca', roughness: 0.9 },
        CC_Hair: { color: '#23252e', roughness: 0.85 },
        CC_Gem: { color: '#1f9fb0', roughness: 0.12 },
        CC_Pearl: { color: '#c9d6df', roughness: 0.22 },
        CC_Linen: { color: '#1d2536', roughness: 0.85 },
        CC_Glow: { color: '#5fe3ea', roughness: 0.3 },
        CC_Coat: { color: '#2a2c34', roughness: 0.58 },
        CC_Stone: { color: '#616c7c', roughness: 0.86 },
      },
    },
  },
  assets: {
    p: { url: '/models/pawn.glb', manifest: pawnManifest as CharacterManifest, scale: BOARD_SCALE },
    k: { url: '/models/king.glb', manifest: kingManifest as CharacterManifest, scale: BOARD_SCALE },
    q: { url: '/models/queen.glb', manifest: queenManifest as CharacterManifest, scale: BOARD_SCALE },
    b: { url: '/models/bishop.glb', manifest: bishopManifest as CharacterManifest, scale: BOARD_SCALE },
    n: { url: '/models/knight.glb', manifest: knightManifest as CharacterManifest, scale: BOARD_SCALE },
    r: { url: '/models/rook.glb', manifest: rookManifest as CharacterManifest, scale: BOARD_SCALE },
  },
};

const ORBITAL_PACK: ArmyPack = {
  id: 'orbital',
  name: 'Mechas Orbitales',
  tagline: 'Exoesqueletos de titanio, escudos de energía y hojas de plasma',
  styleTag: 'Sci-Fi',
  shaderProfile: 'orbital-tech',
  vfxProfile: { sparkTone: 'plasma', dissolveMode: 'derez' },
  sfxProfile: 'scifi',
  factions: {
    w: {
      name: 'Vanguardia Solar',
      shortName: 'Solar',
      swatch: '#4be4ff',
      arcaneLight: '#3fe0ff',
      trailColor: '#7af0ff',
      palette: {
        CC_Armor: { color: '#e6edf6', metalness: 0.65, roughness: 0.22 },
        CC_Trim: { color: '#a8bdd4', metalness: 0.94, roughness: 0.18 },
        CC_Cloth: { color: '#2258a8', metalness: 0.35, roughness: 0.34 },
        CC_Dark: { color: '#1a2230', metalness: 0.5, roughness: 0.42 },
        CC_Steel: { color: '#9aa8ba', metalness: 0.95, roughness: 0.22 },
        CC_Base: { color: '#1c2434', metalness: 0.55, roughness: 0.38 },
        CC_Glow: { color: '#3fe0ff', roughness: 0.18, emissive: '#3fe0ff', emissiveIntensity: 2.2 },
      },
    },
    b: {
      name: 'Legión Ónix',
      shortName: 'Ónix',
      swatch: '#ff429e',
      arcaneLight: '#ff3b9a',
      trailColor: '#ff78bd',
      palette: {
        CC_Armor: { color: '#2b3242', metalness: 0.78, roughness: 0.26 },
        CC_Trim: { color: '#78849a', metalness: 0.95, roughness: 0.2 },
        CC_Cloth: { color: '#6b1d4a', metalness: 0.4, roughness: 0.36 },
        CC_Dark: { color: '#11151f', metalness: 0.55, roughness: 0.44 },
        CC_Steel: { color: '#586274', metalness: 0.95, roughness: 0.25 },
        CC_Base: { color: '#121622', metalness: 0.6, roughness: 0.38 },
        CC_Glow: { color: '#ff3b9a', roughness: 0.18, emissive: '#ff3b9a', emissiveIntensity: 2.2 },
      },
    },
  },
  assets: {
    p: { url: '/models/orbital/pawn.glb', manifest: orbitalPawnManifest as CharacterManifest, scale: BOARD_SCALE },
    k: { url: '/models/orbital/king.glb', manifest: orbitalKingManifest as CharacterManifest, scale: BOARD_SCALE },
    q: { url: '/models/orbital/queen.glb', manifest: orbitalQueenManifest as CharacterManifest, scale: BOARD_SCALE },
    b: { url: '/models/orbital/bishop.glb', manifest: orbitalBishopManifest as CharacterManifest, scale: BOARD_SCALE },
    n: { url: '/models/orbital/knight.glb', manifest: orbitalKnightManifest as CharacterManifest, scale: BOARD_SCALE },
    r: { url: '/models/orbital/rook.glb', manifest: orbitalRookManifest as CharacterManifest, scale: BOARD_SCALE },
  },
};

const INFERNAL_PACK: ArmyPack = {
  id: 'infernal',
  name: 'Legión Infernal',
  tagline: 'Esqueletos en llamas, acero forjado y fuego espectral',
  styleTag: 'Oscuro',
  shaderProfile: 'emissive-fire',
  vfxProfile: { sparkTone: 'fire', dissolveMode: 'motes' },
  sfxProfile: 'medieval',
  factions: {
    w: {
      name: 'Legión Brasa',
      shortName: 'Brasa',
      swatch: '#ff6e24',
      arcaneLight: '#ff7326',
      trailColor: '#ffaa55',
      palette: {
        CC_Armor: { color: '#dfd2bc', metalness: 0.06, roughness: 0.66 },
        CC_Trim: { color: '#9c6230', metalness: 0.85, roughness: 0.42 },
        CC_Cloth: { color: '#741612', roughness: 0.86 },
        CC_Dark: { color: '#1b161a', metalness: 0.58, roughness: 0.5 },
        CC_Steel: { color: '#7e767c', metalness: 0.92, roughness: 0.34 },
        CC_Base: { color: '#181416', metalness: 0.16, roughness: 0.82 },
        CC_Glow: { color: '#ff6e1f', roughness: 0.2, emissive: '#ff5d12', emissiveIntensity: 2.35 },
      },
    },
    b: {
      name: 'Horda Espectral',
      shortName: 'Espectro',
      swatch: '#38e8ff',
      arcaneLight: '#38e8ff',
      trailColor: '#8df4ff',
      palette: {
        CC_Armor: { color: '#8a92a4', metalness: 0.12, roughness: 0.64 },
        CC_Trim: { color: '#4c5f78', metalness: 0.86, roughness: 0.38 },
        CC_Cloth: { color: '#133246', roughness: 0.86 },
        CC_Dark: { color: '#10141d', metalness: 0.62, roughness: 0.48 },
        CC_Steel: { color: '#617084', metalness: 0.92, roughness: 0.32 },
        CC_Base: { color: '#10141c', metalness: 0.18, roughness: 0.8 },
        CC_Glow: { color: '#38e8ff', roughness: 0.2, emissive: '#22d8f8', emissiveIntensity: 2.35 },
      },
    },
  },
  assets: {
    p: { url: '/models/infernal/pawn.glb', manifest: infernalPawnManifest as CharacterManifest, scale: BOARD_SCALE },
    k: { url: '/models/infernal/king.glb', manifest: infernalKingManifest as CharacterManifest, scale: BOARD_SCALE },
    q: { url: '/models/infernal/queen.glb', manifest: infernalQueenManifest as CharacterManifest, scale: BOARD_SCALE },
    b: { url: '/models/infernal/bishop.glb', manifest: infernalBishopManifest as CharacterManifest, scale: BOARD_SCALE },
    n: { url: '/models/infernal/knight.glb', manifest: infernalKnightManifest as CharacterManifest, scale: BOARD_SCALE },
    r: { url: '/models/infernal/rook.glb', manifest: infernalRookManifest as CharacterManifest, scale: BOARD_SCALE },
  },
};

const MONUMENTAL_PACK: ArmyPack = {
  id: 'monumental',
  name: 'Piedra Monumental',
  tagline: 'Estatuas góticas esculpidas en mármol y basalto encantado',
  styleTag: 'Épico',
  shaderProfile: 'monumental-stone',
  vfxProfile: { sparkTone: 'stone', dissolveMode: 'motes' },
  sfxProfile: 'medieval',
  factions: {
    w: {
      name: 'Mármol Blanco',
      shortName: 'Mármol',
      swatch: '#e8dfc8',
      arcaneLight: '#ffd978',
      trailColor: '#fff1c2',
      palette: {
        CC_Armor: { color: '#e4ddd0', metalness: 0.04, roughness: 0.6 },
        CC_Trim: { color: '#c69e52', metalness: 0.82, roughness: 0.36 },
        CC_Cloth: { color: '#cbc2b2', roughness: 0.74 },
        CC_Dark: { color: '#6e685f', metalness: 0.1, roughness: 0.7 },
        CC_Steel: { color: '#bab4aa', metalness: 0.26, roughness: 0.46 },
        CC_Base: { color: '#454038', metalness: 0.06, roughness: 0.78 },
        CC_Glow: { color: '#ffd978', roughness: 0.26, emissive: '#ffca54', emissiveIntensity: 1.55 },
      },
    },
    b: {
      name: 'Basalto Negro',
      shortName: 'Basalto',
      swatch: '#34d399',
      arcaneLight: '#34d399',
      trailColor: '#8ef5cb',
      palette: {
        CC_Armor: { color: '#39404a', metalness: 0.08, roughness: 0.58 },
        CC_Trim: { color: '#9ca8b8', metalness: 0.84, roughness: 0.34 },
        CC_Cloth: { color: '#262c34', roughness: 0.74 },
        CC_Dark: { color: '#171b21', metalness: 0.14, roughness: 0.68 },
        CC_Steel: { color: '#586170', metalness: 0.32, roughness: 0.44 },
        CC_Base: { color: '#15191f', metalness: 0.08, roughness: 0.78 },
        CC_Glow: { color: '#34d399', roughness: 0.24, emissive: '#22c58b', emissiveIntensity: 1.75 },
      },
    },
  },
  assets: {
    p: { url: '/models/monumental/pawn.glb', manifest: monumentalPawnManifest as CharacterManifest, scale: BOARD_SCALE },
    k: { url: '/models/monumental/king.glb', manifest: monumentalKingManifest as CharacterManifest, scale: BOARD_SCALE },
    q: { url: '/models/monumental/queen.glb', manifest: monumentalQueenManifest as CharacterManifest, scale: BOARD_SCALE },
    b: { url: '/models/monumental/bishop.glb', manifest: monumentalBishopManifest as CharacterManifest, scale: BOARD_SCALE },
    n: { url: '/models/monumental/knight.glb', manifest: monumentalKnightManifest as CharacterManifest, scale: BOARD_SCALE },
    r: { url: '/models/monumental/rook.glb', manifest: monumentalRookManifest as CharacterManifest, scale: BOARD_SCALE },
  },
};

export const ARMY_PACKS: Readonly<Record<ArmyPackId, ArmyPack>> = {
  medieval: MEDIEVAL_PACK,
  orbital: ORBITAL_PACK,
  infernal: INFERNAL_PACK,
  monumental: MONUMENTAL_PACK,
};

/** Roadmap slots previewed in the Armory modal — ready to plug into this registry (CC-203). */
export const UPCOMING_PACKS: readonly UpcomingPack[] = [
  { id: 'anime-dojo', name: 'Guerreros Anime', styleTag: 'Cel-Shade', tagline: 'Katanas de relámpago y trazos dinámicos', swatch: ['#ff5e7e', '#38bdf8'] },
  { id: 'vanguard-heroes', name: 'Héroes Cómic', styleTag: 'Original', tagline: 'Arquetipos heroicos con capas y energía cinética', swatch: ['#f59e0b', '#6366f1'] },
  { id: 'mutant-zombies', name: 'Horda Zombi', styleTag: 'Terror', tagline: 'Supervivientes y no-muertos con niebla tóxica', swatch: ['#84cc16', '#3f3f46'] },
];

export function armyPack(id: ArmyPackId = 'medieval'): ArmyPack {
  return ARMY_PACKS[id] ?? MEDIEVAL_PACK;
}

export function factionOf(packId: ArmyPackId, color: Color): FactionVisual {
  return armyPack(packId).factions[color];
}

export function assetFor(packId: ArmyPackId, type: PieceSymbol): CharacterAsset | undefined {
  return armyPack(packId).assets[type];
}

export function isArmyPackId(value: unknown): value is ArmyPackId {
  return typeof value === 'string' && (ARMY_PACK_IDS as readonly string[]).includes(value);
}
