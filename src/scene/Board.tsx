import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { AdditiveBlending, Object3D, type Group, type InstancedMesh, type Mesh, type MeshBasicMaterial, type Texture } from 'three';
import { gsap } from 'gsap';
import type { Square } from 'chess.js';
import { squareToWorld } from '../chess/coords';
import { useSettings } from '../settings';
import { createBoardTextures, createFrameTexture, createGlowTexture, createGridTexture, createOrbitalBoardTextures, createOrbitalFrameTexture, createRingTexture } from './textures';
import { useTheme } from './useTheme';
import type { SceneTheme } from './themes';
import { camera, prefersReducedMotion } from './sceneBus';

export const SURFACE_Y = 0.08;
const FRAME_OUTER = 9.3;

export type LegalTarget = { square: Square; capture: boolean };

type BoardProps = {
  selected: Square | null;
  legalTargets: LegalTarget[];
  lastMove: { from: Square; to: Square } | null;
  checkSquare: Square | null;
  /** Active shifting portal squares in Portal Chess (CC-191). */
  portals?: readonly Square[];
  /** Portal square just entered, awaiting teleport target choice. */
  portalOrigin?: Square | null;
  /** Safe empty landing squares available for the active portal jump. */
  portalTargets?: readonly Square[];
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

type BoardTextures = { map: Texture; bump: Texture | null; emissive: Texture | null; frame: Texture; frameEmissive: Texture | null; glow: Texture; ring: Texture };

/** The board's textures for the scene: veined stone, or the orbital deck plates with lit seams (F13). */
function useSharedTextures(flip: boolean, labels: boolean, kind: SceneTheme['board']['kind']): BoardTextures {
  const markers = useMemo(() => ({ glow: createGlowTexture(), ring: createRingTexture() }), []);
  const surface = useMemo(() => {
    if (kind === 'deck') { const t = createOrbitalBoardTextures(); return { map: t.map, bump: null, emissive: t.emissive }; }
    const t = createBoardTextures(1024, kind);
    return { map: t.map, bump: t.bump, emissive: t.emissive };
  }, [kind]);
  // Coordinates use Cinzel (stone) or DM Sans (deck); build the frame once the webfont is ready.
  const makeFrame = () => (kind === 'deck'
    ? createOrbitalFrameTexture(FRAME_OUTER, 1024, flip, labels)
    : { map: createFrameTexture(FRAME_OUTER, 1024, flip, labels), emissive: null });
  const [frame, setFrame] = useState<{ map: Texture; emissive: Texture | null }>(makeFrame);
  useEffect(() => {
    let alive = true;
    setFrame(makeFrame());
    const font = kind === 'deck' ? '600 32px "DM Sans"' : '600 32px Cinzel';
    document.fonts?.load(font).then(() => { if (alive) setFrame(makeFrame()); }).catch(() => {});
    return () => { alive = false; };
  }, [flip, labels, kind]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { frame.map.dispose(); frame.emissive?.dispose(); }, [frame]);
  useEffect(() => () => { surface.map.dispose(); surface.bump?.dispose(); surface.emissive?.dispose(); }, [surface]);
  useEffect(() => () => { markers.glow.dispose(); markers.ring.dispose(); }, [markers]);
  return { ...surface, ...markers, frame: frame.map, frameEmissive: frame.emissive };
}

/**
 * The deck's answer to a move (F13): a ring of light runs out across the plates from the square a
 * piece lands on, and fades.
 */
function Pulse({ square, color, ring }: { square: Square; color: string; ring: Texture }) {
  const mesh = useRef<Mesh>(null);
  const [x, , z] = squareToWorld(square);
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m || prefersReducedMotion()) return;
    const material = m.material as MeshBasicMaterial;
    m.visible = true;
    const tl = gsap.timeline({ onComplete: () => { m.visible = false; } });
    tl.fromTo(m.scale, { x: 0.6, y: 0.6, z: 0.6 }, { x: 9, y: 9, z: 9, duration: 1.1, ease: 'power2.out' }, 0.05)
      .fromTo(material, { opacity: 0.9 }, { opacity: 0, duration: 1.1, ease: 'power1.in' }, 0.05);
    return () => { tl.kill(); m.visible = false; };
  }, [square]);
  return (
    <mesh ref={mesh} rotation={[-Math.PI / 2, 0, 0]} position={[x, SURFACE_Y + 0.007, z]} visible={false} raycast={noRaycast} renderOrder={2}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={ring} color={color} transparent opacity={0} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
    </mesh>
  );
}

