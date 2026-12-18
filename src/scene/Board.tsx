import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import {
  AdditiveBlending,
  Color,
  ExtrudeGeometry,
  Object3D,
  Shape,
  type Group,
  type InstancedMesh,
  type Mesh,
  type MeshBasicMaterial,
  type Texture,
} from 'three';
import { gsap } from 'gsap';
import type { Square } from 'chess.js';
import { squareToWorld } from '../chess/coords';
import { useSettings } from '../settings';
import { createDioramaCoordTexture, createGlowTexture, createRingTexture } from './textures';
import { NexusFrame, marbleMap } from './Nexus';
import { useTheme } from './useTheme';
import type { DioramaLook } from './themes';
import { camera, prefersReducedMotion } from './sceneBus';

export const SURFACE_Y = 0.08;
const FRAME_OUTER = 9.04;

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

/**
 * Builds a chunky rounded-square block geometry with softly beveled top & bottom rims (ADR-0010).
 * Top surface sits at y = 0; body extends downward to y = -totalHeight so tiles align at SURFACE_Y.
 */
export function createBeveledBlockGeometry(
  innerSize: number,
  bodyHeight: number,
  cornerRadius: number,
  bevelSize: number,
  bevelThickness: number,
  bevelSegments = 3,
): ExtrudeGeometry {
  const h = innerSize / 2;
  const r = Math.min(cornerRadius, h * 0.48);
  const shape = new Shape();
  shape.moveTo(-h + r, -h);
  shape.lineTo(h - r, -h);
  shape.quadraticCurveTo(h, -h, h, -h + r);
  shape.lineTo(h, h - r);
  shape.quadraticCurveTo(h, h, h - r, h);
  shape.lineTo(-h + r, h);
  shape.quadraticCurveTo(-h, h, -h, h - r);
  shape.lineTo(-h, -h + r);
  shape.quadraticCurveTo(-h, -h, -h + r, -h);

  const geo = new ExtrudeGeometry(shape, {
    depth: Math.max(0.01, bodyHeight - bevelThickness * 2),
    bevelEnabled: true,
    bevelSegments,
    steps: 1,
    bevelSize,
    bevelThickness,
    curveSegments: 8,
  });
  // Rotate so extrusion runs vertically along -Y with top cap cleanly at y = 0.
  geo.rotateX(Math.PI / 2);
  geo.translate(0, -bevelThickness, 0);
  geo.computeVertexNormals();
  return geo;
}

/** Deterministic subtle per-tile variation so the 64 chunky blocks feel handcrafted. */
function tileNoise(file: number, rank: number): number {
  const n = Math.sin((file + 1) * 12.9898 + (rank + 1) * 78.233) * 43758.5453;
  return n - Math.floor(n);
}

/**
 * Floating 8x8 chunky beveled block diorama island (ADR-0010):
 * - 64 individual glossy beveled top blocks (2 InstancedMeshes: light & dark)
 * - 64 layered cross-section soil/rock/ice/magma sub-blocks (2 InstancedMeshes)
 * - Chunky beveled outer collar bezel with gold/neon accent band and soft studio under-glow.
 */
