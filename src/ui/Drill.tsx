// The saying-no drill: someone offers a cloud, you choose what to say.
// Great answers train a free Spear guard, because saying no is what beats
// VYBE's Samplers.

import { useState } from 'react';
import { nextDrill } from '../game/drill';
import type { Game } from '../game/game';
import { sfx } from './sound';
import { canSpeak, speak } from './speech';
import { useGame } from './useGame';
import './drill.css';
import { Icon } from './icons';

export function Drill({ game, onClose }: { game: Game; onClose: () => void }) {
  const s = useGame(game);
  const [card, setCard] = useState(() => nextDrill(s.drills.done));
  const [picked, setPicked] = useState<number | null>(null);
  const [trained, setTrained] = useState(false);

  const pick = (i: number) => {
    if (picked !== null) return;
    const r = game.drill(card.id, i);
    setPicked(i);
    setTrained(!!r?.trained);
    sfx(r?.score === 2 ? 'cheer' : r?.score === 1 ? 'quest' : 'sad');
  };
  const again = () => {
    setCard(nextDrill(game.state.drills.done));
    setPicked(null);
    setTrained(false);
  };
  const o = picked !== null ? card.options[picked] : null;

  return (
    <div className="modal-wrap">
      <div className="drill" role="dialog" aria-label="Saying-no drill">
        <div className="drill-score">
          <span className="drill-title"><Icon name="speech" size={18} /> Saying-no drill</span>
          <span>
            Great answers: {s.drills.best}
            {canSpeak() && (
              <button className="icon-btn small" onClick={() => speak([card.who, card.says, ...card.options.map((x) => x.text)])} aria-label="Read aloud">
                <Icon name="speak" />
              </button>
            )}
          </span>
        </div>
        {s.drills.done === 0 && picked === null && <p className="drill-why">Saying no is a skill you can practise. Pick what you would say. Great answers train a free Spear guard.</p>}
        <div>
          <div className="drill-who">{card.who}</div>
          <p className="drill-says">"{card.says}"</p>
        </div>
        <div className="drill-opts">
          {card.options.map((x, i) => (
            <button key={x.text} className={`drill-opt ${picked === i ? ['bad', 'ok', 'best'][x.score] : ''}`} disabled={picked !== null && picked !== i} onClick={() => pick(i)}>
              {x.text}
            </button>
          ))}
        </div>
        {o && (
          <p className={`fb ${o.score === 2 ? 'ok' : 'no'}`}>
            <Icon name={o.score === 2 ? 'check' : o.score === 1 ? 'mood2' : 'alert'} size={18} /> {o.score === 2 ? 'Great answer. ' : o.score === 1 ? 'Okay. ' : 'Careful. '}
            {o.why}
            {trained && ' A new Spear guard joins your army!'}
          </p>
        )}
        {o && (
          <div className="drill-row">
            <button className="btn" onClick={onClose}>
              Done
            </button>
            <button className="btn primary" onClick={again}>
              Another one
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/** The button that opens the drill, shown with the army. */
export function DrillButton({ onOpen }: { onOpen: () => void }) {
  return (
    <div className="drill-cta">
      <div>
        <b><Icon name="speech" size={18} /> Saying-no drill</b>
        <span>Practise saying no. Great answers train a free Spear guard.</span>
      </div>
      <button className="btn primary small" onClick={onOpen}>
        Practise
      </button>
    </div>
  );
}
