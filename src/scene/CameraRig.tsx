import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Vector3, type PerspectiveCamera } from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { gsap } from 'gsap';
import { camera as cameraBus, prefersReducedMotion, type CameraShot } from './sceneBus';

export const CAMERA_FOV = 36;

/** Strategic 3/4 view that fits the whole board for the current aspect ratio. */
export function strategicPose(aspect: number) {
  const portrait = aspect < 1;
  const elevation = portrait ? 0.98 : 0.86; // radians above the horizon
  const halfTan = Math.tan((CAMERA_FOV / 2) * (Math.PI / 180));
  const fitHeight = 5.0 / halfTan;
  const fitWidth = 5.4 / (halfTan * aspect);
  const distance = Math.max(fitHeight, fitWidth);
  const target = new Vector3(0, 0.1, portrait ? 0.25 : 0.55);
  const position = target.clone().add(new Vector3(0, Math.sin(elevation), Math.cos(elevation)).multiplyScalar(distance));
  return { position, target, distance, elevation };
}

export function CameraRig({ interactive }: { interactive: boolean }) {
  const { camera, size } = useThree() as { camera: PerspectiveCamera; size: { width: number; height: number } };
  const controls = useRef<OrbitControlsImpl>(null);
  const aspect = size.width / Math.max(1, size.height);
  const pose = useMemo(() => strategicPose(aspect), [aspect]);
  const finePointer = useMemo(() => typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: fine)').matches, []);

  const state = useRef({
    mode: 'strategic' as 'strategic' | 'tweening' | 'battle',
    position: new Vector3(),
    target: new Vector3(),
    saved: null as null | { position: Vector3; target: Vector3 },
    tween: null as gsap.core.Tween | null,
    shake: { intensity: 0, until: 0, duration: 1 },
  });

  // Re-frame on resize while in the strategic view.
  useEffect(() => {
    const s = state.current;
    if (s.mode !== 'strategic') { s.saved = { position: pose.position.clone(), target: pose.target.clone() }; return; }
    camera.position.copy(pose.position);
    controls.current?.target.copy(pose.target);
    camera.lookAt(pose.target);
    controls.current?.update();
  }, [camera, pose]);

  useEffect(() => {
    const s = state.current;
    const tweenTo = (position: Vector3, target: Vector3, duration: number, onDone?: () => void) => {
      s.tween?.kill();
      const from = { p: camera.position.clone(), t: (controls.current?.target ?? s.target).clone() };
      if (s.mode === 'strategic') { s.position.copy(from.p); s.target.copy(from.t); }
      s.mode = 'tweening';
      const proxy = { k: 0 };
      const planar = gsap.parseEase('power3.inOut');
      // Height is decoupled from the ground path so the lens never skims across the pieces:
      // climbing shots rise first, descending shots stay high and drop at the end.
      const vertical = gsap.parseEase(position.y > from.p.y ? 'power3.out' : 'power3.in');
      const arc = Math.min(1.2, from.p.distanceTo(position) * 0.08);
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

    cameraBus.bind({
      setShot(shot: CameraShot, duration = 0.7) {
        const reduced = prefersReducedMotion();
        if (shot.kind === 'battle') {
          if (s.mode === 'strategic') s.saved = { position: camera.position.clone(), target: (controls.current?.target ?? pose.target).clone() };
          const position = new Vector3(...shot.position), target = new Vector3(...shot.target);
          tweenTo(position, target, reduced ? 0.01 : duration, () => { s.mode = 'battle'; });
        } else {
          const back = s.saved ?? { position: pose.position, target: pose.target };
          tweenTo(back.position, back.target, reduced ? 0.01 : duration, () => {
            s.mode = 'strategic';
            s.saved = null;
            camera.position.copy(back.position);
            controls.current?.target.copy(back.target);
            controls.current?.update();
          });
        }
      },
      shake(intensity, duration = 0.2) {
        if (prefersReducedMotion()) return;
        const now = performance.now() / 1000;
        if (intensity >= s.shake.intensity * Math.max(0, (s.shake.until - now) / s.shake.duration)) {
          s.shake = { intensity, until: now + duration, duration };
        }
      },
    });
    return () => { s.tween?.kill(); cameraBus.bind(null); };
  }, [camera, pose]);

  // OrbitControls updates at priority -1, so this runs after it.
  useFrame(({ clock }) => {
    const s = state.current;
    if (s.mode !== 'strategic') {
      camera.position.copy(s.position);
      camera.lookAt(s.target);
    }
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

  const polar = Math.PI / 2 - pose.elevation;
  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enabled={interactive}
      target={pose.target}
      enablePan={false}
      enableRotate={finePointer}
      enableZoom
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={0.45}
      zoomSpeed={0.6}
      minPolarAngle={Math.max(0.2, polar - 0.32)}
      maxPolarAngle={Math.min(1.3, polar + 0.22)}
      minAzimuthAngle={-0.55}
      maxAzimuthAngle={0.55}
      minDistance={pose.distance * 0.72}
      maxDistance={pose.distance * 1.15}
    />
  );
}
