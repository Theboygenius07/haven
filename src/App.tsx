import { useEffect, useRef, useState } from 'react';
import { plotById } from './game/config';
import { Game } from './game/game';
import { preload } from './scene/assets';
import { World } from './scene/World';
import { Chronicle } from './ui/Chronicle';
import { EndBanner, Hud, Quests, Steward } from './ui/Hud';
import { Offer, setAutoSpeak } from './ui/Offer';
import { Overlays } from './ui/Overlays';
import { Restock } from './ui/Restock';
import { Sheet } from './ui/Sheet';
import { Title } from './ui/Title';
import { hush, speak } from './ui/speech';
import { useGame } from './ui/useGame';

const game = new Game();
// Handy for testing in the browser console.
(window as unknown as { game: Game }).game = game;
let selectPlot: (plot: string | null) => void = () => {};
(window as unknown as { select: (p: string | null) => void }).select = (p) => selectPlot(p);

export default function App() {
  const s = useGame(game);
  const host = useRef<HTMLDivElement>(null);
  const [world, setWorld] = useState<World | null>(null);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const [readAloud, setReadAloud] = useState(false);
  selectPlot = setSel;

  useEffect(() => {
    preload((d, t) => setProgress(d / t)).catch(() => setFailed(true));
  }, []);

  useEffect(() => {
    if (progress < 1 || !host.current) return;
    let w: World;
    try {
      w = new World(host.current, game);
    } catch {
      setFailed(true);
      return;
    }
    w.onPick = (plot) => setSel(plot);
    w.start();
    setWorld(w);
    return () => w.dispose();
  }, [progress]);

  // Read the steward's lines aloud if the player turned it on.
  useEffect(() => {
    if (readAloud && s.steward) speak(s.steward.text);
  }, [s.steward?.n, readAloud]);
  useEffect(() => setAutoSpeak(readAloud), [readAloud]);

  // Close the panel when the phase changes.
  useEffect(() => setSel(null), [s.phase]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSel(null);
      if (e.key === ' ' && (s.phase === 'build' || s.phase === 'play')) {
        e.preventDefault();
        game.togglePause();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [s.phase]);

  const focus = (plot: string) => {
    const p = plotById(plot);
    world?.focus(p.x, p.z);
  };

  const inWorld = s.phase === 'build' || s.phase === 'play';
  return (
    <div className="app">
      <div className="stage" ref={host} />
      {s.phase === 'title' && <Title game={game} progress={progress} failed={failed} />}
      {inWorld && (
        <>
          <Overlays game={game} world={world} onPick={setSel} />
          <Hud
            game={game}
            readAloud={readAloud}
            onReadAloud={() => {
              if (readAloud) hush();
              setReadAloud(!readAloud);
            }}
          />
          <Quests game={game} onFocus={focus} />
          <Steward game={game} />
          {sel && <Sheet game={game} plot={sel} onClose={() => setSel(null)} />}
          <Restock game={game} />
          <EndBanner game={game} />
        </>
      )}
      {s.phase === 'offer' && <Offer game={game} />}
      {s.phase === 'end' && <Chronicle game={game} />}
    </div>
  );
}
