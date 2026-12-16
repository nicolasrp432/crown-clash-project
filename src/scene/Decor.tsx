import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, type Group, type Mesh, type ShaderMaterial } from 'three';
import { createBeveledBlockGeometry, SURFACE_Y } from './Board';
import { createGlowTexture } from './textures';
import type { SceneId } from './themes';
import { prefersReducedMotion } from './sceneBus';

const noRaycast = () => null;

/** Shared chunky floating corner outcrop pad (1.9x1.9 beveled biome block with soil/rock sub-layer). */
function OutcropPad({
  position,
  topColor,
  subColor,
  size = 1.9,
}: {
  position: [number, number, number];
  topColor: string;
  subColor: string;
  size?: number;
}) {
  const geos = useMemo(() => ({
    top: createBeveledBlockGeometry(size, 0.24, 0.18, 0.06, 0.05, 3),
    sub: createBeveledBlockGeometry(size * 0.96, 0.44, 0.16, 0.05, 0.045, 2),
  }), [size]);
  useEffect(() => () => { geos.top.dispose(); geos.sub.dispose(); }, [geos]);
  return (
    <group position={position}>
      <mesh geometry={geos.top} position={[0, 0, 0]} castShadow receiveShadow raycast={noRaycast}>
        <meshPhysicalMaterial color={topColor} roughness={0.26} clearcoat={0.75} clearcoatRoughness={0.16} />
      </mesh>
      <mesh geometry={geos.sub} position={[0, -0.18, 0]} raycast={noRaycast}>
        <meshPhysicalMaterial color={subColor} roughness={0.62} clearcoat={0.2} />
      </mesh>
    </group>
  );
}

/** Soft twinkling studio dust / stars over the deep navy backdrop (1 draw call). */
function StudioSparkles({ count = 420, palette }: { count?: number; palette: string[] }) {
  const material = useRef<ShaderMaterial>(null);
  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    const pos = new Float32Array(count * 3), col = new Float32Array(count * 3), seed = new Float32Array(count);
    const tints = palette.map(c => new Color(c));
    let s = 1234567;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < count; i++) {
      const a = rnd() * Math.PI * 2;
      const r = 8.5 + rnd() * 24;
      const y = -2 + rnd() * 14;
      pos.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3);
      const t = tints[Math.floor(rnd() * tints.length)];
      const b = 0.45 + rnd() * 0.55;
      col.set([t.r * b, t.g * b, t.b * b], i * 3);
      seed[i] = rnd() * 100;
    }
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('color', new BufferAttribute(col, 3));
    g.setAttribute('seed', new BufferAttribute(seed, 1));
    return g;
  }, [count, palette]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame(({ clock }) => { if (material.current) material.current.uniforms.time.value = clock.elapsedTime; });
  return (
    <points geometry={geometry} raycast={noRaycast} frustumCulled={false} renderOrder={-1}>
      <shaderMaterial
        ref={material}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
        fog={false}
        uniforms={{ time: { value: 0 }, still: { value: prefersReducedMotion() ? 1 : 0 } }}
        vertexShader={`attribute float seed; attribute vec3 color; varying vec3 vColor; varying float vTw; uniform float time; uniform float still;
          void main() {
            vColor = color;
            vTw = mix(0.55 + 0.45 * sin(time * (1.0 + fract(seed) * 1.8) + seed), 1.0, still);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = (1.8 + fract(seed * 7.0) * 2.6);
          }`}
        fragmentShader={`varying vec3 vColor; varying float vTw;
          void main() {
            vec2 p = gl_PointCoord - 0.5;
            float d = length(p);
            if (d > 0.5) discard;
            gl_FragColor = vec4(vColor * vTw, smoothstep(0.5, 0.0, d) * 0.7);
          }`}
      />
    </points>
  );
}

