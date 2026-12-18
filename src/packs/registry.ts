import { catalog } from '../catalog';
import { armyEdition, defineArmy } from './define';
import type { Color, PieceSymbol } from 'chess.js';
import type { ArmyPackId, CharacterAsset, CharacterManifest, FactionVisual, UpcomingPack } from './types';

// 1) New Chunky Toy 3D Collection (ADR-0010, 4 packs × 6 pieces = 24 Blender models)
import chunkyKingPawn from '../scene/characters/chunky-kingdom/pawn.manifest.json';
import chunkyKingKing from '../scene/characters/chunky-kingdom/king.manifest.json';
import chunkyKingQueen from '../scene/characters/chunky-kingdom/queen.manifest.json';
import chunkyKingBishop from '../scene/characters/chunky-kingdom/bishop.manifest.json';
import chunkyKingKnight from '../scene/characters/chunky-kingdom/knight.manifest.json';
import chunkyKingRook from '../scene/characters/chunky-kingdom/rook.manifest.json';

import chunkyOrbPawn from '../scene/characters/chunky-orbital/pawn.manifest.json';
import chunkyOrbKing from '../scene/characters/chunky-orbital/king.manifest.json';
import chunkyOrbQueen from '../scene/characters/chunky-orbital/queen.manifest.json';
import chunkyOrbBishop from '../scene/characters/chunky-orbital/bishop.manifest.json';
import chunkyOrbKnight from '../scene/characters/chunky-orbital/knight.manifest.json';
import chunkyOrbRook from '../scene/characters/chunky-orbital/rook.manifest.json';

import chunkyInfPawn from '../scene/characters/chunky-infernal/pawn.manifest.json';
import chunkyInfKing from '../scene/characters/chunky-infernal/king.manifest.json';
import chunkyInfQueen from '../scene/characters/chunky-infernal/queen.manifest.json';
import chunkyInfBishop from '../scene/characters/chunky-infernal/bishop.manifest.json';
import chunkyInfKnight from '../scene/characters/chunky-infernal/knight.manifest.json';
import chunkyInfRook from '../scene/characters/chunky-infernal/rook.manifest.json';

import chunkyMonPawn from '../scene/characters/chunky-monumental/pawn.manifest.json';
import chunkyMonKing from '../scene/characters/chunky-monumental/king.manifest.json';
import chunkyMonQueen from '../scene/characters/chunky-monumental/queen.manifest.json';
import chunkyMonBishop from '../scene/characters/chunky-monumental/bishop.manifest.json';
import chunkyMonKnight from '../scene/characters/chunky-monumental/knight.manifest.json';
import chunkyMonRook from '../scene/characters/chunky-monumental/rook.manifest.json';

import lancerLegend from '../scene/characters/legends/lancer.manifest.json';
import oracleLegend from '../scene/characters/legends/oracle.manifest.json';
import bastionLegend from '../scene/characters/legends/bastion.manifest.json';
import pawnLegend from '../scene/characters/legends/pawn.manifest.json';
import kingLegend from '../scene/characters/legends/king.manifest.json';
import rivalLegend from '../scene/characters/legends/rival.manifest.json';
import knightLegend from '../scene/characters/legends/knight.manifest.json';
import doombotLegend from '../scene/characters/legends/doombot.manifest.json';
import scarletLegend from '../scene/characters/legends/scarlet.manifest.json';
import queenLegend from '../scene/characters/legends/queen.manifest.json';
import bishopLegend from '../scene/characters/legends/bishop.manifest.json';
import rookLegend from '../scene/characters/legends/rook.manifest.json';

// 2) Doomsday Vinyl-Toy Asymmetric pack manifests (CC-225: 6 Heroic Vanguard + 6 Doom Sovereign Legion)
import heroPawnManifest from '../scene/characters/doomsday-heroes/pawn.manifest.json';
import heroKingManifest from '../scene/characters/doomsday-heroes/king.manifest.json';
import heroQueenManifest from '../scene/characters/doomsday-heroes/queen.manifest.json';
import heroBishopManifest from '../scene/characters/doomsday-heroes/bishop.manifest.json';
import heroKnightManifest from '../scene/characters/doomsday-heroes/knight.manifest.json';
import heroRookManifest from '../scene/characters/doomsday-heroes/rook.manifest.json';
import legionPawnManifest from '../scene/characters/doomsday-legion/pawn.manifest.json';
import legionKingManifest from '../scene/characters/doomsday-legion/king.manifest.json';
import legionQueenManifest from '../scene/characters/doomsday-legion/queen.manifest.json';
import legionBishopManifest from '../scene/characters/doomsday-legion/bishop.manifest.json';
import legionKnightManifest from '../scene/characters/doomsday-legion/knight.manifest.json';
import legionRookManifest from '../scene/characters/doomsday-legion/rook.manifest.json';