function ChunkyDioramaIsland({ look, coordsTex }: { look: DioramaLook; coordsTex: Texture }) {
  const lightRef = useRef<InstancedMesh>(null);
  const darkRef = useRef<InstancedMesh>(null);
  const subARef = useRef<InstancedMesh>(null);
  const subBRef = useRef<InstancedMesh>(null);

  const nexus = useTheme().biome === 'nexo';
  const marble = useMemo(() => nexus ? marbleMap() : null, [nexus]);
  useEffect(() => () => marble?.dispose(), [marble]);
  const geos = useMemo(() => ({
    // Top glossy biome cap (footprint ~0.97 with rounded bevel rims -> crisp micro-crevice seams)
    cap: nexus ? createBeveledBlockGeometry(0.95, 0.22, 0.05, 0.019, 0.021, 2) : createBeveledBlockGeometry(0.87, 0.22, 0.11, 0.048, 0.046, 3),
    // Middle terrain cross-section layer (soil / ice / volcanic rock / steel)
    subA: createBeveledBlockGeometry(0.90, 0.28, 0.10, 0.036, 0.034, 2),
    // Bottom bedrock layer with chunky island silhouette
    subB: createBeveledBlockGeometry(0.86, 0.30, 0.11, 0.04, 0.038, 2),
    // Outer chunky beveled collar holding coordinates around the 8x8 island
    collar: createBeveledBlockGeometry(FRAME_OUTER - 0.18, 0.34, 0.36, 0.09, 0.075, 3),
    // Glossy beveled gold/accent wrap band under the collar
    band: createBeveledBlockGeometry(FRAME_OUTER - 0.06, 0.14, 0.38, 0.055, 0.045, 2),
    // Thick tapered diorama bedrock underside
    plinth: createBeveledBlockGeometry(FRAME_OUTER - 0.34, 0.38, 0.34, 0.08, 0.075, 3),
  }), [nexus]);

  useLayoutEffect(() => {
    if (!nexus) return;
    const {position, uv} = geos.cap.attributes;
    for (let i=0; i<position.count; ++i) uv.setXY(i, position.getX(i)+.5, position.getZ(i)+.5);
    uv.needsUpdate = true;
  }, [geos,nexus]);
  useEffect(() => () => { Object.values(geos).forEach(g => g.dispose()); }, [geos]);

  useLayoutEffect(() => {
    const dummy = new Object3D();
    const cLightA = new Color(look.lightTile);
    const cLightB = new Color(look.lightTileAlt);
    const cDarkA = new Color(look.darkTile);
    const cDarkB = new Color(look.darkTileAlt);
    const cSubA = new Color(look.subLayerA);
    const cSubB = new Color(look.subLayerB);
    const tmp = new Color();

    let li = 0;
    let di = 0;
    let si = 0;

    for (let rank = 0; rank < 8; rank++) {
      for (let file = 0; file < 8; file++) {
        const x = file - 3.5;
        const z = 3.5 - rank;
        const n = tileNoise(file, rank);
        const isLight = (file + rank + 1) % 2 === 0; // h1 (file 7, rank 0) => light!

        // Keep top playing surface tightly level at SURFACE_Y (tiny ±0.004 hand-carved relief).
        dummy.position.set(x, SURFACE_Y + (n - 0.5) * 0.006, z);
        dummy.rotation.set(0, nexus ? Math.floor(n*4) * Math.PI / 2 : 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();

        if (isLight && lightRef.current) {
          lightRef.current.setMatrixAt(li, dummy.matrix);
          tmp.copy(cLightA).lerp(cLightB, n);
          lightRef.current.setColorAt(li, tmp);
          li++;
        } else if (!isLight && darkRef.current) {
          darkRef.current.setMatrixAt(di, dummy.matrix);
          tmp.copy(cDarkA).lerp(cDarkB, n);
          darkRef.current.setColorAt(di, tmp);
          di++;
        }

        // Cross-section middle layer (visible around perimeter & through micro-seams).
        if (subARef.current) {
          dummy.position.set(x, SURFACE_Y - 0.16, z);
          dummy.scale.set(1, 1 + (n - 0.5) * 0.08, 1);
          dummy.updateMatrix();
          subARef.current.setMatrixAt(si, dummy.matrix);
          tmp.copy(cSubA).offsetHSL(0, 0, (n - 0.5) * 0.06);
          subARef.current.setColorAt(si, tmp);
        }

        // Cross-section lower bedrock layer with slight organic depth stagger.
        if (subBRef.current) {
          dummy.position.set(x, SURFACE_Y - 0.42 - n * 0.04, z);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          subBRef.current.setMatrixAt(si, dummy.matrix);
          tmp.copy(cSubB).offsetHSL(0, 0, (n - 0.5) * 0.05);
          subBRef.current.setColorAt(si, tmp);
        }
        si++;
      }
    }

    for (const ref of [lightRef, darkRef, subARef, subBRef]) {
      if (!ref.current) continue;
      ref.current.instanceMatrix.needsUpdate = true;
      if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
    }
  }, [look, nexus]);

  return (
    <group>
      {/* 32 light glossy beveled clay/plastic tiles */}
      <instancedMesh ref={lightRef} args={[geos.cap, undefined, 32]} castShadow receiveShadow raycast={noRaycast}>
        <meshPhysicalMaterial
          color="#ffffff"
          map={marble}
          roughness={look.tileRoughness}
          metalness={look.tileMetalness}
          clearcoat={look.tileClearcoat}
          clearcoatRoughness={0.14}
        />
      </instancedMesh>

      {/* 32 dark saturated biome beveled tiles */}
      <instancedMesh ref={darkRef} args={[geos.cap, undefined, 32]} castShadow receiveShadow raycast={noRaycast}>
        <meshPhysicalMaterial
          color="#ffffff"
          map={marble}
          roughness={look.tileRoughness}
          metalness={look.tileMetalness}
          clearcoat={look.tileClearcoat}
          clearcoatRoughness={0.15}
          emissive={look.darkEmissive ?? '#000000'}
          emissiveIntensity={look.darkEmissiveIntensity ?? 0}
        />
      </instancedMesh>

      {/* The solid enamel base encloses these two layers entirely. */}
      {!nexus && <>
        {/* 64 middle cross-section terrain blocks (soil / ice / rock / steel) */}
        <instancedMesh ref={subARef} args={[geos.subA, undefined, 64]} castShadow receiveShadow raycast={noRaycast}>
          <meshPhysicalMaterial color="#ffffff" roughness={0.58} metalness={0.04} clearcoat={0.22} clearcoatRoughness={0.35} />
        </instancedMesh>

        {/* 64 lower bedrock blocks */}
        <instancedMesh ref={subBRef} args={[geos.subB, undefined, 64]} raycast={noRaycast}>
          <meshStandardMaterial color="#ffffff" roughness={0.72} metalness={0.06} />
        </instancedMesh>
      </>}

      {/* Chunky beveled outer collar bezel (sits slightly recessed so the 64 tiles stand proud) */}
      <mesh geometry={geos.collar} position={[0, SURFACE_Y - 0.05, 0]} castShadow receiveShadow raycast={noRaycast}>
        <meshPhysicalMaterial
          color={look.frameColor}
          roughness={0.38}
          metalness={0.08}
          clearcoat={0.48}
          clearcoatRoughness={0.24}
        />
      </mesh>

      {nexus && <NexusFrame />}

      {/* Crisp rounded coordinate badges on the beveled collar */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, SURFACE_Y - 0.046, 0]} raycast={noRaycast} renderOrder={1}>
        <planeGeometry args={[FRAME_OUTER, FRAME_OUTER]} />
        <meshBasicMaterial map={coordsTex} transparent depthWrite={false} />
      </mesh>

      {/* Glossy beveled gold / neon accent band wrapping the floating island */}
      <mesh geometry={geos.band} position={[0, SURFACE_Y - 0.36, 0]} raycast={noRaycast}>
        <meshPhysicalMaterial
          color={look.accentBand}
          roughness={0.22}
          metalness={look.accentEmissive ? 0.38 : 0.78}
          clearcoat={0.85}
          clearcoatRoughness={0.12}
          emissive={look.accentEmissive ?? '#000000'}
          emissiveIntensity={look.accentEmissive ? 1.15 : 0}
        />
      </mesh>

      {/* Thick rounded floating island underside */}
      <mesh geometry={geos.plinth} position={[0, SURFACE_Y - 0.48, 0]} receiveShadow raycast={noRaycast}>
        <meshStandardMaterial color={look.subLayerB} roughness={0.74} metalness={0.08} />
      </mesh>
    </group>
  );
}

