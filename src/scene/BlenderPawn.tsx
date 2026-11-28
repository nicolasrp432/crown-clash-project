import { useEffect, useMemo } from 'react';
import { useAnimations, useGLTF } from '@react-three/drei';
import type { Color } from 'chess.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';

const MODEL_URL = '/models/pawn-ivory.glb';

/** Visible only when VITE_USE_GLB_PAWN=true and the GLB exists.
 * Each chess piece needs its own clone, never share the same scene graph.
 */
export function BlenderPawn({ color }: { color: Color }) {
  const { scene, animations } = useGLTF(MODEL_URL);
  const model = useMemo(() => clone(scene), [scene]);
  const { actions } = useAnimations(animations, model);
  useEffect(() => {
    const idle = actions.Idle;
    idle?.reset().fadeIn(0.15).play();
    return () => { idle?.fadeOut(0.15); };
  }, [actions]);
  return <group rotation={[0, color === 'w' ? 0 : Math.PI, 0]}>
    <primitive object={model} />
  </group>;
}
