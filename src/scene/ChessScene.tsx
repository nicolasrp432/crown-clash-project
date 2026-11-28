import { useEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Chess, type Square } from 'chess.js';
import { gsap } from 'gsap';
import type { Duel } from '../chess/store';
import { gridSquare, squareToWorld } from '../chess/coords';
import { PieceFigure } from './PieceFigure';
import { BattleStage } from './BattleStage';

type Props = {
  fen: string;
  selected: Square | null;
  legalMoves: Square[];
  duel: Duel | null;
  onSquareClick: (square: Square) => void;
  onDuelComplete: (duelId: number) => void;
};

function CameraDirector({ duel }: { duel: Duel | null }) {
  const { camera } = useThree();
  useEffect(() => {
    const [x, , z] = duel ? squareToWorld(duel.to) : [0, 0, 0];
    const target = duel ? [x + 3.4, 4.7, z + 4.8] : [9, 10.5, 12];
    const look = duel ? [x, 0.6, z] : [0, 0, 0];
    const tween = gsap.to(camera.position, {
      x: target[0], y: target[1], z: target[2], duration: 0.48,
      ease: 'power2.inOut', onUpdate: () => camera.lookAt(...(look as [number,number,number])),
    });
    return () => { tween.kill(); };
  }, [camera, duel]);
  return null;
}

function Battlefield({ fen, selected, legalMoves, duel, onSquareClick, onDuelComplete }: Props) {
  const chess = new Chess(fen);
  const legal = new Set(legalMoves);
  const pieces: { square: Square; type: 'p'|'n'|'b'|'r'|'q'|'k'; color: 'w'|'b' }[] = [];
  for (let file = 0; file < 8; file++) {
    for (let rank = 1; rank <= 8; rank++) {
      const square = gridSquare(file, rank);
      const piece = chess.get(square);
      if (piece) pieces.push({ square, ...piece });
    }
  }

  return <>
    <color attach="background" args={['#151e2c']} />
    <ambientLight intensity={1.25} color="#b8c9dc" />
    <hemisphereLight args={['#e3e0cb', '#253147', 1.2]} />
    <directionalLight position={[1.5, 10, 6]} intensity={3} color="#ffe5b4" castShadow shadow-mapSize={[1024,1024]} shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={7} shadow-camera-bottom={-7} />
    <pointLight position={[-4, 3.3, -3.7]} color="#5fbcc9" intensity={14} distance={12} />
    <mesh position={[0,-0.23,0]} receiveShadow>
      <boxGeometry args={[8.8,0.4,8.8]} />
      <meshStandardMaterial color="#584638" metalness={0.15} roughness={0.72}/>
    </mesh>
    <mesh position={[0,-0.01,0]} receiveShadow>
      <boxGeometry args={[8.14,0.12,8.14]}/>
      <meshStandardMaterial color="#a58050" roughness={0.6}/>
    </mesh>
    {Array.from({length:8}, (_,file)=>Array.from({length:8}, (_,row)=>{
      const rank = row + 1;
      const square = gridSquare(file,rank);
      const [x,,z] = squareToWorld(square);
      const light = (file + rank) % 2 === 0;
      return <group key={square}>
        <mesh position={[x,0.065,z]} receiveShadow onClick={e=>{e.stopPropagation();onSquareClick(square);}}>
          <boxGeometry args={[0.993,0.04,0.993]} />
          <meshStandardMaterial color={selected===square ? '#ddbd69' : light ? '#decbaa':'#65717c'} roughness={0.82}/>
        </mesh>
        {legal.has(square)&&<mesh position={[x,0.096,z]} rotation={[-Math.PI/2,0,0]} onClick={e=>{e.stopPropagation();onSquareClick(square);}}>
          <circleGeometry args={[0.18,24]}/>
          <meshBasicMaterial color="#6ae0b5" transparent opacity={0.65} depthWrite={false}/>
        </mesh>}
      </group>;
    }))}
    {pieces.filter(({square})=>!(duel&&(square===duel.from||square===duel.capturedSquare))).map(({square,type,color})=>{
      const [x,,z] = squareToWorld(square);
      return <group key={square} position={[x,0.09,z]} onClick={e=>{e.stopPropagation();onSquareClick(square);}}>
        <PieceFigure type={type} color={color} selected={selected===square}/>
      </group>;
    })}
    {duel && <BattleStage duel={duel} onComplete={() => onDuelComplete(duel.id)}/>}
    <CameraDirector duel={duel}/>
  </>;
}

export function ChessScene(props: Props) {
  return <Canvas
    shadows
    dpr={[1,1.75]}
    camera={{position:[9,10.5,12],fov:37,near:0.1,far:100}}
    gl={{antialias:true,powerPreference:'high-performance'}}
    onCreated={({camera})=>camera.lookAt(0,0,0)}
  >
    <Battlefield {...props}/>
  </Canvas>;
}
