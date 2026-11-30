/// <reference lib="webworker" />
import { chooseMove } from './search';

/** The CPU's search, off the main thread (src/ai/ChessAIEngine.ts). */
self.onmessage = (e: MessageEvent<{ id: number; fen: string; seen: string[]; level: number }>) => {
  const { id, fen, seen, level } = e.data;
  try {
    const result = chooseMove(fen, level, { seen });
    (self as unknown as Worker).postMessage({ id, move: result.move, depth: result.depth, nodes: result.nodes });
  } catch (err) {
    (self as unknown as Worker).postMessage({ id, error: String(err) });
  }
};
