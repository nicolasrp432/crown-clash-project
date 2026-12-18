import {
  AdditiveBlending, DoubleSide, InstancedMesh, Matrix4, MeshStandardMaterial,
  type Object3D, PlaneGeometry, ShaderMaterial, SkinnedMesh, Vector3,
} from 'three';

// The opaque cores are skinned in Blender. Add a feathered rim and sparks with
// one draw for all five bones, inheriting their rotation and scale from the clip.
export function scarletEffects(group: Object3D, model: Object3D) {
  const anchors = ['Hex_R', 'Hex_L', 'Ward', 'Bolt', 'Sigil'].map(key => model.getObjectByName(key));
  const radii = [0.063, 0.063, 0.229, 0.037, 0.315];
  let skin: MeshStandardMaterial | undefined;
  model.traverse(o => {
    if (o instanceof SkinnedMesh && o.material instanceof MeshStandardMaterial && o.material.name === 'CC_Armor') {
      skin = o.material;
    }
  });
  const intensity = { value: 0 };
  const shader = new ShaderMaterial({
    uniforms: { intensity },
    transparent: true, depthWrite: false, side: DoubleSide, forceSinglePass: true,
    blending: AdditiveBlending,
    vertexShader: `
      varying vec2 coord;
      varying float core;
      void main() {
        coord = uv - .5;
        core = gl_InstanceID == 3 ? 1. : 0.;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform float intensity;
      varying vec2 coord;
      varying float core;
      void main() {
        float r = length(coord);
        float angle = atan(coord.y, coord.x);
        float glow = exp(-18. * abs(r - .286));
        float dotR = .395 + .04 * sin(5. * angle);
        float spark = max(0., 1. - 38. * abs(r - dotR) - 3. * (1. - cos(angle * 9.)));
        float alpha = glow + .75 * spark + core * (1. - smoothstep(.02, .38, r));
        gl_FragColor = vec4(1., .055, .185, intensity * alpha);
      }`,
  });
  const mesh = new InstancedMesh(new PlaneGeometry().rotateX(Math.PI / 2), shader, anchors.length);
  mesh.frustumCulled = false;
  mesh.userData.fieldEffect = true;
  mesh.raycast = () => {};
  group.add(mesh);
  const inverse = new Matrix4(), local = new Matrix4(), size = new Vector3();
  return (clip: string) => {
    mesh.visible = !['Reduced', 'Hit', 'Defeat'].includes(clip) && !!skin?.opacity;
    if (!mesh.visible) return;
    intensity.value = (skin?.opacity ?? 0) * (clip === 'Idle' ? 0.42 : 0.9);
    group.updateWorldMatrix(true, false);
    inverse.copy(group.matrixWorld).invert();
    anchors.forEach((bone, i) => {
      if (bone) {
        bone.updateWorldMatrix(true, false);
        local.multiplyMatrices(inverse, bone.matrixWorld).scale(size.setScalar(3.5 * radii[i]));
      } else local.makeScale(0, 0, 0);
      mesh.setMatrixAt(i, local);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
}
