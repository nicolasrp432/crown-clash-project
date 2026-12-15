import { useState } from 'react';
import { LEVELS } from '../ai/search';
import { useGameStore } from '../chess/store';
import { PUZZLES, usePuzzleProgress } from '../modes/puzzles';
import { achievementsOf, activeProfile, CRESTS, MAX_PROFILES, NAME_MAX, PROFILE_COLORS, rankOf, summary, useProfiles, type Crest, type MatchRecord, type Profile } from '../profiles';
import { ARMY_PACKS, isArmyPackId } from '../packs/registry';
import { CrestBadge, recordLine } from './ProfileScreen';
import { useUiStore } from './uiStore';
import { ConfirmDialog } from './ConfirmDialog';
import { PIECE_GLYPH } from './MoveHistory';
import { IconBack, IconCheck, IconCrown, IconPlay, IconPortal, IconShield, IconSwords, IconTarget, IconUser } from './Icons';

function InlineEditor({ profile, onDone }: { profile: Profile | null; onDone: (id: string | null) => void }) {
  const create = useProfiles(s => s.create);
  const update = useProfiles(s => s.update);
  const remove = useProfiles(s => s.remove);
  const profiles = useProfiles(s => s.profiles);
  const [name, setName] = useState(profile?.name ?? '');
  const [crest, setCrest] = useState<Crest>(profile?.crest ?? CRESTS.find(c => !profiles.some(p => p.crest === c)) ?? 'k');
  const [color, setColor] = useState(profile?.color ?? Math.max(0, PROFILE_COLORS.findIndex((_, i) => !profiles.some(p => p.color === i))));
  const [deleting, setDeleting] = useState(false);
  const valid = name.trim().length > 0;

  const submit = () => {
    if (!valid) return;
    if (profile) { update(profile.id, { name, crest, color }); onDone(profile.id); }
    else onDone(create(name, crest, color));
  };

  return (
    <form className="profile-editor" onSubmit={e => { e.preventDefault(); submit(); }}>
      <div className="profile-preview">
        <CrestBadge crest={crest} color={color} size={56} />
        <label className="profile-name">
          <span>Nombre</span>
          <input value={name} maxLength={NAME_MAX} onChange={e => setName(e.target.value)} placeholder="Tu nombre" autoComplete="nickname" enterKeyHint="done" />
        </label>
      </div>
      <fieldset className="menu-group">
        <legend>Emblema</legend>
        <div className="crest-picker">
          {CRESTS.map(c => <button type="button" key={c} aria-pressed={crest === c} onClick={() => setCrest(c)}>{PIECE_GLYPH[c]}</button>)}
        </div>
      </fieldset>
      <fieldset className="menu-group">
        <legend>Color</legend>
        <div className="color-picker">
          {PROFILE_COLORS.map((c, i) => <button type="button" key={c} aria-pressed={color === i} onClick={() => setColor(i)} style={{ ['--swatch' as string]: c }} aria-label={`Color ${i + 1}`} />)}
        </div>
      </fieldset>
      <div className="menu-actions">
        <button type="button" className="menu-back" onClick={() => onDone(null)}><IconBack size={15} /> Volver</button>
        <button type="submit" className="menu-start" disabled={!valid}><IconCheck size={15} /> {profile ? 'Guardar' : 'Crear'}</button>
      </div>
      {profile && <div className="menu-links"><button type="button" className="danger-link" onClick={() => setDeleting(true)}>Borrar perfil</button></div>}
      {deleting && profile && <ConfirmDialog title={`¿Borrar a ${profile.name}?`} text="Se borrará todo su historial en este dispositivo." confirm="Borrar" danger
        onConfirm={() => { setDeleting(false); remove(profile.id); onDone(null); }} onCancel={() => setDeleting(false)} />}
    </form>
  );
}

const RESULT_BADGE: Record<MatchRecord['result'], { text: string; cls: string }> = {
  won: { text: 'V', cls: 'res-won' },
  lost: { text: 'D', cls: 'res-lost' },
  drawn: { text: 'T', cls: 'res-draw' },
  local: { text: '2P', cls: 'res-local' },
};

