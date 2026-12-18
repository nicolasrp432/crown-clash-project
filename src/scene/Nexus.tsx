import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import {
  AdditiveBlending, BoxGeometry, BufferGeometry, CanvasTexture, CylinderGeometry,
  InstancedMesh, MirroredRepeatWrapping, Object3D,
  SRGBColorSpace, TextureLoader, TorusGeometry, type Mesh, type ShaderMaterial,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createGlowTexture } from './textures';
import { prefersReducedMotion } from './sceneBus';

const noRaycast = () => null;
const tau = Math.PI * 2;
const lanternCount = 8;
// The long axis clears the rear rank. The short axis keeps the side lights
// inside the player's view along the left and right edges of the board.
const lanternRadius = (angle: number) => Math.abs(Math.sin(angle)) > .7 ? 6.62 : 7.4;

// A distant matte beyond the modeled arcade. Follow the azimuth, keeping the horizon
// high in frame on portrait devices and when the camera drops to the pieces' level.
function Panorama() {
  const sky = useLoader(TextureLoader, '/art/nexo/palacio.jpg');
  const shader = useRef<ShaderMaterial>(null);
  const uniforms = useMemo(() => {
    sky.colorSpace = SRGBColorSpace;
    sky.wrapS = MirroredRepeatWrapping;
    sky.needsUpdate = true;
    return { sky: { value: sky }, longitude: { value: 0 }, dim: { value: 1 } };
  }, [sky]);
  useFrame(({ camera }) => {
    const m = camera.matrixWorld.elements;
    if (!shader.current) return;
    shader.current.uniforms.longitude.value = Math.atan2(m[8], m[10]) / Math.PI;
    shader.current.uniforms.dim.value = .35 + .5 * Math.abs(m[9]);
  });
  return (
    <mesh frustumCulled={false} renderOrder={-100} raycast={noRaycast}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial ref={shader} uniforms={uniforms} depthWrite={false} toneMapped={false}
        vertexShader={`
          varying vec2 coord;
          void main(){
            float aspect = projectionMatrix[1][1] / projectionMatrix[0][0];
            float width = clamp(aspect / 1.65, 0.39, 1.0);
            coord = vec2(0.5 + (uv.x - 0.5) * width, uv.y);
            gl_Position = vec4(position.xy, 1., 1.);
          }`}
        fragmentShader={`
          uniform sampler2D sky;
          uniform float longitude;
          uniform float dim;
          varying vec2 coord;
          void main(){
            vec3 c = texture2D(sky, vec2(coord.x - longitude,coord.y)).rgb;
            float vignette = smoothstep(0., .45, coord.y) * .32 + .68;
            gl_FragColor = vec4(c * dim * vignette, 1.);
            #include <colorspace_fragment>
          }`} />
    </mesh>
  );
}

