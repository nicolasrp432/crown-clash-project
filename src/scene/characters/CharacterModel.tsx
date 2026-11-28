import { Component, useEffect, useLayoutEffect, useMemo, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { Color as ThreeColor, type Material, type Mesh, type MeshStandardMaterial, type Skeleton, type SkinnedMesh } from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { Color } from 'chess.js';
import { CharacterAnimator } from './CharacterAnimator';
import { CHARACTER_ASSETS, FACTION_PALETTES, type CharacterAsset } from './registry';

const noRaycast = () => null;

function factionMaterial(source: Material, faction: Color): Material {
  // Per-actor material: fades, hit flashes and check tints must never leak to other pieces.
  const material = source.clone() as MeshStandardMaterial;
  const look = FACTION_PALETTES[faction][source.name];
  if (look) {
    material.color = new ThreeColor(look.color);
    if (look.metalness !== undefined) material.metalness = look.metalness;
    if (look.roughness !== undefined) material.roughness = look.roughness;
  }
  // Faces sit in the helmet brim's shadow: a touch of emission fakes subsurface light.
  if (source.name === 'CC_Skin') material.emissive = material.color.clone().multiplyScalar(0.16);
  return material;
}

type CharacterModelProps = {
  asset: CharacterAsset;
  color: Color;
  /** Called with the animator once the model is live, and with null on unmount. */
  onAnimator: (animator: CharacterAnimator | null) => void;
};

/** A Blender character instance: own skeleton, own materials, own mixer. Suspends while loading. */
export function CharacterModel({ asset, color, onAnimator }: CharacterModelProps) {
  const gltf = useGLTF(asset.url, false);
  const { model, animator } = useMemo(() => {
    const model = cloneSkinned(gltf.scene);
    // SkeletonUtils.clone gives every primitive (one per material) its own Skeleton over the
    // same bones. Share one: 1 bone texture and 1 matrix update per character instead of 9.
    let shared: Skeleton | undefined;
    model.traverse(obj => {
      const skinned = obj as SkinnedMesh;
      if (!skinned.isSkinnedMesh) return;
      if (!shared) shared = skinned.skeleton;
      else if (skinned.skeleton !== shared) { skinned.skeleton.dispose(); skinned.bind(shared, skinned.bindMatrix); }
    });
    model.traverse(obj => {
      const mesh = obj as Mesh;
      if (!mesh.isMesh) return;
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(m => factionMaterial(m, color)) : factionMaterial(mesh.material, color);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      // Picking uses the actor's cheap hit proxy, never per-vertex skinned raycasts.
      mesh.raycast = noRaycast;
      // Clips swing the sword/shield beyond the bind-pose bounds.
      mesh.frustumCulled = false;
    });
    return { model, animator: new CharacterAnimator(model, gltf.animations, { idlePhase: Math.random() }) };
  }, [gltf, color]);

  useLayoutEffect(() => {
    onAnimator(animator);
    return () => onAnimator(null);
  }, [animator]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => {
    animator.dispose();
    model.traverse(obj => {
      const mesh = obj as Mesh;
      if (!mesh.isMesh) return;
      (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach(m => m.dispose());
    });
  }, [model, animator]);

  useFrame((_, delta) => animator.update(Math.min(delta, 0.1)));

  return <primitive object={model} scale={asset.scale} />;
}

/** Falls back to the procedural figure if a GLB fails to load or parse. */
export class CharacterErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: unknown) { console.warn('[characters] GLB failed, using procedural fallback:', error); }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

for (const asset of Object.values(CHARACTER_ASSETS)) if (asset) useGLTF.preload(asset.url, false);