/** The deck the station floats over: an endless lit grid that the fog swallows (F13). */
function GridFloor({ color, opacity }: { color: string; opacity: number }) {
  const grid = useMemo(() => { const t = createGridTexture(); t.repeat.set(40, 40); return t; }, []);
  useEffect(() => () => grid.dispose(), [grid]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, SURFACE_Y - 2.6, 0]} raycast={noRaycast}>
      <planeGeometry args={[80, 80]} />
      <meshBasicMaterial map={grid} color={color} transparent opacity={opacity} blending={AdditiveBlending} depthWrite={false} />
    </mesh>
  );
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
  const { markers } = useTheme();
  const group = useRef<Group>(null);
  const ringRef = useRef<Mesh>(null);
  const [x, , z] = squareToWorld(square);
  useLayoutEffect(() => {
    if (!group.current) return;
    const tween = gsap.fromTo(group.current.scale, { x: 0.78, y: 0.78, z: 0.78 }, { x: 1, y: 1, z: 1, duration: 0.2, ease: 'back.out(2)' });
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
      <Glow texture={glow} color={markers.select} size={1.35} opacity={0.5} />
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, SURFACE_Y + 0.006, 0]} raycast={noRaycast} renderOrder={3}>
        <planeGeometry args={[1.02, 1.02]} />
        <meshBasicMaterial map={ring} color={markers.selectRing} transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </mesh>
    </group>
  );
}

function LegalMarkers({ selected, targets, glow, ring }: { selected: Square | null; targets: LegalTarget[]; glow: Texture; ring: Texture }) {
  const { markers } = useTheme();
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
      const delay = reduced ? 0 : Math.min(0.11, Math.hypot(x - sx, z - sz) * 0.016);
      return gsap.fromTo(g.scale, { x: 0.68, y: 0.68, z: 0.68 }, { x: 1, y: 1, z: 1, duration: reduced ? 0.01 : 0.18, delay, ease: 'back.out(1.7)' });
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
            <Glow texture={glow} color={markers.capture} size={1.3} opacity={0.45} />
            <mesh ref={el => { captureRefs.current[i] = el; }} rotation={[-Math.PI / 2, 0, 0]} position={[0, SURFACE_Y + 0.006, 0]} raycast={noRaycast} renderOrder={3}>
              <planeGeometry args={[1.0, 1.0]} />
              <meshBasicMaterial map={ring} color={markers.captureRing} transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
            </mesh>
          </> : <>
            <Glow texture={glow} color={markers.legal} size={0.62} opacity={0.85} />
            <Glow texture={glow} color={markers.legalCore} size={0.2} opacity={0.9} y={SURFACE_Y + 0.006} />
          </>}
        </group>
      );
    })}
  </>;
}

