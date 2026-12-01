import { useEffect, useRef, useState } from 'react';
import { LEVELS } from '../ai/search';
import { CRESTS, MAX_PROFILES, NAME_MAX, PROFILE_COLORS, summary, useProfiles, type Crest, type Profile } from '../profiles';
import { PIECE_GLYPH } from './MoveHistory';
import { ConfirmDialog } from './ConfirmDialog';
import { navigate } from './router';
import { useUiStore } from './uiStore';

/** A profile's crest: its piece on a disc of its colour. */
export function CrestBadge({ crest, color, size = 44 }: { crest: Crest; color: number; size?: number }) {
  return <span className="crest" style={{ width: size, height: size, fontSize: size * 0.58, ['--crest' as string]: PROFILE_COLORS[color] }} aria-hidden="true">{PIECE_GLYPH[crest]}</span>;
}

/** One line about a player's record. */
export function recordLine(p: Profile): string {
  const s = summary(p.stats);
  const games = s.won + s.lost + s.drawn;
  if (!games && !s.local) return 'Sin partidas todavía';
  const parts = [];
  if (games) parts.push(`${s.won} ${s.won === 1 ? 'victoria' : 'victorias'} · ${s.lost} ${s.lost === 1 ? 'derrota' : 'derrotas'}`);
  if (s.best >= 0) parts.push(`venció al ${LEVELS[s.best].name}`);
  else if (s.local) parts.push(`${s.local} a dos jugadores`);
  return parts.join(' · ');
}

function ProfileEditor({ profile, onDone }: { profile: Profile | null; onDone: (id: string | null) => void }) {
  const create = useProfiles(s => s.create);
  const update = useProfiles(s => s.update);
  const remove = useProfiles(s => s.remove);
  const profiles = useProfiles(s => s.profiles);
  const [name, setName] = useState(profile?.name ?? '');
  // A newcomer gets the first emblem and colour nobody uses yet.
  const [crest, setCrest] = useState<Crest>(profile?.crest ?? CRESTS.find(c => !profiles.some(p => p.crest === c)) ?? 'k');
  const [color, setColor] = useState(profile?.color ?? Math.max(0, PROFILE_COLORS.findIndex((_, i) => !profiles.some(p => p.color === i))));
  const [deleting, setDeleting] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { input.current?.focus({ preventScroll: true }); }, []);
  const valid = name.trim().length > 0;
  const submit = () => {
    if (!valid) return;
    if (profile) { update(profile.id, { name, crest, color }); onDone(profile.id); }
    else onDone(create(name, crest, color));
  };
  const s = profile ? profile.stats : null;

  return <form className="profile-editor" onSubmit={e => { e.preventDefault(); submit(); }}>
    <div className="profile-preview">
      <CrestBadge crest={crest} color={color} size={64} />
      <label className="profile-name">
        <span>Nombre</span>
        <input ref={input} value={name} maxLength={NAME_MAX} onChange={e => setName(e.target.value)} placeholder="¿Cómo te llamas?" autoComplete="nickname" enterKeyHint="done" />
      </label>
    </div>
    <fieldset className="menu-group">
      <legend>Emblema</legend>
      <div className="crest-picker">
        {CRESTS.map(c => <button type="button" key={c} aria-pressed={crest === c} onClick={() => setCrest(c)} aria-label={`Emblema ${PIECE_GLYPH[c]}`}>{PIECE_GLYPH[c]}</button>)}
      </div>
    </fieldset>
    <fieldset className="menu-group">
      <legend>Color</legend>
      <div className="color-picker">
        {PROFILE_COLORS.map((c, i) => <button type="button" key={c} aria-pressed={color === i} onClick={() => setColor(i)} style={{ ['--swatch' as string]: c }} aria-label={`Color ${i + 1}`} />)}
      </div>
    </fieldset>
    {s && <fieldset className="menu-group">
      <legend>Contra la máquina</legend>
      <table className="record-table">
        <thead><tr><th>Nivel</th><th title="Victorias">V</th><th title="Derrotas">D</th><th title="Tablas">T</th></tr></thead>
        <tbody>{LEVELS.map((l, i) => <tr key={l.name}><td>{l.name}</td><td>{s.cpu[i].won}</td><td>{s.cpu[i].lost}</td><td>{s.cpu[i].drawn}</td></tr>)}</tbody>
      </table>
      <small className="record-local">Partidas a dos jugadores terminadas: {s.local}</small>
    </fieldset>}
    <div className="menu-actions">
      <button type="button" className="menu-back" onClick={() => onDone(null)}>← Atrás</button>
      <button type="submit" className="menu-start" disabled={!valid}>{profile ? 'Guardar' : 'Crear y jugar'}</button>
    </div>
    {profile && <div className="menu-links"><button type="button" className="danger-link" onClick={() => setDeleting(true)}>Borrar este perfil</button></div>}
    {deleting && profile && <ConfirmDialog title={`¿Borrar a ${profile.name}?`} text="Se borrarán su historial, sus ajustes y su partida guardada en este dispositivo." confirm="Borrar" danger
      onConfirm={() => { setDeleting(false); remove(profile.id); onDone(null); }} onCancel={() => setDeleting(false)} />}
  </form>;
}

