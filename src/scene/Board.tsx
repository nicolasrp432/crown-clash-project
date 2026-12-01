import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { AdditiveBlending, type Group, type Mesh, type MeshBasicMaterial, type Texture } from 'three';
import { gsap } from 'gsap';
import type { Square } from 'chess.js';
import { squareToWorld } from '../chess/coords';
import { useSettings } from '../settings';
import { createBoardTextures, createFrameTexture, createGlowTexture, createRingTexture } from './textures';
import { camera, prefersReducedMotion } from './sceneBus';

export const SURFACE_Y = 0.08;
const FRAME_OUTER = 9.3;

export type LegalTarget = { square: Square; capture: boolean };

type BoardProps = {
  selected: Square | null;
  legalTargets: LegalTarget[];
  lastMove: { from: Square; to: Square } | null;
  checkSquare: Square | null;
  onSquare: (square: Square) => void;
  onHover: (square: Square | null) => void;
  /** The player's army: coordinates read upright from its end of the board. */
  side?: 'w' | 'b';
};

/** Maps a hit point on the play surface to a square, or null outside the 8×8 field. */
export function pointToSquare(x: number, z: number): Square | null {
  const file = Math.floor(x + 4);
  const rank = Math.floor(4 - z) + 1;
  if (file < 0 || file > 7 || rank < 1 || rank > 8) return null;
  return `${'abcdefgh'[file]}${rank}` as Square;
}

/** Ignore clicks that were really orbit drags. */
const isTap = (e: ThreeEvent<MouseEvent>) => e.delta < 6;

const noRaycast = () => null;

function useSharedTextures(flip: boolean, labels: boolean) {
  const textures = useMemo(() => ({ ...createBoardTextures(), glow: createGlowTexture(), ring: createRingTexture() }), []);
  // Coordinates use Cinzel; build the frame once the webfont is ready (falls back to serif).
  const [frame, setFrame] = useState<Texture>(() => createFrameTexture(FRAME_OUTER, 1024, flip, labels));
  useEffect(() => {
    let alive = true;
    setFrame(createFrameTexture(FRAME_OUTER, 1024, flip, labels));
    document.fonts?.load('600 32px Cinzel').then(() => { if (alive) setFrame(createFrameTexture(FRAME_OUTER, 1024, flip, labels)); }).catch(() => {});
    return () => { alive = false; };
  }, [flip, labels]);
  useEffect(() => () => frame.dispose(), [frame]);
  useEffect(() => () => { textures.map.dispose(); textures.bump.dispose(); textures.glow.dispose(); textures.ring.dispose(); }, [textures]);
  return { ...textures, frame };
}

function Glow({ texture, color, size, opacity, y = SURFACE_Y + 0.004 }: { texture: Texture; color: string; size: number; opacity: number; y?: number }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} raycast={noRaycast} renderOrder={2}>
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial map={texture} color={color} transparent opacity={opacity} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
    </mesh>
  );
}

function SquareTint({ square, color, opacity }: { square: Square; color: string; opacity: number }) {
  const [x, , z] = squareToWorld(square);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x, SURFACE_Y + 0.002, z]} raycast={noRaycast} renderOrder={1}>
      <planeGeometry args={[0.97, 0.97]} />
      <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

function SelectionMarker({ square, glow, ring }: { square: Square; glow: Texture; ring: Texture }) {
  const group = useRef<Group>(null);
  const ringRef = useRef<Mesh>(null);
  const [x, , z] = squareToWorld(square);
  useLayoutEffect(() => {
    if (!group.current) return;
    const tween = gsap.fromTo(group.current.scale, { x: 0.6, y: 0.6, z: 0.6 }, { x: 1, y: 1, z: 1, duration: 0.28, ease: 'back.out(2.4)' });
    return () => { tween.kill(); };
  }, [square]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (ringRef.current) {
      ringRef.current.rotation.z = t * 0.6;
      (ringRef.current.material as MeshBasicMaterial).opacity = 0.75 + 0.25 * Math.sin(t * 4);
    }
  });
  return (
    <group ref={group} position={[x, 0, z]}>
      <Glow texture={glow} color="#e8b45c" size={1.35} opacity={0.5} />
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, SURFACE_Y + 0.006, 0]} raycast={noRaycast} renderOrder={3}>
        <planeGeometry args={[1.02, 1.02]} />
        <meshBasicMaterial map={ring} color="#ffd27a" transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </mesh>
    </group>
  );
}

