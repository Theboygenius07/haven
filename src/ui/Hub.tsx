// The presenter menu: opens from Pause (or the crest) in presenter mode.
// Every learning moment on demand, and jumps to any point in the story.

import type { Game } from '../game/game';
import { Icon, IconName } from './icons';
import { useGame } from './useGame';
import './learn.css';

export type HubChoice = 'vape' | 'body' | 'drill' | 'inspect';
export type DemoJump = 'offer' | 'hooked' | 'hospital' | 'battle' | 'end';

const JUMPS: { id: DemoJump; label: string; text: string }[] = [
  { id: 'offer', label: 'VYBE arrives', text: 'Velvet offers Flavoured Air' },
  { id: 'hooked', label: 'Hooked kingdom', text: 'Two days after saying yes' },
  { id: 'hospital', label: 'Healer’s House', text: 'A patient is waiting' },
  { id: 'battle', label: 'Battle', text: 'The Cloud Legion attacks' },
  { id: 'end', label: 'The ending', text: 'The Chronicle and results' },
];

const CARDS: { id: HubChoice; icon: IconName; title: string; text: string }[] = [
  { id: 'vape', icon: 'cloud', title: 'What’s in a vape?', text: 'Turn it, take it apart, puff it.' },
  { id: 'body', icon: 'heart', title: 'Vaping and your body', text: 'X-ray, organs, one cloud to the brain.' },
  { id: 'drill', icon: 'speech', title: 'Practise saying no', text: 'Real situations, real answers.' },
  { id: 'inspect', icon: 'search', title: 'Spot the illegal vape', text: 'Check them against UK rules.' },
];

export function Hub({ game, onPick, onJump, onClose }: { game: Game; onPick: (c: HubChoice) => void; onJump: (j: DemoJump) => void; onClose: () => void }) {
  useGame(game);
  return (
    <div className="modal-wrap">
      <div className="hub" role="dialog" aria-label="Presenter menu">
        <header className="hub-top">
          <div>
            <div className="who">Presenter</div>
            <h2>Paused</h2>
          </div>
          <button className="btn primary big" onClick={onClose}>
            <Icon name="play" size={18} /> Back to the game
          </button>
        </header>

        <section className="hub-sec" aria-label="Learn and practise">
          <h3>Learn and practise</h3>
          <div className="hub-grid">
            {CARDS.map((c) => (
              <button key={c.id} className="hub-card" onClick={() => onPick(c.id)}>
                <span className="hub-icon">
                  <Icon name={c.icon} size={24} />
                </span>
                <span className="hub-copy">
                  <b>{c.title}</b>
                  <span>{c.text}</span>
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="hub-sec" aria-label="Jump to a moment">
          <h3>Jump to a moment</h3>
          <ol className="hub-jumps">
            {JUMPS.map((j, i) => (
              <li key={j.id}>
                <button className="hub-jump" onClick={() => onJump(j.id)}>
                  <span className="hub-n">{i + 1}</span>
                  <span className="hub-copy">
                    <b>{j.label}</b>
                    <span>{j.text}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
