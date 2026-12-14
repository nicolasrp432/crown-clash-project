import { beforeEach, describe, expect, it } from 'vitest';
import { activePortals } from '../src/chess/portals';
import { replayGame, useGameStore } from '../src/chess/store';
import { PUZZLES } from '../src/modes/puzzles';

beforeEach(() => {
  useGameStore.getState().newGame({ kind: 'local' });
});

describe('Phase D store integration (CC-190..192)', () => {
  it('ticks the active player clock and concludes on timeout with increment on moves', () => {
    const s = useGameStore.getState();
    s.newGame({ kind: 'local' }, { timeControl: 'bullet-2' }); // 2+1
    expect(useGameStore.getState().clock).toEqual({ w: 120_000, b: 120_000 });

    // First move: clock starts after ply 0, no increment on ply 0.
    s.select('e2');
    s.select('e4');
    const m1 = useGameStore.getState().motion!;
    s.completeMotion(m1.id);
    expect(useGameStore.getState().clock.w).toBe(120_000);

    // Tick 5 seconds off Black's clock, then Black plays e5 and receives +1s increment.
    s.tickClock(5_000);
    expect(useGameStore.getState().clock.b).toBe(115_000);
    s.select('e7');
    s.select('e5');
    s.completeMotion(useGameStore.getState().motion!.id);
    expect(useGameStore.getState().clock.b).toBe(116_000);

    // Drain White's clock to 0 -> timeout, Black wins.
    s.tickClock(120_000);
    expect(useGameStore.getState().clock.w).toBe(0);
    expect(useGameStore.getState().concluded).toEqual({ kind: 'timeout', winner: 'b' });
    // Timeout cannot be undone via undo().
    s.undo();
    expect(useGameStore.getState().concluded).toEqual({ kind: 'timeout', winner: 'b' });
  });

  it('opens a portal warp when landing on an active portal and commits <SAN>@<dest>', () => {
    const s = useGameStore.getState();
    const richFen = '7k/8/8/8/8/8/Q3Q3/K6R w - - 0 1';
    s.newGame({ kind: 'local' }, { variant: 'portals', startFen: richFen });
    const livePortals = activePortals([], richFen);
    expect(livePortals.length).toBe(2);
    const g = replayGame([], richFen);
    const moveToPortal = g.moves({ verbose: true }).find(m => livePortals.includes(m.to) && !m.captured);
    expect(moveToPortal).toBeDefined();

    s.select(moveToPortal!.from);
    s.select(moveToPortal!.to);
    expect(useGameStore.getState().phase).toBe('portaling');
    const req = useGameStore.getState().portal!;
    expect(req.via).toBe(moveToPortal!.to);
    expect(req.destinations.length).toBeGreaterThan(10);

    const dest = req.destinations[0];
    s.select(dest);
    expect(useGameStore.getState().phase).toBe('moving');
    expect(useGameStore.getState().history[0]).toBe(`${moveToPortal!.san}@${dest}`);
    s.completeMotion(useGameStore.getState().motion!.id);

    const after = replayGame(useGameStore.getState().history, richFen);
    expect(after.get(dest)?.color).toBe('w');
    expect(after.get(moveToPortal!.to)).toBeUndefined();

    // Undo cleanly restores pre-warp position.
    s.undo();
    expect(useGameStore.getState().history).toEqual([]);
    expect(useGameStore.getState().phase).toBe('idle');
  });

  it('validates tactical puzzles, auto-replies on mate-in-2, and scrubs replay cursor', () => {
    const s = useGameStore.getState();
    const m2 = PUZZLES.find(p => p.category === 'mate-2')!;
    s.startPuzzle(m2.id);
    expect(useGameStore.getState().puzzle?.status).toBe('playing');

    // Wrong move flags status='wrong' without advancing history.
    const g0 = replayGame([], m2.fen);
    const wrong = g0.moves({ verbose: true }).find(m => m.san !== m2.solution[0])!;
    s.select(wrong.from);
    s.select(wrong.to);
    expect(useGameStore.getState().puzzle?.status).toBe('wrong');
    expect(useGameStore.getState().history).toEqual([]);

    // Hint selects the right piece.
    s.revealPuzzleHint();
    expect(useGameStore.getState().puzzle?.hintShown).toBe(true);
    expect(useGameStore.getState().selected).not.toBeNull();

    // Play the correct first move (may be quiet or capture).
    const right1 = g0.moves({ verbose: true }).find(m => m.san === m2.solution[0])!;
    s.select(right1.from);
    if (useGameStore.getState().selected !== right1.from) s.select(right1.from);
    s.select(right1.to);
    if (useGameStore.getState().duel) s.finishBattle();
    if (useGameStore.getState().motion) s.completeMotion(useGameStore.getState().motion!.id);
    expect(useGameStore.getState().history).toEqual([m2.solution[0]]);
    expect(useGameStore.getState().puzzle?.status).toBe('playing');

    // Scripted opponent reply.
    s.playPuzzleReply();
    if (useGameStore.getState().duel) s.finishBattle();
    if (useGameStore.getState().motion) s.completeMotion(useGameStore.getState().motion!.id);
    expect(useGameStore.getState().history.length).toBe(2);

    // Final winning move solves the puzzle!
    const g2 = replayGame(useGameStore.getState().history, m2.fen);
    const right2 = g2.moves({ verbose: true }).find(m => m.san === m2.solution[2])!;
    s.select(right2.from);
    s.select(right2.to);
    if (useGameStore.getState().duel) s.finishBattle();
    if (useGameStore.getState().motion) s.completeMotion(useGameStore.getState().motion!.id);
    expect(useGameStore.getState().puzzle?.status).toBe('solved');

    // Replay bar cursor clamps cleanly and returns to null.
    s.setReplayPly(0);
    expect(useGameStore.getState().replayPly).toBe(0);
    s.setReplayPly(99);
    expect(useGameStore.getState().replayPly).toBe(3);
    s.setReplayPly(null);
    expect(useGameStore.getState().replayPly).toBeNull();
  });
});
