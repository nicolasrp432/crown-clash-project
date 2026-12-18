import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import type { PieceSymbol } from 'chess.js';
import { CharacterModel } from '../scene/characters/CharacterModel';
import type { CharacterAnimator, ClipName } from '../scene/characters/CharacterAnimator';
import { assetFor, isArmyPackId } from '../packs/registry';

const CLIPS: ClipName[] = ['Idle', 'Move', 'Attack', 'Block', 'Hit', 'Defeat', 'Victory', 'Check', 'Bash', 'Cleave', 'Throw', 'Cast', 'Promote'];

/**
 * Dev-only animation viewer: `/?viewer=pawn`, `/?viewer=king`. Both factions side by side, every clip on demand,
 * and `window.__cc.viewer.pose(clip, seconds)` to freeze exact frames for tools/qa.
 */
export function CharacterViewer({ type }: { type: PieceSymbol }) {
  const params = new URLSearchParams(location.search);
  const requested = params.get('pack');
  const pack = isArmyPackId(requested) ? requested : 'medieval';
  const color = params.get('side') === 'b' ? 'b' : 'w';
  const asset = assetFor(pack, type, color);
  const animators = useRef<(CharacterAnimator | null)[]>([null, null]);
  const [clip, setClip] = useState<ClipName>('Idle');
  const [ready, setReady] = useState(0);
  /** Extra yaw for profile views in QA (0 = both face the camera). */
  const [turn, setTurn] = useState(0);

  useEffect(() => {
    const w = window as unknown as { __cc?: Record<string, unknown> };
    w.__cc = {
      ...w.__cc,
      viewer: {
        ready: () => animators.current.every(Boolean),
        clips: () => animators.current[0] ? CLIPS.filter(c => animators.current[0]!.has(c)) : [],
        manifest: () => asset?.manifest.clips ?? {},
        pose: (name: ClipName, t: number) => animators.current.every(a => a?.pose(name, t)),
        turn: (rad: number) => setTurn(rad),
        play: (name: ClipName) => { animators.current.forEach(a => { a?.resume(); a?.play(name); }); setClip(name); },
      },
    };
  }, []);

  if (!asset) return <p style={{ padding: 24 }}>No Blender character registered for “{type}”.</p>;
  const play = (name: ClipName) => {
    animators.current.forEach(a => { a?.resume(); a?.play(name, { fade: 0.15 }); });
    setClip(name);
  };
  const impact = asset.manifest.clips.Attack?.impactTime;

  return (
    <main style={{ height: '100vh', display: 'grid', gridTemplateRows: 'auto 1fr', background: '#0b1018', color: '#eaddc8' }}>
      <header style={{ display: 'flex', flexWrap: 'wrap', gap: 8, padding: 12, alignItems: 'center', fontSize: 13 }}>
        <strong style={{ fontFamily: 'Cinzel, serif', letterSpacing: '.08em', marginRight: 8 }}>{asset.manifest.asset} · viewer</strong>
        {CLIPS.filter(name => asset.manifest.clips[name]).map(name => (
          <button key={name} onClick={() => play(name)} aria-pressed={clip === name}
            style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #9f8156', background: clip === name ? '#b58a50' : 'transparent', color: clip === name ? '#111a27' : '#eaddc8' }}>
            {name} {asset.manifest.clips[name] ? `${asset.manifest.clips[name].duration.toFixed(2)}s` : '—'}
          </button>
        ))}
        <span style={{ marginLeft: 'auto', color: '#8c9ead' }}>
          {asset.manifest.triangles} tris · {(asset.manifest.glbBytes / 1024).toFixed(0)} KiB{impact !== undefined ? ` · impact @ ${impact.toFixed(3)}s` : ''} · {ready}/2 loaded
        </span>
      </header>
      <Canvas shadows camera={{ position: [0, 0.4 + asset.manifest.height * 0.65, 1.6 + asset.manifest.height * 1.1], fov: 35 }} dpr={[1, 2]}>
        <color attach="background" args={['#0B1230']} />
        <hemisphereLight args={['#FFF6E8', '#1B2A4A', 0.85]} />
        <directionalLight position={[-2.5, 4.5, 3.5]} intensity={2.4} color="#FFF6E5" castShadow shadow-mapSize={[1024, 1024]} />
        <directionalLight position={[2.5, 2.5, -3.5]} intensity={1.45} color="#5EB6FF" />
        <Environment resolution={128} frames={1} environmentIntensity={0.95}>
          <Lightformer form="rect" intensity={2.4} color="#FFF5E0" position={[-4, 5, 4]} scale={[6, 3, 1]} target={[0, 0, 0]} />
          <Lightformer form="rect" intensity={1.6} color="#5EB6FF" position={[5, 3, -5]} scale={[5, 2, 1]} target={[0, 0, 0]} />
          <Lightformer form="rect" intensity={1.3} color="#EEF5FF" position={[0, 7, 1]} scale={[10, 6, 1]} target={[0, 0, 0]} />
        </Environment>
        <Suspense fallback={null}>
          {(['w', 'b'] as const).map((color, i) => (
            <group key={color} position={[i === 0 ? -0.45 : 0.45, 0, 0]} rotation={[0, Math.PI + turn, 0]}>
              <CharacterModel asset={asset} packId={pack} color={color} onAnimator={a => { animators.current[i] = a; setReady(animators.current.filter(Boolean).length); }} />
            </group>
          ))}
        </Suspense>
        <ContactShadows position={[0, 0.001, 0]} opacity={0.55} scale={4} blur={2.2} far={1.5} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <circleGeometry args={[2.2, 48]} />
          <meshStandardMaterial color="#1B2A4A" roughness={0.85} />
        </mesh>
        <OrbitControls target={[0, asset.manifest.height * 0.5, 0]} enablePan={false} minDistance={1.2} maxDistance={5} />
      </Canvas>
    </main>
  );
}