/** Blobby glossy cartoon tree (straight out of Forest/Jungle in the reference). */
function BlobbyTree({ position, scale = 1, leafColor = '#7ED321', leafHi = '#9AE63E' }: { position: [number, number, number]; scale?: number; leafColor?: string; leafHi?: string }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.36, 0]} castShadow raycast={noRaycast}>
        <cylinderGeometry args={[0.13, 0.21, 0.72, 12]} />
        <meshPhysicalMaterial color="#8A5A3C" roughness={0.48} clearcoat={0.25} />
      </mesh>
      <mesh position={[0, 0.96, 0]} castShadow raycast={noRaycast}>
        <sphereGeometry args={[0.48, 16, 12]} />
        <meshPhysicalMaterial color={leafColor} roughness={0.28} clearcoat={0.65} clearcoatRoughness={0.2} />
      </mesh>
      <mesh position={[-0.3, 0.82, 0.16]} castShadow raycast={noRaycast}>
        <sphereGeometry args={[0.32, 14, 10]} />
        <meshPhysicalMaterial color={leafHi} roughness={0.28} clearcoat={0.68} clearcoatRoughness={0.2} />
      </mesh>
      <mesh position={[0.28, 0.86, -0.14]} castShadow raycast={noRaycast}>
        <sphereGeometry args={[0.34, 14, 10]} />
        <meshPhysicalMaterial color={leafColor} roughness={0.3} clearcoat={0.65} clearcoatRoughness={0.2} />
      </mesh>
    </group>
  );
}

/** Chunky miniature rounded castle tower with candy flag. */
function MiniCastleTower({ position, flagColor = '#D9534F' }: { position: [number, number, number]; flagColor?: string }) {
  return (
    <group position={position}>
      {/* Tower body */}
      <mesh position={[0, 0.56, 0]} castShadow raycast={noRaycast}>
        <cylinderGeometry args={[0.36, 0.44, 1.12, 16]} />
        <meshPhysicalMaterial color="#E6DDD0" roughness={0.36} clearcoat={0.45} />
      </mesh>
      {/* Rounded battlement collar */}
      <mesh position={[0, 1.14, 0]} castShadow raycast={noRaycast}>
        <cylinderGeometry args={[0.45, 0.41, 0.24, 16]} />
        <meshPhysicalMaterial color="#D5C8B8" roughness={0.34} clearcoat={0.48} />
      </mesh>
      {/* Conical candy roof */}
      <mesh position={[0, 1.56, 0]} castShadow raycast={noRaycast}>
        <coneGeometry args={[0.44, 0.66, 16]} />
        <meshPhysicalMaterial color="#3A5FC0" roughness={0.24} clearcoat={0.8} />
      </mesh>
      {/* Gold finial + flag */}
      <mesh position={[0, 1.95, 0]} raycast={noRaycast}>
        <sphereGeometry args={[0.075, 10, 8]} />
        <meshPhysicalMaterial color="#E8A92E" metalness={0.78} roughness={0.2} clearcoat={0.8} />
      </mesh>
      <mesh position={[0.16, 1.88, 0]} rotation={[0, 0, -0.12]} raycast={noRaycast}>
        <boxGeometry args={[0.28, 0.14, 0.04]} />
        <meshPhysicalMaterial color={flagColor} roughness={0.32} clearcoat={0.55} />
      </mesh>
    </group>
  );
}

/** Cute chunky mushroom prop. */
function CuteMushroom({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.1, 0]} raycast={noRaycast}>
        <cylinderGeometry args={[0.08, 0.11, 0.2, 10]} />
        <meshPhysicalMaterial color="#FFF1D6" roughness={0.36} clearcoat={0.4} />
      </mesh>
      <mesh position={[0, 0.22, 0]} scale={[1, 0.68, 1]} raycast={noRaycast}>
        <sphereGeometry args={[0.18, 12, 8]} />
        <meshPhysicalMaterial color="#D9534F" roughness={0.22} clearcoat={0.85} />
      </mesh>
    </group>
  );
}

