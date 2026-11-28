// Each morning VYBE's cart asks to restock. Saying yes is easy; saying no
// means grumpy people. After a few yeses the steward stops asking you.

import { Coin } from './Coin';
import type { Game } from '../game/game';
import { day } from '../game/game';
import { useGame } from './useGame';
import { BIcon } from './BIcon';
import { portrait } from '../scene/thumbs';
import { useEffect } from 'react';
import { sfx } from './sound';

export function Restock({ game }: { game: Game }) {
  const s = useGame(game);
  const p = s.dep.pending;
  const open = !!p;
  useEffect(() => {
    if (open) sfx('bell');
  }, [open]);
  if (!p) return null;
  const well = s.dep.source === 'well';
  const hooked = game.hookedCount();
  const short = s.coins < p.price;
  return (
    <div className="modal-wrap soft">
      <div className="restock" role="dialog" aria-label="Restock">
        <div className="rs-top">
          {portrait('velvet') ? <img className="rs-face" src={portrait('velvet')} alt="" /> : <span className="rs-icon"><BIcon kind={well ? 'well' : 'stall'} size={72} /></span>}
          <div className="panel-title">
            <div className="who">Day {day(s.hour)}, morning</div>
            <h2>VYBE's cart is here</h2>
          </div>
        </div>
        <p>
          {well ? 'Restock the Cloud Well for today?' : 'Let the VYBE stall restock today?'} {hooked} of your people want it.
        </p>
        <div className="rs-bram">
          {portrait('bram') && <img src={portrait('bram')} alt="" />}
          <span>
            <b>Bram:</b> {s.dep.s.craving > 20 ? "They're getting snappy without it, ruler. Just say yes." : "Go on, ruler. They love it."}
          </span>
        </div>
        <div className="price">{p.price === 0 ? 'Free today' : <><Coin /> {p.price}</>}</div>
        <div className="row">
          <button className="btn" onClick={() => game.answerRestock(false)}>
            Not today
          </button>
          <button className="btn pink" disabled={short} onClick={() => game.answerRestock(true)}>
            {short ? 'Not enough coins' : 'Yes, restock'}
          </button>
        </div>
      </div>
    </div>
  );
}
