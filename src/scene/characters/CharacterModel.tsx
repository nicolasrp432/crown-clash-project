import { Component, memo, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { Sphere, Vector3, Color as ThreeColor, MeshPhysicalMaterial, Group, InstancedMesh, type Material, Mesh, type MeshStandardMaterial, type Skeleton, type SkinnedMesh } from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { Color } from 'chess.js';
import { guardEffects, isGuard } from './guardEffects';
import { doombotEffects } from './doombotEffects';
import { scarletEffects } from './scarletEffects';
import { effects } from './sueEffects';
import { playbackClips } from './restTracks';
import { CharacterAnimator } from './CharacterAnimator';
import type { CharacterAsset } from './registry';
import { armyPack } from '../../packs/registry';
import type { ArmyPackId } from '../../packs/types';
import { prefersReducedMotion } from '../sceneBus';
import { ensureBoxUVs, getSurfaceMaps, surfaceKindFor } from './surfaceMaps';

const noRaycast = () => null;

function factionMaterial(source: Material, faction: Color, packId: ArmyPackId, asset: CharacterAsset): Material {
  // Per-actor MeshPhysicalMaterial: clearcoat glossy finish, satin fabric sheen, fades & hit flashes never leak.
  const src = source as MeshStandardMaterial;
  const material = new MeshPhysicalMaterial({
    name: source.name,
    color: src.color ? src.color.clone() : new ThreeColor('#cccccc'),
    metalness: src.metalness ?? 0.0,
    roughness: src.roughness ?? 0.6,
    emissive: src.emissive ? src.emissive.clone() : new ThreeColor('#000000'),
    emissiveIntensity: src.emissiveIntensity ?? 1.0,
    side: src.side,
  });
  // An authored atlas includes multiple surface types. Keep its UVs and PBR maps.
  if (src.map && asset.authored) {
    material.map = src.map;
    material.metalnessMap = src.metalnessMap;
    material.roughnessMap = src.roughnessMap;
    material.normalMap = src.normalMap;
    material.emissiveMap = src.emissiveMap;
    // Keep some diffuse fill on polished armour under the dark arena sky.
    material.metalness *= 0.72;
    material.envMapIntensity = 1.35;
    material.color.multiplyScalar(1.13);
    return material;
  }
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
  const vinyl = pack.shaderProfile === 'vinyl-toy';
  const chunky = pack.shaderProfile === 'chunky-toy';
  // Procedural PBR micro-surface maps (knit cloth, wood-grain beard, brushed metal, stone, bone, tech) — CC-222 / CC-233.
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
  // ADR-0010 chunky_toy_3d_game_art PBR material tuning: matte clay skin, knit cloth, wood-grain hair, glossy gold & candy plastic.
  if (chunky) {
    if (source.name === 'CC_Trim' || source.name === 'CC_Steel' || source.name === 'CC_Gem' || source.name === 'CC_Pearl') {
      // Glossy beveled gold blocks, polished steel & candy gems
      material.clearcoat = 0.9;
      material.clearcoatRoughness = source.name === 'CC_Pearl' ? 0.08 : 0.12;
      material.envMapIntensity = 1.6;
    } else if (source.name === 'CC_Armor' || source.name === 'CC_Base' || source.name === 'CC_Stone' || source.name === 'CC_Coat') {
      // Smooth glossy candy plastic / painted clay armor & toy bases
      material.clearcoat = 0.84;
      material.clearcoatRoughness = 0.15;
      material.envMapIntensity = 1.45;
    } else if (source.name === 'CC_Dark') {
      // Glossy cartoon eyes with crisp studio specular glints
      material.clearcoat = 0.96;
      material.clearcoatRoughness = 0.05;
      material.envMapIntensity = 1.55;
    } else if (source.name === 'CC_Skin' || source.name === 'CC_Blush') {
      // Soft matte clay with warm subsurface blush glow
      material.roughness = 0.56;
      material.metalness = 0.0;
      material.clearcoat = 0.12;
      material.clearcoatRoughness = 0.42;
      material.sheen = 0.36;
      material.sheenColor = new ThreeColor('#FFB098');
      material.sheenRoughness = 0.55;
      material.envMapIntensity = 1.05;
    } else if (source.name === 'CC_Cloth' || source.name === 'CC_Linen' || source.name === 'CC_Fur') {
      // Thick knitted/woven fabric with soft rounded sheen
      material.roughness = 0.72;
      material.sheen = 0.58;
      material.sheenRoughness = 0.48;
      material.clearcoat = 0.08;
      material.envMapIntensity = 1.1;
    } else if (source.name === 'CC_Hair' || source.name === 'CC_Wood' || source.name === 'CC_Leather') {
      // Carved chunky wood-grain clumps & glossy toy leather
      material.clearcoat = 0.38;
      material.clearcoatRoughness = 0.3;
      material.envMapIntensity = 1.2;
    }
  } else if (vinyl) {
    if (source.name === 'CC_Armor' || source.name === 'CC_Trim' || source.name === 'CC_Steel' || source.name === 'CC_Gem' || source.name === 'CC_Base' || source.name === 'CC_Pearl') {
      material.clearcoat = 0.94;
      material.clearcoatRoughness = source.name === 'CC_Pearl' ? 0.08 : 0.14;
      material.envMapIntensity = 1.65;
    } else if (source.name === 'CC_Dark') {
      // Glossy doll-like vinyl eyes & obsidian accents catch sharp studio reflections.
      material.clearcoat = 0.96;
      material.clearcoatRoughness = 0.06;
      material.envMapIntensity = 1.5;
    } else if (source.name === 'CC_Cloth' || source.name === 'CC_Skin' || source.name === 'CC_Hair' || source.name === 'CC_Fur') {
      material.clearcoat = source.name === 'CC_Hair' ? 0.42 : 0.22;
      material.clearcoatRoughness = 0.36;
      material.sheen = 0.46;
      material.sheenRoughness = 0.52;
      material.envMapIntensity = 1.25;
    }
  } else if (source.name === 'CC_Armor' || source.name === 'CC_Trim' || source.name === 'CC_Steel' || source.name === 'CC_Gem') {
    material.envMapIntensity = tech ? 1.78 : stone ? (source.name === 'CC_Trim' ? 1.55 : 1.05) : 1.56;
    material.clearcoat = tech ? 0.78 : stone ? (source.name === 'CC_Trim' ? 0.45 : 0.14) : 0.58;
    material.clearcoatRoughness = tech ? 0.16 : 0.24;
  } else if (source.name === 'CC_Cloth' || source.name === 'CC_Fur') {
    material.sheen = stone ? 0.0 : 0.35;
    material.sheenRoughness = 0.65;
  } else if (source.name === 'CC_Dark') {
    material.envMapIntensity = tech ? 1.4 : 1.2;
    material.clearcoat = tech ? 0.45 : 0.25;
    material.clearcoatRoughness = 0.3;
  }
  // Soft clay subsurface warmth on faces & rosy cheeks/noses.
  if (source.name === 'CC_Skin') material.emissive = material.color.clone().multiplyScalar(chunky ? 0.16 : vinyl ? 0.2 : 0.16);
  if (source.name === 'CC_Blush') material.emissive = new ThreeColor('#FF786C').multiplyScalar(0.18);
  // Gems catch a little light of their own so the crown reads from the strategic camera.
  if (source.name === 'CC_Gem') material.emissive = material.color.clone().multiplyScalar(0.4);
  // Emissive cores, visors, plasma blades, bishop orb and runes glow in the faction's energy colour.
  if (source.name === 'CC_Glow') {
    material.emissive = look?.emissive ? new ThreeColor(look.emissive) : material.color.clone();
    material.emissiveIntensity = look?.emissiveIntensity ?? (tech || vinyl ? 2.35 : 1.8);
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
  const { model, pulseGlows, pulseMode, skins } = useMemo(() => {
    // Ensure clean triplanar box UVs once on the source geometries so PBR surface maps tile seamlessly.
    gltf.scene.traverse(obj => {
      const mesh = obj as Mesh;
      if (mesh.isMesh && mesh.geometry) ensureBoxUVs(mesh.geometry);
    });
    const model = cloneSkinned(gltf.scene);
    const glows: { mat: MeshStandardMaterial; base: number }[] = [];
    const profile = armyPack(packId).shaderProfile;
    const mode: 'fire' | 'pulse' | 'none' =
      profile === 'emissive-fire' || packId === 'chunky_infernal'
        ? 'fire'
        : profile === 'orbital-tech' || profile === 'monumental-stone' || profile === 'vinyl-toy' || profile === 'chunky-toy'
          ? 'pulse'
          : 'none';
    // SkeletonUtils.clone gives every primitive (one per material) its own Skeleton over the
    // same bones. Share one: 1 bone texture and 1 matrix update per character instead of 9.
    let shared: Skeleton | undefined;
    const skins: SkinnedMesh[] = [];
    // The full figure fits inside this sphere with room for breathing, capes
    // and props. Convert it to each primitive's local frame once at load.
    model.updateMatrixWorld(true);
    const height = asset.manifest.height;
    const envelope = new Sphere(new Vector3(0, height / 2, 0), height * 1.4);
    model.traverse(obj => {
      const skinned = obj as SkinnedMesh;
      if (!skinned.isSkinnedMesh) return;
      skinned.boundingSphere = envelope.clone().applyMatrix4(skinned.matrixWorld.clone().invert());
      skins.push(skinned);
      if (!shared) shared = skinned.skeleton;
      else if (skinned.skeleton !== shared) { skinned.skeleton.dispose(); skinned.bind(shared, skinned.bindMatrix); }
    });
    model.traverse(obj => {
      const mesh = obj as Mesh;
      if (!mesh.isMesh) return;
      const mapMat = (m: Material) => {
        const cloned = factionMaterial(m, color, packId, asset) as MeshStandardMaterial;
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
    return { model, skins, pulseGlows: glows, pulseMode: mode };
  }, [gltf, color, packId, asset]);
  const flickerSeed = useMemo(() => Math.random() * Math.PI * 2, []);

  // The mixer lives exactly as long as the mount: created in the effect, disposed in its cleanup.
  // (Creating it in useMemo broke when StrictMode or a remount ran cleanup and setup again:
  // the memoised animator stayed disposed while still published to the actor handle.)
  const fields = useRef<ReturnType<typeof effects> | null>(null);
  useLayoutEffect(() => {
    const scarlet = asset.manifest.asset === 'Scarlet';
    const bot = asset.manifest.asset === 'Doombot';
    const guard = isGuard(asset.manifest.asset);
    if (!guard && !bot && !scarlet && asset.manifest.asset !== 'Sue') return;
    const group = new Group();
    group.name = asset.manifest.asset + 'Fields';
    model.add(group);
    fields.current = guard ? guardEffects(group, model, asset.manifest)
      : bot ? doombotEffects(group, model, asset.manifest)
      : scarlet ? scarletEffects(group, model) : effects(group, model, true);
    return () => {
      fields.current = null;
      model.remove(group);
      group.traverse(o => {
        if (o instanceof Mesh) {
          if (o instanceof InstancedMesh) o.dispose();
          o.geometry.dispose();
          o.material.dispose();
        }
      });
    };
  }, [model, asset]);

  const animator = useRef<CharacterAnimator | null>(null);
  useLayoutEffect(() => {
    const a = new CharacterAnimator(model, playbackClips(gltf.scene, gltf.animations), { idlePhase: Math.random() });
    animator.current = a;
    onAnimator(a);
    return () => {
      onAnimator(null);
      a.dispose();
      if (animator.current === a) animator.current = null;
    };
  }, [model]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => {
    const skeletons = new Set<Skeleton>();
    model.traverse(obj => {
      const mesh = obj as Mesh;
      if (!mesh.isMesh) return;
      (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach(m => m.dispose());
      if ((mesh as SkinnedMesh).isSkinnedMesh) skeletons.add((mesh as SkinnedMesh).skeleton);
    });
    skeletons.forEach(skeleton => skeleton.dispose());
  }, [model]);

  // A transparent skinned PBR material uses a different GPU program. Prepare
  // it with the actual board lights before the first occluder or defeat fade.
  // Compile one representative for each shared asset, not all eight pawns.
  const prepared = useRef(false);
  useFrame((state, delta) => {
    if (!prepared.current && state.gl.shadowMap.enabled && state.scene.environment) {
      prepared.current = true;
      const warmed: WeakSet<object> = state.scene.userData.warmedFades ??= new WeakSet();
      if (!warmed.has(gltf)) {
        const opaque = new Set<Material>();
        model.traverse(o => {
          if (!(o instanceof Mesh) || o.userData.fieldEffect) return;
          for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
            if (!m.transparent) opaque.add(m);
          }
        });
        opaque.forEach(m => { m.transparent = true; });
        try {
          state.gl.compile(model, state.camera, state.scene);
          warmed.add(gltf);
        } finally {
          opaque.forEach(m => { m.transparent = false; m.needsUpdate = true; });
        }
      }
    }
    animator.current?.update(Math.min(delta, 0.1));
    // During close-ups skip off-camera bystanders. Continue sampling every
    // mixer, and never crop a weapon or an effect in an active animation.
    const resting = !!animator.current?.fullyIdle;
    if (skins.length && skins[0].frustumCulled !== resting) {
      for (const skin of skins) skin.frustumCulled = resting;
    }
    if (fields.current && animator.current) {
      fields.current(prefersReducedMotion() ? 'Reduced' : animator.current.current ?? 'Idle', animator.current.clipTime * 24);
    }
    if (pulseGlows.length > 0 && !prefersReducedMotion()) {
      const t = state.clock.elapsedTime;
      const pulse = pulseMode === 'fire'
        ? 0.85 + 0.17 * Math.sin(t * 7.4 + flickerSeed) + 0.08 * Math.sin(t * 15.8 + flickerSeed * 1.9)
        : 0.91 + 0.11 * Math.sin(t * 2.4 + flickerSeed);
      for (const g of pulseGlows) {
        if (g.mat.userData.duelGlow === undefined) g.mat.emissiveIntensity = g.base * pulse;
      }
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