// 3) Original sculpted editions (preserved intact so players can switch between old & new designs)
import pawnManifest from '../scene/characters/pawn.manifest.json';
import kingManifest from '../scene/characters/king.manifest.json';
import queenManifest from '../scene/characters/queen.manifest.json';
import bishopManifest from '../scene/characters/bishop.manifest.json';
import knightManifest from '../scene/characters/knight.manifest.json';
import rookManifest from '../scene/characters/rook.manifest.json';

import orbitalPawnManifest from '../scene/characters/orbital/pawn.manifest.json';
import orbitalKingManifest from '../scene/characters/orbital/king.manifest.json';
import orbitalQueenManifest from '../scene/characters/orbital/queen.manifest.json';
import orbitalBishopManifest from '../scene/characters/orbital/bishop.manifest.json';
import orbitalKnightManifest from '../scene/characters/orbital/knight.manifest.json';
import orbitalRookManifest from '../scene/characters/orbital/rook.manifest.json';

import infernalPawnManifest from '../scene/characters/infernal/pawn.manifest.json';
import infernalKingManifest from '../scene/characters/infernal/king.manifest.json';
import infernalQueenManifest from '../scene/characters/infernal/queen.manifest.json';
import infernalBishopManifest from '../scene/characters/infernal/bishop.manifest.json';
import infernalKnightManifest from '../scene/characters/infernal/knight.manifest.json';
import infernalRookManifest from '../scene/characters/infernal/rook.manifest.json';

import monumentalPawnManifest from '../scene/characters/monumental/pawn.manifest.json';
import monumentalKingManifest from '../scene/characters/monumental/king.manifest.json';
import monumentalQueenManifest from '../scene/characters/monumental/queen.manifest.json';
import monumentalBishopManifest from '../scene/characters/monumental/bishop.manifest.json';
import monumentalKnightManifest from '../scene/characters/monumental/knight.manifest.json';
import monumentalRookManifest from '../scene/characters/monumental/rook.manifest.json';

export const BOARD_SCALE = 1.12;

