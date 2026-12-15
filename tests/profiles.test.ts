import { beforeAll, beforeEach, describe, expect, it } from 'vitest';

// A tiny in-memory localStorage, installed before the stores load their saved state.
const memory = new Map<string, string>();
beforeAll(() => {
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => memory.get(k) ?? null,
    setItem: (k: string, v: string) => { memory.set(k, String(v)); },
    removeItem: (k: string) => { memory.delete(k); },
  };
});

const load = async () => {
  const profiles = await import('../src/profiles');
  const { useGameStore } = await import('../src/chess/store');
  const persist = await import('../src/chess/persist');
  const { useSettings } = await import('../src/settings');
  return { ...profiles, useGameStore, ...persist, useSettings };
};

describe('profile directory (F11)', () => {
  it('drops malformed entries, clamps names and forgets an unknown active id', async () => {
    const { parseDirectory } = await load();
    const raw = JSON.stringify({ v: 1, active: 'nobody00', profiles: [
      { id: 'abcd1234', name: '   Ana    de   Marfil   que tiene un nombre larguísimo ', crest: 'q', color: 2, stats: { cpu: [{ won: 2, lost: -1, drawn: 'x' }], local: 3 } },
      { id: 'abcd1234', name: 'Duplicada' },
      { id: 'BAD ID', name: 'Mala' },
      { id: 'efgh5678', name: '   ' },
      { id: 'ijkl9012', name: 'Leo', crest: 'z', color: 99 },
    ] });
    const dir = parseDirectory(raw);
    expect(dir.profiles.map(p => p.name)).toEqual(['Ana de Marfil que', 'Leo']);
    expect(dir.profiles[0].stats.cpu[0]).toEqual({ won: 2, lost: 0, drawn: 0 });
    expect(dir.profiles[0].stats.cpu).toHaveLength(5);
    expect(dir.profiles[0].stats.local).toBe(3);
    expect(dir.profiles[1]).toMatchObject({ crest: 'k', color: 0 });
    expect(dir.active).toBeNull();
    expect(parseDirectory('{not json').profiles).toEqual([]);
  });

  it('keys per profile, the guest keeps the original key', async () => {
    const { scopedKey } = await load();
    expect(scopedKey('crown-clash.game', null)).toBe('crown-clash.game');
    expect(scopedKey('crown-clash.game', 'abcd1234')).toBe('crown-clash.game@abcd1234');
  });

  it('counts results against the CPU by level, two-player games apart', async () => {
    const { addResult, summary, parseDirectory } = await load();
    let stats = parseDirectory(JSON.stringify({ profiles: [{ id: 'abcd1234', name: 'A' }] })).profiles[0].stats;
    stats = addResult(stats, { kind: 'checkmate', winner: 'b' }, { kind: 'cpu', human: 'b', level: 3 });
    stats = addResult(stats, { kind: 'resign', winner: 'w' }, { kind: 'cpu', human: 'b', level: 4 });
    stats = addResult(stats, { kind: 'draw', reason: 'stalemate' }, { kind: 'cpu', human: 'w', level: 0 });
    stats = addResult(stats, { kind: 'checkmate', winner: 'w' }, { kind: 'local' });
    expect(stats.cpu[3].won).toBe(1);
    expect(stats.cpu[4].lost).toBe(1);
    expect(stats.cpu[0].drawn).toBe(1);
    expect(summary(stats)).toMatchObject({ won: 1, lost: 1, drawn: 1, best: 3, local: 1, totalGames: 4, bestStreak: 1 });
  });

  it('tracks ranks, streaks, achievements and recent match replay history (CC-221)', async () => {
    const { useProfiles, rankOf, achievementsOf } = await load();
    useProfiles.setState({ profiles: [], active: null });
    const id = useProfiles.getState().create('Nico', 'k', 0)!;
    useProfiles.getState().signIn(id);
    useProfiles.getState().record('g1', { kind: 'checkmate', winner: 'w' }, { kind: 'cpu', human: 'w', level: 3 }, { variant: 'portals', plies: 14, army: 'infernal', history: ['e4', 'e5'] });
    useProfiles.getState().record('g2', { kind: 'checkmate', winner: 'w' }, { kind: 'cpu', human: 'w', level: 4 }, { variant: 'standard', plies: 24, army: 'monumental', history: ['d4', 'd5'] });
    useProfiles.getState().record('g3', { kind: 'checkmate', winner: 'w' }, { kind: 'cpu', human: 'w', level: 1 }, { variant: 'standard', plies: 18, army: 'orbital', history: ['e4', 'c5'] });

    const me = useProfiles.getState().profiles.find(p => p.id === id)!;
    expect(me.recent?.length).toBe(3);
    expect(me.recent?.[0].id).toBe('g3');
    expect(rankOf(me.stats, 5).title).toBe('Caballero');
    const medals = achievementsOf(me, 5);
    expect(medals.find(m => m.id === 'first-win')?.unlocked).toBe(true);
    expect(medals.find(m => m.id === 'streak-3')?.unlocked).toBe(true);
    expect(medals.find(m => m.id === 'portal-master')?.unlocked).toBe(true);
    expect(medals.find(m => m.id === 'tactician')?.unlocked).toBe(true);
    expect(medals.find(m => m.id === 'kingslayer')?.unlocked).toBe(true);
    expect(medals.find(m => m.id === 'grandmaster')?.unlocked).toBe(true);
    expect(medals.find(m => m.id === 'quick-mate')?.unlocked).toBe(true);
  });
});