function Pulse({ square, color, ring }: { square: Square; color: string; ring: Texture }) {
  const nexus = useTheme().biome === 'nexo';
  const mesh = useRef<Mesh>(null);
  const [x, , z] = squareToWorld(square);
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m || prefersReducedMotion()) return;
    const material = m.material as MeshBasicMaterial;
    m.visible = true;
    const tl = gsap.timeline({ onComplete: () => { m.visible = false; } });
    const extent = nexus ? 2 : 9;
    const duration = nexus ? .64 : 1.1;
    tl.fromTo(m.scale, { x: 0.6, y: 0.6, z: 0.6 }, { x: extent, y: extent, z: extent, duration, ease: 'power2.out' }, 0.05)
      .fromTo(material, { opacity: nexus ? .48 : .85 }, { opacity: 0, duration, ease: 'power1.in' }, 0.05);
    return () => { tl.kill(); m.visible = false; };
  }, [square, nexus]);
  return (
    <mesh ref={mesh} rotation={[-Math.PI / 2, 0, 0]} position={[x, SURFACE_Y + 0.012, z]} visible={false} raycast={noRaycast} renderOrder={2}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={ring} color={color} transparent opacity={0} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
    </mesh>
  );
}

function Glow({ texture, color, size, opacity, y = SURFACE_Y + 0.008 }: { texture: Texture; color: string; size: number; opacity: number; y?: number }) {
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
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x, SURFACE_Y + 0.006, z]} raycast={noRaycast} renderOrder={1}>
      <planeGeometry args={[0.88, 0.88]} />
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
      (ringRef.current.material as MeshBasicMaterial).opacity = 0.82 + 0.18 * Math.sin(t * 4);
    }
  });
  return (
    <group ref={group} position={[x, 0, z]}>
      <Glow texture={glow} color={markers.select} size={1.25} opacity={0.52} />
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, SURFACE_Y + 0.011, 0]} raycast={noRaycast} renderOrder={3}>
        <planeGeometry args={[0.96, 0.96]} />
        <meshBasicMaterial map={ring} color={markers.selectRing} transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </mesh>
    </group>
  );
}