const CHUNKY_KINGDOM_PACK = defineArmy({
  id: 'chunky', shortName: 'Reino 3D', emblem: 'castle',
  name: 'Reino Chunky',
  tagline: 'Personajes 3D chunky toy de arcilla, tela tejida y oro biselado',
  styleTag: 'Toy 3D',
  collection: 'toy3d',
  shaderProfile: 'chunky-toy',
  vfxProfile: { sparkTone: 'steel', dissolveMode: 'motes' },
  sfxProfile: 'medieval',
  factions: {
    w: {
      name: 'Reino de Marfil',
      shortName: 'Marfil',
      swatch: '#D9534F',
      arcaneLight: '#FFD25A',
      trailColor: '#FFF0C2',
      palette: {
        CC_Armor: { color: '#F7EFE1', metalness: 0.12, roughness: 0.24 },
        CC_Trim: { color: '#E8A92E', metalness: 0.84, roughness: 0.2 },
        CC_Cloth: { color: '#D9534F', roughness: 0.72 },
        CC_Leather: { color: '#8A5A3C', roughness: 0.42 },
        CC_Wood: { color: '#9C6640', roughness: 0.46 },
        CC_Base: { color: '#F2C48D', roughness: 0.26 },
        CC_Skin: { color: '#E8A58A', roughness: 0.56 },
        CC_Blush: { color: '#E57A6B', roughness: 0.54 },
        CC_Fur: { color: '#FFF7EA', roughness: 0.78 },
        CC_Hair: { color: '#7A4628', roughness: 0.54 },
        CC_Gem: { color: '#2F8BFF', roughness: 0.12 },
        CC_Pearl: { color: '#FFFFFF', roughness: 0.14 },
        CC_Linen: { color: '#FFF4E0', roughness: 0.74 },
        CC_Glow: { color: '#FFD24D', roughness: 0.2, emissive: '#FFB82E', emissiveIntensity: 1.9 },
        CC_Coat: { color: '#F7EFE1', roughness: 0.34 },
        CC_Stone: { color: '#E8DAC2', roughness: 0.34 },
      },
    },
    b: {
      name: 'Orden Arcana',
      shortName: 'Arcana',
      swatch: '#3A5FC0',
      arcaneLight: '#2F8BFF',
      trailColor: '#9ED4FF',
      palette: {
        CC_Armor: { color: '#3A5FC0', metalness: 0.18, roughness: 0.24 },
        CC_Trim: { color: '#E8A92E', metalness: 0.86, roughness: 0.2 },
        CC_Cloth: { color: '#2F8BFF', roughness: 0.72 },
        CC_Leather: { color: '#2B3554', roughness: 0.42 },
        CC_Wood: { color: '#453B48', roughness: 0.46 },
        CC_Base: { color: '#243666', roughness: 0.26 },
        CC_Skin: { color: '#E8A58A', roughness: 0.56 },
        CC_Blush: { color: '#E57A6B', roughness: 0.54 },
        CC_Fur: { color: '#DCE8FF', roughness: 0.78 },
        CC_Hair: { color: '#2B2B30', roughness: 0.52 },
        CC_Gem: { color: '#2F8BFF', roughness: 0.12 },
        CC_Pearl: { color: '#DDF2FF', roughness: 0.14 },
        CC_Linen: { color: '#22366E', roughness: 0.74 },
        CC_Glow: { color: '#2F8BFF', roughness: 0.2, emissive: '#2F8BFF', emissiveIntensity: 2.1 },
        CC_Coat: { color: '#354878', roughness: 0.32 },
        CC_Stone: { color: '#465B8F', roughness: 0.34 },
      },
    },
  },
  assets: {
    p: { url: '/models/chunky-kingdom/pawn.glb', manifest: chunkyKingPawn as CharacterManifest, scale: BOARD_SCALE },
    k: { url: '/models/chunky-kingdom/king.glb', manifest: chunkyKingKing as CharacterManifest, scale: BOARD_SCALE },
    q: { url: '/models/chunky-kingdom/queen.glb', manifest: chunkyKingQueen as CharacterManifest, scale: BOARD_SCALE },
    b: { url: '/models/chunky-kingdom/bishop.glb', manifest: chunkyKingBishop as CharacterManifest, scale: BOARD_SCALE },
    n: { url: '/models/chunky-kingdom/knight.glb', manifest: chunkyKingKnight as CharacterManifest, scale: BOARD_SCALE },
    r: { url: '/models/chunky-kingdom/rook.glb', manifest: chunkyKingRook as CharacterManifest, scale: BOARD_SCALE },
  },
});