describe('signing in and out (F11)', () => {
  beforeEach(() => memory.clear());

  it('gives each profile its own settings and saved game, and records a result once', async () => {
    const { useProfiles, useGameStore, useSettings, loadSaved, startPersistence } = await load();
    const stop = startPersistence();
    const p = useProfiles.getState();
    useProfiles.setState({ profiles: [], active: null });

    // The guest plays a little and turns quick battles on.
    useGameStore.getState().loadGame(['e4', 'e5'], { kind: 'local' });
    useSettings.getState().set({ battles: 'quick' });

    const ana = p.create('Ana', 'q', 1)!;
    p.signIn(ana);
    expect(useGameStore.getState().history).toEqual([]);          // a clean board for Ana
    expect(useSettings.getState().battles).toBe('full');          // her own settings (defaults)
    expect(loadSaved()?.history ?? []).toEqual([]);               // the guest's game is not hers

    // Ana beats level 1 as Black (fool's mate); the ending is counted once even if announced again.
    useGameStore.getState().loadGame(['f3', 'e5', 'g4', 'Qh4#'], { kind: 'cpu', human: 'b', level: 1 });
    useGameStore.getState().announceEnding();
    const id = useGameStore.getState().gameId;
    useProfiles.getState().record(id, { kind: 'checkmate', winner: 'b' }, { kind: 'cpu', human: 'b', level: 1 });
    expect(useProfiles.getState().profiles[0].stats.cpu[1].won).toBe(1);

    // Back to the guest: the guest's settings and game come back.
    useProfiles.getState().signOut();
    expect(useSettings.getState().battles).toBe('quick');
    expect(loadSaved()?.history).toEqual(['e4', 'e5']);

    // Deleting Ana removes everything she kept.
    useProfiles.getState().remove(ana);
    expect([...memory.keys()].some(k => k.includes(ana))).toBe(false);
    stop();
  });

  it('never creates more than the maximum, nor a nameless profile', async () => {
    const { useProfiles, MAX_PROFILES } = await load();
    useProfiles.setState({ profiles: [], active: null });
    expect(useProfiles.getState().create('   ', 'k', 0)).toBeNull();
    for (let i = 0; i < MAX_PROFILES; i++) expect(useProfiles.getState().create(`P${i}`, 'k', 0)).not.toBeNull();
    expect(useProfiles.getState().create('Extra', 'k', 0)).toBeNull();
  });
});
