import { useState } from 'react';
import { Game, Mode } from '../game/game';
import { BIcon } from './BIcon';
import { Icon } from './icons';

export function Title({ game, progress, failed, onChoose }: { game: Game; progress: number; failed: boolean; onChoose: (mode: Mode) => void }) {
  const ready = progress >= 1;
  const [, refresh] = useState(0);
  const season = Game.hasSave('season');
  const kingdom = Game.hasSave('kingdom');
  return (
    <div className="title">
      <div className="title-card">
        <div className="crest">
          <BIcon kind="castle" size={120} />
        </div>
        <h1>Haven</h1>
        <p className="tag">Build your kingdom. Keep your people well.</p>
        {failed ? (
          <p className="hint">The 3D world couldn't load on this device.</p>
        ) : !ready ? (
          <div className="loading">
            <i style={{ width: `${Math.round(progress * 100)}%` }} />
          </div>
        ) : (
          <div className="modes">
            <button className="mode" onClick={() => (season ? game.load('season') : onChoose('season'))}>
              <span className="mode-icon"><Icon name="clock" size={30} /></span>
              <b>{season ? 'Continue season' : 'One season'}</b>
              <small>{season ? 'Saved on this device' : 'About 8 minutes'}</small>
            </button>
            <button className="mode" onClick={() => (kingdom ? game.load('kingdom') : onChoose('kingdom'))}>
              <span className="mode-icon"><Icon name="crown" size={30} /></span>
              <b>{kingdom ? 'Continue kingdom' : 'My kingdom'}</b>
              <small>{kingdom ? 'Saved on this device' : 'Grow it over many seasons'}</small>
            </button>
          </div>
        )}
        {ready && !failed && (season || kingdom) && (
          <button
            className="link-btn"
            onClick={() => {
              Game.clearSaves();
              refresh((n) => n + 1);
            }}
          >
            Start again from scratch
          </button>
        )}
        <p className="controls">Tap to build · Drag to move · Pinch or scroll to zoom</p>
      </div>
    </div>
  );
}
