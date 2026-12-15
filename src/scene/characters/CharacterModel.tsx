import { Component, memo, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { Color as ThreeColor, type Material, type Mesh, type MeshStandardMaterial, type Skeleton, type SkinnedMesh } from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { Color } from 'chess.js';
import { CharacterAnimator } from './CharacterAnimator';
import type { CharacterAsset } from './registry';
import { armyPack } from '../../packs/registry';
import type { ArmyPackId } from '../../packs/types';
import { useSettings } from '../../settings';
import { prefersReducedMotion } from '../sceneBus';
import { ensureBoxUVs, getSurfaceMaps, surfaceKindFor } from './surfaceMaps';

const noRaycast = () => null;

function factionMaterial(source: Material, faction: Color, packId: ArmyPackId): Material {
  // Per-actor material: fades, hit flashes and check tints must never leak to other pieces.
  const material = source.clone() as MeshStandardMaterial;
  const pack = armyPack(packId);
  const look = pack.factions[faction].palette[source.name];
  if (look) {
    material.color = new ThreeColor(look.color);
    if (look.metalness !== undefined) material.metalness = look.metalness;
    if (look.roughness !== undefined) material.roughness = look.roughness;
    if (look.emissive !== undefined) material.emissive = new ThreeColor(look.emissive);
    if (look.emissiveIntensity !== undefined) material.emissiveIntensity = look.emissiveIntensity;
  }
  const tech = pack.shaderProfile === 'orbital-tech';
  const stone = pack.shaderProfile === 'monumental-stone';
  // Procedural PBR micro-surface maps (brushed metal, chiseled stone, bone grain, woven cloth, carbon-hex) — CC-222.
  const surfKind = surfaceKindFor(source.name, pack.shaderProfile);
  if (surfKind) {
    const maps = getSurfaceMaps(surfKind);
    if (maps) {
      material.map = maps.albedo;
      material.bumpMap = maps.bump;
      material.bumpScale = maps.bumpScale;
      material.roughnessMap = maps.roughness;
    }
  }
  // Crisp miniature catchlights on armor, gold/silver trim, steel blades and gems (Phase C CC-182 + Phase G CC-222).
  if (source.name === 'CC_Armor' || source.name === 'CC_Trim' || source.name === 'CC_Steel' || source.name === 'CC_Gem') {
    material.envMapIntensity = tech ? 1.72 : stone ? (source.name === 'CC_Trim' ? 1.55 : 1.05) : 1.52;
  } else if (source.name === 'CC_Dark') {
    material.envMapIntensity = tech ? 1.35 : 1.18;
  }
  // Faces sit in the helmet brim's shadow: a touch of emission fakes subsurface light.
  if (source.name === 'CC_Skin') material.emissive = material.color.clone().multiplyScalar(0.16);
  // Gems catch a little light of their own so the crown reads from the strategic camera.
  if (source.name === 'CC_Gem') material.emissive = material.color.clone().multiplyScalar(0.38);
  // Emissive cores, visors, plasma blades, bishop orb and runes glow in the faction's energy colour.
  if (source.name === 'CC_Glow') {
    material.emissive = look?.emissive ? new ThreeColor(look.emissive) : material.color.clone();
    material.emissiveIntensity = look?.emissiveIntensity ?? (tech ? 2.3 : 1.75);
  }
  material.needsUpdate = true;
  return material;
}

type CharacterModelProps = {
  asset: CharacterAsset;
  color: Color;
  packId?: ArmyPackId;
  /** Called with the animator once the model is live, and with null on unmount. */
  onAnimator: (animator: CharacterAnimator | null) => void;
};

/** A Blender character instance: own skeleton, own materials, own mixer. Suspends while loading. */
export const CharacterModel = memo(function CharacterModel({ asset, color, packId = 'medieval', onAnimator }: CharacterModelProps) {
  const gltf = useGLTF(asset.url, false);
  const { model, pulseGlows, pulseMode } = useMemo(() => {
    // Ensure clean triplanar box UVs once on the source geometries so PBR surface maps tile seamlessly.
    gltf.scene.traverse(obj => {
      const mesh = obj as Mesh;
      if (mesh.isMesh && mesh.geometry) ensureBoxUVs(mesh.geometry);
    });
    const model = cloneSkinned(gltf.scene);
    const glows: { mat: MeshStandardMaterial; base: number }[] = [];
    const profile = armyPack(packId).shaderProfile;
    const mode: 'fire' | 'pulse' | 'none' =
      profile === 'emissive-fire' ? 'fire' : profile === 'orbital-tech' || profile === 'monumental-stone' ? 'pulse' : 'none';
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
      const mapMat = (m: Material) => {
        const cloned = factionMaterial(m, color, packId) as MeshStandardMaterial;
        if (mode !== 'none' && m.name === 'CC_Glow') glows.push({ mat: cloned, base: cloned.emissiveIntensity });
        return cloned;
      };
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(mapMat) : mapMat(mesh.material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      // Picking uses the actor's cheap hit proxy, never per-vertex skinned raycasts.
      mesh.raycast = noRaycast;
      // Clips swing the sword/shield beyond the bind-pose bounds.
      mesh.frustumCulled = false;
    });
    return { model, pulseGlows: glows, pulseMode: mode };
  }, [gltf, color, packId]);
  const flickerSeed = useMemo(() => Math.random() * Math.PI * 2, []);

  // The mixer lives exactly as long as the mount: created in the effect, disposed in its cleanup.
  // (Creating it in useMemo broke when StrictMode or a remount ran cleanup and setup again:
  // the memoised animator stayed disposed while still published to the actor handle.)
  const animator = useRef<CharacterAnimator | null>(null);
  useLayoutEffect(() => {
    const a = new CharacterAnimator(model, gltf.animations, { idlePhase: Math.random() });
    animator.current = a;
    onAnimator(a);
    return () => {
      onAnimator(null);
      a.dispose();
      if (animator.current === a) animator.current = null;
    };
  }, [model]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => {
    model.traverse(obj => {
      const mesh = obj as Mesh;
      if (!mesh.isMesh) return;
      (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach(m => m.dispose());
    });
  }, [model]);

  useFrame((state, delta) => {
    animator.current?.update(Math.min(delta, 0.1));
    if (pulseGlows.length > 0 && !prefersReducedMotion()) {
      const t = state.clock.elapsedTime;
      const pulse = pulseMode === 'fire'
        ? 0.85 + 0.17 * Math.sin(t * 7.4 + flickerSeed) + 0.08 * Math.sin(t * 15.8 + flickerSeed * 1.9)
        : 0.91 + 0.11 * Math.sin(t * 2.4 + flickerSeed);
      for (const g of pulseGlows) g.mat.emissiveIntensity = g.base * pulse;
    }
  });

  return <primitive object={model} scale={asset.scale} />;
});

/** Falls back to the procedural figure if a GLB fails to load or parse. */
export class CharacterErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: unknown) { console.warn('[characters] GLB failed, using procedural fallback:', error); }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

/** Preloads all GLBs of one army pack on demand. */
export function preloadPack(packId: ArmyPackId): void {
  for (const asset of Object.values(armyPack(packId).assets)) if (asset) useGLTF.preload(asset.url, false);
}

/** Starts downloading only the currently equipped armies at startup (not with classic pieces, F12). */
export function preloadCharacters(): void {
  const { whiteArmy, blackArmy } = useSettings.getState();
  preloadPack(whiteArmy);
  if (blackArmy !== whiteArmy) preloadPack(blackArmy);
}