const CHUNKY_ORBITAL_PACK = defineArmy({
  id: 'chunky_orbital', shortName: 'Astro 3D', emblem: 'orbit',
  name: 'Astronautas Chunky',
  tagline: 'Cadetes espaciales y bots galácticos con cascos burbuja y plasma',
  styleTag: 'Toy 3D',
  collection: 'toy3d',
  shaderProfile: 'chunky-toy',
  vfxProfile: { sparkTone: 'plasma', dissolveMode: 'derez' },
  sfxProfile: 'scifi',
  factions: {
    w: {
      name: 'Cadetes Estelares',
      shortName: 'Cadetes',
      swatch: '#2F8BFF',
      arcaneLight: '#2F8BFF',
      trailColor: '#8ED6FF',
      palette: {
        CC_Armor: { color: '#F4F8FF', metalness: 0.16, roughness: 0.2 },
        CC_Trim: { color: '#E8A92E', metalness: 0.86, roughness: 0.18 },
        CC_Cloth: { color: '#2F8BFF', roughness: 0.36 },
        CC_Linen: { color: '#E8F1FF', roughness: 0.34 },
        CC_Leather: { color: '#324878', roughness: 0.32 },
        CC_Base: { color: '#E2ECFA', roughness: 0.22 },
        CC_Coat: { color: '#F4F8FF', roughness: 0.22 },
        CC_Stone: { color: '#ECF3FF', roughness: 0.22 },
        CC_Fur: { color: '#CBE4FF', roughness: 0.36 },
        CC_Dark: { color: '#141D36', roughness: 0.12 },
        CC_Glow: { color: '#38D8FF', roughness: 0.16, emissive: '#2F8BFF', emissiveIntensity: 2.2 },
      },
    },
    b: {
      name: 'Bots Galácticos',
      shortName: 'Bots',
      swatch: '#FF4F8B',
      arcaneLight: '#FF4F8B',
      trailColor: '#FFA0C4',
      palette: {
        CC_Armor: { color: '#314B9E', metalness: 0.24, roughness: 0.22 },
        CC_Trim: { color: '#E8A92E', metalness: 0.88, roughness: 0.18 },
        CC_Cloth: { color: '#FF4F8B', roughness: 0.36 },
        CC_Linen: { color: '#243570', roughness: 0.34 },
        CC_Leather: { color: '#1A2448', roughness: 0.32 },
        CC_Base: { color: '#203063', roughness: 0.22 },
        CC_Coat: { color: '#2C428A', roughness: 0.22 },
        CC_Stone: { color: '#2C428A', roughness: 0.22 },
        CC_Fur: { color: '#FF8DB5', roughness: 0.36 },
        CC_Dark: { color: '#10152B', roughness: 0.12 },
        CC_Glow: { color: '#FF5A98', roughness: 0.16, emissive: '#FF3E84', emissiveIntensity: 2.25 },
      },
    },
  },
  assets: {
    p: { url: '/models/chunky-orbital/pawn.glb', manifest: chunkyOrbPawn as CharacterManifest, scale: BOARD_SCALE },
    k: { url: '/models/chunky-orbital/king.glb', manifest: chunkyOrbKing as CharacterManifest, scale: BOARD_SCALE },
    q: { url: '/models/chunky-orbital/queen.glb', manifest: chunkyOrbQueen as CharacterManifest, scale: BOARD_SCALE },
    b: { url: '/models/chunky-orbital/bishop.glb', manifest: chunkyOrbBishop as CharacterManifest, scale: BOARD_SCALE },
    n: { url: '/models/chunky-orbital/knight.glb', manifest: chunkyOrbKnight as CharacterManifest, scale: BOARD_SCALE },
    r: { url: '/models/chunky-orbital/rook.glb', manifest: chunkyOrbRook as CharacterManifest, scale: BOARD_SCALE },
  },
});

const CHUNKY_INFERNAL_PACK = defineArmy({
  id: 'chunky_infernal', shortName: 'Calaveras', emblem: 'flame',
  name: 'Calaveras Chunky',
  tagline: 'Esqueletos caramelo en llamas, cuernos dorados y magma brillante',
  styleTag: 'Toy 3D',
  collection: 'toy3d',
  shaderProfile: 'chunky-toy',
  vfxProfile: { sparkTone: 'fire', dissolveMode: 'motes' },
  sfxProfile: 'medieval',
  factions: {
    w: {
      name: 'Calaveras Brasa',
      shortName: 'Brasas',
      swatch: '#FF7B2E',
      arcaneLight: '#FF8C24',
      trailColor: '#FFD266',
      palette: {
        CC_Armor: { color: '#FAF0DC', metalness: 0.06, roughness: 0.3 },
        CC_Trim: { color: '#E8A92E', metalness: 0.84, roughness: 0.2 },
        CC_Cloth: { color: '#D9534F', roughness: 0.7 },
        CC_Linen: { color: '#612536', roughness: 0.7 },
        CC_Leather: { color: '#63382E', roughness: 0.4 },
        CC_Base: { color: '#F5B56E', roughness: 0.26 },
        CC_Coat: { color: '#FAF0DC', roughness: 0.3 },
        CC_Stone: { color: '#58445E', roughness: 0.32 },
        CC_Fur: { color: '#FF9838', roughness: 0.42 },
        CC_Dark: { color: '#1F1426', roughness: 0.14 },
        CC_Glow: { color: '#FFB834', roughness: 0.16, emissive: '#FF731C', emissiveIntensity: 2.35 },
      },
    },
    b: {
      name: 'Espectros Magma',
      shortName: 'Magma',
      swatch: '#38D4FF',
      arcaneLight: '#2F8BFF',
      trailColor: '#8AE4FF',
      palette: {
        CC_Armor: { color: '#9BAED4', metalness: 0.12, roughness: 0.28 },
        CC_Trim: { color: '#E8A92E', metalness: 0.84, roughness: 0.2 },
        CC_Cloth: { color: '#3A4BA8', roughness: 0.7 },
        CC_Linen: { color: '#242B5E', roughness: 0.7 },
        CC_Leather: { color: '#222645', roughness: 0.4 },
        CC_Base: { color: '#2C2342', roughness: 0.26 },
        CC_Coat: { color: '#6C7DA8', roughness: 0.3 },
        CC_Stone: { color: '#32294A', roughness: 0.32 },
        CC_Fur: { color: '#58C4FF', roughness: 0.42 },
        CC_Dark: { color: '#121324', roughness: 0.14 },
        CC_Glow: { color: '#45D6FF', roughness: 0.16, emissive: '#2F8BFF', emissiveIntensity: 2.35 },
      },
    },
  },
  assets: {
    p: { url: '/models/chunky-infernal/pawn.glb', manifest: chunkyInfPawn as CharacterManifest, scale: BOARD_SCALE },
    k: { url: '/models/chunky-infernal/king.glb', manifest: chunkyInfKing as CharacterManifest, scale: BOARD_SCALE },
    q: { url: '/models/chunky-infernal/queen.glb', manifest: chunkyInfQueen as CharacterManifest, scale: BOARD_SCALE },
    b: { url: '/models/chunky-infernal/bishop.glb', manifest: chunkyInfBishop as CharacterManifest, scale: BOARD_SCALE },
    n: { url: '/models/chunky-infernal/knight.glb', manifest: chunkyInfKnight as CharacterManifest, scale: BOARD_SCALE },
    r: { url: '/models/chunky-infernal/rook.glb', manifest: chunkyInfRook as CharacterManifest, scale: BOARD_SCALE },
  },
});

