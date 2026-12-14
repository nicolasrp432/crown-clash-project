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

/** Drifting warm golden embers rising around the Kingdom diorama (1 draw call, Phase C CC-181). */
function EmberField({ count = 140 }: { count?: number }) {
  const material = useRef<ShaderMaterial>(null);
  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    const pos = new Float32Array(count * 3), seed = new Float32Array(count);
    let s = 918273;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < count; i++) {
      // Distributed around the board perimeter and braziers, never blocking the middle squares.
      const angle = rnd() * Math.PI * 2;
      const radius = 4.9 + rnd() * 4.4;
      pos.set([Math.cos(angle) * radius, -0.4 + rnd() * 5.2, Math.sin(angle) * radius], i * 3);
      seed[i] = rnd() * 100;
    }
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('seed', new BufferAttribute(seed, 1));
    return g;
  }, [count]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame(({ clock }) => { if (material.current) material.current.uniforms.time.value = clock.elapsedTime; });
  return <points geometry={geometry} raycast={noRaycast} frustumCulled={false} renderOrder={2}>
    <shaderMaterial ref={material} transparent depthWrite={false} blending={AdditiveBlending}
      uniforms={{ time: { value: 0 }, still: { value: prefersReducedMotion() ? 1 : 0 } }}
      vertexShader={`attribute float seed; varying float vAlpha; varying float vWarm; uniform float time; uniform float still;
        void main() {
          float t = time * (0.28 + fract(seed * 3.1) * 0.25) * (1.0 - still);
          vec3 p = position;
          float cycle = fract((p.y + 0.4 + t) / 5.4);
          p.y = -0.4 + cycle * 5.4;
          p.x += sin(time * 0.9 + seed) * 0.16 * (1.0 - still);
          p.z += cos(time * 0.8 + seed * 1.7) * 0.16 * (1.0 - still);
          vAlpha = sin(cycle * 3.14159) * (0.55 + 0.45 * sin(time * 3.2 + seed * 5.0));
          vWarm = fract(seed * 11.3);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = (2.4 + fract(seed * 5.7) * 2.6) * (14.0 / max(4.0, -mv.z));
        }`}
      fragmentShader={`varying float vAlpha; varying float vWarm;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          vec3 col = mix(vec3(1.0, 0.54, 0.18), vec3(1.0, 0.86, 0.48), vWarm);
          float core = smoothstep(0.5, 0.0, d);
          gl_FragColor = vec4(col, core * core * vAlpha * 0.85);
        }`} />
  </points>;
}

const BRAZIERS: readonly [number, number, number][] = [
  [-5.75, -0.35, -1.6],
  [5.75, -0.35, -1.6],
  [-5.65, -0.35, -5.25],
  [5.65, -0.35, -5.25],
];

const PILLARS: readonly [number, number, number][] = [
  [-7.2, -0.4, -5.6],
  [7.2, -0.4, -5.6],
  [-7.4, -0.4, 2.8],
  [7.4, -0.4, 2.8],
];

/** Carved stone braziers with soft layered fire, distant sanctum pillars and drifting embers (CC-181). */
function KingdomDiorama({ low }: { low: boolean }) {
  const flames = useRef<(Group | null)[]>([]);
  const glow = useMemo(() => createGlowTexture(64), []);
  useEffect(() => () => glow.dispose(), [glow]);
  useFrame(({ clock }) => {
    if (prefersReducedMotion()) return;
    const t = clock.elapsedTime;
    flames.current.forEach((f, i) => {
      if (!f) return;
      const flick = 0.9 + 0.14 * Math.sin(t * 9.3 + i * 2.1) + 0.08 * Math.sin(t * 17.1 + i * 3.7);
      f.scale.set(0.94 + 0.06 * Math.sin(t * 11 + i), flick, 0.94 + 0.06 * Math.cos(t * 10 + i));
    });
  });
  return <group>
    {/* Ornate corner braziers feeding the warm side lighting */}
    {BRAZIERS.map(([x, y, z], i) => (
      <group key={`brazier-${i}`} position={[x, y, z]}>
        {/* Pedestal */}
        <mesh position={[0, 0.24, 0]} raycast={noRaycast}>
          <boxGeometry args={[0.92, 0.48, 0.92]} />
          <meshStandardMaterial color="#252831" roughness={0.86} metalness={0.08} />
        </mesh>
        {/* Bronze bowl */}
        <mesh position={[0, 0.64, 0]} raycast={noRaycast}>
          <cylinderGeometry args={[0.48, 0.28, 0.34, 12]} />
          <meshStandardMaterial color="#876533" roughness={0.42} metalness={0.78} />
        </mesh>
        {/* Dark wrought-iron lip ring */}
        <mesh position={[0, 0.81, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
          <torusGeometry args={[0.46, 0.035, 8, 16]} />
          <meshStandardMaterial color="#2a2420" roughness={0.55} metalness={0.7} />
        </mesh>
        {/* Glowing coal bed */}
        <mesh position={[0, 0.78, 0]} raycast={noRaycast}>
          <cylinderGeometry args={[0.38, 0.34, 0.08, 12]} />
          <meshBasicMaterial color="#e85818" toneMapped={false} />
        </mesh>
        {/* Soft layered organic flame sprites (warm outer plume + bright golden-white core) */}
        <group ref={el => { flames.current[i] = el; }} position={[0, 0.86, 0]}>
          <sprite position={[0, 0.26, 0]} scale={[1.35, 1.5, 1]} raycast={noRaycast}>
            <spriteMaterial map={glow} color="#ff7a1f" transparent opacity={0.62} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
          </sprite>
          <sprite position={[0, 0.22, 0]} scale={[0.78, 0.96, 1]} raycast={noRaycast}>
            <spriteMaterial map={glow} color="#ffd06b" transparent opacity={0.88} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
          </sprite>
          <sprite position={[0, 0.14, 0]} scale={[0.42, 0.48, 1]} raycast={noRaycast}>
            <spriteMaterial map={glow} color="#fff6d6" transparent opacity={0.95} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
          </sprite>
        </group>
      </group>
    ))}
    {/* Distant sanctum stone pillars emerging from the midnight fog */}
    {!low && PILLARS.map(([x, y, z], i) => (
      <group key={`pillar-${i}`} position={[x, y, z]}>
        <mesh position={[0, 0.35, 0]} raycast={noRaycast}>
          <boxGeometry args={[1.4, 0.7, 1.4]} />
          <meshStandardMaterial color="#1f2531" roughness={0.9} metalness={0.05} />
        </mesh>
        <mesh position={[0, 3.1, 0]} raycast={noRaycast}>
          <boxGeometry args={[1.05, 5.2, 1.05]} />
          <meshStandardMaterial color="#1a202c" roughness={0.92} metalness={0.04} />
        </mesh>
        <mesh position={[0, 5.75, 0]} raycast={noRaycast}>
          <boxGeometry args={[1.38, 0.36, 1.38]} />
          <meshStandardMaterial color="#262d3b" roughness={0.85} metalness={0.12} />
        </mesh>
      </group>
    ))}
    <EmberField count={low ? 55 : 140} />
  </group>;
}

/** The scenery around the board for each scene (Kingdom sanctum diorama or Orbital Station). */
export function Decor({ scene, low }: { scene: SceneId; low: boolean }) {
  if (scene === 'reino') return <KingdomDiorama low={low} />;
  return <>
    <Starfield count={low ? 700 : 1600} />
    <Planet />
    <HoloRings />
  </>;
}