function LegalMarkers({ selected, targets, glow, ring }: { selected: Square | null; targets: LegalTarget[]; glow: Texture; ring: Texture }) {
  const refs = useRef<(Group | null)[]>([]);
  const captureRefs = useRef<(Mesh | null)[]>([]);
  const key = selected + targets.map(t => t.square).join();

  useLayoutEffect(() => {
    if (!selected) return;
    const [sx, , sz] = squareToWorld(selected);
    const reduced = prefersReducedMotion();
    const tweens = refs.current.slice(0, targets.length).map((g, i) => {
      if (!g) return null;
      const [x, , z] = squareToWorld(targets[i].square);
      const delay = reduced ? 0 : Math.hypot(x - sx, z - sz) * 0.035;
      return gsap.fromTo(g.scale, { x: 0.001, y: 0.001, z: 0.001 }, { x: 1, y: 1, z: 1, duration: reduced ? 0.01 : 0.32, delay, ease: 'back.out(2.6)' });
    });
    return () => tweens.forEach(t => t?.kill());
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    captureRefs.current.forEach((m, i) => {
      if (!m) return;
      m.rotation.z = -t * 0.9 + i;
      (m.material as MeshBasicMaterial).opacity = 0.7 + 0.3 * Math.sin(t * 5 + i);
    });
  });

  return <>
    {targets.map((target, i) => {
      const [x, , z] = squareToWorld(target.square);
      return (
        <group key={target.square} ref={el => { refs.current[i] = el; }} position={[x, 0, z]}>
          {target.capture ? <>
            <Glow texture={glow} color="#b8463f" size={1.3} opacity={0.45} />
            <mesh ref={el => { captureRefs.current[i] = el; }} rotation={[-Math.PI / 2, 0, 0]} position={[0, SURFACE_Y + 0.006, 0]} raycast={noRaycast} renderOrder={3}>
              <planeGeometry args={[1.0, 1.0]} />
              <meshBasicMaterial map={ring} color="#ff8a5c" transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
            </mesh>
          </> : <>
            <Glow texture={glow} color="#f2c46b" size={0.62} opacity={0.85} />
            <Glow texture={glow} color="#fff1c9" size={0.2} opacity={0.9} y={SURFACE_Y + 0.006} />
          </>}
        </group>
      );
    })}
  </>;
}

function CheckMarker({ square, glow }: { square: Square; glow: Texture }) {
  const mesh = useRef<Mesh>(null);
  const [x, , z] = squareToWorld(square);
  useFrame(({ clock }) => {
    if (!mesh.current) return;
    const pulse = 0.5 + 0.5 * Math.sin(clock.elapsedTime * 6);
    (mesh.current.material as MeshBasicMaterial).opacity = 0.55 + 0.35 * pulse;
    mesh.current.scale.setScalar(1 + 0.08 * pulse);
  });
  return (
    <group position={[x, 0, z]}>
      <mesh ref={mesh} rotation={[-Math.PI / 2, 0, 0]} position={[0, SURFACE_Y + 0.005, 0]} raycast={noRaycast} renderOrder={2}>
        <planeGeometry args={[1.6, 1.6]} />
        <meshBasicMaterial map={glow} color="#e0413c" transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </mesh>
    </group>
  );
}

