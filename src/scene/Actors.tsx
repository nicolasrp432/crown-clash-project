import { memo, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { AdditiveBlending, Color, type Group, type Mesh, type MeshStandardMaterial, type Sprite, type SpriteMaterial, type Texture } from 'three';
import { gsap } from 'gsap';
import type { Square } from 'chess.js';
import type { Actor, ActorSnapshot, PlyEffect } from '../chess/actors';
import { squareToWorld } from '../chess/coords';
import { useGameStore, type HistoryChange } from '../chess/store';
import { PieceFigure } from './PieceFigure';
import { CLASSIC_HEIGHT, ClassicPiece } from './ClassicPiece';
import { pointToSquare } from './Board';
import { CharacterErrorBoundary, CharacterModel } from './characters/CharacterModel';
import type { CharacterAnimator } from './characters/CharacterAnimator';
import { characterAsset, framingFor } from './characters/registry';
import { actorRegistry, camera, prefersReducedMotion, type ActorHandle } from './sceneBus';
import { BASE_Y, buildAppear, buildTravel, type TravelKind } from './motion';
import { createGlowTexture } from './textures';
import { audio } from '../audio/engine';
import { sceneFx } from '../combat/vfx/BattleFx';
import { factionOf } from '../packs/registry';
import { currentBattles, isClassic, useSettings } from '../settings';
import { currentTheme } from './useTheme';
import { Vector3 } from 'three';

let sharedGlow: Texture | null = null;
const glowTexture = () => (sharedGlow ??= createGlowTexture(64));

/** Crimson halo above a king in check: sits above the crown so it is never hidden. */
function CheckHalo({ height }: { height: number }) {
  const sprite = useRef<Sprite>(null);
  useFrame(({ clock }) => {
    if (!sprite.current) return;
    const pulse = 0.5 + 0.5 * Math.sin(clock.elapsedTime * 6);
    sprite.current.scale.setScalar(0.75 + 0.25 * pulse);
    (sprite.current.material as SpriteMaterial).opacity = 0.55 + 0.4 * pulse;
  });
  return (
    <sprite ref={sprite} position={[0, height, 0]} renderOrder={5}>
      <spriteMaterial map={glowTexture()} color="#ff4a3d" transparent depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
    </sprite>
  );
}

const facingFor = (actor: Actor) => (actor.color === 'w' ? 0 : Math.PI);
const basePosition = (square: Square): [number, number, number] => {
  const [x, , z] = squareToWorld(square);
  return [x, BASE_Y, z];
};

/** Active travel timeline per actor id, so a new travel always replaces the old one. */
const travels = new Map<string, gsap.core.Timeline>();

export function stopTravel(id: string) {
  travels.get(id)?.kill();
  travels.delete(id);
}

/** Lets other systems (battle director) own an actor's travel so a later travel can cancel it. */
export function setTravel(id: string, tl: gsap.core.Timeline) {
  stopTravel(id);
  travels.set(id, tl);
  tl.eventCallback('onComplete', () => { if (travels.get(id) === tl) travels.delete(id); });
}

export { facingFor, basePosition };

function travelKindFor(id: string, change: HistoryChange, lastPly: PlyEffect | null): { kind: TravelKind; delay: number } {
  if (change.kind === 'move' && lastPly?.moverId === id) return { kind: 'move', delay: 0 };
  if (change.kind === 'move' && lastPly?.rook?.id === id) return { kind: 'castle-rook', delay: 0.22 };
  if (change.kind === 'capture' && lastPly?.moverId === id) return { kind: 'settle', delay: 0 };
  return { kind: 'restore', delay: 0 };
}

type ActorViewProps = {
  actor: Actor;
  selected: boolean;
  change: HistoryChange;
  lastPly: PlyEffect | null;
  onSelect: (square: Square) => void;
  onHover: (square: Square | null) => void;
  isActionable: (square: Square) => boolean;
  isLegalTarget: (square: Square) => boolean;
  inCheck: boolean;
};

const CHECK_TINT = new Color('#c0262a');

function ActorViewBase({ actor, selected, change, lastPly, onSelect, onHover, isActionable, isLegalTarget, inCheck }: ActorViewProps) {
  const root = useRef<Group>(null);
  const lift = useRef<Group>(null);
  const body = useRef<Group>(null);
  const placedSquare = useRef<Square | null>(null);
  const appearOnMount = useRef(change.kind === 'undo' || change.kind === 'reset');
  const context = useRef({ change, lastPly });
  context.current = { change, lastPly };
  const phase = useRef(Math.random() * Math.PI * 2);
  const handleRef = useRef<ActorHandle | null>(null);
  const animator = useRef<CharacterAnimator | null>(null);
  const inCheckRef = useRef(inCheck);
  inCheckRef.current = inCheck;
  /** Classic pieces (F12): a turned piece instead of the character, no clips. */
  const classic = useSettings(s => s.pieces) === 'classic';
  /** Equipped modular ArmyPack for this piece's faction (CC-200/201 Mix & Match). */
  const packId = useSettings(s => (actor.color === 'w' ? s.whiteArmy : s.blackArmy));
  useEffect(() => {
    if (!classic) return;
    animator.current = null;
    if (handleRef.current) handleRef.current.anim = undefined;
  }, [classic]);
  /**
   * The figure on show. A promoted pawn keeps walking as a pawn and becomes its new piece only when
   * it reaches the last rank (F9), in a pillar of light; every other type change shows at once.
   */
  const [shownType, setShownType] = useState(actor.type);
  const actorRef = useRef(actor);
  actorRef.current = actor;
  const promotionPending = useRef(false);
  /** The next model to mount celebrates (the promoted piece's first gesture). */
  const celebrate = useRef(false);
  const onAnimator = useCallback((a: CharacterAnimator | null) => {
    animator.current = a;
    if (handleRef.current) handleRef.current.anim = a ?? undefined;
    a?.setRest(inCheckRef.current ? 'Check' : 'Idle', 0);
    if (a && celebrate.current) { celebrate.current = false; a.play('Victory', { fade: 0.1 }); }
  }, []);
  useEffect(() => {
    if (actor.type !== shownType && !promotionPending.current) setShownType(actor.type);
  }, [actor.type]); // eslint-disable-line react-hooks/exhaustive-deps

  // Registration + initial placement (no animation on first load).
  useLayoutEffect(() => {
    const r = root.current!, b = body.current!;
    const handle: ActorHandle = { actor, root: r, body: b, facing: facingFor(actor), anim: animator.current ?? undefined };
    handleRef.current = handle;
    actorRegistry.register(handle);
    if (placedSquare.current === null) {
      r.position.set(...basePosition(actor.square));
      r.rotation.y = facingFor(actor);
      placedSquare.current = actor.square;
      if (appearOnMount.current) {
        if (change.kind === 'undo') audio.play('appear', { at: [r.position.x, 0.4, r.position.z] });
        const tl = buildAppear(handle, prefersReducedMotion());
        travels.set(actor.id, tl);
      }
    } else if (!travels.has(actor.id) && b.scale.x < 0.999) {
      // A re-mount (React StrictMode in development) stopped the appear half-way: finish it.
      const tl = gsap.timeline().to(b.scale, { x: 1, y: 1, z: 1, duration: 0.3, ease: 'back.out(2)' });
      travels.set(actor.id, tl);
    }
    return () => { actorRegistry.unregister(actor.id, r); };
  }, [actor.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => { actorRegistry.update(actor.id, actor); }, [actor]);

  // Travel whenever the committed square changes.
  useLayoutEffect(() => {
    if (placedSquare.current === null || placedSquare.current === actor.square) return;
    placedSquare.current = actor.square;
    const handle = actorRegistry.get(actor.id);
    if (!handle) return;
    const { kind, delay } = travelKindFor(actor.id, context.current.change, context.current.lastPly);
    stopTravel(actor.id);
    // Stop anything else (e.g. a duel timeline) still writing to this actor.
    gsap.killTweensOf([handle.root.position, handle.root.rotation, handle.body.position, handle.body.rotation, handle.body.scale]);
    const reduced = prefersReducedMotion();
    const ply = context.current.lastPly;
    const forward = context.current.change.kind === 'move' || context.current.change.kind === 'capture';
    const promoting = forward && !!ply?.promotion && ply.moverId === actor.id;
    const portalJump = forward && ply?.moverId === actor.id ? ply.portal : undefined;
    promotionPending.current = promoting;
    // Walk with the figure on show (a promoting pawn is still a pawn until it arrives).
    const tl = portalJump
      ? (() => {
        const viaPos = basePosition(portalJump.via);
        const destPos = basePosition(portalJump.to);
        const seq = buildTravel(handle, viaPos, {
          type: actor.type, kind: 'move', reduced, endFacing: facingFor(actor),
        });
        const departAt = seq.duration();
        const b = handle.body;
        if (reduced) {
          seq.set(handle.root.position, { x: destPos[0], y: destPos[1], z: destPos[2] }, departAt)
            .set(handle.root.rotation, { y: facingFor(actor) }, departAt);
        } else {
          seq.call(() => {
            sceneFx.current?.pillar(new Vector3(viaPos[0], 0, viaPos[2]), '#a78bfa');
            sceneFx.current?.motes(new Vector3(viaPos[0], 0.25, viaPos[2]), '#67e8f9');
            audio.play('arcaneImpact', { color: actor.color, at: [viaPos[0], 0.5, viaPos[2]] });
          }, [], departAt)
            .to(b.scale, { x: 0.06, y: 1.4, z: 0.06, duration: 0.15, ease: 'power2.in' }, departAt)
            .set(handle.root.position, { x: destPos[0], y: destPos[1], z: destPos[2] })
            .set(handle.root.rotation, { y: facingFor(actor) })
            .call(() => {
              sceneFx.current?.pillar(new Vector3(destPos[0], 0, destPos[2]), '#67e8f9');
              sceneFx.current?.flash(new Vector3(destPos[0], 0.65, destPos[2]), '#a78bfa', 1.4);
              sceneFx.current?.motes(new Vector3(destPos[0], 0.25, destPos[2]), '#67e8f9');
              audio.play('appear', { at: [destPos[0], 0.5, destPos[2]] });
            })
            .fromTo(b.scale, { x: 0.06, y: 1.4, z: 0.06 }, { x: 1, y: 1, z: 1, duration: 0.28, ease: 'back.out(2.1)' });
        }
        seq.data = { fullLock: true };
        return seq;
      })()
      : buildTravel(handle, basePosition(actor.square), {
        type: promoting ? 'p' : actor.type, kind, reduced, endFacing: facingFor(actor),
      });
    if (delay) tl.delay(delay);
    const battles = currentBattles();
    if (promoting) {
      // Promotion (F9): on the last rank a pillar of the army's light, and the new piece steps out of it.
      const b = body.current!;
      tl.call(() => {
        promotionPending.current = false;
        const [x, , z] = basePosition(actorRef.current.square);
        const theme = currentTheme();
        const packLight = factionOf(actor.color === 'w' ? useSettings.getState().whiteArmy : useSettings.getState().blackArmy, actor.color).arcaneLight;
        const light = isClassic() ? theme.classic[actor.color].accent.emissive ?? packLight : packLight;
        // Classic wooden pieces (F12) are simply swapped, with a little pop; characters, and the
        // station's pieces (F13), get the pillar of light.
        const plain = isClassic() && theme.classicCapture !== 'derez';
        if (!reduced && !plain) {
          sceneFx.current?.pillar(new Vector3(x, 0, z), light);
          sceneFx.current?.flash(new Vector3(x, 0.7, z), light, 1.6);
          sceneFx.current?.motes(new Vector3(x, 0.2, z), light);
        }
        if (!reduced) gsap.fromTo(b.scale, { x: 0.55, y: 0.55, z: 0.55 }, { x: 1, y: 1, z: 1, duration: plain ? 0.3 : 0.5, ease: 'back.out(2.4)' });
        if (isClassic()) audio.play(theme.sounds.place, { at: [x, 0.3, z] });
        else {
          audio.play('arcaneImpact', { color: actor.color, at: [x, 0.6, z] });
          audio.play('triumph', { color: actor.color, at: [x, 0.6, z] });
        }
        celebrate.current = battles !== 'off' && !reduced;
        setShownType(actorRef.current.type);
      }, [], tl.duration());
      tl.to({}, { duration: reduced ? 0.2 : isClassic() ? 0.35 : 0.8 });
      tl.data = { fullLock: true };
    } else if ((kind === 'move' || kind === 'castle-rook') && ply?.rook && !reduced && battles !== 'off') {
      // Castling (F9): the king and his golem each salute as they reach their new squares.
      tl.call(() => {
        handle.anim?.play('Victory', { fade: 0.15 });
        if (kind === 'move') audio.play('triumph', { color: actor.color, at: [handle.root.position.x, 0.6, handle.root.position.z] });
      }, [], tl.duration());
      tl.to({}, { duration: battles === 'full' ? 0.8 : 0.45 });
      tl.data = { fullLock: true };
    }
    travels.set(actor.id, tl);
    tl.eventCallback('onComplete', () => { if (travels.get(actor.id) === tl) travels.delete(actor.id); });
  }, [actor.square]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => stopTravel(actor.id), [actor.id]);

  // Check: a king with a `Check` clip switches to his alarmed loop (after any travel or duel).
  useEffect(() => { animator.current?.setRest(inCheck ? 'Check' : 'Idle'); }, [inCheck]);

  // Check: the king's own armour pulses crimson. Originals restored when the check ends.
  const tinted = useRef<{ material: MeshStandardMaterial; emissive: Color }[]>([]);
  useEffect(() => {
    if (!inCheck || !body.current) return;
    const list: { material: MeshStandardMaterial; emissive: Color }[] = [];
    body.current.traverse(obj => {
      const mesh = obj as Mesh;
      if (!mesh.isMesh) return;
      const m = mesh.material as MeshStandardMaterial;
      if (m.emissive) list.push({ material: m, emissive: m.emissive.clone() });
    });
    tinted.current = list;
    return () => { list.forEach(t => t.material.emissive.copy(t.emissive)); tinted.current = []; };
  }, [inCheck, actor.type]);

  // Selection lift + idle breathing for the procedural placeholders. No React state per frame.
  useFrame(({ clock }, delta) => {
    if (tinted.current.length) {
      const k = 0.22 + 0.22 * Math.sin(clock.elapsedTime * 6);
      tinted.current.forEach(t => t.material.emissive.copy(t.emissive).lerp(CHECK_TINT, k));
    }
    const l = lift.current;
    if (!l) return;
    const t = clock.elapsedTime;
    const target = selected ? 0.1 + 0.022 * Math.sin(t * 3.4) : 0;
    l.position.y += (target - l.position.y) * Math.min(1, delta * 18);
    // Procedural figures breathe here; Blender characters breathe in their Idle clip; classic pieces are wood.
    l.scale.y = animator.current || classic ? 1 : 1 + 0.012 * Math.sin(t * 2.1 + phase.current);
  });

  // A piece you can't act on lets the click fall through to the square behind it,
  // so tall pieces never block selecting an empty target further back.
  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!isActionable(actor.square)) return;
    // A piece standing in front of a legal destination must not steal the click:
    // if the ray also reaches a legal target square on the board, the square wins.
    if (!isLegalTarget(actor.square)) {
      const surface = e.intersections.find(i => i.object.userData.playSurface);
      const behind = surface && pointToSquare(surface.point.x, surface.point.z);
      if (behind && behind !== actor.square && isLegalTarget(behind)) return;
    }
    e.stopPropagation();
    // The second click of a double click is the focus gesture, not a deselect.
    if (e.delta < 6 && e.nativeEvent.detail < 2) onSelect(actor.square);
  };
  // Double click: fly the camera to this miniature.
  const handleDoubleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const r = root.current;
    if (!r) return;
    const { y, distance } = framingFor(actor.type, packId, actor.color);
    // Actors face -Z when rotation.y = 0 (asset contract): the front's azimuth is rotation.y + π.
    camera.focus([r.position.x, y, r.position.z], distance, r.rotation.y + Math.PI);
  };

  const asset = classic ? null : characterAsset(shownType, packId, actor.color);
  const haloHeight = classic ? CLASSIC_HEIGHT[shownType] + 0.28 : asset ? asset.manifest.height * asset.scale + 0.28 : 1.62;
  const figure = classic ? <ClassicPiece type={shownType} color={actor.color} /> : <PieceFigure type={shownType} color={actor.color} />;

  return (
    <group
      ref={root}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      onPointerOver={() => onHover(actor.square)}
      onPointerOut={() => onHover(null)}
    >
      <group ref={lift}>
        <group ref={body}>
          {asset ? (
            <CharacterErrorBoundary fallback={figure}>
              <Suspense fallback={figure}>
                <CharacterModel key={`${packId}-${shownType}-${actor.color}`} asset={asset} color={actor.color} packId={packId} onAnimator={onAnimator} />
              </Suspense>
            </CharacterErrorBoundary>
          ) : figure}
        </group>
        {/* Cheap picking volume: clicks never raycast skinned geometry. */}
        <mesh visible={false} position={[0, 0.45, 0]}>
          <cylinderGeometry args={[0.24, 0.3, 0.9, 10]} />
        </mesh>
        {inCheck && <CheckHalo height={haloHeight} />}
      </group>
    </group>
  );
}

