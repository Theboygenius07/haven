// Learn and practise: open from Pause or by tapping your crest. Every
// learning moment in the game, any time you want it.

import type { Game } from '../game/game';
import { Icon, IconName } from './icons';
import { useGame } from './useGame';
import './learn.css';

export type HubChoice = 'vape' | 'body' | 'drill' | 'inspect';

const CARDS: { id: HubChoice; icon: IconName; title: string; text: string }[] = [
  { id: 'vape', icon: 'cloud', title: "What's in a vape?", text: 'Spin a 3D vape, take it apart and see what each part does.' },
  { id: 'body', icon: 'heart', title: 'Vaping and your body', text: 'X-ray a body, zoom into each organ, follow one cloud to the brain.' },
  { id: 'drill', icon: 'speech', title: 'Practise saying no', text: 'Real situations. Pick what you would say.' },
  { id: 'inspect', icon: 'search', title: 'Spot the illegal vape', text: 'Check vapes against the UK rules.' },
];

export function Hub({ game, onPick, onClose }: { game: Game; onPick: (c: HubChoice) => void; onClose: () => void }) {
  useGame(game);
  return (
    <div className="modal-wrap">
      <div className="hub" role="dialog" aria-label="Learn and practise">
        <div className="hub-head">
          <h2>Paused</h2>
          <button className="btn primary" onClick={onClose}>
            <Icon name="play" size={18} /> Resume
          </button>
        </div>
        <p className="ask">Learn and practise</p>
        <div className="hub-grid">
          {CARDS.map((c) => (
            <button key={c.id} className="hub-card" onClick={() => onPick(c.id)}>
              <span className="hub-icon">
                <Icon name={c.icon} size={28} />
              </span>
              <b>{c.title}</b>
              <span>{c.text}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
