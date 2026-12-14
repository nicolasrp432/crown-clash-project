import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { MOUSE, TOUCH, Vector3, type PerspectiveCamera } from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { gsap } from 'gsap';
import { camera as cameraBus, nearestAngle, prefersReducedMotion, type CameraShot, type Vec3 } from './sceneBus';
import { useSettings } from '../settings';
import { useGameStore } from '../chess/store';

export const CAMERA_FOV = 36;

/** Closest the player can bring the lens to a target: a miniature fills the view. */
export const MIN_DISTANCE = 0.85;
/** Polar limits (radians from straight down): from almost top-down to almost eye level. */
const MIN_POLAR = 0.1;
const MAX_POLAR = 1.45;
/** The orbit target stays over the board (x, z) and at miniature height (y). */
const TARGET_BOUNDS = { xz: 4.4, yMin: 0.05, yMax: 1.2 };
/** Default close-up distance when focusing a piece. */
const FOCUS_DISTANCE = 1.9;

/** Half the board frame's width (Board.tsx FRAME_OUTER / 2). */
const FRAME_HALF = 4.65;
/** Head height of a miniature: the far rank's heads must stay in frame too. */
const HEAD_HEIGHT = 1.2;

/**
 * Elevation of the home view: 3/4 on a wide canvas, steeper on a tall one (a phone held upright),
 * where a low angle leaves the board a thin band across the middle of the screen.
 */
export function homeElevation(aspect: number) {
  return Math.min(1.16, Math.max(0.86, 0.86 + (1.3 - aspect) * 0.36));
}

/** Where `q` lands in normalised device coordinates for a lens at `p` looking at `t`. */
function project(q: Vector3, p: Vector3, t: Vector3, halfTan: number, aspect: number) {
  const f = t.clone().sub(p).normalize();
  const r = new Vector3().crossVectors(f, new Vector3(0, 1, 0)).normalize();
  const u = new Vector3().crossVectors(r, f);
  const v = q.clone().sub(p);
  const z = Math.max(1e-3, v.dot(f));
  return { x: v.dot(r) / (z * halfTan * aspect), y: v.dot(u) / (z * halfTan) };
}

/**
 * The whole-board view from `side`'s end of the table (Black looks from the far side), as close as
 * the canvas allows: the frame's corners and the far rank's heads are projected and the lens backs
 * off just enough to fit them, then the target slides so the board sits centred on screen.
 */
export function strategicPose(aspect: number, side: 'w' | 'b' = 'w') {
  const elevation = homeElevation(aspect);
  const halfTan = Math.tan((CAMERA_FOV / 2) * (Math.PI / 180));
  const flip = side === 'b' ? -1 : 1;
  // On a tall screen the width is the limit: fit the squares and let the frame's rim run off the
  // edges, so the play area is as large as the phone allows.
  const rim = aspect < 0.8 ? 4.18 : FRAME_HALF;
  const points = [
    ...[-1, 1].flatMap(x => [-1, 1].map(z => new Vector3(x * rim, 0, z * rim))),
    ...[-1, 1].map(x => new Vector3(x * 3.5, HEAD_HEIGHT, -3.5 * flip)),
  ];
  // Margins in NDC: crisp side air on portrait phones, and room top/bottom for army strips and controls.
  const marginX = aspect < 0.8 ? 0.96 : 0.97, marginY = aspect < 0.8 ? 0.84 : 0.9;
  const dir = new Vector3(0, Math.sin(elevation), Math.cos(elevation) * flip);
  const target = new Vector3(0, 0.1, 0.3 * flip);
  const bounds = (distance: number) => {
    const position = target.clone().addScaledVector(dir, distance);
    let minY = Infinity, maxY = -Infinity, maxX = 0;
    for (const q of points) {
      const n = project(q, position, target, halfTan, aspect);
      minY = Math.min(minY, n.y); maxY = Math.max(maxY, n.y); maxX = Math.max(maxX, Math.abs(n.x));
    }
    return { minY, maxY, maxX };
  };
  const fits = (d: number) => { const b = bounds(d); return b.maxX <= marginX && b.maxY <= marginY && b.minY >= -marginY; };
  let distance = 20;
  for (let pass = 0; pass < 4; pass++) {
    let lo = 4, hi = 80;
    for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (fits(mid)) hi = mid; else lo = mid; }
    distance = hi;
    // Centre the board vertically: slide the target toward whichever end sits off-centre.
    const b = bounds(distance);
    const centre = (b.maxY + b.minY) / 2;
    target.z -= flip * centre * distance * halfTan / Math.sin(elevation);
  }
  const position = target.clone().addScaledVector(dir, distance);
  return { position, target, distance, elevation };
}