const ActorView = memo(ActorViewBase, (a, b) =>
  a.actor.id === b.actor.id
  && a.actor.square === b.actor.square
  && a.actor.type === b.actor.type
  && a.actor.color === b.actor.color
  && a.selected === b.selected
  && a.inCheck === b.inCheck
  && a.onSelect === b.onSelect
  && a.onHover === b.onHover
  && a.isActionable === b.isActionable
  && a.isLegalTarget === b.isLegalTarget,
);

type ActorLayerProps = {
  snapshot: ActorSnapshot;
  selected: Square | null;
  onSelect: (square: Square) => void;
  onHover: (square: Square | null) => void;
  isActionable: (square: Square) => boolean;
  isLegalTarget: (square: Square) => boolean;
  checkSquare: Square | null;
};

export function ActorLayer({ snapshot, selected, onSelect, onHover, isActionable, isLegalTarget, checkSquare }: ActorLayerProps) {
  const change = useGameStore(s => s.change);
  const motion = useGameStore(s => s.motion);

  // Child layout effects (which build the travels) have run before this effect.
  // Unlock input as soon as the piece's feet touch down (`arriveAt`), while letting cosmetic turn-back
  // finish smoothly in the background; special scenes (promotion, castling, portal warp) lock full duration.
  useEffect(() => {
    if (!motion) return;
    const ids = [snapshot.lastPly?.moverId, snapshot.lastPly?.rook?.id].filter(Boolean) as string[];
    const remaining = Math.max(0, ...ids.map(id => {
      const tl = travels.get(id);
      if (!tl) return 0;
      const meta = tl.data as { arriveAt?: number; fullLock?: boolean } | undefined;
      const target = !meta?.fullLock && meta?.arriveAt !== undefined ? meta.arriveAt : tl.totalDuration();
      return target + tl.delay() - tl.totalTime();
    }));
    const call = gsap.delayedCall(remaining + 0.02, () => useGameStore.getState().completeMotion(motion.id));
    return () => { call.kill(); };
  }, [motion, snapshot]);

  return <>
    {snapshot.actors.map(actor => (
      <ActorView
        key={actor.id}
        actor={actor}
        selected={selected === actor.square}
        change={change}
        lastPly={snapshot.lastPly}
        onSelect={onSelect}
        onHover={onHover}
        isActionable={isActionable}
        isLegalTarget={isLegalTarget}
        inCheck={checkSquare === actor.square}
      />
    ))}
  </>;
}