function LegalMarkers({ selected, targets, glow, ring }: { selected: Square | null; targets: LegalTarget[]; glow: Texture; ring: Texture }) {
  const { markers, biome } = useTheme();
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
      (m.material as MeshBasicMaterial).opacity = 0.78 + 0.22 * Math.sin(t * 5 + i);
    });
  });

  return <>
    {targets.map((target, i) => {
      const [x, , z] = squareToWorld(target.square);
      // The Nexo inverts its markers on ivory so they remain visible in the skylight.
      const lightStone = biome === 'nexo' && (x - z) % 2 === 0;
      const dot = lightStone ? '#0D4C67' : markers.legal;
      return (
        <group key={target.square} ref={el => { refs.current[i] = el; }} position={[x, 0, z]}>
          {target.capture ? <>
            <Glow texture={glow} color={markers.capture} size={1.25} opacity={0.5} />
            <mesh ref={el => { captureRefs.current[i] = el; }} rotation={[-Math.PI / 2, 0, 0]} position={[0, SURFACE_Y + 0.011, 0]} raycast={noRaycast} renderOrder={3}>
              <planeGeometry args={[0.96, 0.96]} />
              <meshBasicMaterial map={ring} color={markers.captureRing} transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
            </mesh>
          </> : <>
            {/* Chunky candy dot indicator for crisp high-contrast visibility over bright diorama tiles */}
            <mesh position={[0, SURFACE_Y + 0.018, 0]} raycast={noRaycast} renderOrder={3}>
              <cylinderGeometry args={[0.17, 0.19, 0.036, 20]} />
              <meshPhysicalMaterial color={dot} roughness={lightStone ? .54 : .18} clearcoat={lightStone ? .1 : .9} emissive={dot} emissiveIntensity={lightStone ? .08 : .45} />
            </mesh>
            <Glow texture={glow} color={markers.legalCore} size={0.52} opacity={0.55} y={SURFACE_Y + 0.01} />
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
    (mesh.current.material as MeshBasicMaterial).opacity = 0.6 + 0.35 * pulse;
    mesh.current.scale.setScalar(1 + 0.08 * pulse);
  });
  return (
    <group position={[x, 0, z]}>
      <mesh ref={mesh} rotation={[-Math.PI / 2, 0, 0]} position={[0, SURFACE_Y + 0.01, 0]} raycast={noRaycast} renderOrder={2}>
        <planeGeometry args={[1.5, 1.5]} />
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
      <Glow texture={glow} color={primary} size={active ? 1.45 : 1.2} opacity={active ? 0.65 : 0.42} y={SURFACE_Y + 0.008} />
      <Glow texture={glow} color={core} size={0.55} opacity={0.85} y={SURFACE_Y + 0.011} />
      <mesh ref={outer} rotation={[-Math.PI / 2, 0, 0]} position={[0, SURFACE_Y + 0.012, 0]} raycast={noRaycast} renderOrder={3}>
        <planeGeometry args={[0.92, 0.92]} />
        <meshBasicMaterial map={ring} color={primary} transparent opacity={0.8} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </mesh>
      <mesh ref={halo} rotation={[Math.PI / 2, 0, 0]} position={[0, SURFACE_Y + 0.16, 0]} raycast={noRaycast} renderOrder={4}>
        <torusGeometry args={[0.34, 0.028, 10, 28]} />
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
      dummy.position.set(x, SURFACE_Y + 0.01, z);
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
  const { diorama } = theme;
  const markers = useMemo(() => ({ glow: createGlowTexture(), ring: createRingTexture() }), []);
  useEffect(() => () => { markers.glow.dispose(); markers.ring.dispose(); }, [markers]);

  const makeCoords = () => createDioramaCoordTexture(FRAME_OUTER, 1024, side === 'b', coordinates, diorama.coordColor);
  const [coordsTex, setCoordsTex] = useState<Texture>(makeCoords);
  useEffect(() => {
    let alive = true;
    setCoordsTex(makeCoords());
    document.fonts?.load('700 32px "DM Sans"').then(() => { if (alive) setCoordsTex(makeCoords()); }).catch(() => {});
    return () => { alive = false; };
  }, [side, coordinates, diorama.coordColor]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { coordsTex.dispose(); }, [coordsTex]);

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
      hover.current.position.set(x, SURFACE_Y + 0.007, z);
    }
  };

  return (
    <group>
      {/* Invisible 8x8 raycast plane at SURFACE_Y: exact, cheap click & hover picking. */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, SURFACE_Y + 0.002, 0]}
        userData={{ playSurface: true }}
        onClick={e => { e.stopPropagation(); if (!isTap(e) || e.nativeEvent.detail > 1) return; const sq = pointToSquare(e.point.x, e.point.z); if (sq) onSquare(sq); }}
        onDoubleClick={e => { e.stopPropagation(); camera.focus([e.point.x, 0.3, e.point.z], 2.4); }}
        onPointerMove={e => setHover(pointToSquare(e.point.x, e.point.z))}
        onPointerOut={() => setHover(null)}
      >
        <planeGeometry args={[8, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Floating 64-block chunky beveled diorama island */}
      <ChunkyDioramaIsland look={diorama} coordsTex={coordsTex} />

      {/* Soft contact shadow & glowing studio halo floating beneath the island on deep navy */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, SURFACE_Y - 1.15, 0]} raycast={noRaycast}>
        <planeGeometry args={[14.5, 14.5]} />
        <meshBasicMaterial map={markers.glow} color="#040818" transparent opacity={0.85} depthWrite={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, SURFACE_Y - 1.18, 0]} raycast={noRaycast}>
        <planeGeometry args={[17.5, 17.5]} />
        <meshBasicMaterial map={markers.glow} color={diorama.underGlow} transparent opacity={0.22} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>

      {/* Feedback layers (never intercept clicks). */}
      <mesh ref={hover} rotation={[-Math.PI / 2, 0, 0]} visible={false} raycast={noRaycast} renderOrder={1}>
        <planeGeometry args={[0.88, 0.88]} />
        <meshBasicMaterial color={theme.markers.hover} transparent opacity={0.22} depthWrite={false} toneMapped={false} />
      </mesh>
      {lastMove && <>
        <SquareTint square={lastMove.from} color={theme.markers.last} opacity={0.22} />
        <SquareTint square={lastMove.to} color={theme.markers.last} opacity={0.34} />
      </>}
      {theme.pulse && lastMove && <Pulse key={`${lastMove.from}${lastMove.to}`} square={lastMove.to} color={theme.pulse} ring={markers.ring} />}
      {checkSquare && <CheckMarker square={checkSquare} glow={markers.glow} />}
      {portals.map((sq, i) => <PortalVortex key={`${i}-${sq}`} square={sq} index={i} active={portalOrigin === sq} glow={markers.glow} ring={markers.ring} />)}
      {portalTargets.length > 0 && <PortalTargetPads targets={portalTargets} glow={markers.glow} />}
      {selected && <SelectionMarker square={selected} glow={markers.glow} ring={markers.ring} />}
      <LegalMarkers selected={selected} targets={legalTargets} glow={markers.glow} ring={markers.ring} />
    </group>
  );
}
