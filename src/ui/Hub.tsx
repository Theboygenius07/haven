// The pause menu: every learning moment in the game, any time you want it.
// In presenter mode (see App) it also jumps to any point in the story.

import type { Game } from '../game/game';
import type { Kind } from '../game/config';
import { portrait, Speaker, thumb } from '../scene/thumbs';
import { Crest } from './Crest';
import { Icon, IconName } from './icons';
import { useGame } from './useGame';
import './learn.css';

export type HubChoice = 'vape' | 'body' | 'drill' | 'inspect';
export type DemoJump = 'offer' | 'hooked' | 'hospital' | 'battle' | 'end';

const JUMPS: { id: DemoJump; label: string; text: string }[] = [
  { id: 'offer', label: 'VYBE arrives', text: 'The offer' },
  { id: 'hooked', label: 'Hooked', text: 'Two days on' },
  { id: 'hospital', label: 'Healer’s House', text: 'Patients waiting' },
  { id: 'battle', label: 'Battle', text: 'The Legion attacks' },
  { id: 'end', label: 'The ending', text: 'Results' },
];

/** Each card shows someone or somewhere from the game, so it reads at a glance. */
const CARDS: { id: HubChoice; title: string; text: string; tone: 'vybe' | 'green'; face?: Speaker; place?: Kind; icon: IconName }[] = [
  { id: 'vape', title: 'What’s in a vape?', text: 'Turn it, take it apart, puff it.', tone: 'vybe', face: 'velvet', icon: 'cloud' },
  { id: 'body', title: 'Vaping and your body', text: 'X-ray, organs, one cloud to the brain.', tone: 'green', face: 'healer', icon: 'heart' },
  { id: 'drill', title: 'Practise saying no', text: 'Real situations, real answers.', tone: 'green', place: 'barracks', icon: 'speech' },
  { id: 'inspect', title: 'Spot the illegal vape', text: 'Check vapes against UK rules.', tone: 'vybe', place: 'stall', icon: 'search' },
];

/** The pause menu. `presenter` adds the story jumps for demos. */
export function Hub({ game, presenter, onPick, onJump, onClose }: { game: Game; presenter: boolean; onPick: (c: HubChoice) => void; onJump: (j: DemoJump) => void; onClose: () => void }) {
  const s = useGame(game);
  return (
    <div className="modal-wrap">
      <div className="hub" role="dialog" aria-label="Paused">
        <header className="hub-top">
          <Crest crest={s.profile.crest} color={s.profile.color} size={52} />
          <div className="hub-title">
            <div className="who">{s.profile.name} of Haven</div>
            <h2>Paused</h2>
          </div>
          <button className="btn primary big hub-resume" onClick={onClose}>
            <Icon name="play" size={18} /> Back to the game
          </button>
        </header>

        <section className="hub-sec" aria-label="Learn and practise">
          <h3>Learn and practise</h3>
          <div className="hub-grid">
            {CARDS.map((c) => {
              const img = c.face ? portrait(c.face) : c.place ? thumb(c.place) : undefined;
              return (
                <button key={c.id} className="hub-card" onClick={() => onPick(c.id)}>
                  <span className={`hub-art ${c.tone}`}>{img ? <img src={img} alt="" /> : <Icon name={c.icon} size={30} />}</span>
                  <span className="hub-copy">
                    <b>{c.title}</b>
                    <span>{c.text}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {presenter && (
          <section className="hub-sec hub-presenter" aria-label="Presenter: jump to a moment">
            <h3>Presenter · jump to a moment</h3>
            <ol className="hub-jumps">
              {JUMPS.map((j, i) => (
                <li key={j.id}>
                  <button className="hub-jump" onClick={() => onJump(j.id)}>
                    <span className="hub-n">{i + 1}</span>
                    <b>{j.label}</b>
                    <span>{j.text}</span>
                  </button>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </div>
  );
}
