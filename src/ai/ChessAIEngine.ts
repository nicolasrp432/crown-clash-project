import { chooseMove, LEVELS } from './search';

/** ADR-0006: any engine the game can play against. Moves come back in UCI (e2e4, e7e8q). */
export interface ChessAIEngine {
  readonly id: string;
  readonly license: string;
  chooseMove(position: { fen: string; history: readonly string[] }, options: { level: number; signal: AbortSignal }): Promise<string>;
}

type Reply = { id: number; move?: string; error?: string };

/**
 * The game's own alpha-beta engine (src/ai/search.ts) in a Web Worker, so the scene keeps
 * animating while the CPU thinks. Falls back to the main thread where workers are unavailable.
 * `history` here is the FENs of the positions already played (repetition awareness).
 */
export class LocalEngine implements ChessAIEngine {
  readonly id = 'crown-clash-alphabeta';
  readonly license = 'proyecto (propio)';
  private worker: Worker | null = null;
  private seq = 0;
  private pending = new Map<number, { resolve: (m: string) => void; reject: (e: Error) => void }>();

  private ensureWorker(): Worker | null {
    if (this.worker || typeof Worker === 'undefined') return this.worker;
    try {
      this.worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
      this.worker.onmessage = (e: MessageEvent<Reply>) => {
        const p = this.pending.get(e.data.id);
        if (!p) return;
        this.pending.delete(e.data.id);
        if (e.data.move) p.resolve(e.data.move); else p.reject(new Error(e.data.error ?? 'engine error'));
      };
      this.worker.onerror = () => { this.restart(new Error('engine worker crashed')); };
    } catch {
      this.worker = null;
    }
    return this.worker;
  }

  /** Abandons the search in progress (a long Gran Maestre think after an undo). */
  private restart(reason: Error) {
    this.worker?.terminate();
    this.worker = null;
    for (const p of this.pending.values()) p.reject(reason);
    this.pending.clear();
  }

  chooseMove(position: { fen: string; history: readonly string[] }, options: { level: number; signal: AbortSignal }): Promise<string> {
    const level = Math.max(0, Math.min(LEVELS.length - 1, Math.round(options.level)));
    const worker = this.ensureWorker();
    if (!worker) return Promise.resolve(chooseMove(position.fen, level, { seen: position.history }).move);
    const id = ++this.seq;
    return new Promise<string>((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      options.signal.addEventListener('abort', () => this.restart(new DOMException('aborted', 'AbortError') as unknown as Error), { once: true });
      worker.postMessage({ id, fen: position.fen, seen: position.history, level });
    });
  }
}