const CHUNKY_MONUMENTAL_PACK = defineArmy({
  id: 'chunky_monumental', shortName: 'Guardianes', emblem: 'columns',
  name: 'Guardianes Chunky',
  tagline: 'Estatuas chunky de mármol brillante, hielo y cristal encantado',
  styleTag: 'Toy 3D',
  collection: 'toy3d',
  shaderProfile: 'chunky-toy',
  vfxProfile: { sparkTone: 'stone', dissolveMode: 'motes' },
  sfxProfile: 'medieval',
  factions: {
    w: {
      name: 'Mármol Real',
      shortName: 'Mármol R.',
      swatch: '#F4F8FF',
      arcaneLight: '#FFD55E',
      trailColor: '#FFF3BD',
      palette: {
        CC_Armor: { color: '#FAF6EE', metalness: 0.08, roughness: 0.24 },
        CC_Trim: { color: '#E8A92E', metalness: 0.86, roughness: 0.18 },
        CC_Cloth: { color: '#38A8FF', roughness: 0.56 },
        CC_Linen: { color: '#F5EFE2', roughness: 0.36 },
        CC_Leather: { color: '#8A7864', roughness: 0.38 },
        CC_Base: { color: '#EBF3FF', roughness: 0.24 },
        CC_Coat: { color: '#FAF6EE', roughness: 0.26 },
        CC_Stone: { color: '#F6F1E6', roughness: 0.28 },
        CC_Fur: { color: '#FFFFFF', roughness: 0.42 },
        CC_Glow: { color: '#FFD85E', roughness: 0.16, emissive: '#E8A92E', emissiveIntensity: 1.9 },
      },
    },
    b: {
      name: 'Obsidiana Glacial',
      shortName: 'Glacial',
      swatch: '#42B4FF',
      arcaneLight: '#38E8FF',
      trailColor: '#A6F2FF',
      palette: {
        CC_Armor: { color: '#314982', metalness: 0.16, roughness: 0.24 },
        CC_Trim: { color: '#E8A92E', metalness: 0.86, roughness: 0.18 },
        CC_Cloth: { color: '#20C997', roughness: 0.56 },
        CC_Linen: { color: '#243868', roughness: 0.36 },
        CC_Leather: { color: '#1B284D', roughness: 0.38 },
        CC_Base: { color: '#1F3466', roughness: 0.24 },
        CC_Coat: { color: '#2E457A', roughness: 0.26 },
        CC_Stone: { color: '#2B3F70', roughness: 0.28 },
        CC_Fur: { color: '#AEE8FF', roughness: 0.42 },
        CC_Glow: { color: '#3CE8FF', roughness: 0.16, emissive: '#22C8FF', emissiveIntensity: 2.1 },
      },
    },
  },
  assets: {
    p: { url: '/models/chunky-monumental/pawn.glb', manifest: chunkyMonPawn as CharacterManifest, scale: BOARD_SCALE },
    k: { url: '/models/chunky-monumental/king.glb', manifest: chunkyMonKing as CharacterManifest, scale: BOARD_SCALE },
    q: { url: '/models/chunky-monumental/queen.glb', manifest: chunkyMonQueen as CharacterManifest, scale: BOARD_SCALE },
    b: { url: '/models/chunky-monumental/bishop.glb', manifest: chunkyMonBishop as CharacterManifest, scale: BOARD_SCALE },
    n: { url: '/models/chunky-monumental/knight.glb', manifest: chunkyMonKnight as CharacterManifest, scale: BOARD_SCALE },
    r: { url: '/models/chunky-monumental/rook.glb', manifest: chunkyMonRook as CharacterManifest, scale: BOARD_SCALE },
  },
});