/**
 * `/login` (F11): who is playing on this device. Pick a profile, make a new one, or play as the
 * guest. Profiles live in this browser only; accounts across devices arrive with F8.
 */
export function ProfileScreen() {
  const profiles = useProfiles(s => s.profiles);
  const active = useProfiles(s => s.active);
  const signIn = useProfiles(s => s.signIn);
  const setMenu = useUiStore(s => s.setMenu);
  const [page, setPage] = useState<'pick' | 'new' | string>(profiles.length ? 'pick' : 'new');
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (page === 'pick') first.current?.focus({ preventScroll: true }); }, [page]);
  const enter = (id: string | null) => { signIn(id); navigate('game'); setMenu(true); };
  const editing = page !== 'pick' && page !== 'new' ? profiles.find(p => p.id === page) ?? null : null;

  return <div className="menu-overlay profile-overlay" role="dialog" aria-modal="true" aria-labelledby="profile-title">
    <div className="menu-card">
      <span className="eyebrow">CROWN & CLASH</span>
      <h2 id="profile-title">{page === 'pick' ? '¿Quién juega?' : editing ? (editing.id === active ? 'Tu perfil' : `Perfil de ${editing.name}`) : 'Nuevo perfil'}</h2>
      {page === 'pick' ? <>
        <p className="menu-lead">Cada perfil guarda su partida, sus ajustes y su historial en este dispositivo.</p>
        <ul className="profile-list">
          {profiles.map((p, i) => <li key={p.id} className={p.id === active ? 'profile-active' : undefined}>
            <button ref={i === 0 ? first : undefined} className="profile-pick" onClick={() => enter(p.id)}>
              <CrestBadge crest={p.crest} color={p.color} />
              <span><strong>{p.name}</strong><small>{p.id === active ? 'Sesión abierta · ' : ''}{recordLine(p)}</small></span>
            </button>
            <button className="profile-edit" onClick={() => setPage(p.id)} aria-label={`Editar el perfil de ${p.name}`} title="Editar">✎</button>
          </li>)}
          {profiles.length < MAX_PROFILES && <li>
            <button ref={profiles.length ? undefined : first} className="profile-pick profile-new" onClick={() => setPage('new')}>
              <span className="crest crest-new" aria-hidden="true">+</span>
              <span><strong>Nuevo perfil</strong><small>Nombre, emblema y color</small></span>
            </button>
          </li>}
        </ul>
        <div className="menu-links">
          <button onClick={() => enter(null)}>Jugar como invitado</button>
        </div>
        <p className="profile-note">Sin contraseña: los perfiles son locales y no salen de este navegador.</p>
      </> : <ProfileEditor key={page} profile={editing} onDone={id => {
        // A new profile signs in straight away; backing out with no profiles at all plays as the guest.
        if (id && page === 'new') enter(id);
        else if (!useProfiles.getState().profiles.length) enter(null);
        else setPage('pick');
      }} />}
    </div>
  </div>;
}
