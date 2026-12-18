import { AdditiveBlending, Color, Mesh, PlaneGeometry, ShaderMaterial, Vector3, type Object3D } from 'three';
import type { CharacterManifest } from './registry';

// Keep emitters on the articulated weapons, even when the move is scrubbed or skipped.
export const GUARD = {
  Lancer: { color: '#34ffc1', bones: ['LanceTip'], diameter: .36 },
  Oracle: { color: '#c182ff', bones: ['Orb'], diameter: .49 },
  Bastion: { color: '#ffa82d', bones: ['Core_R', 'Core_L'], diameter: .37 },
} as const;
export type Guard = keyof typeof GUARD;

export function isGuard(asset: string): asset is Guard {
  return Object.hasOwn(GUARD, asset);
}

export function guardEffects(group: Object3D, model: Object3D, manifest: CharacterManifest) {
  if (!isGuard(manifest.asset)) throw new Error('Unknown guard ' + manifest.asset);
  const design = GUARD[manifest.asset];
  const emitters = design.bones.map(name => {
    const bone = model.getObjectByName(name);
    if (!bone) throw new Error(manifest.asset + ' missing ' + name);
    const material = new ShaderMaterial({
      depthWrite: false, transparent: true, blending: AdditiveBlending,
      uniforms: {
        tint: { value: new Color(design.color) }, power: { value: 0 },
        phase: { value: 0 }, sigil: { value: manifest.asset === 'Oracle' ? 1 : 0 },
      },
      vertexShader: `
        varying vec2 coord;
        void main(){
          coord = uv * 2. - 1.;
          vec4 center = modelViewMatrix[3];
          center.xy += position.xy * length(modelViewMatrix[0].xyz);
          gl_Position = projectionMatrix * center;
        }`,
      fragmentShader: `
        varying vec2 coord;
        uniform vec3 tint;
        uniform float power, phase, sigil;
        void main(){
          float r = length(coord);
          float angle = atan(coord.y, coord.x + .00001) + phase;
          float halo = pow(max(0., 1. - r), 2.) * 1.4;
          float marks = pow(max(0., cos(12. * angle)), 6.);
          float outer = abs(r - .74 + .055 * marks);
          float border = 1. - smoothstep(.008,.028,outer);
          float arc = (1. - smoothstep(.01,.04,abs(r-.55))) * smoothstep(.12,.6,cos(3.*angle));
          gl_FragColor = vec4(tint + vec3(.24 * halo), power * (halo + .54 * arc + sigil * border));
        }`,
    });
    const flare = new Mesh(new PlaneGeometry(), material);
    flare.frustumCulled = false;
    flare.raycast = () => {};
    flare.userData.fieldEffect = true;
    group.add(flare);
    return { flare, bone };
  });
  const point = new Vector3();
  group.visible = false;
  return (clip: string, frame: number) => {
    const action = manifest.clips[clip];
    const peak = action?.releaseTime ?? action?.impactTime;
    group.visible = false;
    if (peak == null || clip === 'Hit' || clip === 'Defeat') return;
    const t = frame / 24 - peak;
    const power = Math.max(0, 1 - Math.abs(t) / (t < 0 ? .43 : .22));
    if (power < .01) return;
    group.visible = true;
    for (const { flare, bone } of emitters) {
      flare.position.copy(group.worldToLocal(bone.getWorldPosition(point)));
      flare.scale.setScalar(design.diameter * (.45 + power * .55));
      flare.material.uniforms.power.value = power;
      flare.material.uniforms.phase.value = t * 5;
    }
  };
}
