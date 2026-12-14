import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { ACESFilmicToneMapping, type Group } from 'three';
import type { Color, PieceSymbol } from 'chess.js';
import { ARMY_PACK_IDS, ARMY_PACKS, UPCOMING_PACKS, assetFor, factionOf } from '../packs/registry';
import type { ArmyPackId } from '../packs/types';
import { CharacterErrorBoundary, CharacterModel, preloadPack } from '../scene/characters/CharacterModel';
import { PieceFigure } from '../scene/PieceFigure';
import { SCENE_IDS, SCENES } from '../scene/themes';
import { useSettings } from '../settings';
import { hasWebGL } from './LoadingScreen';

const PREVIEW_PIECES: readonly (readonly [PieceSymbol, string, string])[] = [
  ['k', '♚', 'Rey'],
  ['q', '♛', 'Reina'],
  ['r', '♜', 'Torre'],
  ['n', '♞', 'Caballo'],
  ['b', '♝', 'Alfil'],
  ['p', '♟', 'Peón'],
];

function TurntableFigure({ packId, color, piece }: { packId: ArmyPackId; color: Color; piece: PieceSymbol }) {
  const group = useRef<Group>(null);
  const asset = assetFor(packId, piece);
  const faction = factionOf(packId, color);
  const fallback = <PieceFigure type={piece} color={color} />;
  useFrame((_, delta) => {
    if (group.current) group.current.rotation.y += Math.min(delta, 0.05) * 0.7;
  });
  return (
    <group position={[0, -0.56, 0]}>
      {/* Pedestal glow ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[0.38, 0.46, 32]} />
        <meshBasicMaterial color={faction.arcaneLight} transparent opacity={0.65} />
      </mesh>
      <mesh position={[0, -0.04, 0]}>
        <cylinderGeometry args={[0.52, 0.58, 0.08, 28]} />
        <meshStandardMaterial color="#161f2e" metalness={0.5} roughness={0.45} />
      </mesh>
      <group ref={group} rotation={[0, Math.PI * 0.85, 0]}>
        {asset ? (
          <CharacterErrorBoundary fallback={fallback}>
            <Suspense fallback={fallback}>
              <CharacterModel key={`preview-${packId}-${piece}-${color}`} asset={asset} color={color} packId={packId} onAnimator={() => {}} />
            </Suspense>
          </CharacterErrorBoundary>
        ) : fallback}
      </group>
    </group>
  );
}

/**
 * 3D Armory view (CC-201): Mix & Match White Army, Black Army and Arena, with a live
 * rotating 3D miniature turntable preview and roadmap slots for upcoming packs.
 */
export function ArmoryPage({ onBack }: { onBack: () => void }) {
  const whiteArmy = useSettings(s => s.whiteArmy);
  const blackArmy = useSettings(s => s.blackArmy);
  const scene = useSettings(s => s.scene);
  const pieces = useSettings(s => s.pieces);
  const setSettings = useSettings(s => s.set);

  const [side, setSide] = useState<Color>('w');
  const [piece, setPiece] = useState<PieceSymbol>('k');
  const activePackId: ArmyPackId = side === 'w' ? whiteArmy : blackArmy;
  const activePack = ARMY_PACKS[activePackId];
  const activeFaction = activePack.factions[side];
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
              camera={{ position: [0, 0.65, 2.35], fov: 34, near: 0.1, far: 20 }}
              gl={{ antialias: true, alpha: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.1 }}
            >
              <Environment resolution={64} frames={1} environmentIntensity={0.85}>
                <Lightformer form="rect" intensity={2.4} color="#fff1dc" position={[-3, 4, 4]} scale={[5, 3, 1]} target={[0, 0, 0]} />
                <Lightformer form="rect" intensity={1.8} color={activeFaction.arcaneLight} position={[4, 2, -4]} scale={[4, 3, 1]} target={[0, 0, 0]} />
              </Environment>
              <hemisphereLight args={['#dce6f5', '#151c2b', 0.65]} />
              <directionalLight position={[-2.5, 5, 4]} intensity={2.4} color="#fff2de" />
              <directionalLight position={[3, 2.5, -4]} intensity={1.3} color={activeFaction.arcaneLight} />
              <TurntableFigure packId={activePackId} color={side} piece={piece} />
            </Canvas>
          ) : <div className="armory-no-webgl">{activeFaction.name}</div>}
          <div className="armory-stage-badge">
            <span className="armory-tag">{activePack.styleTag}</span>
            <strong>{activeFaction.name}</strong>
          </div>
          <div className="armory-piece-bar" role="group" aria-label="Inspeccionar pieza">
            {PREVIEW_PIECES.map(([sym, glyph, label]) => (
              <button key={sym} aria-pressed={piece === sym} onClick={() => setPiece(sym)} title={label} aria-label={label}>{glyph}</button>
            ))}
          </div>
        </div>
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

      <div className="armory-pack-grid">
        {ARMY_PACK_IDS.map(id => {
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
                  <span className="armory-tag">{p.styleTag}</span>
                </div>
                <strong>{p.name}</strong>
                <small>{f.name} · {p.tagline}</small>
              </button>
              <button className="armory-pack-both" onClick={() => equipBoth(id)} title={`Usar ${p.name} en ambos bandos`}>
                Ambos bandos
              </button>
            </div>
          );
        })}
      </div>

      <div className="armory-row">
        <div className="menu-style-group">
          <span className="menu-style-label">ESCENARIO</span>
          <div className="segmented">
            {SCENE_IDS.map(id => (
              <button key={id} aria-pressed={scene === id} onClick={() => setSettings({ scene: id })}>
                <i className={`swatch swatch-${id}`} aria-hidden="true" />{SCENES[id].name}
              </button>
            ))}
          </div>
        </div>
        <div className="menu-style-group">
          <span className="menu-style-label">MODO DE PIEZAS</span>
          <div className="segmented">
            <button aria-pressed={pieces === 'heroes'} onClick={() => setSettings({ pieces: 'heroes' })}>Ejércitos 3D</button>
            <button aria-pressed={pieces === 'classic'} onClick={() => setSettings({ pieces: 'classic' })}>Clásicas</button>
          </div>
        </div>
      </div>

      <div className="armory-upcoming">
        <span className="menu-style-label">PRÓXIMOS EJÉRCITOS MODULARES</span>
        <div className="armory-upcoming-grid">
          {UPCOMING_PACKS.map(u => (
            <div key={u.id} className="armory-upcoming-item">
              <span className="armory-swatches" aria-hidden="true">
                <i style={{ background: u.swatch[0] }} />
                <i style={{ background: u.swatch[1] }} />
              </span>
              <div>
                <strong>{u.name} <em>{u.styleTag}</em></strong>
                <small>{u.tagline}</small>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="menu-actions">
        <button className="menu-start" onClick={onBack}>✓ Listo para jugar</button>
      </div>
    </div>
  );
}
