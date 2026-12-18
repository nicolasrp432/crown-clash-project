import {
  AdditiveBlending, InstancedMesh, Matrix4, type Object3D, PlaneGeometry, ShaderMaterial,
  Vector3, MathUtils,
} from 'three';
import type { CharacterManifest } from './registry';

// One optional glow pass for an active pawn. The actual jets and projectiles
// are skinned geometry in the GLB and still work in an independent viewer.
export function doombotEffects(group: Object3D, model: Object3D, manifest: CharacterManifest) {
  const rig = model.getObjectByName('Doombot_Rig')!;
  const emitters = ['Bolt_R','Bolt_L','Jet_R','Jet_L','BootJet_R','BootJet_L'].map((name, i) => {
    const bone = rig.getObjectByName(name)!;
    return { bone, home: bone.position.clone(), size: i < 2 ? .28 : i < 4 ? .23 : .135 };
  });
  const shader = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: `
      varying vec2 coord;
      void main() {
        coord = uv - .5;
        vec4 center = modelViewMatrix * instanceMatrix[3];
        center.xy += position.xy * instanceMatrix[0].x;
        gl_Position = projectionMatrix * center;
      }`,
    fragmentShader: `
      varying vec2 coord;
      void main() {
        float a = max(0., 1. - length(coord) * 2.);
        gl_FragColor = vec4(.015, 1., .16, a * a * .95);
      }`,
  });
  const glow = new InstancedMesh(new PlaneGeometry(), shader, emitters.length);
  glow.visible = false;
  glow.frustumCulled = false;
  glow.raycast = () => {};
  glow.userData.fieldEffect = true;
  group.add(glow);
  const local = new Matrix4(), inverse = new Matrix4(), p = new Vector3();
  let aimed = false;

  return (clip: string, frame: number) => {
    const flight = clip === 'Move';
    const firing = clip === 'Attack' || clip === 'Throw';
    const target: Vector3 | undefined = rig.userData.plasmaTarget;
    if (aimed && (!target || !firing)) {
      for (let i = 0; i < 2; i++) emitters[i].bone.position.copy(emitters[i].home);
      aimed = false;
    }
    glow.visible = false;
    if (!flight && !firing) return;
    const { releaseTime, impactTime } = manifest.clips[clip];
    const progress = releaseTime !== undefined && impactTime !== undefined
      ? MathUtils.clamp((frame / 24 - releaseTime) / (impactTime - releaseTime), 0, 1) : 0;
    group.updateWorldMatrix(true, false);
    inverse.copy(group.matrixWorld).invert();
    glow.count = 0;
    for (let i = flight ? 2 : 0; i < (flight ? 6 : clip === 'Throw' ? 2 : 1); i++) {
      const { bone, home, size } = emitters[i];
      if (bone.scale.x < .005) continue;
      if (target && firing && progress > 0) {
        // Both guns converge on the opponent. Recompute from the muzzle every
        // frame so that crossfades, time dilation and differing ranges don't drift.
        p.copy(target);
        bone.parent!.worldToLocal(p);
        bone.position.copy(home).lerp(p, progress);
        aimed = true;
      }
      bone.updateWorldMatrix(true, false);
      p.set(0, i < 2 ? 0 : i < 4 ? .06 : .001, 0).applyMatrix4(bone.matrixWorld).applyMatrix4(inverse);
      const width = size * Math.min(1, bone.scale.x) * (flight ? .92 + .08 * Math.sin(frame * 2.7) : 1);
      glow.setMatrixAt(glow.count++, local.makeScale(width, width, width).setPosition(p));
    }
    glow.visible = glow.count > 0;
    glow.instanceMatrix.needsUpdate = glow.visible;
  };
}