/** Full in-app Player Profile & Career Hub (CC-221): rank, XP, stats, medals, match replays & account switcher. */
export function ProfileHub() {
  const me = useProfiles(activeProfile);
  const profiles = useProfiles(s => s.profiles);
  const signIn = useProfiles(s => s.signIn);
  const signOut = useProfiles(s => s.signOut);
  const solvedCount = usePuzzleProgress(s => s.solved.length);
  const loadGame = useGameStore(s => s.loadGame);
  const setReplayPly = useGameStore(s => s.setReplayPly);
  const setMenu = useUiStore(s => s.setMenu);

  const [view, setView] = useState<'overview' | 'edit' | 'new' | 'switch'>('overview');

  if (view === 'edit' && me) {
    return <InlineEditor profile={me} onDone={() => setView('overview')} />;
  }
  if (view === 'new') {
    return <InlineEditor profile={null} onDone={id => { if (id) signIn(id); setView('overview'); }} />;
  }
  if (view === 'switch' || !me) {
    return (
      <div className="profile-hub">
        <div className="profile-guest-hero">
          <span className="crest crest-guest" style={{ width: 52, height: 52 }} aria-hidden="true"><IconUser size={24} /></span>
          <div>
            <strong>{me ? 'Cambiar perfil' : 'Modo Invitado'}</strong>
            <small>Crea un perfil para guardar rango, medallas y repeticiones.</small>
          </div>
        </div>
        <ul className="profile-list">
          {profiles.map(p => (
            <li key={p.id} className={p.id === me?.id ? 'profile-active' : undefined}>
              <button className="profile-pick" onClick={() => { signIn(p.id); setView('overview'); }}>
                <CrestBadge crest={p.crest} color={p.color} size={40} />
                <span className="profile-pick-body"><strong>{p.name}</strong><small>{recordLine(p)}</small></span>
              </button>
            </li>
          ))}
          {profiles.length < MAX_PROFILES && (
            <li>
              <button className="profile-pick profile-new" onClick={() => setView('new')}>
                <span className="crest crest-new" aria-hidden="true">+</span>
                <span className="profile-pick-body"><strong>Nuevo perfil</strong><small>Emblema, color y carrera</small></span>
              </button>
            </li>
          )}
        </ul>
        {me && (
          <div className="menu-actions">
            <button className="menu-back" onClick={() => setView('overview')}><IconBack size={15} /> Volver</button>
            <button className="menu-back" onClick={() => { signOut(); setView('overview'); }}>Salir</button>
          </div>
        )}
      </div>
    );
  }

  const s = summary(me.stats);
  const rank = rankOf(me.stats, solvedCount);
  const medals = achievementsOf(me, solvedCount);
  const unlockedCount = medals.filter(m => m.unlocked).length;
  const recent = me.recent ?? [];

  const openReplay = (m: MatchRecord) => {
    if (!m.history.length) return;
    loadGame(m.history, m.mode, m.id, { variant: m.variant });
    setReplayPly(0);
    setMenu(false);
  };

  return (
    <div className="profile-hub">
      {/* Hero Banner: Avatar, Rank & XP */}
      <div className="profile-hero">
        <CrestBadge crest={me.crest} color={me.color} size={52} />
        <div className="profile-hero-info">
          <div className="profile-hero-top">
            <strong>{me.name}</strong>
            <span className="rank-pill"><IconCrown size={12} /> {rank.title}</span>
          </div>
          <div className="xp-row">
            <div className="xp-bar" aria-label={`Progreso de rango: ${rank.progress}%`}><i style={{ width: `${rank.progress}%` }} /></div>
            <small>{rank.xp}{rank.nextXp ? `/${rank.nextXp}` : ''} XP</small>
          </div>
        </div>
        <div className="profile-hero-btns">
          <button onClick={() => setView('edit')} title="Editar perfil">Editar</button>
          <button onClick={() => setView('switch')} title="Cambiar cuenta">Cambiar</button>
        </div>
      </div>

      {/* 4 KPI Metrics */}
      <div className="kpi-grid">
        <div className="kpi-card"><strong>{s.won}</strong><small>Victorias</small></div>
        <div className="kpi-card"><strong>{s.winRate}%</strong><small>Éxito IA</small></div>
        <div className="kpi-card"><strong>{s.bestStreak}</strong><small>Racha</small></div>
        <div className="kpi-card"><strong>{solvedCount}/{PUZZLES.length}</strong><small>Retos</small></div>
      </div>

      {/* Medals / Achievements */}
      <div className="profile-section">
        <div className="section-head">
          <span>MEDALLAS</span>
          <small>{unlockedCount}/{medals.length}</small>
        </div>
        <div className="medal-grid">
          {medals.map(m => (
            <div key={m.id} className={`medal-item${m.unlocked ? ' unlocked' : ''}`} title={m.detail}>
              <span className="medal-icon" aria-hidden="true">
                {m.id === 'portal-master' ? <IconPortal size={14} /> : m.id === 'tactician' ? <IconTarget size={14} /> : m.id === 'grandmaster' ? <IconCrown size={14} /> : m.unlocked ? <IconCheck size={14} /> : <IconShield size={14} />}
              </span>
              <span className="medal-text"><strong>{m.title}</strong><small>{m.detail}</small></span>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Match History with 1-Tap 3D Replay */}
      <div className="profile-section">
        <div className="section-head">
          <span>PARTIDAS RECIENTES</span>
          <small>{s.totalGames} totales</small>
        </div>
        {recent.length > 0 ? (
          <ul className="match-list">
            {recent.slice(0, 6).map(m => {
              const badge = RESULT_BADGE[m.result];
              const opp = m.mode.kind === 'cpu' ? `IA · ${LEVELS[m.mode.level].name}` : '2 Jugadores';
              const armyName = isArmyPackId(m.army) ? ARMY_PACKS[m.army].factions.w.shortName : 'Marfil';
              return (
                <li key={m.id} className="match-item">
                  <span className={`match-res ${badge.cls}`}>{badge.text}</span>
                  <div className="match-meta">
                    <strong>{opp}{m.variant === 'portals' ? ' · Portales' : ''}</strong>
                    <small>{armyName} · {m.plies} jug.</small>
                  </div>
                  {m.history.length > 0 && (
                    <button className="match-replay" onClick={() => openReplay(m)} title="Ver repetición 3D" aria-label="Ver repetición 3D">
                      <IconPlay size={13} />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="profile-empty"><IconSwords size={14} /> Termina una partida para ver tu historial y repeticiones 3D.</p>
        )}
      </div>

      {/* CPU Level Record Table */}
      <details className="profile-cpu-details">
        <summary>RÉCORD POR NIVEL IA</summary>
        <table className="record-table">
          <thead><tr><th>Nivel</th><th>V</th><th>D</th><th>T</th></tr></thead>
          <tbody>
            {LEVELS.map((l, i) => (
              <tr key={l.name}><td>{l.name}</td><td>{me.stats.cpu[i].won}</td><td>{me.stats.cpu[i].lost}</td><td>{me.stats.cpu[i].drawn}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
