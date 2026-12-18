import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { Chess, type Square } from 'chess.js';
import { ACESFilmicToneMapping, Vector3, type DirectionalLight, type AmbientLight, type HemisphereLight, type PointLight } from 'three';
import { squareToWorld } from '../chess/coords';
import { deriveActors } from '../chess/actors';
import { activePortals } from '../chess/portals';
import { replayGame, useGameStore } from '../chess/store';
import { BattleDirector } from '../combat/BattleDirector';
import { BattleFx, type BattleFxApi } from '../combat/vfx/BattleFx';
import { GameOverDirector } from '../combat/GameOverDirector';
import { CastleDirector } from '../combat/CastleDirector';
import { ActorLayer } from './Actors';
import { Board, SURFACE_Y, type LegalTarget } from './Board';
import { CAMERA_FOV, CameraRig, strategicPose } from './CameraRig';
import { BASE_Y } from './motion';
import { actorRegistry, camera as lens, type Vec3 } from './sceneBus';
import { characterAsset, framingFor } from './characters/registry';
import { QA_HOOKS } from '../debug';
import { audio } from '../audio/engine';
import { armyIdFor, QUALITY, battleModeOf, useSettings } from '../settings';
import { factionOf } from '../packs/registry';
import { useTheme } from './useTheme';
import { Decor } from './Decor';