function CheckMarker({ square, glow }: { square: Square; glow: Texture }) {
  const { markers } = useTheme();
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
        <meshBasicMaterial map={glow} color={markers.check} transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Shifting arcane vortex on an empty board square (Portal Chess, CC-191). */
function PortalVortex({ square, index, active, glow, ring }: { square: Square; index: number; active: boolean; glow: Texture; ring: Texture }) {
  const group = useRef<Group>(null);
  const outer = useRef<Mesh>(null);
  const halo = useRef<Mesh>(null);
  const [x, , z] = squareToWorld(square);
  const primary = index === 0 ? '#a78bfa' : '#38bdf8';
  const core = index === 0 ? '#67e8f9' : '#c4b5fd';

  useLayoutEffect(() => {
    if (!group.current || prefersReducedMotion()) return;
    const tween = gsap.fromTo(group.current.scale, { x: 0.72, y: 0.72, z: 0.72 }, { x: 1, y: 1, z: 1, duration: 0.32, ease: 'back.out(1.9)' });
    return () => { tween.kill(); };
  }, [square]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime + index * 2.1;
    if (outer.current) {
      outer.current.rotation.z = t * (active ? 2.4 : 1.15) * (index === 0 ? 1 : -1);
      (outer.current.material as MeshBasicMaterial).opacity = (active ? 0.92 : 0.72) + 0.18 * Math.sin(t * 4.2);
    }
    if (halo.current) {
      halo.current.position.y = SURFACE_Y + 0.16 + 0.045 * Math.sin(t * 2.8);
      halo.current.rotation.z = -t * (active ? 1.8 : 0.85);
      const s = (active ? 1.1 : 0.96) + 0.06 * Math.sin(t * 3.5);
      halo.current.scale.setScalar(s);
    }
  });

  return (
    <group ref={group} position={[x, 0, z]}>
      <Glow texture={glow} color={primary} size={active ? 1.45 : 1.2} opacity={active ? 0.65 : 0.42} y={SURFACE_Y + 0.005} />
      <Glow texture={glow} color={core} size={0.55} opacity={0.85} y={SURFACE_Y + 0.008} />
      <mesh ref={outer} rotation={[-Math.PI / 2, 0, 0]} position={[0, SURFACE_Y + 0.009, 0]} raycast={noRaycast} renderOrder={3}>
        <planeGeometry args={[0.96, 0.96]} />
        <meshBasicMaterial map={ring} color={primary} transparent opacity={0.8} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </mesh>
      <mesh ref={halo} rotation={[Math.PI / 2, 0, 0]} position={[0, SURFACE_Y + 0.16, 0]} raycast={noRaycast} renderOrder={4}>
        <torusGeometry args={[0.34, 0.024, 8, 28]} />
        <meshBasicMaterial color={core} transparent opacity={active ? 0.95 : 0.7} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Single-draw-call instanced landing pads for every safe teleport destination (CC-191). */
function PortalTargetPads({ targets, glow }: { targets: readonly Square[]; glow: Texture }) {
  const ref = useRef<InstancedMesh>(null);
  const matRef = useRef<MeshBasicMaterial>(null);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const dummy = new Object3D();
    targets.forEach((sq, i) => {
      const [x, , z] = squareToWorld(sq);
      dummy.position.set(x, SURFACE_Y + 0.007, z);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.count = targets.length;
    mesh.instanceMatrix.needsUpdate = true;
  }, [targets]);

  useFrame(({ clock }) => {
    if (!matRef.current) return;
    matRef.current.opacity = 0.56 + 0.24 * Math.sin(clock.elapsedTime * 5.2);
  });

  if (targets.length === 0) return null;
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, Math.max(1, targets.length)]} raycast={noRaycast} renderOrder={3}>
      <planeGeometry args={[0.74, 0.74]} />
      <meshBasicMaterial ref={matRef} map={glow} color="#67e8f9" transparent opacity={0.72} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
    </instancedMesh>
  );
}