// Etched stone. The surface map is generated once and rotated differently on each slab.
// Folded, domain-warped value noise produces both the milky bands and sharp veins.
export function marbleMap() {
  const c = document.createElement('canvas');
  const size = c.width = c.height = 256;
  const ctx = c.getContext('2d')!;
  const image = ctx.createImageData(size, size);
  const lattice = new Float32Array(4096);
  let seed = 43;
  for (let i = 0; i < lattice.length; i++) lattice[i] = (seed = seed * 16807 % 2147483647) / 2147483647;
  const at = (x: number, y: number) => lattice[(x & 63) + (y & 63) * 64];
  const noise = (x: number, y: number) => {
    const i = Math.floor(x), j = Math.floor(y);
    const u = x - i, v = y - j;
    const a = u*u*(3-2*u), b = v*v*(3-2*v);
    return (at(i,j)*(1-a) + at(i+1,j)*a)*(1-b) + (at(i,j+1)*(1-a) + at(i+1,j+1)*a)*b;
  };
  const stone = (x: number, y: number) =>
    noise(x,y) + .43*noise(x*2,y*2) + .22*noise(x*4,y*4) + .1*noise(x*8,y*8) + .045*noise(x*16,y*16);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = i / size, y = j / size;
    const waviness = stone(4*x,4*y) - .85;
    const d = Math.abs(Math.sin(5.5*x + 7*y + waviness*1.6 + .23*stone(x*18,y*21)));
    const vein = 1 / (1 + 16*d);
    const shade = Math.min(255, 242 + 15*waviness - 29*vein);
    const pixel = (i+j*size)*4;
    image.data[pixel] = shade;
    image.data[pixel+1] = shade - 7*vein;
    image.data[pixel+2] = shade - 10*vein;
    image.data[pixel+3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// One indexed mesh per finish. All trim, lanterns and masonry are repeated rigid
// subassemblies, with no individual render loops or pointer events.
function assemble(parts: BufferGeometry[]) {
  const merged = mergeGeometries(parts);
  parts.forEach(g => g.dispose());
  return merged;
}
function tier(top: number, bottom: number, height: number, y: number, segments = 8) {
  return new CylinderGeometry(top,bottom,height,segments).translate(0,y,0);
}

function copies(source: BufferGeometry, count: number, radius: number | ((angle: number) => number), offset = 0) {
  const parts: BufferGeometry[] = [];
  for (let i=0; i<count; i++) {
    const angle = (i + offset) * tau / count;
    const r = typeof radius === 'number' ? radius : radius(angle);
    parts.push(source.clone().translate(0, 0, r).rotateY(angle));
  }
  source.dispose();
  return assemble(parts);
}

function enamelFrame() {
  const rail = (width: number, height: number, length: number, x: number, y: number, z: number, a = 0) =>
    new BoxGeometry(width,height,length).rotateY(a).translate(x,y,z);
  const corner = (r: number, h: number, y: number) => tier(r, r*1.03, h, y, 4).translate(4.21,0,4.21);
  // A miniature arcade under all four edges mirrors the palace silhouette.
  const arches = (thickness: number, z: number) => Array.from({length: 4}, (_,i) =>
    new TorusGeometry(1.055,thickness,6,20,Math.PI).scale(1,1.08,1).translate((i-1.5)*2.11,-1.89,z));
  const stone = assemble([
    ...arches(.115, 4.265), rail(8.44,.38,.23,0,-.65,4.265),
    ...Array.from({length: 5}, (_,i) => tier(.17,.135,1.48,-1.23).translate((i-2)*2.11,0,4.265)),
  ]);
  const trim = assemble([
    ...arches(.036, 4.373),
    ...Array.from({length: 5}, (_,i) => assemble([
      tier(.16,.18,.067,-1.915), tier(.155,.04,.16,-2.015), tier(.055,0,.175,-2.174),
      tier(.071,.018,.95,-1.06,4).translate(0,0,.16),
    ]).translate((i-2)*2.11,0,4.265)),
    rail(8.43,.032,.044,0,.052,4.032),
    rail(8.38,.036,.054,0,.047,4.43),
    rail(8.36,.018,.012,0,.042,4.36),
    rail(8.27,.042,.044,0,-.045,4.52),
    rail(8.27,.022,.035,0,-.215,4.52),
    rail(.91,.065,.076,4.153,.076,4.153,Math.PI/4),
    rail(.58,.032,.05,4.104,.068,4.401),
    rail(.05,.032,.58,4.401,.068,4.104),
    corner(.315,.045,.086), corner(.267,.043,.125),
    tier(.01,.17,.1,.132,4).translate(4.21,0,4.21),
    ...Array.from({ length: 7 }, (_,i) => rail(.043,.014,.043,i-3,.04,4.22,Math.PI/4)),
  ]);
  const jewel = assemble([tier(.11,.193,.085,.19,4),tier(.002,.11,.015,.24,4)]).translate(4.21,0,4.21);
  return { stone: copies(stone,4,0), gold: copies(trim,4,0), gem: copies(jewel,4,0) };
}

export function NexusFrame() {
  const { stone, gold, gem } = useMemo(enamelFrame, []);
  useEffect(() => () => { stone.dispose(); gold.dispose(); gem.dispose(); }, [stone, gold, gem]);
  return <>
    <mesh geometry={stone} raycast={noRaycast}>
      <meshStandardMaterial color="#111932" roughness={.5} />
    </mesh>
    <mesh geometry={gold} raycast={noRaycast}>
      <meshStandardMaterial color="#f4c270" roughness={.3} metalness={.66} emissive="#79421e" emissiveIntensity={.21} />
    </mesh>
    <mesh geometry={gem} raycast={noRaycast}>
      <meshPhysicalMaterial color="#15bdce" emissive="#038f97" emissiveIntensity={.21} metalness={.62} roughness={.12} clearcoat={1} flatShading />
    </mesh>
  </>;
}

function palace(low: boolean) {
  const n = low ? 12 : 20, r = 8.3;
  const bay = r * Math.tan(Math.PI/n);
  const crown = (radius: number, thickness: number, depth: number) =>
    new TorusGeometry(radius, thickness, 5, 16, Math.PI).scale(1,1.42,1).translate(0,-2.16,-depth);
  const course = (h: number, width: number, y: number) => new BoxGeometry(2*bay,h,width).translate(0,y,0);
  const radius = r/Math.cos(Math.PI/n);
  const blue = assemble([
    copies(assemble([crown(bay,.135,0), course(.27,.44,-.21)]), n,r,.5),
    copies(assemble([tier(.22,.02,5.3,-2.88), tier(.285,.23,.27,-.32), tier(.15,.26,.23,-.095)]), n,radius),
  ]);
  const gilt = assemble([
    copies(assemble([crown(bay,.03,.13),course(.038,.47,-.115),course(.038,.47,-.33)]), n,r,.5),
    copies(assemble([tier(.25,.25,.06,-2.15),tier(.25,.2,.08,-2.22),tier(.2,.128,.145,-2.33), tier(.25,.23,.05,-.44),
      tier(.2,.2,.06,.02),tier(.072,.16,.13,.115),tier(.005,.066,.34,.34)]), n,radius),
  ]);
  const lantern = assemble([
    tier(.015,.23,.23,.435,6), tier(.25,.23,.042,.32,6), tier(.002,.057,.21,.626),
    tier(.23,.25,.042,-.32,6),tier(.23,.016,.23,-.435,6),tier(.06,.008,.23,-.61),
    copies(tier(.019,.019,.62,0,4),6,.205),
  ]);
  const lights = copies(lantern, lanternCount, lanternRadius, .5);
  const crystal = copies(assemble([tier(.055,.159,.315,.157,6),tier(.159,.055,.315,-.157,6)]), lanternCount,lanternRadius,.5);
  return { blue, gilt, lights, crystal };
}
export function NexusPalace({low}: {low: boolean}) {
  const geo = useMemo(() => palace(low), [low]);
  const glow = useMemo(() => createGlowTexture(64), []);
  const lanterns = useRef<Mesh>(null);
  const halos = useRef<InstancedMesh>(null);
  const temp = useMemo(() => new Object3D(), []);
  useEffect(() => () => { Object.values(geo).forEach(g => g.dispose()); }, [geo]);
  useEffect(() => () => glow.dispose(), [glow]);
  useFrame(({camera, clock}) => {
    if (!lanterns.current || !halos.current) return;
    const wave = prefersReducedMotion() ? 0 : .065 * Math.sin(clock.elapsedTime * 1.34);
    const y = -.69 + wave;
    lanterns.current.position.y = y;
    for (let i=0; i<lanternCount; i++) {
      const a = (i+.5) * tau / lanternCount;
      const r = lanternRadius(a);
      temp.position.set(Math.sin(a)*r, y, Math.cos(a)*r);
      temp.quaternion.copy(camera.quaternion);
      temp.updateMatrix();
      halos.current.setMatrixAt(i,temp.matrix);
    }
    halos.current.instanceMatrix.needsUpdate = true;
  });
  return <>
    <Suspense fallback={null}><Panorama /></Suspense>
    <group position-y={-2.95}>
      <mesh geometry={geo.blue} raycast={noRaycast}>
        <meshStandardMaterial color="#182651" roughness={.53} />
      </mesh>
      <mesh geometry={geo.gilt} raycast={noRaycast}>
        <meshStandardMaterial color="#c99153" roughness={.33} metalness={.74} />
      </mesh>
    </group>
    <mesh ref={lanterns} geometry={geo.lights} raycast={noRaycast}>
      <meshStandardMaterial color="#d5a255" roughness={.31} metalness={.63} />
      <mesh geometry={geo.crystal} raycast={noRaycast}>
        <meshStandardMaterial color="#008979" emissive="#05fdb1" emissiveIntensity={.8} flatShading />
      </mesh>
    </mesh>
    <instancedMesh ref={halos} args={[undefined,undefined,lanternCount]} frustumCulled={false} raycast={noRaycast}>
      <planeGeometry args={[1.8,1.8]} />
      <meshBasicMaterial map={glow} color="#45ffcb" blending={AdditiveBlending} transparent opacity={.55} depthWrite={false} toneMapped={false} />
    </instancedMesh>
  </>;
}