/** Spherical offset (radius, polar from +Y, azimuth around +Y with 0 = +Z) of `p` around `t`. */
function spherical(p: Vector3, t: Vector3) {
  const d = p.clone().sub(t);
  const r = Math.max(1e-6, d.length());
  return { r, polar: Math.acos(Math.min(1, Math.max(-1, d.y / r))), azimuth: Math.atan2(d.x, d.z) };
}

function fromSpherical(t: Vector3, r: number, polar: number, azimuth: number) {
  return new Vector3(t.x + r * Math.sin(polar) * Math.sin(azimuth), t.y + r * Math.cos(polar), t.z + r * Math.sin(polar) * Math.cos(azimuth));
}

type Props = {
  /** True while a duel owns the lens (cinematic shots); the player can't steer then. */
  locked: boolean;
  /** Framing of the selected piece, for the F key. */
  selectedPoint: () => { point: Vec3; distance: number; front: number } | null;
  /** The player's army: the home view looks from its end of the board. */
  side?: 'w' | 'b';
};

/**
 * The player's camera (orbit, zoom to cursor, pan over the board) plus the cinematic shots the
 * battle director asks for. After a duel the lens returns to wherever the player left it.
 */
export function CameraRig({ locked, selectedPoint, side = 'w' }: Props) {
  const { camera, size, gl } = useThree() as { camera: PerspectiveCamera; size: { width: number; height: number }; gl: { domElement: HTMLElement } };
  const controls = useRef<OrbitControlsImpl>(null);
  const cameraLock = useSettings(s => s.cameraLock);
  const cameraLockRef = useRef(cameraLock);
  cameraLockRef.current = cameraLock;
  const aspect = size.width / Math.max(1, size.height);
  const pose = useMemo(() => strategicPose(aspect, side), [aspect, side]);
  const maxDistance = pose.distance * 1.3;
  const lockedRef = useRef(locked);
  lockedRef.current = locked;
  const selectedRef = useRef(selectedPoint);
  selectedRef.current = selectedPoint;

  const state = useRef({
    mode: 'free' as 'free' | 'tweening' | 'battle',
    position: new Vector3(),
    target: new Vector3(),
    saved: null as null | { position: Vector3; target: Vector3 },
    tween: null as gsap.core.Tween | null,
    fovTween: null as gsap.core.Tween | null,
    shake: { intensity: 0, until: 0, duration: 1 },
    /** The player has moved the view: a resize keeps it instead of re-framing. */
    userMoved: false,
  });

  // Re-frame on resize while the player hasn't taken the camera. A change of side (a new game
  // with the other army) swings the lens round to the new end of the table instead.
  const lastSide = useRef(side);
  useEffect(() => {
    const s = state.current;
    if (lastSide.current !== side) {
      lastSide.current = side;
      // After this render's effects have re-bound the camera bus to the new pose.
      if (s.mode !== 'battle') { s.userMoved = false; setTimeout(() => cameraBus.home(), 0); }
      return;
    }
    if (s.mode !== 'free' || (s.userMoved && !cameraLockRef.current)) return;
    s.userMoved = false;
    camera.position.copy(pose.position);
    controls.current?.target.copy(pose.target);
    camera.lookAt(pose.target);
    controls.current?.update();
  }, [camera, pose]);

  // Turning camera lock back on smoothly recentres the board if the player had orbited away.
  const prevLock = useRef(cameraLock);
  useEffect(() => {
    const wasLocked = prevLock.current;
    prevLock.current = cameraLock;
    if (!cameraLock || wasLocked) return;
    const s = state.current;
    s.userMoved = false;
    if (s.mode === 'free' && !lockedRef.current) setTimeout(() => cameraBus.home(), 0);
  }, [cameraLock]);

  useEffect(() => {
    const s = state.current;
    // Where the lens looks now: the player's orbit target, or the running cinematic target.
    const currentTarget = () => (s.mode === 'free' && controls.current ? controls.current.target : s.target).clone();

    /**
     * 'arc': straight over the ground with the height decoupled (climbs first, drops last) so the
     * lens never skims the pieces. 'orbit': angle, radius and height interpolated around the target.
     * `easeMode: 'out'` starts moving on frame 1 (snappy user & dive-in response); `'inOut'` glides
     * smoothly for mid-duel tracking/orbit shots.
     */
    const tweenTo = (position: Vector3, target: Vector3, duration: number, path: 'arc' | 'orbit', onDone?: () => void, easeMode: 'out' | 'inOut' = 'out') => {
      s.tween?.kill();
      const from = { p: camera.position.clone(), t: currentTarget() };
      if (s.mode === 'free') { s.position.copy(from.p); s.target.copy(from.t); }
      s.mode = 'tweening';
      const proxy = { k: 0 };
      if (duration <= 0.02) {
        s.position.copy(position); s.target.copy(target);
        onDone?.();
        return;
      }
      const planar = gsap.parseEase(easeMode === 'out' ? 'power3.out' : 'power2.inOut');
      if (path === 'orbit') {
        const a = spherical(from.p, from.t), b = spherical(position, target);
        const az = nearestAngle(a.azimuth, b.azimuth);
        s.tween = gsap.to(proxy, {
          k: 1, duration, ease: 'none',
          onUpdate: () => {
            const k = planar(proxy.k);
            s.target.lerpVectors(from.t, target, k);
            s.position.copy(fromSpherical(s.target, a.r + (b.r - a.r) * k, a.polar + (b.polar - a.polar) * k, a.azimuth + (az - a.azimuth) * k));
          },
          onComplete: onDone,
        });
        return;
      }
      const vertical = gsap.parseEase(position.y > from.p.y ? 'power3.out' : easeMode === 'out' ? 'power2.out' : 'power3.in');
      const arc = Math.min(1.0, from.p.distanceTo(position) * 0.07);
      s.tween = gsap.to(proxy, {
        k: 1, duration, ease: 'none',
        onUpdate: () => {
          const kp = planar(proxy.k), ky = vertical(proxy.k);
          s.position.set(
            from.p.x + (position.x - from.p.x) * kp,
            from.p.y + (position.y - from.p.y) * ky + Math.sin(Math.PI * proxy.k) * arc,
            from.p.z + (position.z - from.p.z) * kp,
          );
          s.target.lerpVectors(from.t, target, kp);
        },
        onComplete: onDone,
      });
    };

    /** Hand the lens back to the player's controls at `position` looking at `target`. */
    const release = (position: Vector3, target: Vector3) => {
      s.mode = 'free';
      camera.position.copy(position);
      controls.current?.target.copy(target);
      controls.current?.update();
    };

    /** A player-view move (focus, home, keys): responsive ease-out; interruptible on pointer grab. */
    const playerMove = (position: Vector3, target: Vector3, duration: number) => {
      if (s.mode === 'battle' || s.saved || lockedRef.current) return;
      tweenTo(position, target, prefersReducedMotion() ? 0 : duration, 'orbit', () => release(position, target), 'out');
    };

    const clampTarget = (t: Vector3) => new Vector3(
      Math.max(-TARGET_BOUNDS.xz, Math.min(TARGET_BOUNDS.xz, t.x)),
      Math.max(TARGET_BOUNDS.yMin, Math.min(TARGET_BOUNDS.yMax, t.y)),
      Math.max(-TARGET_BOUNDS.xz, Math.min(TARGET_BOUNDS.xz, t.z)),
    );

    const applyFov = (value: number) => {
      camera.fov = Math.max(CAMERA_FOV - 6, Math.min(CAMERA_FOV + 4, value));
      camera.updateProjectionMatrix();
    };

    cameraBus.bind({
      setShot(shot: CameraShot, duration = 0.6) {
        const reduced = prefersReducedMotion();
        if (shot.kind === 'battle') {
          if (!s.saved) s.saved = s.mode === 'tweening' ? { position: s.position.clone(), target: s.target.clone() }
            : { position: camera.position.clone(), target: currentTarget() };
          const position = new Vector3(...shot.position), target = new Vector3(...shot.target);
          tweenTo(position, target, reduced ? 0 : duration, shot.path ?? 'arc', () => { s.mode = 'battle'; }, shot.ease ?? 'out');
        } else {
          // With cameraLock enabled (default on mobile), every duel returns to the exact centred board pose.
          const back = cameraLockRef.current || !s.saved ? { position: pose.position, target: pose.target } : s.saved;
          tweenTo(back.position, back.target, reduced ? 0 : duration, 'arc', () => {
            s.saved = null;
            if (cameraLockRef.current) s.userMoved = false;
            release(back.position, back.target);
          }, 'out');
        }
      },
      shake(intensity, duration = 0.2) {
        if (prefersReducedMotion()) return;
        const now = performance.now() / 1000;
        if (intensity >= s.shake.intensity * Math.max(0, (s.shake.until - now) / s.shake.duration)) {
          s.shake = { intensity, until: now + duration, duration };
        }
      },
      fovPunch(deltaDeg, holdSec = 0.1, recoverSec = 0.35) {
        if (prefersReducedMotion()) return;
        s.fovTween?.kill();
        const proxy = { fov: camera.fov };
        if (Math.abs(deltaDeg) < 0.05) {
          if (Math.abs(camera.fov - CAMERA_FOV) < 0.05) return;
          s.fovTween = gsap.to(proxy, { fov: CAMERA_FOV, duration: recoverSec, ease: 'power3.out', onUpdate: () => applyFov(proxy.fov) });
          return;
        }
        const peak = CAMERA_FOV + deltaDeg;
        s.fovTween = gsap.to(proxy, {
          keyframes: [
            { fov: peak, duration: 0.08, ease: 'power3.out' },
            ...(holdSec > 0 ? [{ fov: peak, duration: holdSec }] : []),
            { fov: CAMERA_FOV, duration: recoverSec, ease: 'power3.out' },
          ],
          onUpdate: () => applyFov(proxy.fov),
        });
      },
      focus(point, distance = FOCUS_DISTANCE, front) {
        if (cameraLockRef.current) return;
        const target = clampTarget(new Vector3(...point));
        const now = spherical(camera.position, currentTarget());
        // A close-up reads best from a low three-quarter angle, whatever the current tilt.
        const polar = Math.min(1.22, Math.max(1.0, now.polar));
        // Faces and crests are on the front: take the three-quarter view nearer the current bearing.
        let azimuth = now.azimuth;
        if (front !== undefined) {
          const sides = [front - 0.62, front + 0.62].map(a => nearestAngle(now.azimuth, a));
          azimuth = Math.abs(sides[0] - now.azimuth) <= Math.abs(sides[1] - now.azimuth) ? sides[0] : sides[1];
        }
        s.userMoved = true;
        playerMove(fromSpherical(target, Math.max(MIN_DISTANCE, distance), polar, azimuth), target, 0.56);
      },
      home() {
        s.userMoved = false;
        playerMove(pose.position.clone(), pose.target.clone(), 0.56);
      },
      zoom(factor) {
        if (cameraLockRef.current) return;
        const t = currentTarget();
        const now = spherical(camera.position, t);
        s.userMoved = true;
        playerMove(fromSpherical(t, Math.min(maxDistance, Math.max(MIN_DISTANCE, now.r * factor)), now.polar, now.azimuth), t, 0.22);
      },
    });

    // Interruptible player camera tweens (CC-195): grabbing or scrolling the canvas immediately hands
    // control to OrbitControls instead of fighting the user's hand.
    const interrupt = () => {
      if (s.mode === 'tweening' && !s.saved && !lockedRef.current && !cameraLockRef.current) {
        s.tween?.kill();
        s.tween = null;
        s.userMoved = true;
        release(s.position.clone(), s.target.clone());
      }
    };
    const dom = gl.domElement;
    dom.addEventListener('pointerdown', interrupt, { passive: true });
    dom.addEventListener('wheel', interrupt, { passive: true });

    // Keyboard: arrows orbit, +/- zoom, F focuses the selected piece, R or Home returns to the board.
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      // Don't steal ArrowLeft/ArrowRight/Home while the Replay Bar is scrubbing moves.
      if (useGameStore.getState().replayPly !== null && (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Home')) return;
      const t = currentTarget();
      const now = spherical(camera.position, t);
      const orbit = (dPolar: number, dAzimuth: number) => {
        if (cameraLockRef.current) return;
        s.userMoved = true;
        playerMove(fromSpherical(t, now.r, Math.min(MAX_POLAR, Math.max(MIN_POLAR, now.polar + dPolar)), now.azimuth + dAzimuth), t, 0.18);
      };
      switch (e.key) {
        case 'ArrowLeft': orbit(0, -0.18); break;
        case 'ArrowRight': orbit(0, 0.18); break;
        case 'ArrowUp': orbit(-0.1, 0); break;
        case 'ArrowDown': orbit(0.1, 0); break;
        case '+': case '=': cameraBus.zoom(0.75); break;
        case '-': case '_': cameraBus.zoom(1.33); break;
        case 'f': case 'F': { const p = selectedRef.current(); if (p) cameraBus.focus(p.point, p.distance, p.front); break; }
        case 'r': case 'R': case 'Home': cameraBus.home(); break;
        default: return;
      }
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      s.tween?.kill();
      s.fovTween?.kill();
      applyFov(CAMERA_FOV);
      cameraBus.bind(null);
      dom.removeEventListener('pointerdown', interrupt);
      dom.removeEventListener('wheel', interrupt);
      window.removeEventListener('keydown', onKey);
    };
  }, [camera, pose, maxDistance, gl]);

  // The player grabbing the view counts as moving it (resizes then keep it).
  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    const onStart = () => { if (!cameraLockRef.current) state.current.userMoved = true; };
    c.addEventListener('start', onStart);
    return () => c.removeEventListener('start', onStart);
  }, []);

  // OrbitControls updates at priority -1, so this runs after it.
  useFrame(({ clock }) => {
    const s = state.current;
    const c = controls.current;
    if (c) c.enabled = !cameraLockRef.current && s.mode === 'free' && !lockedRef.current;
    if (s.mode !== 'free') {
      camera.position.copy(s.position);
      camera.lookAt(s.target);
    } else if (c) {
      // Keep the orbit target over the board: panning and zoom-to-cursor never drift off into the fog.
      const t = c.target;
      const cx = Math.max(-TARGET_BOUNDS.xz, Math.min(TARGET_BOUNDS.xz, t.x));
      const cy = Math.max(TARGET_BOUNDS.yMin, Math.min(TARGET_BOUNDS.yMax, t.y));
      const cz = Math.max(-TARGET_BOUNDS.xz, Math.min(TARGET_BOUNDS.xz, t.z));
      if (cx !== t.x || cy !== t.y || cz !== t.z) {
        camera.position.x += cx - t.x; camera.position.y += cy - t.y; camera.position.z += cz - t.z;
        t.set(cx, cy, cz);
      }
    }
    // Close-ups need a nearer clipping plane; far shots keep depth precision.
    const distance = camera.position.distanceTo(s.mode === 'free' && c ? c.target : s.target);
    const near = Math.min(0.1, Math.max(0.02, distance * 0.025));
    if (Math.abs(near - camera.near) > near * 0.15) { camera.near = near; camera.updateProjectionMatrix(); }

    const now = performance.now() / 1000;
    const remaining = s.shake.until - now;
    if (remaining > 0) {
      const k = s.shake.intensity * (remaining / s.shake.duration);
      const t = clock.elapsedTime * 60;
      camera.rotateX(Math.sin(t * 1.7) * k * 0.05);
      camera.rotateZ(Math.sin(t * 2.3 + 1.1) * k * 0.035);
      camera.rotateY(Math.sin(t * 1.3 + 2.4) * k * 0.03);
    }
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      domElement={gl.domElement}
      target={pose.target}
      enablePan
      screenSpacePanning={false}
      zoomToCursor
      enableRotate
      enableZoom
      enableDamping
      dampingFactor={0.068}
      rotateSpeed={0.68}
      zoomSpeed={1.05}
      panSpeed={0.88}
      mouseButtons={{ LEFT: MOUSE.ROTATE, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.PAN }}
      touches={{ ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN }}
      minPolarAngle={MIN_POLAR}
      maxPolarAngle={MAX_POLAR}
      minDistance={MIN_DISTANCE}
      maxDistance={maxDistance}
    />
  );
}
