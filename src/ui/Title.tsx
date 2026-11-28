import type { Game } from '../game/game';

export function Title({ game, progress, failed }: { game: Game; progress: number; failed: boolean }) {
  const ready = progress >= 1;
  return (
    <div className="title">
      <div className="title-card">
        <div className="crest" aria-hidden>🏰</div>
        <h1>Clearhaven</h1>
        <p className="tag">Build your kingdom. Keep your people well.</p>
        {failed ? (
          <p className="hint">The 3D world couldn't load on this device.</p>
        ) : (
          <button className="btn primary big" disabled={!ready} onClick={() => game.start()}>
            {ready ? 'Play' : `Loading ${Math.round(progress * 100)}%`}
          </button>
        )}
        <p className="controls">Tap or click to build. Drag to move. Pinch or scroll to zoom.</p>
      </div>
      <p className="credit">3D models by Kenney (CC0). Made for Beat Modules.</p>
    </div>
  );
}
