import { BlenderPawn } from './BlenderPawn';
import type { Color, PieceSymbol } from 'chess.js';

export type PieceFigureProps = { type: PieceSymbol; color: Color; selected?: boolean };

// Procedural placeholders — switch each shape for a rigged GLB later.
export function PieceFigure({ type, color, selected = false }: PieceFigureProps) {
  if (type === 'p' && import.meta.env.VITE_USE_GLB_PAWN === 'true') {
    return <BlenderPawn color={color} />;
  }
  const armor = color === 'w' ? '#e9dec7' : '#456e7e';
  const trim = color === 'w' ? '#b98347' : '#9ed2ce';
  const shadow = color === 'w' ? '#4c4350' : '#20303b';

  return (
    <group>
      <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.34, 0.38, 0.2, 12]} />
        <meshStandardMaterial color={shadow} metalness={0.25} roughness={0.42} />
      </mesh>
      <mesh position={[0, 0.23, 0]} castShadow>
        <cylinderGeometry args={[0.27, 0.3, 0.09, 12]} />
        <meshStandardMaterial color={trim} metalness={0.55} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.53, 0]} castShadow>
        <cylinderGeometry args={[type === 'r' ? 0.25 : 0.16, 0.24, 0.55, 9]} />
        <meshStandardMaterial color={armor} roughness={0.54} metalness={0.22} />
      </mesh>
      {type === 'p' && <mesh position={[0, 0.91, 0]} castShadow>
        <sphereGeometry args={[0.22, 12, 9]} />
        <meshStandardMaterial color={trim} metalness={0.3} roughness={0.45} />
      </mesh>}
      {type === 'n' && <group position={[0, 0.87, -0.04]} rotation={[0.15, 0, -0.2]}>
        <mesh castShadow><boxGeometry args={[0.27, 0.49, 0.31]} /><meshStandardMaterial color={armor} /></mesh>
        <mesh position={[0, 0.18, 0.16]} castShadow><boxGeometry args={[0.32, 0.2, 0.32]} /><meshStandardMaterial color={trim} /></mesh>
      </group>}
      {type === 'r' && <group position={[0, 0.89, 0]}>
        <mesh castShadow><cylinderGeometry args={[0.34, 0.3, 0.19, 8]} /><meshStandardMaterial color={trim} /></mesh>
        {[-0.24,0,0.24].map(x => <mesh key={x} position={[x,0.17,0]} castShadow><boxGeometry args={[0.12,0.2,0.48]}/><meshStandardMaterial color={armor}/></mesh>)}
      </group>}
      {type === 'b' && <group position={[0, 0.94, 0]}>
        <mesh castShadow><coneGeometry args={[0.27, 0.48, 9]}/><meshStandardMaterial color={trim} /></mesh>
        <mesh position={[0,0.28,0]}><sphereGeometry args={[0.085,8,8]}/><meshStandardMaterial color="#f1d184" emissive="#a57323" emissiveIntensity={0.2} /></mesh>
      </group>}
      {(type === 'q' || type === 'k') && <group position={[0, 0.96, 0]}>
        <mesh castShadow><cylinderGeometry args={[0.25,0.19,0.3,9]}/><meshStandardMaterial color={trim} metalness={0.6} roughness={0.25} /></mesh>
        {(type === 'q' ? [-0.22,0,0.22] : [-0.19,0.19]).map(x => <mesh key={x} position={[x,0.24,0]} castShadow>
          <coneGeometry args={[0.085,0.25,6]}/><meshStandardMaterial color="#f6d58d" metalness={0.6} roughness={0.22}/>
        </mesh>)}
      </group>}
      {selected && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <torusGeometry args={[0.4, 0.035, 8, 32]} />
        <meshBasicMaterial color="#f9d77a" />
      </mesh>}
    </group>
  );
}