export function Board({ selected, legalTargets, lastMove, checkSquare, portals = [], portalOrigin = null, portalTargets = [], onSquare, onHover, side = 'w' }: BoardProps) {
  const coordinates = useSettings(s => s.coordinates);
  const theme = useTheme();
  const look = theme.board;
  const tex = useSharedTextures(side === 'b', coordinates, look.kind);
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
        <meshStandardMaterial key={look.kind} map={tex.map} bumpMap={tex.bump} bumpScale={0.6} roughness={look.roughness} metalness={look.metalness}
          emissiveMap={tex.emissive} emissive={tex.emissive ? '#ffffff' : '#000000'} emissiveIntensity={look.emissive} />
      </mesh>

      {/* Frame with engraved coordinates. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, SURFACE_Y - 0.004, 0]} receiveShadow raycast={noRaycast}>
        <planeGeometry args={[FRAME_OUTER, FRAME_OUTER]} />
        <meshStandardMaterial key={look.kind} map={tex.frame} roughness={look.frame.roughness} metalness={look.frame.metalness}
          emissiveMap={tex.frameEmissive} emissive={tex.frameEmissive ? '#ffffff' : '#000000'} emissiveIntensity={look.frame.emissive} />
      </mesh>
      <mesh position={[0, SURFACE_Y - 0.26, 0]} castShadow receiveShadow raycast={noRaycast}>
        <boxGeometry args={[FRAME_OUTER, 0.5, FRAME_OUTER]} />
        <meshStandardMaterial color={look.sides} roughness={0.8} metalness={look.kind === 'deck' ? 0.5 : 0} />
      </mesh>
      {/* Bronze lip, then a wider stone plinth: the diorama base. */}
      <mesh position={[0, SURFACE_Y - 0.54, 0]} raycast={noRaycast}>
        <boxGeometry args={[FRAME_OUTER + 0.12, 0.07, FRAME_OUTER + 0.12]} />
        <meshStandardMaterial color={look.lip.color} metalness={look.lip.metalness} roughness={look.lip.roughness} emissive={look.lip.emissive ?? '#000000'} emissiveIntensity={look.lip.emissive ? 2.2 : 0} toneMapped={!look.lip.emissive} />
      </mesh>
      <mesh position={[0, SURFACE_Y - 0.8, 0]} receiveShadow raycast={noRaycast}>
        <boxGeometry args={[FRAME_OUTER + 0.7, 0.45, FRAME_OUTER + 0.7]} />
        <meshStandardMaterial color={look.plinth} roughness={0.9} metalness={look.kind === 'deck' ? 0.4 : 0} />
      </mesh>
      {/* The hall floor swallowed by the fog, or the station's grid far below. */}
      {look.floor.kind === 'stone'
        ? <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, SURFACE_Y - 1.03, 0]} receiveShadow raycast={noRaycast}>
          <circleGeometry args={[40, 48]} />
          <meshStandardMaterial color={look.floor.color} roughness={0.95} />
        </mesh>
        : <GridFloor color={look.floor.color} opacity={look.floor.opacity} />}

      {/* Feedback layers (never intercept clicks). */}
      <mesh ref={hover} rotation={[-Math.PI / 2, 0, 0]} visible={false} raycast={noRaycast} renderOrder={1}>
        <planeGeometry args={[0.97, 0.97]} />
        <meshBasicMaterial color={theme.markers.hover} transparent opacity={0.13} depthWrite={false} toneMapped={false} />
      </mesh>
      {lastMove && <>
        <SquareTint square={lastMove.from} color={theme.markers.last} opacity={0.16} />
        <SquareTint square={lastMove.to} color={theme.markers.last} opacity={0.26} />
      </>}
      {theme.pulse && lastMove && <Pulse key={`${lastMove.from}${lastMove.to}`} square={lastMove.to} color={theme.pulse} ring={tex.ring} />}
      {checkSquare && <CheckMarker square={checkSquare} glow={tex.glow} />}
      {portals.map((sq, i) => <PortalVortex key={`${i}-${sq}`} square={sq} index={i} active={portalOrigin === sq} glow={tex.glow} ring={tex.ring} />)}
      {portalTargets.length > 0 && <PortalTargetPads targets={portalTargets} glow={tex.glow} />}
      {selected && <SelectionMarker square={selected} glow={tex.glow} ring={tex.ring} />}
      <LegalMarkers selected={selected} targets={legalTargets} glow={tex.glow} ring={tex.ring} />
    </group>
  );
}