// Rebuilding the six faces and prefiltering the reflections is expensive.
// Their only inputs are the selected theme and the quality level.
const Reflections = memo(function Reflections() {
  const theme = useTheme();
  const quality = QUALITY[useSettings(s => s.quality)];
  return (
    <Environment key={theme.id} resolution={quality.env} frames={1} environmentIntensity={1.06}>
      <color attach="background" args={['#1B2A4A']} />
      {theme.formers.map((f, i) => <Lightformer key={i} form={f.form} intensity={f.intensity} color={f.color} position={f.position} scale={f.scale} target={[0, 0, 0]} />)}
      {/* Large soft overhead studio softbox + crisp cool rear rim strip */}
      <Lightformer form="rect" intensity={2.0} color="#F7FAFF" position={[-2, 10, 3]} scale={[11, 5, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={1.6} color={theme.rim.color} position={[7, 4.5, -6]} scale={[4, 7, 1]} target={[0, 0, 0]} />
    </Environment>
  );
});

/** Light, sky and scenery of the chosen scene (F13 + Phase C CC-181 dynamic duel lighting). */
const Atmosphere = memo(function Atmosphere() {
  const level = useSettings(s => s.quality);
  const quality = QUALITY[level];
  const keyLight = useRef<DirectionalLight>(null);
  const lastShadow = useRef(-Infinity);
  const active = useGameStore(s => s.phase !== 'idle' || !!s.ending || !!s.concluded);
  const staged = useSettings(battleModeOf) !== 'off';
  const duel = useGameStore(s => s.duel);
  const dueling = !!duel && staged;
  const theme = useTheme();
  const size = useThree(s => s.size);
  const aspect = size.width / Math.max(1, size.height);
  const { distance } = useMemo(() => strategicPose(aspect), [aspect]);
  const accents = useRef<(PointLight | null)[]>([]);
  const hemiRef = useRef<HemisphereLight>(null);
  const ambRef = useRef<AmbientLight>(null);
  const duelLightRef = useRef<PointLight>(null);
  const duelBlend = useRef(0);
  // Reuse the duel spotlight as a warm fill between the mandala and the target.
  const casting = duel && duel.attacker.type === 'b' && characterAsset('b', armyIdFor(duel.attacker.color), duel.attacker.color)?.manifest.asset === 'Strange';
  const duelPos = useMemo(() => {
    if (!duel) return [0, 3.2, 0] as [number, number, number];
    const [x, , z] = squareToWorld(duel.capturedSquare);
    if (casting) {
      const [ax, , az] = squareToWorld(duel.from);
      const offset = 0.48 / Math.max(1, Math.hypot(ax - x, az - z));
      return [x + (ax - x) * offset, 1.68, z + (az - z) * offset] as [number, number, number];
    }
    return [x, 3.1, z] as [number, number, number];
  }, [duel, casting]);
  const duelColor = casting ? '#ff9752' : duel ? factionOf(armyIdFor(duel.attacker.color), duel.attacker.color).arcaneLight : '#ffdf9e';
  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    // Keep the full shadow map. Between moves only slow Idle motions change
    // it. During travel, combat and ceremonies it tracks every rendered pose.
    const shadow = keyLight.current?.shadow;
    if (shadow && level === 'balanced') {
      shadow.autoUpdate = active;
      if (active || t < lastShadow.current || t - lastShadow.current >= 1 / 20) {
        shadow.needsUpdate = true;
        lastShadow.current = t;
      }
    }
    const target = dueling ? 1 : 0;
    duelBlend.current += (target - duelBlend.current) * Math.min(1, delta * 4.5);
    const b = duelBlend.current;
    if (hemiRef.current) hemiRef.current.intensity = theme.hemisphere[2] * (1 - 0.38 * b);
    if (ambRef.current) ambRef.current.intensity = theme.ambient[1] * (1 - 0.35 * b);
    if (duelLightRef.current) duelLightRef.current.intensity = b * (casting ? 6.4 : 9.5);
    theme.accents.forEach((a, i) => {
      const light = accents.current[i];
      if (!light) return;
      // Braziers flicker like fire; the station's beacons breathe slowly.
      const wave = a.kind === 'fire'
        ? Math.sin(t * 7.3 + i * 2) * 0.5 + Math.sin(t * 13.1 + i) * 0.3 + Math.sin(t * 23.7 + i * 5) * 0.2
        : Math.sin(t * 1.3 + i * Math.PI) * 0.9;
      light.intensity = (a.base + wave * 2.2) * (1 - 0.22 * b);
    });
  });
  return <>
    <color attach="background" args={[theme.background]} />
    {/* Gentle deep-navy studio atmosphere — never muddies the saturated toy diorama colors (ADR-0010). */}
    <fog attach="fog" args={[theme.background, distance + 10, distance + 34]} />
    <Reflections />
    <hemisphereLight ref={hemiRef} args={theme.hemisphere} />
    <ambientLight ref={ambRef} intensity={theme.ambient[1]} color={theme.ambient[0]} />
    {/* Large soft top-left studio key light (sole shadow caster, soft low-contrast shadows). */}
    <directionalLight
      ref={keyLight}
      position={theme.key.position}
      intensity={theme.key.intensity}
      color={theme.key.color}
      castShadow={quality.shadows > 0}
      shadow-mapSize={[quality.shadows || 512, quality.shadows || 512]}
      shadow-bias={-0.0003}
      shadow-normalBias={0.025}
      shadow-radius={4}
      shadow-camera-left={-7}
      shadow-camera-right={7}
      shadow-camera-top={7}
      shadow-camera-bottom={-7}
      shadow-camera-near={2}
      shadow-camera-far={28}
    />
    {/* Cool studio rim from behind + gentle front-right fill so every chunky character glows cleanly. */}
    <directionalLight position={theme.rim.position} intensity={theme.rim.intensity * 1.15} color={theme.rim.color} />
    <directionalLight position={[6.5, 6.0, 5.5]} intensity={0.62} color="#DDEAFF" />
    {theme.accents.map((a, i) => <pointLight key={`${theme.id}-${i}`} ref={el => { accents.current[i] = el; }} position={a.position} color={a.color} distance={13} decay={1.6} />)}
    {/* Dynamic duel spotlight: illuminates the two combatants while the surrounding hall dims. */}
    <pointLight ref={duelLightRef} position={duelPos} color={duelColor} intensity={0} distance={7.5} decay={1.5} />
    <Decor scene={theme.biome} low={quality.shadows === 0} />
  </>;
});

/**
 * Places sounds for the listener (CC-080): pan by the source's bearing from the lens, and a little
 * louder as the camera comes close (a duel close-up, a zoom onto a miniature).
 */
function AudioSpatializer() {
  const cam = useThree(s => s.camera);
  useEffect(() => {
    const v = new Vector3();
    audio.setSpatializer(([x, y, z]) => {
      v.set(x, y, z).applyMatrix4(cam.matrixWorldInverse);
      const pan = Math.max(-1, Math.min(1, Math.atan2(v.x, -v.z) / (Math.PI / 2))) * 0.6;
      const distance = Math.max(0.5, v.length());
      return { pan, gain: Math.max(0.7, Math.min(1.35, Math.pow(9 / distance, 0.3))) };
    });
    return () => audio.setSpatializer(null);
  }, [cam]);
  return null;
}

