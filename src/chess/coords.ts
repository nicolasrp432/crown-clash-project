import type { Square } from 'chess.js';

// A file -> negative X. Rank 1 -> positive Z (White closest to the camera).
export function squareToWorld(square: Square): [number, number, number] {
  return [square.charCodeAt(0) - 97 - 3.5, 0, 4.5 - Number(square[1])];
}
export function gridSquare(file: number, rank: number): Square {
  return `${'abcdefgh'[file]}${rank}` as Square;
}
