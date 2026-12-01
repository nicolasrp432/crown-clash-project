import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, BackSide, DoubleSide, BufferAttribute, BufferGeometry, Color, type Group, type Mesh, type Points, type ShaderMaterial } from 'three';
import { createGlowTexture, createPlanetTexture } from './textures';
import type { SceneId } from './themes';
import { prefersReducedMotion } from './sceneBus';

const noRaycast = () => null;

/**
 * Stars on a far sphere, twinkling in a small shader (one draw call). Not fogged: they sit far
 * beyond the fog that swallows the deck.
 */
function Starfield({ count = 1600 }: { count?: number }) {
  const material = useRef<ShaderMaterial>(null);
  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    const pos = new Float32Array(count * 3), col = new Float32Array(count * 3), seed = new Float32Array(count);
    const tints = [new Color('#ffffff'), new Color('#bfe6ff'), new Color('#ffd9f0'), new Color('#cfd8ff')];
    let s = 1234567;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < count; i++) {
      // Upper hemisphere mostly; a few below the horizon for the low shots.
      const u = rnd() * 2 - 0.6, a = rnd() * Math.PI * 2, r = 60 + rnd() * 10;
      const y = Math.max(-0.4, Math.min(1, u)), h = Math.sqrt(1 - y * y);
      pos.set([Math.cos(a) * h * r, y * r, Math.sin(a) * h * r], i * 3);
      const t = tints[Math.floor(rnd() * tints.length)];
      const b = 0.35 + rnd() * 0.65;
      col.set([t.r * b, t.g * b, t.b * b], i * 3);
      seed[i] = rnd() * 100;
    }
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('color', new BufferAttribute(col, 3));
    g.setAttribute('seed', new BufferAttribute(seed, 1));
    return g;
  }, [count]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame(({ clock }) => { if (material.current) material.current.uniforms.time.value = clock.elapsedTime; });
  return <points geometry={geometry} raycast={noRaycast} frustumCulled={false} renderOrder={-2}>
    <shaderMaterial ref={material} transparent depthWrite={false} blending={AdditiveBlending} fog={false}
      uniforms={{ time: { value: 0 }, still: { value: prefersReducedMotion() ? 1 : 0 } }}
      vertexShader={`attribute float seed; attribute vec3 color; varying vec3 vColor; varying float vTw; uniform float time; uniform float still;
        void main() { vColor = color; vTw = mix(0.65 + 0.35 * sin(time * (0.8 + fract(seed) * 2.2) + seed), 1.0, still);
          vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = (1.2 + fract(seed * 7.0) * 2.2); }`}
      fragmentShader={`varying vec3 vColor; varying float vTw;
        void main() { vec2 p = gl_PointCoord - 0.5; float d = length(p); if (d > 0.5) discard; gl_FragColor = vec4(vColor * vTw, smoothstep(0.5, 0.0, d)); }`} />
  </points>;
}

/** A banded gas giant low on the horizon, with a thin glowing atmosphere. */
function Planet() {
  const planet = useRef<Mesh>(null);
  const map = useMemo(() => createPlanetTexture(), []);
  useEffect(() => () => map.dispose(), [map]);
  useFrame((_, dt) => { if (planet.current && !prefersReducedMotion()) planet.current.rotation.y += dt * 0.01; });
  return <group position={[-34, -14, -52]} rotation={[0.25, 0, -0.32]}>
    <mesh ref={planet} raycast={noRaycast}>
      <sphereGeometry args={[22, 48, 32]} />
      <meshStandardMaterial map={map} roughness={0.9} metalness={0} emissive="#1a0f33" emissiveIntensity={0.6} fog={false} />
    </mesh>
    <mesh raycast={noRaycast} scale={1.06}>
      <sphereGeometry args={[22, 48, 32]} />
      <meshBasicMaterial color="#6a8dff" transparent opacity={0.18} side={BackSide} blending={AdditiveBlending} depthWrite={false} fog={false} />
    </mesh>
    {/* Its ring, edge-on enough to read as a sweep of light. */}
    <mesh raycast={noRaycast} rotation={[Math.PI / 2 - 0.18, 0, 0]}>
      <ringGeometry args={[27, 36, 96]} />
      <meshBasicMaterial color="#b9a2ff" transparent opacity={0.16} side={DoubleSide} blending={AdditiveBlending} depthWrite={false} fog={false} />
    </mesh>
  </group>;
}

/**
 * Hologram rings round the platform, turning slowly in opposite directions, and the thrusters' glow
 * under it: the station is floating.
 */
function HoloRings() {
  const a = useRef<Group>(null);
  const b = useRef<Group>(null);
  const glow = useMemo(() => createGlowTexture(128), []);
  useEffect(() => () => glow.dispose(), [glow]);
  useFrame(({ clock }) => {
    if (prefersReducedMotion()) return;
    const t = clock.elapsedTime;
    if (a.current) a.current.rotation.y = t * 0.06;
    if (b.current) b.current.rotation.y = -t * 0.035;
  });
  const dashes = useMemo(() => Array.from({ length: 24 }, (_, i) => i), []);
  return <>
    <group ref={a} position={[0, -0.72, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
        <torusGeometry args={[7.1, 0.018, 6, 160]} />
        <meshBasicMaterial color="#3fe0ff" toneMapped={false} />
      </mesh>
      {dashes.map(i => (
        <mesh key={i} position={[Math.sin((i / 24) * Math.PI * 2) * 7.45, 0, Math.cos((i / 24) * Math.PI * 2) * 7.45]} rotation={[0, (i / 24) * Math.PI * 2, 0]} raycast={noRaycast}>
          <boxGeometry args={[0.32, 0.02, 0.05]} />
          <meshBasicMaterial color={i % 6 === 0 ? '#ff4fa8' : '#3fa9ff'} toneMapped={false} />
        </mesh>
      ))}
    </group>
    <group ref={b} position={[0, -1.25, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
        <torusGeometry args={[8.3, 0.012, 6, 160]} />
        <meshBasicMaterial color="#8a5bff" toneMapped={false} transparent opacity={0.7} />
      </mesh>
    </group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.32, 0]} raycast={noRaycast}>
      <planeGeometry args={[14, 14]} />
      <meshBasicMaterial map={glow} color="#2a7dff" transparent opacity={0.55} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
    </mesh>
  </>;
}

/** The scenery around the board for each scene (the stone hall needs none: the fog is its walls). */
export function Decor({ scene, low }: { scene: SceneId; low: boolean }) {
  if (scene !== 'orbital') return null;
  return <>
    <Starfield count={low ? 700 : 1600} />
    <Planet />
    <HoloRings />
  </>;
}