/** QA hooks for tools/qa (dev, or a VITE_QA=1 build): project a square to CSS pixels inside the canvas. */
function DebugBridge() {
  const three = useThree();
  const { camera, size, gl } = three;
  const controls = three.controls as unknown as { target: Vector3 } | null;
  const w = window as unknown as { __cc?: Record<string, unknown> };
  w.__cc = {
    ...w.__cc,
    /** Real renderer counters for the last frame (draw calls, triangles, programs, geometries). */
    renderInfo() {
      return { frame: gl.info.render.frame, dpr: gl.getPixelRatio(), calls: gl.info.render.calls, triangles: gl.info.render.triangles, programs: gl.info.programs?.length, geometries: gl.info.memory.geometries, textures: gl.info.memory.textures };
    },
    /** The scene camera bus (focus, home, zoom), for QA scripts. */
    camera: lens,
    /** Player camera: position, orbit target and distance between them. */
    cameraInfo() {
      const target = controls?.target ?? new Vector3();
      return { position: camera.position.toArray(), target: target.toArray(), distance: camera.position.distanceTo(target) };
    },
    hasPiece(square: Square) {
      const s = useGameStore.getState();
      return deriveActors(s.history, s.startFen).bySquare.has(square);
    },
    /** Clip currently playing on the character standing on `square` (null if procedural). */
    clipAt(square: Square) {
      const s = useGameStore.getState();
      const id = deriveActors(s.history, s.startFen).bySquare.get(square);
      const anim = id ? actorRegistry.get(id)?.anim : undefined;
      return anim ? { current: anim.current, rest: anim.rest } : null;
    },
    guardAt(square: Square) {
      const s = useGameStore.getState();
      const id = deriveActors(s.history, s.startFen).bySquare.get(square);
      const actor = actorRegistry.get(id ?? '');
      if (!actor) return null;
      for (const asset of ['Lancer', 'Oracle', 'Bastion']) {
        const field = actor.body.getObjectByName(asset + 'Fields');
        if (field) return { id, asset, clip: actor.anim?.current, active: field.visible };
      }
      return null;
    },
    botAt(square: Square) {
      const s = useGameStore.getState();
      const id = deriveActors(s.history, s.startFen).bySquare.get(square);
      const actor = actorRegistry.get(id ?? '');
      const rig = actor?.body.getObjectByName('Doombot_Rig');
      if (!actor || !rig) return null;
      const jets = ['Jet_R','Jet_L','BootJet_R','BootJet_L'].map(key => rig.getObjectByName(key)!.scale.x);
      const rounds = ['Bolt_R','Bolt_L'].map(key => rig.getObjectByName(key)!).filter(o => o.scale.x > .2);
      return {
        id, clip: actor.anim?.current, jet: Math.min(...jets), target: !!rig.userData.plasmaTarget,
        glow: actor.body.getObjectByName('DoombotFields')?.children[0]?.visible,
        shots: rounds.length, range: Math.max(0, ...rounds.map(o => o.position.length() - .19)),
      };
    },
    magicAt(square: Square) {
      const s = useGameStore.getState();
      const id = deriveActors(s.history, s.startFen).bySquare.get(square);
      const body = actorRegistry.get(id ?? '')?.body;
      return Object.fromEntries(['Sigil', 'Ward', 'Bolt', 'Hex_R', 'Hex_L'].map(name =>
        [name, body?.getObjectByName(name)?.scale.x ?? 0]));
    },
    fieldsAt(square: Square) {
      const s = useGameStore.getState();
      const id = deriveActors(s.history, s.startFen).bySquare.get(square);
      const group = id && actorRegistry.get(id)?.body.getObjectByName('SueFields');
      return group ? { phase: group.userData.phase, fields: group.children.filter(o => o.visible).length } : null;
    },
    /** Emissive intensity of the self-lit material of the character on `square`. */
    glowAt(square: Square) {
      const s = useGameStore.getState();
      const id = deriveActors(s.history, s.startFen).bySquare.get(square);
      let value: number | null = null;
      const body = actorRegistry.get(id ?? '')?.body;
      const seal = body?.getObjectByName('Mandala');
      body?.traverse(o => {
        const m = (o as unknown as { material?: { name: string; emissiveIntensity: number; emissiveMap?: unknown } }).material;
        if (m?.name === 'CC_Glow' || (seal && m?.emissiveMap)) value = m.emissiveIntensity;
      });
      return value;
    },
    /** The pieces nearest the lens right now (QA for foreground blobs). */
    nearLens(count = 3) {
      return actorRegistry.all()
        .map(h => ({ square: h.actor.square, d: +Math.hypot(h.root.position.x - camera.position.x, 0.5 - camera.position.y, h.root.position.z - camera.position.z).toFixed(2) }))
        .sort((a, b) => a.d - b.d).slice(0, count);
    },
    /** Pieces currently hidden from a cinematic shot, and how many are half-faded. */
    hiddenActors() {
      const all = actorRegistry.all();
      return { hidden: all.filter(h => !h.root.visible).map(h => h.actor.square), total: all.length };
    },
    /** Actors not standing exactly on their square, upright and opaque (after a duel or an undo). */
    misplaced() {
      return actorRegistry.all().map(h => {
        const [x, , z] = squareToWorld(h.actor.square);
        const why: string[] = [];
        if (Math.hypot(h.root.position.x - x, h.root.position.z - z) > 0.03) why.push('off-square');
        if (Math.abs(h.root.position.y - BASE_Y) > 0.02) why.push('height');
        if (Math.abs(h.body.rotation.x) + Math.abs(h.body.rotation.z) > 0.02) why.push('tilted');
        if (Math.abs(h.body.scale.x - 1) > 0.02 || Math.abs(h.body.scale.y - 1) > 0.02) why.push('scaled');
        if (!h.root.visible) why.push('hidden');
        let faded = false;
        h.body.traverse(o => { const m = (o as { material?: { opacity: number } }).material; if (m && !Array.isArray(m) && m.opacity < 0.99) faded = true; });
        if (faded) why.push('faded');
        return { square: h.actor.square, type: h.actor.type, why, at: [h.root.position.x, h.root.position.y, h.root.position.z].map(v => +v.toFixed(2)) };
      }).filter(r => r.why.length);
    },
    squareToScreen(square: Square, y = SURFACE_Y) {
      const [x, , z] = squareToWorld(square);
      const v = new Vector3(x, y, z).project(camera);
      const rect = (document.querySelector('canvas') as HTMLCanvasElement).getBoundingClientRect();
      return { x: rect.left + (v.x + 1) / 2 * size.width, y: rect.top + (1 - v.y) / 2 * size.height };
    },
  };
  return null;
}