/** 1. PRADERA DEL REINO: chunky meadow islands with blobby trees, mini castle towers & mushrooms. */
function KingdomDiorama({ low }: { low: boolean }) {
  return (
    <group>
      {/* Back-left meadow island: blobby forest cluster + mushroom */}
      <OutcropPad position={[-5.75, SURFACE_Y - 0.14, -3.55]} topColor="#7ED321" subColor="#8A5A3C" size={2.05} />
      <group position={[-5.75, SURFACE_Y - 0.14, -3.55]}>
        <BlobbyTree position={[-0.25, 0, -0.2]} scale={1.15} leafColor="#7ED321" leafHi="#9BE838" />
        <BlobbyTree position={[0.45, 0, 0.28]} scale={0.78} leafColor="#5EB81E" leafHi="#7ED321" />
        <CuteMushroom position={[-0.45, 0, 0.48]} scale={1.0} />
      </group>

      {/* Back-right meadow island: chunky mini castle tower + tree */}
      <OutcropPad position={[5.75, SURFACE_Y - 0.14, -3.55]} topColor="#F2C48D" subColor="#8A5A3C" size={2.05} />
      <group position={[5.75, SURFACE_Y - 0.14, -3.55]}>
        <MiniCastleTower position={[0.15, 0, -0.15]} flagColor="#D9534F" />
        <BlobbyTree position={[-0.55, 0, 0.35]} scale={0.72} leafColor="#7ED321" leafHi="#A2F042" />
      </group>

      {/* Front-side small stepping islands for rich floating composition */}
      {!low && (
        <>
          <OutcropPad position={[-5.85, SURFACE_Y - 0.28, 2.35]} topColor="#7ED321" subColor="#8A5A3C" size={1.25} />
          <group position={[-5.85, SURFACE_Y - 0.28, 2.35]}>
            <mesh position={[0.1, 0.16, -0.1]} scale={[1.2, 0.72, 1]} raycast={noRaycast}>
              <sphereGeometry args={[0.26, 12, 8]} />
              <meshPhysicalMaterial color="#A8B0BC" roughness={0.4} clearcoat={0.4} />
            </mesh>
            <CuteMushroom position={[-0.24, 0, 0.2]} scale={0.9} />
          </group>

          <OutcropPad position={[5.85, SURFACE_Y - 0.28, 2.35]} topColor="#F2C48D" subColor="#8A5A3C" size={1.25} />
          <group position={[5.85, SURFACE_Y - 0.28, 2.35]}>
            <mesh position={[0, 0.14, 0]} scale={[1.1, 0.65, 0.9]} raycast={noRaycast}>
              <sphereGeometry args={[0.24, 12, 8]} />
              <meshPhysicalMaterial color="#9BA6B5" roughness={0.4} clearcoat={0.4} />
            </mesh>
            <mesh position={[0.28, 0.1, 0.18]} scale={[0.8, 0.6, 0.8]} raycast={noRaycast}>
              <sphereGeometry args={[0.18, 10, 8]} />
              <meshPhysicalMaterial color="#7ED321" roughness={0.3} clearcoat={0.65} />
            </mesh>
          </group>
        </>
      )}
      <StudioSparkles count={low ? 140 : 320} palette={['#FFF6D6', '#8FC8FF', '#FFE18C']} />
    </group>
  );
}