const DOOMSDAY_PACK = defineArmy({
  id: 'doomsday', shortName: 'Destino', emblem: 'bolt',
  name: 'Multiverso: Destino',
  tagline: 'Figuras Vinyl-Toy coleccionables: Héroes vs Corte del Destino',
  styleTag: 'Vinyl-Toy',
  collection: 'toy3d',
  shaderProfile: 'vinyl-toy',
  vfxProfile: { sparkTone: 'plasma', dissolveMode: 'motes' },
  sfxProfile: 'scifi',
  factions: {
    w: {
      name: 'Vanguardia Heroica',
      shortName: 'Héroes',
      swatch: '#38bdf8',
      arcaneLight: '#3fd8ff',
      trailColor: '#9ceeff',
      palette: {},
    },
    b: {
      name: 'Corte del Destino',
      shortName: 'Destino',
      swatch: '#22e584',
      arcaneLight: '#22f088',
      trailColor: '#7effb6',
      palette: {},
    },
  },
  assets: {
    p: { url: '/models/doomsday-heroes/pawn.glb', manifest: heroPawnManifest as CharacterManifest, scale: BOARD_SCALE },
    k: { url: '/models/doomsday-heroes/king.glb', manifest: heroKingManifest as CharacterManifest, scale: BOARD_SCALE },
    q: { url: '/models/doomsday-heroes/queen.glb', manifest: heroQueenManifest as CharacterManifest, scale: BOARD_SCALE },
    b: { url: '/models/doomsday-heroes/bishop.glb', manifest: heroBishopManifest as CharacterManifest, scale: BOARD_SCALE },
    n: { url: '/models/doomsday-heroes/knight.glb', manifest: heroKnightManifest as CharacterManifest, scale: BOARD_SCALE },
    r: { url: '/models/doomsday-heroes/rook.glb', manifest: heroRookManifest as CharacterManifest, scale: BOARD_SCALE },
  },
  blackAssets: {
    p: { url: '/models/doomsday-legion/pawn.glb', manifest: legionPawnManifest as CharacterManifest, scale: BOARD_SCALE },
    k: { url: '/models/doomsday-legion/king.glb', manifest: legionKingManifest as CharacterManifest, scale: BOARD_SCALE },
    q: { url: '/models/doomsday-legion/queen.glb', manifest: legionQueenManifest as CharacterManifest, scale: BOARD_SCALE },
    b: { url: '/models/doomsday-legion/bishop.glb', manifest: legionBishopManifest as CharacterManifest, scale: BOARD_SCALE },
    n: { url: '/models/doomsday-legion/knight.glb', manifest: legionKnightManifest as CharacterManifest, scale: BOARD_SCALE },
    r: { url: '/models/doomsday-legion/rook.glb', manifest: legionRookManifest as CharacterManifest, scale: BOARD_SCALE },
  },
});

const MEDIEVAL_PACK = defineArmy({
  id: 'medieval', shortName: 'Medieval', emblem: 'castle',
  name: 'Reino Medieval',
  tagline: 'Edición clásica original: caballeros de marfil y orden arcana',
  styleTag: 'Original',
  collection: 'classic',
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
});

