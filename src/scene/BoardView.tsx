import { useCallback, useEffect, useState } from 'react';
import { useProgress } from '@react-three/drei';
import { ChessScene } from './ChessScene';
import { LoadingScreen } from '../ui/LoadingScreen';

function Startup({ ready }: { ready: boolean }) {
  // LoadingManager counts individual files, not pieces. Cached previews need no
  // request and two sides can share models or use entirely different ones.
  const { active, progress } = useProgress();
  const [done, setDone] = useState(false);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    const timeout = setTimeout(() => setDone(true), 20000);
    return () => clearTimeout(timeout);
  }, []);
  useEffect(() => {
    if (!ready || active || done) return;
    const settle = setTimeout(() => setDone(true), 300);
    return () => clearTimeout(settle);
  }, [ready, active, done]);
  useEffect(() => {
    if (!done) return;
    const fade = setTimeout(() => setGone(true), 650);
    return () => clearTimeout(fade);
  }, [done]);
  if (gone) return null;
  return <LoadingScreen done={done} pct={done ? 100 : Math.round(progress || 0)} />;
}

export default function BoardView({ visible }: { visible: boolean }) {
  const [ready, setReady] = useState(false);
  const markReady = useCallback(() => setReady(true), []);
  return <>
    <div className="board-canvas"><ChessScene visible={visible} onCreated={markReady} /></div>
    <Startup ready={ready} />
  </>;
}