export function Board({ selected, legalTargets, lastMove, checkSquare, onSquare, onHover, side = 'w' }: BoardProps) {
  const coordinates = useSettings(s => s.coordinates);
  const tex = useSharedTextures(side === 'b', coordinates);
  const hover = useRef<Mesh>(null);
  const hoverSquare = useRef<Square | null>(null);

  const setHover = (square: Square | null) => {
    if (hoverSquare.current === square) return;
    hoverSquare.current = square;
    onHover(square);
    if (!hover.current) return;
    hover.current.visible = !!square;
    if (square) {
      const [x, , z] = squareToWorld(square);
      hover.current.position.set(x, SURFACE_Y + 0.003, z);
    }
  };

  return (
    <group>
      {/* Play surface: one mesh, one draw call, clicks resolved from the hit point. */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, SURFACE_Y, 0]}
        userData={{ playSurface: true }}
        receiveShadow
        onClick={e => { e.stopPropagation(); if (!isTap(e) || e.nativeEvent.detail > 1) return; const sq = pointToSquare(e.point.x, e.point.z); if (sq) onSquare(sq); }}
        onDoubleClick={e => { e.stopPropagation(); camera.focus([e.point.x, 0.3, e.point.z], 2.4); }}
        onPointerMove={e => setHover(pointToSquare(e.point.x, e.point.z))}
        onPointerOut={() => setHover(null)}
      >
        <planeGeometry args={[8, 8]} />
        <meshStandardMaterial map={tex.map} bumpMap={tex.bump} bumpScale={0.6} roughness={0.62} metalness={0.04} />
      </mesh>

      {/* Frame with engraved coordinates. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, SURFACE_Y - 0.004, 0]} receiveShadow raycast={noRaycast}>
        <planeGeometry args={[FRAME_OUTER, FRAME_OUTER]} />
        <meshStandardMaterial map={tex.frame} roughness={0.7} metalness={0.15} />
      </mesh>
      <mesh position={[0, SURFACE_Y - 0.26, 0]} castShadow receiveShadow raycast={noRaycast}>
        <boxGeometry args={[FRAME_OUTER, 0.5, FRAME_OUTER]} />
        <meshStandardMaterial color="#2a221d" roughness={0.8} />
      </mesh>
      {/* Bronze lip, then a wider stone plinth: the diorama base. */}
      <mesh position={[0, SURFACE_Y - 0.54, 0]} raycast={noRaycast}>
        <boxGeometry args={[FRAME_OUTER + 0.12, 0.07, FRAME_OUTER + 0.12]} />
        <meshStandardMaterial color="#9c7338" metalness={0.75} roughness={0.36} />
      </mesh>
      <mesh position={[0, SURFACE_Y - 0.8, 0]} receiveShadow raycast={noRaycast}>
        <boxGeometry args={[FRAME_OUTER + 0.7, 0.45, FRAME_OUTER + 0.7]} />
        <meshStandardMaterial color="#1d1a19" roughness={0.9} />
      </mesh>
      {/* Hall floor, swallowed by the fog. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, SURFACE_Y - 1.03, 0]} receiveShadow raycast={noRaycast}>
        <circleGeometry args={[40, 48]} />
        <meshStandardMaterial color="#141820" roughness={0.95} />
      </mesh>

      {/* Feedback layers (never intercept clicks). */}
      <mesh ref={hover} rotation={[-Math.PI / 2, 0, 0]} visible={false} raycast={noRaycast} renderOrder={1}>
        <planeGeometry args={[0.97, 0.97]} />
        <meshBasicMaterial color="#f3d08a" transparent opacity={0.13} depthWrite={false} toneMapped={false} />
      </mesh>
      {lastMove && <>
        <SquareTint square={lastMove.from} color="#c9974b" opacity={0.16} />
        <SquareTint square={lastMove.to} color="#c9974b" opacity={0.26} />
      </>}
      {checkSquare && <CheckMarker square={checkSquare} glow={tex.glow} />}
      {selected && <SelectionMarker square={selected} glow={tex.glow} ring={tex.ring} />}
      <LegalMarkers selected={selected} targets={legalTargets} glow={tex.glow} ring={tex.ring} />
    </group>
  );
}
