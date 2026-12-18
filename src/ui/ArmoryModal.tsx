import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { ACESFilmicToneMapping } from 'three';
import type { CharacterAnimator } from '../scene/characters/CharacterAnimator';
import { prefersReducedMotion } from '../scene/sceneBus';
import type { Color, PieceSymbol } from 'chess.js';
import { ARMY_PACK_IDS, ARMY_PACKS, UPCOMING_PACKS, assetFor, factionOf } from '../packs/registry';
import type { ArmyPackId } from '../packs/types';
import { CharacterErrorBoundary, CharacterModel, preloadPack } from '../scene/characters/CharacterModel';
import { PieceFigure } from '../scene/PieceFigure';
import { SCENE_IDS, SCENES, type SceneId } from '../scene/themes';
import { useSettings } from '../settings';
import { hasWebGL } from './LoadingScreen';
import { IconBolt, IconCastle, IconCheck, IconColumns, IconFlame, IconOrbit, IconPlay, SceneIcon } from './Icons';

const PREVIEW_PIECES: readonly (readonly [PieceSymbol, string, string])[] = [
  ['k', '♚', 'Rey'],
  ['q', '♛', 'Reina'],
  ['r', '♜', 'Torre'],
  ['n', '♞', 'Caballo'],
  ['b', '♝', 'Alfil'],
  ['p', '♟', 'Peón'],
];

const SCENE_SHORT: Record<SceneId, string> = {
  reino: 'Pradera',
  orbital: 'Base Lunar',
  cripta: 'Volcán',
  santuario: 'Invierno',
  nexo: 'Nexo',
};

function PackIcon({ id }: { id: ArmyPackId }) {
  if (id === 'orbital' || id === 'chunky_orbital') return <IconOrbit size={14} />;
  if (id === 'infernal' || id === 'chunky_infernal') return <IconFlame size={14} />;
  if (id === 'monumental' || id === 'chunky_monumental') return <IconColumns size={14} />;
  if (id === 'legends' || id === 'doomsday') return <IconBolt size={14} />;
  return <IconCastle size={14} />;
}

