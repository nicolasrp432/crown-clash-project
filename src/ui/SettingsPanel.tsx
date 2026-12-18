import { useGameStore } from '../chess/store';
import { useAudioSettings } from '../audio/settings';
import { useSettings, type BattleMode, type PieceStyle, type Quality } from '../settings';
import { ARMY_PACK_IDS } from '../packs/registry';
import type { ArmyPackId } from '../packs/types';
import { preloadPack } from '../scene/characters/CharacterModel';
import { SCENE_IDS, type SceneId } from '../scene/themes';

const SCENE_SHORT: Record<SceneId, string> = {
  reino: 'Pradera',
  orbital: 'Base Lunar',
  cripta: 'Volcán',
  santuario: 'Invierno',
  nexo: 'Nexo',
};

const ARMY_SHORT: Record<ArmyPackId, string> = {
  chunky: 'Reino 3D',
  chunky_orbital: 'Astro 3D',
  chunky_infernal: 'Calaveras',
  chunky_monumental: 'Guardianes',
  legends: 'Leyendas',
  doomsday: 'Destino',
  medieval: 'Medieval',
  orbital: 'Orbital',
  infernal: 'Infernal',
  monumental: 'Piedra',
};

export function SpeakerIcon({ muted }: { muted: boolean }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor" fillOpacity=".18" />
    {muted
      ? <path d="M16 9.5l5 5M21 9.5l-5 5" />
      : <><path d="M15.5 9a4.2 4.2 0 0 1 0 6" /><path d="M18.2 6.5a8 8 0 0 1 0 11" /></>}
  </svg>;
}

function Segmented<T extends string>({ label, value, options, onChange, disabled, hint }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void; disabled?: boolean; hint?: string }) {
  return <div className="setting">
    <span className="setting-label">{label}</span>
    <div className="segmented" role="group" aria-label={label}>
      {options.map(([v, text]) => <button key={v} aria-pressed={value === v} disabled={disabled} onClick={() => onChange(v)}>{text}</button>)}
    </div>
    {hint && <small className="setting-hint">{hint}</small>}
  </div>;
}

const PIECE_STYLES: readonly (readonly [PieceStyle, string])[] = [['heroes', '3D'], ['classic', 'Clásicas']];
const SCENE_OPTIONS: readonly (readonly [SceneId, string])[] = SCENE_IDS.map(id => [id, SCENE_SHORT[id]] as const);
const ARMY_OPTIONS: readonly (readonly [ArmyPackId, string])[] = ARMY_PACK_IDS.map(id => [id, ARMY_SHORT[id]] as const);

const BATTLES: readonly (readonly [BattleMode, string])[] = [['full', '1×'], ['quick', '2×'], ['off', 'Sin duelos']];
const QUALITIES: readonly (readonly [Quality, string])[] = [['high', 'Alta'], ['balanced', 'Media'], ['low', 'Baja']];

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return <label className="toggle">
    <span><span className="setting-label">{label}</span></span>
    <input type="checkbox" role="switch" checked={value} onChange={e => onChange(e.target.checked)} />
    <i aria-hidden="true" />
  </label>;
}

const CAN_VIBRATE = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

export function SettingsPanel({ expanded = false }: { expanded?: boolean }) {
  const battles = useSettings(s => s.battles);
  const quality = useSettings(s => s.quality);
  const hints = useSettings(s => s.hints);
  const coordinates = useSettings(s => s.coordinates);
  const rotate = useSettings(s => s.rotate);
  const haptics = useSettings(s => s.haptics);
  const cameraLock = useSettings(s => s.cameraLock);
  const pieces = useSettings(s => s.pieces);
  const scene = useSettings(s => s.scene);
  const whiteArmy = useSettings(s => s.whiteArmy);
  const blackArmy = useSettings(s => s.blackArmy);
  const setSettings = useSettings(s => s.set);
  const dueling = useGameStore(s => !!s.duel);
  const volume = useAudioSettings(s => s.volume);
  const muted = useAudioSettings(s => s.muted);
  const setVolume = useAudioSettings(s => s.setVolume);
  const toggleMute = useAudioSettings(s => s.toggleMute);
  const controls = <>
    <Segmented label="Escenario" value={scene} options={SCENE_OPTIONS} onChange={v => setSettings({ scene: v })} />
    <Segmented label="Piezas" value={pieces} options={PIECE_STYLES} onChange={v => setSettings({ pieces: v })} disabled={dueling} />
    {pieces === 'heroes' && <div className="army-selects">
      {(['whiteArmy', 'blackArmy'] as const).map(key => (
        <label className="setting" key={key}>
          <span className="setting-label">{key === 'whiteArmy' ? 'Ejército blanco' : 'Ejército negro'}</span>
          <select value={key === 'whiteArmy' ? whiteArmy : blackArmy} disabled={dueling}
            onChange={event => {
              const pack = event.target.value as ArmyPackId;
              preloadPack(pack);
              setSettings({ [key]: pack });
            }}>
            {ARMY_OPTIONS.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
          </select>
        </label>
      ))}
    </div>}
    <Segmented label="Batallas" value={pieces === 'classic' ? 'off' : battles} options={BATTLES} onChange={v => setSettings({ battles: v })} disabled={pieces === 'classic'} />
    <Segmented label="Calidad" value={quality} options={QUALITIES} onChange={v => setSettings({ quality: v })} />
    <div className="setting">
      <span className="setting-label">Sonido</span>
      <div className="sound-row">
        <button className="sound-mute" onClick={toggleMute} aria-pressed={muted} aria-label={muted ? 'Activar el sonido' : 'Silenciar'} title="Silenciar (M)"><SpeakerIcon muted={muted} /></button>
        <input type="range" min={0} max={100} step={1} value={Math.round((muted ? 0 : volume) * 100)} onChange={e => setVolume(Number(e.target.value) / 100)} aria-label="Volumen" />
        <span className="sound-level">{muted ? 'Mudo' : `${Math.round(volume * 100)}%`}</span>
      </div>
    </div>
    <Toggle label="Jugadas posibles" value={hints} onChange={v => setSettings({ hints: v })} />
    <Toggle label="Coordenadas" value={coordinates} onChange={v => setSettings({ coordinates: v })} />
    <Toggle label="Fijar cámara" value={cameraLock} onChange={v => setSettings({ cameraLock: v })} />
    <Toggle label="Girar tablero" value={rotate} onChange={v => setSettings({ rotate: v })} />
    {CAN_VIBRATE && <Toggle label="Vibración" value={haptics} onChange={v => setSettings({ haptics: v })} />}
  </>;
  if (expanded) return <div className="settings-pane">{controls}</div>;
  return <details className="settings"><summary>AJUSTES</summary>{controls}</details>;
}
