// A check-up at the Healer's House: the patient tells you how it's going,
// and you choose what to say. Supportive, honest answers help most.

import { useState } from 'react';
import { CheckCard, nextCard } from '../game/clinic';
import type { Game } from '../game/game';
import { portrait } from '../scene/thumbs';
import { sfx } from './sound';
import { canSpeak, speak } from './speech';
import { useGame } from './useGame';
import { Icon } from './icons';

export function CheckUp({ game, citizenId, onClose }: { game: Game; citizenId: number; onClose: () => void }) {
  const s = useGame(game);
  const w = s.clinic.ward.find((x) => x.citizenId === citizenId);
  const [card] = useState<CheckCard | null>(() => (w ? nextCard(w) : null));
  const [picked, setPicked] = useState<number | null>(null);
  const [before] = useState(() => w?.recovery ?? 0);
  if (!card) return null;
  const choice = picked !== null ? card.options[picked] : null;
  const healer = portrait('healer');
  const now = w?.recovery ?? 100;

  const pick = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    const o = game.checkUp(citizenId, card.id, i);
    sfx(o && o.score === 2 ? 'cheer' : o && o.score === 1 ? 'quest' : 'sad');
  };

  return (
    <div className="modal-wrap">
      <div className="checkup" role="dialog" aria-label="Check-up">
        <div className="cu-top">
          {healer && <img className="cu-face" src={healer} alt="" />}
          <div className="cu-say">
            <div className="who">Check-up · {w?.name ?? 'Back to work!'}</div>
            <p>"{card.says}"</p>
          </div>
          {canSpeak() && (
            <button className="icon-btn small" onClick={() => speak([card.says, ...card.options.map((o) => o.text)])} aria-label="Read aloud">
              <Icon name="speak" />
            </button>
          )}
        </div>
        <p className="ask">What do you say?</p>
        <div className="cu-options">
          {card.options.map((o, i) => (
            <button
              key={o.text}
              className={`cu-opt ${picked === i ? (o.score === 2 ? 'best' : o.score === 1 ? 'ok' : 'bad') : ''} ${picked !== null && picked !== i && o.score === 2 ? 'reveal' : ''}`}
              onClick={() => pick(i)}
              disabled={picked !== null && picked !== i}
            >
              {o.text}
            </button>
          ))}
        </div>
        {choice && (
          <div className={`fb ${choice.score === 2 ? 'ok' : 'no'}`}>
            <Icon name={choice.score === 2 ? 'check' : choice.score === 1 ? 'mood2' : 'close'} size={18} /> {choice.score === 2 ? 'Really helpful. ' : choice.score === 1 ? 'That helps a bit. ' : 'That didn\'t help. '}
            {choice.why}
          </div>
        )}
        <div className="cu-progress">
          <span>Recovery</span>
          <div className="rec-bar big">
            <i style={{ width: `${Math.min(100, picked !== null ? now : before)}%` }} />
          </div>
          <b>{Math.round(Math.min(100, picked !== null ? now : before))}%</b>
        </div>
        {picked !== null && (
          <button className="btn primary big" onClick={onClose}>
            {w ? 'Done' : 'Back to work!'}
          </button>
        )}
      </div>
    </div>
  );
}