function Battlefield() {
  const history = useGameStore(s => s.history);
  const startFen = useGameStore(s => s.startFen);
  const variant = useGameStore(s => s.variant);
  const portal = useGameStore(s => s.portal);
  const puzzle = useGameStore(s => s.puzzle);
  const replayPly = useGameStore(s => s.replayPly);
  const selected = useGameStore(s => s.selected);
  const duel = useGameStore(s => s.duel);
  const phase = useGameStore(s => s.phase);
  const select = useGameStore(s => s.select);
  const mode = useGameStore(s => s.mode);
  const concluded = useGameStore(s => s.concluded);

  const shownHistory = useMemo(
    () => (replayPly !== null ? history.slice(0, replayPly) : history),
    [history, replayPly],
  );
  const game = useMemo(() => replayGame(shownHistory, startFen), [shownHistory, startFen]);
  const snapshot = useMemo(() => deriveActors(shownHistory, startFen), [shownHistory, startFen]);
  const legalTargets = useMemo<LegalTarget[]>(() => selected && replayPly === null
    ? game.moves({ square: selected, verbose: true })
      // Promotion yields 4 moves to the same square; keep one marker.
      .filter((m, i, all) => all.findIndex(o => o.to === m.to) === i)
      .map(m => ({ square: m.to, capture: !!m.captured }))
    : [], [game, selected, replayPly]);
  const portals = useMemo(() => (
    variant === 'portals' && !puzzle && replayPly === null && !duel && !concluded && !game.isGameOver()
      ? activePortals(shownHistory, startFen ?? undefined)
      : []
  ), [variant, puzzle, replayPly, duel, concluded, game, shownHistory, startFen]);
  const portalTargets = phase === 'portaling' && portal ? portal.destinations : [];
  const portalOrigin = phase === 'portaling' && portal ? portal.via : null;
  const checkSquare = useMemo(() => {
    if (!game.inCheck()) return null;
    return snapshot.actors.find(a => a.type === 'k' && a.color === game.turn())?.square ?? null;
  }, [game, snapshot]);
  const lastMove = duel ? null : snapshot.lastPly ? { from: snapshot.lastPly.from, to: snapshot.lastPly.to } : null;

  const terminal = useMemo(() => game.isGameOver(), [game]);
  const interactive = !terminal && replayPly === null && (phase === 'idle' || phase === 'selecting' || phase === 'portaling');
  const hints = useSettings(s => s.hints);
  const rotate = useSettings(s => s.rotate);
  const puzzleSide = useMemo<'w' | 'b'>(() => (startFen ? new Chess(startFen).turn() : 'w'), [startFen]);
  // Whose end of the table the view sits at: the puzzle's side, the player's army against the CPU,
  // or in a two-player game White's / whoever is to move.
  const [mover, setMover] = useState<'w' | 'b'>('w');
  useEffect(() => { if (phase === 'idle') setMover(game.turn()); }, [phase, game]);
  const side: 'w' | 'b' = puzzle ? puzzleSide : mode.kind === 'cpu' ? mode.human : rotate ? mover : 'w';
  const selectedPoint = (): { point: Vec3; distance: number; front: number } | null => {
    const s = useGameStore.getState();
    const sq = s.selected;
    const piece = sq ? replayGame(s.history, s.startFen).get(sq) : undefined;
    if (!sq || !piece) return null;
    const [x, , z] = squareToWorld(sq);
    const { y, distance } = framingFor(piece.type, armyIdFor(piece.color), piece.color);
    // White faces -Z (front azimuth π), black faces +Z (front azimuth 0).
    return { point: [x, y, z], distance, front: piece.color === 'w' ? Math.PI : 0 };
  };
  const fx = useRef<BattleFxApi>(null);
  const pointerTargets = useRef({ game, legalTargets, portalTargets, portalOrigin, interactive, phase });
  pointerTargets.current = { game, legalTargets, portalTargets, portalOrigin, interactive, phase };

  const isActionable = useCallback((square: Square) => {
    const { game: g, legalTargets: targets, portalTargets: pTargets, portalOrigin: pOrigin, interactive: canAct, phase: ph } = pointerTargets.current;
    if (!canAct) return false;
    if (ph === 'portaling') return square === pOrigin || pTargets.includes(square);
    return !useGameStore.getState().concluded && (g.get(square)?.color === g.turn() || targets.some(t => t.square === square));
  }, []);
  const isLegalTarget = useCallback((square: Square) => {
    const { legalTargets: targets, portalTargets: pTargets, portalOrigin: pOrigin, phase: ph } = pointerTargets.current;
    if (ph === 'portaling') return square === pOrigin || pTargets.includes(square);
    return targets.some(t => t.square === square);
  }, []);
  const hovered = useRef<{ board: Square | null; actor: Square | null }>({ board: null, actor: null });
  const refreshCursor = useCallback(() => {
    const { board, actor } = hovered.current;
    document.body.style.cursor = (actor && isActionable(actor)) || (board && isActionable(board)) ? 'pointer' : '';
  }, [isActionable]);
  const onBoardHover = useCallback((square: Square | null) => { hovered.current.board = square; refreshCursor(); }, [refreshCursor]);
  const onActorHover = useCallback((square: Square | null) => { hovered.current.actor = square; refreshCursor(); }, [refreshCursor]);

  return <>
    <Atmosphere />
    <Board
      selected={selected}
      legalTargets={hints && !concluded && phase !== 'portaling' ? legalTargets : []}
      lastMove={lastMove}
      checkSquare={checkSquare}
      portals={portals}
      portalOrigin={portalOrigin}
      portalTargets={portalTargets}
      onSquare={select}
      onHover={onBoardHover}
      side={side}
    />
    <ActorLayer snapshot={snapshot} selected={selected} onSelect={select} onHover={onActorHover} isActionable={isActionable} isLegalTarget={isLegalTarget} checkSquare={checkSquare} />
    <BattleFx ref={fx} />
    {duel && <BattleDirector key={duel.id} duel={duel} snapshot={snapshot} fx={fx} />}
    <GameOverDirector snapshot={snapshot} />
    <CastleDirector snapshot={snapshot} />
    <CameraRig locked={!!duel} selectedPoint={selectedPoint} side={side} />
    <AudioSpatializer />
    {QA_HOOKS && <DebugBridge />}
  </>;
}

export function ChessScene({ visible, onCreated }: { visible: boolean; onCreated: () => void }) {
  const animating = useGameStore(s => !!(s.duel || s.motion));
  // A quality change rebuilds the renderer (shadow maps and pixel ratio are set at creation).
  const level = useSettings(s => s.quality);
  const quality = QUALITY[level];
  return (
    <Canvas
      key={level}
      onCreated={onCreated}
      frameloop={visible || animating ? 'always' : 'never'}
      shadows={quality.shadows > 0}
      dpr={quality.dpr}
      camera={{ position: [0, 12, 10], fov: CAMERA_FOV, near: 0.1, far: 90 }}
      gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: ACESFilmicToneMapping, toneMappingExposure: 0.98 }}
    >
      <Battlefield />
    </Canvas>
  );
}