function TurntableFigure({ packId, color, piece, onAnimator }: { packId: ArmyPackId; color: Color; piece: PieceSymbol; onAnimator: (animator: CharacterAnimator | null) => void }) {
  const asset = assetFor(packId, piece, color);
  const faction = factionOf(packId, color);
  const fallback = <PieceFigure type={piece} color={color} />;
  return (
    <group position={[0, -0.56, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <ringGeometry args={[0.38, 0.48, 32]} />
        <meshBasicMaterial color={faction.arcaneLight} transparent opacity={0.78} />
      </mesh>
      <mesh position={[0, -0.05, 0]}>
        <cylinderGeometry args={[0.52, 0.56, 0.11, 28]} />
        <meshPhysicalMaterial color="#233970" metalness={0.14} roughness={0.26} clearcoat={0.85} clearcoatRoughness={0.14} />
      </mesh>
      <mesh position={[0, -0.005, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.52, 0.025, 10, 32]} />
        <meshPhysicalMaterial color="#E8A92E" metalness={0.82} roughness={0.2} clearcoat={0.85} />
      </mesh>
      <group rotation={[0, Math.PI * 0.93, 0]}>
        {asset ? (
          <CharacterErrorBoundary fallback={fallback}>
            <Suspense fallback={fallback}>
              <CharacterModel key={`preview-${packId}-${piece}-${color}`} asset={asset} color={color} packId={packId} onAnimator={onAnimator} />
            </Suspense>
          </CharacterErrorBoundary>
        ) : fallback}
      </group>
    </group>
  );
}

/**
 * 3D Armory view (CC-201, CC-212, CC-213): Mix & Match across 4 full 6-piece 3D armies
 * and 4 arenas with a live rotating 3D miniature turntable preview.
 */
export function ArmoryPage({ onBack }: { onBack: () => void }) {
  const whiteArmy = useSettings(s => s.whiteArmy);
  const blackArmy = useSettings(s => s.blackArmy);
  const scene = useSettings(s => s.scene);
  const pieces = useSettings(s => s.pieces);
  const setSettings = useSettings(s => s.set);

  const animator = useRef<CharacterAnimator | null>(null);
  const [rotate, setRotate] = useState(() => !prefersReducedMotion());
  const [side, setSide] = useState<Color>('w');
  const [piece, setPiece] = useState<PieceSymbol>('k');
  const [filter, setFilter] = useState<'all' | 'toy3d' | 'classic'>('all');
  const activePackId: ArmyPackId = side === 'w' ? whiteArmy : blackArmy;
  const activeLabel = PREVIEW_PIECES.find(([id]) => id === piece)?.[2];
  const activeFaction = factionOf(activePackId, side);
  const guard = activePackId === 'legends' && side === 'b' && (piece === 'n' || piece === 'r' || piece === 'b')
    ? ({ n: ['Lancero','Cleave','Barrido'], b: ['Oráculo','Cast','Conjuro'], r: ['Bastión','Bash','Falla sísmica'] } as const)[piece] : undefined;
  const visiblePacks = ARMY_PACK_IDS.filter(id => filter === 'all' || ARMY_PACKS[id].collection === filter);
  const webgl = hasWebGL();

  useEffect(() => {
    preloadPack(activePackId);
  }, [activePackId]);

  const equip = (id: ArmyPackId) => {
    preloadPack(id);
    setSettings(side === 'w' ? { whiteArmy: id, pieces: 'heroes' } : { blackArmy: id, pieces: 'heroes' });
  };
  const equipBoth = (id: ArmyPackId) => {
    preloadPack(id);
    setSettings({ whiteArmy: id, blackArmy: id, pieces: 'heroes' });
  };

  return (
    <div className="armory-page">
      <div className="armory-stage">
        <div className="armory-viewport" aria-label={`Vista 3D de ${activeFaction.name}`}>
          {webgl ? (
            <Canvas
              dpr={[1, 1.5]}
              camera={{ position: [0, 0.48, 2.8], fov: 35, near: 0.1, far: 20 }}
              gl={{ antialias: true, alpha: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.1 }}
            >
              <Environment resolution={64} frames={1} environmentIntensity={1.12}>
                <Lightformer form="rect" intensity={3.0} color="#FFF8E8" position={[-3.5, 5, 4.5]} scale={[6, 3.5, 1]} target={[0, 0, 0]} />
                <Lightformer form="rect" intensity={2.2} color="#6FB8FF" position={[4, 3, -4]} scale={[4.5, 3.5, 1]} target={[0, 0, 0]} />
                <Lightformer form="rect" intensity={1.8} color="#EEF5FF" position={[0, 6.5, 1]} scale={[7, 3, 1]} target={[0, 0, 0]} />
              </Environment>
              <hemisphereLight args={['#FFFBF2', '#1B2A4A', 0.92]} />
              <directionalLight position={[-3, 5.5, 4.5]} intensity={2.7} color="#FFF6E5" />
              <directionalLight position={[3.5, 3, -4.5]} intensity={1.65} color="#68B8FF" />
              <directionalLight position={[3, 2, 3.5]} intensity={0.72} color="#DCEBFF" />
              <OrbitControls autoRotate={rotate} autoRotateSpeed={1.5} enablePan={false}
                minPolarAngle={0.45} maxPolarAngle={1.75} minDistance={1.25} maxDistance={4.5}
                onStart={() => setRotate(false)} />
              <TurntableFigure packId={activePackId} color={side} piece={piece} onAnimator={a => { animator.current = a; }}/>
            </Canvas>
          ) : <div className="armory-no-webgl">{activeFaction.name}</div>}
          <div className="armory-stage-badge">
            <PackIcon id={activePackId} />
            <strong>{activeLabel} · {guard?.[0] ?? activeFaction.name}</strong>
          </div>
          <div className="armory-piece-bar" role="group" aria-label="Inspeccionar pieza">
            {PREVIEW_PIECES.map(([sym, glyph, label]) => (
              <button key={sym} aria-pressed={piece === sym} onClick={() => setPiece(sym)} title={label} aria-label={label}>{glyph}</button>
            ))}
          </div>
        </div>
        {webgl && <div className="armory-controls segmented">
          <button aria-pressed={rotate} onClick={() => setRotate(!rotate)}><IconOrbit/> {guard ? 'Girar' : 'Giro automático'}</button>
          <button onClick={() => { setRotate(false); animator.current?.play('Attack'); }}><IconPlay/> Ataque</button>
          {guard && <button onClick={() => { setRotate(false); animator.current?.play(guard[1]); }}><IconBolt size={14}/>{guard[2]}</button>}
        </div>}
      </div>

      <div className="armory-side-tabs segmented" role="group" aria-label="Bando a configurar">
        <button aria-pressed={side === 'w'} onClick={() => setSide('w')}>
          <i className="swatch" style={{ background: factionOf(whiteArmy, 'w').swatch }} aria-hidden="true" />
          Blancas · {factionOf(whiteArmy, 'w').shortName}
        </button>
        <button aria-pressed={side === 'b'} onClick={() => setSide('b')}>
          <i className="swatch" style={{ background: factionOf(blackArmy, 'b').swatch }} aria-hidden="true" />
          Negras · {factionOf(blackArmy, 'b').shortName}
        </button>
      </div>

      <div className="segmented compact-seg" role="group" aria-label="Filtrar estilo de piezas">
        <button aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>Todos ({ARMY_PACK_IDS.length})</button>
        <button aria-pressed={filter === 'toy3d'} onClick={() => setFilter('toy3d')}>Miniaturas ({ARMY_PACK_IDS.filter(id => ARMY_PACKS[id].collection === 'toy3d').length})</button>
        <button aria-pressed={filter === 'classic'} onClick={() => setFilter('classic')}>Originales ({ARMY_PACK_IDS.filter(id => ARMY_PACKS[id].collection === 'classic').length})</button>
      </div>

      <div className="armory-pack-grid">
        {visiblePacks.map(id => {
          const p = ARMY_PACKS[id];
          const f = p.factions[side];
          const selected = activePackId === id;
          return (
            <div key={id} className={`armory-pack-card${selected ? ' selected' : ''}`}>
              <button className="armory-pack-pick" aria-pressed={selected} onClick={() => equip(id)}>
                <div className="armory-pack-head">
                  <span className="armory-swatches" aria-hidden="true">
                    <i style={{ background: p.factions.w.swatch }} />
                    <i style={{ background: p.factions.b.swatch }} />
                  </span>
                  <span className="armory-tag"><PackIcon id={id} /> {p.styleTag}</span>
                </div>
                <strong>{p.name}</strong>
                <small>{f.name}</small>
              </button>
              <button className="armory-pack-both" onClick={() => equipBoth(id)} title={`Usar ${p.name} en ambos bandos`}>
                Ambos
              </button>
            </div>
          );
        })}
      </div>

      <div className="armory-arenas">
        <div className="arena-chips" role="group" aria-label="Escenario">
          {SCENE_IDS.map(id => (
            <button key={id} className="arena-chip" aria-pressed={scene === id} onClick={() => setSettings({ scene: id })} title={SCENES[id].name}>
              <i className={`swatch swatch-${id}`} aria-hidden="true" />
              <SceneIcon id={id} size={14} />
              <span>{SCENE_SHORT[id]}</span>
            </button>
          ))}
        </div>
        <div className="segmented compact-seg" role="group" aria-label="Modo de piezas">
          <button aria-pressed={pieces === 'heroes'} onClick={() => setSettings({ pieces: 'heroes' })}>Ejércitos 3D</button>
          <button aria-pressed={pieces === 'classic'} onClick={() => setSettings({ pieces: 'classic' })}>Clásicas</button>
        </div>
      </div>

      <div className="armory-upcoming">
        <span className="menu-style-label">PRÓXIMAMENTE</span>
        <div className="armory-upcoming-grid">
          {UPCOMING_PACKS.map(u => (
            <div key={u.id} className="armory-upcoming-item">
              <span className="armory-swatches" aria-hidden="true">
                <i style={{ background: u.swatch[0] }} />
                <i style={{ background: u.swatch[1] }} />
              </span>
              <strong>{u.name} <em>{u.styleTag}</em></strong>
            </div>
          ))}
        </div>
      </div>

      <div className="menu-actions">
        <button className="menu-start" onClick={onBack}><IconCheck size={15} /> Listo</button>
      </div>
    </div>
  );
}