const ORBITAL_PACK = defineArmy({
  id: 'orbital', shortName: 'Orbital', emblem: 'orbit',
  name: 'Mechas Orbitales',
  tagline: 'Edición original: exoesqueletos de titanio y hojas de plasma',
  styleTag: 'Original',
  collection: 'classic',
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
});

const INFERNAL_PACK = defineArmy({
  id: 'infernal', shortName: 'Infernal', emblem: 'flame',
  name: 'Legión Infernal',
  tagline: 'Edición original: esqueletos en llamas y fuego espectral',
  styleTag: 'Original',
  collection: 'classic',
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
});

const MONUMENTAL_PACK = defineArmy({
  id: 'monumental', shortName: 'Piedra', emblem: 'columns',
  name: 'Piedra Monumental',
  tagline: 'Edición original: estatuas góticas de mármol y basalto',
  styleTag: 'Original',
  collection: 'classic',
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
});

// Every Legend retains its own PBR atlas and authored timing in alternate editions.
function legend(role: string, manifest: CharacterManifest & { boardScale: number }, special?: CharacterAsset['special']): CharacterAsset {
  return { url: `/models/legends/${role}.glb`, manifest, scale: manifest.boardScale, authored: true, special };
}

const LEGENDS_PACK = armyEdition(DOOMSDAY_PACK, {
  id: 'legends', shortName: 'Leyendas', emblem: 'bolt',
  name: 'Leyendas',
  tagline: 'Iron Man contra Doctor Doom · Doce figuras',
  styleTag: 'Colección 3D',
  factions: {
    w: { ...DOOMSDAY_PACK.factions.w, name: 'Equipo Iron Man', shortName: 'Iron Man' },
    b: { ...DOOMSDAY_PACK.factions.b, name: 'Guardia de Doom', shortName: 'Doom' },
  },
  assets: {
    p: legend('pawn', pawnLegend),
    n: legend('knight', knightLegend),
    r: legend('rook', rookLegend),
    b: legend('bishop', bishopLegend),
    q: legend('queen', queenLegend),
    k: legend('king', kingLegend),
  },
  blackAssets: {
    p: legend('doombot', doombotLegend),
    n: legend('lancer', lancerLegend, { name: 'Lancero', clip: 'Cleave', label: 'Barrido' }),
    b: legend('oracle', oracleLegend, { name: 'Oráculo', clip: 'Cast', label: 'Conjuro' }),
    r: legend('bastion', bastionLegend, { name: 'Bastión', clip: 'Bash', label: 'Falla sísmica' }),
    q: legend('scarlet', scarletLegend),
    k: legend('rival', rivalLegend),
  },
});

export const { byId: ARMY_PACKS, ids: ARMY_PACK_IDS } = catalog(
  CHUNKY_KINGDOM_PACK, CHUNKY_ORBITAL_PACK, CHUNKY_INFERNAL_PACK, CHUNKY_MONUMENTAL_PACK,
  LEGENDS_PACK, DOOMSDAY_PACK, MEDIEVAL_PACK, ORBITAL_PACK, INFERNAL_PACK, MONUMENTAL_PACK,
);

/** Roadmap slots previewed in the Armory modal — ready to plug into this registry (CC-203). */
export const UPCOMING_PACKS: readonly UpcomingPack[] = [
  { id: 'anime-dojo', name: 'Guerreros Anime', styleTag: 'Cel-Shade', tagline: 'Katanas de relámpago y trazos dinámicos', swatch: ['#ff5e7e', '#38bdf8'] },
  { id: 'mutant-zombies', name: 'Horda Zombi', styleTag: 'Terror', tagline: 'Supervivientes y no-muertos con niebla tóxica', swatch: ['#84cc16', '#3f3f46'] },
];

export function isArmyPackId(v: unknown): v is ArmyPackId {
  return typeof v === 'string' && (ARMY_PACK_IDS as readonly string[]).includes(v);
}

export function armyPack(id: ArmyPackId = 'chunky') {
  return ARMY_PACKS[id] ?? CHUNKY_KINGDOM_PACK;
}

export function factionOf(packId: ArmyPackId, color: Color): FactionVisual {
  return armyPack(packId).factions[color];
}

export function assetFor(packId: ArmyPackId, piece: PieceSymbol, color: Color = 'w'): CharacterAsset | undefined {
  const pack = armyPack(packId);
  if (color === 'b' && pack.blackAssets?.[piece]) return pack.blackAssets[piece];
  return pack.assets[piece];
}
