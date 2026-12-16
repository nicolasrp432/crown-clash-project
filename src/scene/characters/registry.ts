import type { Color, PieceSymbol } from 'chess.js';
import { ARMY_PACKS, assetFor } from '../../packs/registry';
import type { ArmyPackId, CharacterAsset, CharacterManifest, MaterialLook } from '../../packs/types';

export type { CharacterAsset, CharacterManifest, MaterialLook };

/** Default medieval assets map (kept exported for existing callers & tests). */
export const CHARACTER_ASSETS: Partial<Record<PieceSymbol, CharacterAsset>> = ARMY_PACKS.medieval.assets;

/** Default medieval faction palettes (kept exported for existing callers). */
export const FACTION_PALETTES: Record<Color, Readonly<Record<string, MaterialLook>>> = {
  w: ARMY_PACKS.medieval.factions.w.palette,
  b: ARMY_PACKS.medieval.factions.b.palette,
};

export function characterAsset(type: PieceSymbol, packId: ArmyPackId = 'medieval', color?: Color): CharacterAsset | undefined {
  return assetFor(packId, type, color);
}

/** Close-up framing for a piece: orbit target at mid-height and a distance that fits the whole miniature. */
export function framingFor(type: PieceSymbol, packId: ArmyPackId = 'medieval', color?: Color): { y: number; distance: number } {
  const asset = assetFor(packId, type, color);
  const height = asset ? asset.manifest.height * asset.scale : 1.0;
  return { y: height * 0.52, distance: Math.max(1.6, height * 1.95) };
}

/** Seconds from the start of `clip` to one of its markers (impact, grab, release), if authored. */
export function clipMarker(type: PieceSymbol, clip: string, marker: 'impact' | 'grab' | 'release', packId: ArmyPackId = 'medieval', color?: Color): number | undefined {
  return assetFor(packId, type, color)?.manifest.clips[clip]?.[`${marker}Time`];
}

/** Seconds from the start of `Attack` to the blade's contact frame. */
export function impactTime(type: PieceSymbol, packId: ArmyPackId = 'medieval', color?: Color): number | undefined {
  return assetFor(packId, type, color)?.manifest.clips.Attack?.impactTime;
}