/** 2. VOLCÁN DE LAVA: chunky rounded volcano cone with glossy pink-orange-yellow lava & basalt boulders. */
function VolcanicDiorama({ low }: { low: boolean }) {
  const glow = useMemo(() => createGlowTexture(64), []);
  const craterGlow = useRef<Mesh>(null);
  useEffect(() => () => glow.dispose(), [glow]);
  useFrame(({ clock }) => {
    if (prefersReducedMotion() || !craterGlow.current) return;
    const s = 1 + 0.08 * Math.sin(clock.elapsedTime * 3.5);
    craterGlow.current.scale.set(s, s, 1);
  });
  return (
    <group>
      {/* Back-left chunky volcano island (directly inspired by Volcano in the reference) */}
      <OutcropPad position={[-5.8, SURFACE_Y - 0.14, -3.55]} topColor="#4A3E5C" subColor="#6E3B4A" size={2.2} />
      <group position={[-5.8, SURFACE_Y - 0.14, -3.55]}>
        <mesh position={[0, 0.72, 0]} castShadow raycast={noRaycast}>
          <cylinderGeometry args={[0.38, 0.95, 1.44, 16]} />
          <meshPhysicalMaterial color="#4B3E59" roughness={0.36} clearcoat={0.5} />
        </mesh>
        {/* Molten candy lava cap & drips */}
        <mesh position={[0, 1.44, 0]} scale={[1, 0.35, 1]} raycast={noRaycast}>
          <sphereGeometry args={[0.42, 14, 10]} />
          <meshPhysicalMaterial color="#FFD23F" emissive="#FF8C1A" emissiveIntensity={1.4} roughness={0.18} clearcoat={0.95} />
        </mesh>
        <mesh position={[0.24, 1.04, 0.32]} rotation={[0.38, 0, -0.3]} raycast={noRaycast}>
          <capsuleGeometry args={[0.13, 0.56, 8, 12]} />
          <meshPhysicalMaterial color="#FF5E6C" emissive="#FF4A3D" emissiveIntensity={0.85} roughness={0.2} clearcoat={0.92} />
        </mesh>
        <mesh position={[-0.22, 1.12, 0.28]} rotation={[0.35, 0, 0.28]} raycast={noRaycast}>
          <capsuleGeometry args={[0.11, 0.36, 8, 12]} />
          <meshPhysicalMaterial color="#FF8C32" emissive="#FF6A1A" emissiveIntensity={0.9} roughness={0.2} clearcoat={0.92} />
        </mesh>
        <mesh ref={craterGlow} rotation={[-Math.PI / 2, 0, 0]} position={[0, 1.54, 0]} raycast={noRaycast}>
          <planeGeometry args={[1.6, 1.6]} />
          <meshBasicMaterial map={glow} color="#FFA834" transparent opacity={0.65} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>

      {/* Back-right lava waterfall rock stack (inspired by Lava in the reference) */}
      <OutcropPad position={[5.8, SURFACE_Y - 0.14, -3.55]} topColor="#F5A65B" subColor="#6E3B4A" size={2.1} />
      <group position={[5.8, SURFACE_Y - 0.14, -3.55]}>
        <mesh position={[0.18, 0.52, -0.18]} scale={[1.1, 1.3, 0.95]} castShadow raycast={noRaycast}>
          <sphereGeometry args={[0.52, 14, 10]} />
          <meshPhysicalMaterial color="#58496B" roughness={0.34} clearcoat={0.55} />
        </mesh>
        <mesh position={[-0.3, 0.34, 0.18]} scale={[1.05, 0.9, 1]} castShadow raycast={noRaycast}>
          <sphereGeometry args={[0.38, 14, 10]} />
          <meshPhysicalMaterial color="#463957" roughness={0.36} clearcoat={0.5} />
        </mesh>
        {/* Glowing amber lava cascade */}
        <mesh position={[0.04, 0.45, 0.24]} rotation={[0.22, 0, 0]} raycast={noRaycast}>
          <capsuleGeometry args={[0.16, 0.62, 8, 12]} />
          <meshPhysicalMaterial color="#FFB830" emissive="#FF7B1C" emissiveIntensity={1.25} roughness={0.16} clearcoat={0.95} />
        </mesh>
      </group>

      {!low && (
        <>
          <OutcropPad position={[-5.85, SURFACE_Y - 0.28, 2.35]} topColor="#4A3E5C" subColor="#31233B" size={1.25} />
          <OutcropPad position={[5.85, SURFACE_Y - 0.28, 2.35]} topColor="#F5A65B" subColor="#6E3B4A" size={1.25} />
        </>
      )}
      <StudioSparkles count={low ? 160 : 360} palette={['#FFB84D', '#FF6B4A', '#FFE39E']} />
    </group>
  );
}

/** Layered chunky snowy pine tree (inspired by Winter in the reference). */
function SnowyPine({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.18, 0]} raycast={noRaycast}>
        <cylinderGeometry args={[0.1, 0.13, 0.36, 10]} />
        <meshPhysicalMaterial color="#8A5A3C" roughness={0.46} clearcoat={0.25} />
      </mesh>
      <mesh position={[0, 0.56, 0]} castShadow raycast={noRaycast}>
        <coneGeometry args={[0.42, 0.58, 14]} />
        <meshPhysicalMaterial color="#2D9B6E" roughness={0.28} clearcoat={0.65} />
      </mesh>
      <mesh position={[0, 0.92, 0]} castShadow raycast={noRaycast}>
        <coneGeometry args={[0.33, 0.52, 14]} />
        <meshPhysicalMaterial color="#38B580" roughness={0.28} clearcoat={0.68} />
      </mesh>
      <mesh position={[0, 1.18, 0]} castShadow raycast={noRaycast}>
        <coneGeometry args={[0.23, 0.38, 14]} />
        <meshPhysicalMaterial color="#F4F9FF" roughness={0.22} clearcoat={0.85} />
      </mesh>
    </group>
  );
}

