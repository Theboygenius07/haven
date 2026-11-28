import { Game } from '../game/game';
import { BIcon } from './BIcon';

export function Title({ game, progress, failed }: { game: Game; progress: number; failed: boolean }) {
  const ready = progress >= 1;
  const saved = Game.hasSave();
  return (
    <div className="title">
      <div className="title-card">
        <div className="crest">
          <BIcon kind="castle" size={120} />
        </div>
        <h1>Clearhaven</h1>
        <p className="tag">Build your kingdom. Keep your people well.</p>
        {failed ? (
          <p className="hint">The 3D world couldn't load on this device.</p>
        ) : !ready ? (
          <div className="loading">
            <i style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
        ) : (
          <div className="modes">
            <button className="mode" onClick={() => game.start('season')}>
              <span className="mode-icon" aria-hidden>⏱️</span>
              <b>One season</b>
              <small>About 8 minutes</small>
            </button>
            <button className="mode" onClick={() => (saved ? game.load() : game.start('kingdom'))}>
              <span className="mode-icon" aria-hidden>🏰</span>
              <b>{saved ? 'Continue kingdom' : 'My kingdom'}</b>
              <small>{saved ? 'Saved on this device' : 'Grow it over many seasons'}</small>
            </button>
          </div>
        )}
        <p className="controls">Tap to build · Drag to move · Pinch or scroll to zoom</p>
      </div>
      <p className="credit">3D models by Kenney (CC0) · Made for Beat Modules</p>
    </div>
  );
}
