import { useEffect, useRef } from 'react';
import type { Group, Mesh, MeshBasicMaterial } from 'three';
import { gsap } from 'gsap';
import type { Duel } from '../chess/store';
import { squareToWorld } from '../chess/coords';
import { PieceFigure } from './PieceFigure';

export function BattleStage({ duel, onComplete }: { duel: Duel; onComplete: () => void }) {
  const attackerRef = useRef<Group>(null);
  const defenderRef = useRef<Group>(null);
  const flashRef = useRef<Mesh>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const attacker = attackerRef.current;
    const defender = defenderRef.current;
    const flash = flashRef.current;
    if (!attacker || !defender || !flash) return;
    const material = flash.material as MeshBasicMaterial;
    const timeline = gsap.timeline({ onComplete: () => onCompleteRef.current() });
    timeline
      .fromTo(attacker.position, { x: -1.45, y: 0 }, { x: -0.35, duration: 0.43, ease: 'power3.in' })
      .to(attacker.rotation, { z: -0.23, duration: 0.13 }, '<+0.24')
      .to(flash.scale, { x: 1.7, y: 1.7, z: 1.7, duration: 0.13 }, '<+0.1')
      .to(material, { opacity: 0.85, duration: 0.08 }, '<')
      .to(material, { opacity: 0, duration: 0.25 })
      .to(defender.rotation, { z: -1.25, duration: 0.28, ease: 'power2.in' }, '<-0.2')
      .to(defender.position, { y: -0.3, duration: 0.23 }, '<')
      .to(attacker.rotation, { z: 0, duration: 0.2 }, '>')
      .to({}, { duration: 0.18 });
    return () => { timeline.kill(); };
  }, [duel.id]);

  const [x, , z] = squareToWorld(duel.to);
  return (
    <group position={[x, 0.08, z]}>
      <group ref={attackerRef} position={[-1.45, 0, 0.2]}>
        <PieceFigure {...duel.attacker} />
      </group>
      <group ref={defenderRef} position={[0.6, 0, -0.1]}>
        <PieceFigure {...duel.defender} />
      </group>
      <mesh ref={flashRef} position={[0.1, 0.7, 0.1]} scale={0.01}>
        <sphereGeometry args={[0.36, 12, 8]} />
        <meshBasicMaterial color="#ffdc86" opacity={0} transparent depthWrite={false} />
      </mesh>
      <pointLight position={[0, 1.7, 0]} color="#ffbd63" intensity={2.2} distance={3} />
    </group>
  );
}