/** 3. SANTUARIO INVERNAL: cute chunky rounded igloo, layered snowy pines & candy ice crystals. */
function SanctuaryDiorama({ low }: { low: boolean }) {
  return (
    <group>
      {/* Back-left winter island: chunky white igloo with cozy warm entrance (reference: Winter) */}
      <OutcropPad position={[-5.8, SURFACE_Y - 0.14, -3.55]} topColor="#F4F8FF" subColor="#2D6EC8" size={2.15} />
      <group position={[-5.8, SURFACE_Y - 0.14, -3.55]}>
        <mesh position={[0, 0.04, -0.05]} scale={[1, 0.88, 1]} castShadow raycast={noRaycast}>
          <sphereGeometry args={[0.68, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshPhysicalMaterial color="#EFF6FF" roughness={0.24} clearcoat={0.82} />
        </mesh>
        {/* Igloo arched entry tunnel */}
        <mesh position={[0.18, 0.24, 0.52]} rotation={[Math.PI / 2, 0, 0.3]} castShadow raycast={noRaycast}>
          <cylinderGeometry args={[0.25, 0.26, 0.42, 14]} />
          <meshPhysicalMaterial color="#DCEBFF" roughness={0.26} clearcoat={0.8} />
        </mesh>
        <mesh position={[0.24, 0.22, 0.68]} raycast={noRaycast}>
          <sphereGeometry args={[0.18, 12, 10]} />
          <meshPhysicalMaterial color="#FFB84D" emissive="#FF9924" emissiveIntensity={1.5} roughness={0.2} />
        </mesh>
        <SnowyPine position={[-0.64, 0, -0.45]} scale={0.78} />
      </group>

      {/* Back-right winter island: snowy pine cluster & glossy ice crystals */}
      <OutcropPad position={[5.8, SURFACE_Y - 0.14, -3.55]} topColor="#4BA4FF" subColor="#2D6EC8" size={2.1} />
      <group position={[5.8, SURFACE_Y - 0.14, -3.55]}>
        <SnowyPine position={[0.15, 0, -0.25]} scale={1.15} />
        <SnowyPine position={[-0.45, 0, 0.22]} scale={0.82} />
        <mesh position={[0.52, 0.32, 0.35]} rotation={[0.15, 0.3, -0.2]} raycast={noRaycast}>
          <octahedronGeometry args={[0.24, 0]} />
          <meshPhysicalMaterial color="#9EE8FF" emissive="#2F8BFF" emissiveIntensity={0.45} roughness={0.12} clearcoat={0.95} />
        </mesh>
      </group>

      {!low && (
        <>
          <OutcropPad position={[-5.85, SURFACE_Y - 0.28, 2.35]} topColor="#F4F8FF" subColor="#2D6EC8" size={1.25} />
          <OutcropPad position={[5.85, SURFACE_Y - 0.28, 2.35]} topColor="#4BA4FF" subColor="#1E4387" size={1.25} />
        </>
      )}
      <StudioSparkles count={low ? 150 : 360} palette={['#FFFFFF', '#8AD4FF', '#D6F0FF']} />
    </group>
  );
}

/** 4. BASE LUNAR (orbital): chunky white-and-gold moon dome habitat & radar dish (reference: Moon). */
function OrbitalDiorama({ low }: { low: boolean }) {
  const dish = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (prefersReducedMotion() || !dish.current) return;
    dish.current.rotation.y = Math.sin(clock.elapsedTime * 0.7) * 0.65;
  });
  return (
    <group>
      {/* Back-left moon habitat dome (directly inspired by Moon in the reference) */}
      <OutcropPad position={[-5.8, SURFACE_Y - 0.14, -3.55]} topColor="#E4ECF8" subColor="#55698F" size={2.15} />
      <group position={[-5.8, SURFACE_Y - 0.14, -3.55]}>
        <mesh position={[0, 0.36, 0]} castShadow raycast={noRaycast}>
          <cylinderGeometry args={[0.62, 0.68, 0.72, 20]} />
          <meshPhysicalMaterial color="#F2F6FC" roughness={0.22} clearcoat={0.9} />
        </mesh>
        <mesh position={[0, 0.72, 0]} scale={[1, 0.52, 1]} castShadow raycast={noRaycast}>
          <sphereGeometry args={[0.62, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshPhysicalMaterial color="#FFFFFF" roughness={0.18} clearcoat={0.94} />
        </mesh>
        {/* Gold beveled trim ring & glossy visor band */}
        <mesh position={[0, 0.52, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
          <torusGeometry args={[0.64, 0.065, 10, 28]} />
          <meshPhysicalMaterial color="#E8A92E" metalness={0.82} roughness={0.18} clearcoat={0.85} />
        </mesh>
        <mesh position={[0, 0.3, 0.45]} raycast={noRaycast}>
          <boxGeometry args={[0.48, 0.24, 0.38]} />
          <meshPhysicalMaterial color="#2F8BFF" emissive="#2F8BFF" emissiveIntensity={0.85} roughness={0.14} clearcoat={0.95} />
        </mesh>
      </group>

      {/* Back-right radar & chunky supply station */}
      <OutcropPad position={[5.8, SURFACE_Y - 0.14, -3.55]} topColor="#3A5FC0" subColor="#28385E" size={2.1} />
      <group position={[5.8, SURFACE_Y - 0.14, -3.55]}>
        <mesh position={[0.1, 0.36, -0.1]} castShadow raycast={noRaycast}>
          <cylinderGeometry args={[0.24, 0.36, 0.72, 14]} />
          <meshPhysicalMaterial color="#DCE6F5" roughness={0.24} clearcoat={0.88} />
        </mesh>
        <group ref={dish} position={[0.1, 0.88, -0.1]}>
          <mesh rotation={[0.55, 0, 0]} castShadow raycast={noRaycast}>
            <sphereGeometry args={[0.52, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.42]} />
            <meshPhysicalMaterial color="#FFFFFF" roughness={0.2} clearcoat={0.92} />
          </mesh>
          <mesh position={[0, 0.18, 0.26]} raycast={noRaycast}>
            <sphereGeometry args={[0.09, 10, 8]} />
            <meshPhysicalMaterial color="#2F8BFF" emissive="#2F8BFF" emissiveIntensity={1.5} roughness={0.15} />
          </mesh>
        </group>
        {/* Cute chunky bevelled crates */}
        <mesh position={[-0.48, 0.22, 0.38]} castShadow raycast={noRaycast}>
          <boxGeometry args={[0.42, 0.42, 0.42]} />
          <meshPhysicalMaterial color="#E8A92E" roughness={0.28} clearcoat={0.7} />
        </mesh>
      </group>

      {!low && (
        <>
          <OutcropPad position={[-5.85, SURFACE_Y - 0.28, 2.35]} topColor="#3A5FC0" subColor="#28385E" size={1.25} />
          <OutcropPad position={[5.85, SURFACE_Y - 0.28, 2.35]} topColor="#E4ECF8" subColor="#55698F" size={1.25} />
        </>
      )}
      <StudioSparkles count={low ? 180 : 420} palette={['#FFFFFF', '#78C8FF', '#B8D4FF']} />
    </group>
  );
}

/** 5. ISLA DEL NEXO: chunky floating beveled gold blocks, glowing crystal clusters & candy portal ring. */
function NexusDiorama({ low }: { low: boolean }) {
  const ring = useRef<Mesh>(null);
  const floaters = useRef<(Group | null)[]>([]);
  const glow = useMemo(() => createGlowTexture(64), []);
  const monoGeo = useMemo(() => createBeveledBlockGeometry(0.62, 0.62, 0.12, 0.06, 0.06, 3), []);
  useEffect(() => () => { glow.dispose(); monoGeo.dispose(); }, [glow, monoGeo]);

  useFrame(({ clock }, dt) => {
    if (prefersReducedMotion()) return;
    const t = clock.elapsedTime;
    if (ring.current) ring.current.rotation.z += dt * 0.35;
    floaters.current.forEach((g, i) => {
      if (!g) return;
      g.position.y = 0.72 + Math.sin(t * 1.6 + i * 2.1) * 0.18;
      g.rotation.y += dt * (0.45 + i * 0.12);
    });
  });

  return (
    <group>
      {/* Floating chunky beveled gold monoliths on back crystal islands */}
      <OutcropPad position={[-5.8, SURFACE_Y - 0.14, -3.55]} topColor="#26C99B" subColor="#284587" size={2.1} />
      <group position={[-5.8, SURFACE_Y - 0.14, -3.55]}>
        <group ref={el => { floaters.current[0] = el; }} position={[0, 0.72, 0]}>
          <mesh geometry={monoGeo} position={[0, 0.31, 0]} castShadow raycast={noRaycast}>
            <meshPhysicalMaterial color="#E8A92E" metalness={0.82} roughness={0.18} clearcoat={0.9} />
          </mesh>
        </group>
        <mesh position={[-0.45, 0.28, 0.42]} rotation={[0.2, 0.4, 0.15]} raycast={noRaycast}>
          <octahedronGeometry args={[0.26, 0]} />
          <meshPhysicalMaterial color="#38F2B8" emissive="#20D896" emissiveIntensity={0.9} roughness={0.14} clearcoat={0.95} />
        </mesh>
      </group>

      <OutcropPad position={[5.8, SURFACE_Y - 0.14, -3.55]} topColor="#F7E7C4" subColor="#284587" size={2.1} />
      <group position={[5.8, SURFACE_Y - 0.14, -3.55]}>
        <group ref={el => { floaters.current[1] = el; }} position={[0, 0.72, 0]}>
          <mesh geometry={monoGeo} position={[0, 0.31, 0]} castShadow raycast={noRaycast}>
            <meshPhysicalMaterial color="#2CE8A8" metalness={0.35} roughness={0.16} clearcoat={0.95} emissive="#1DC48C" emissiveIntensity={0.55} />
          </mesh>
        </group>
        <mesh position={[0.45, 0.26, 0.36]} rotation={[-0.18, 0.2, -0.2]} raycast={noRaycast}>
          <octahedronGeometry args={[0.24, 0]} />
          <meshPhysicalMaterial color="#FFD25A" emissive="#E8A92E" emissiveIntensity={0.75} roughness={0.16} clearcoat={0.95} />
        </mesh>
      </group>

      {/* Glossy floating portal ring behind the far side of the island */}
      {!low && (
        <group position={[0, 2.5, -8.2]}>
          <mesh ref={ring} raycast={noRaycast}>
            <torusGeometry args={[2.5, 0.18, 14, 48]} />
            <meshPhysicalMaterial color="#E8A92E" metalness={0.82} roughness={0.18} clearcoat={0.9} />
          </mesh>
          <mesh raycast={noRaycast}>
            <torusGeometry args={[2.12, 0.08, 10, 44]} />
            <meshBasicMaterial color="#2CE8A8" toneMapped={false} />
          </mesh>
          <sprite scale={[5.4, 5.4, 1]} raycast={noRaycast}>
            <spriteMaterial map={glow} color="#2CE8A8" transparent opacity={0.32} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
          </sprite>
        </group>
      )}
      <StudioSparkles count={low ? 160 : 380} palette={['#7CFFD6', '#FFE28A', '#8CC8FF']} />
    </group>
  );
}

/** The floating diorama island scenery around the 8x8 board for all 5 biomes (ADR-0010). */
export function Decor({ scene, low }: { scene: SceneId; low: boolean }) {
  if (scene === 'reino') return <KingdomDiorama low={low} />;
  if (scene === 'cripta') return <VolcanicDiorama low={low} />;
  if (scene === 'santuario') return <SanctuaryDiorama low={low} />;
  if (scene === 'nexo') return <NexusDiorama low={low} />;
  return <OrbitalDiorama low={low} />;
}
