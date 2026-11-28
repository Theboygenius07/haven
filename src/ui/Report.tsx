// The Kingdom report: what the clouds are doing to Haven, from five angles:
// body, mind, money, friends and the town itself.

import { ANGLES } from '../game/content';
import type { Game } from '../game/game';
import { Coin } from './Coin';
import { sfx } from './sound';
import { useGame } from './useGame';
import './report.css';
import { ANGLE_ICON, Icon, Real } from './icons';

export function ReportCards({ game }: { game: Game }) {
  const s = useGame(game);
  const e = s.effects;
  const craving = Math.round(s.dep.s.craving);
  const work = Math.round(game.workRate() * 100);
  const litter = Math.max(0, Math.round(e.litter - e.cleaned));
  const houses = Math.floor(s.dep.paid / 15);
  return (
    <div className="kr-grid">
      <div className="kr-card">
        <div className="kr-card-h">
          <Icon name={ANGLE_ICON.body} size={24} /> {ANGLES.body.title}
        </div>
        <div className="kr-big">
          {Math.round(e.coughs)}
          <small>coughing fits</small>
        </div>
        <p className="kr-real real"><Real /> {ANGLES.body.real}</p>
      </div>
      <div className="kr-card">
        <div className="kr-card-h">
          <Icon name={ANGLE_ICON.mind} size={24} /> {ANGLES.mind.title}
        </div>
        <div className="kr-big">
          {craving}%<small>craving right now</small>
        </div>
        <div className="kr-meter" aria-hidden>
          <i style={{ width: `${craving}%` }} />
        </div>
        <p>
          Work rate {work}% · {Math.round(e.badNights)} restless nights
        </p>
        <p className="kr-real real"><Real /> {ANGLES.mind.real}</p>
      </div>
      <div className="kr-card">
        <div className="kr-card-h">
          <Icon name={ANGLE_ICON.money} size={24} /> {ANGLES.money.title}
        </div>
        <div className="kr-big">
          <Coin /> {s.dep.paid}
          <small>paid to VYBE</small>
        </div>
        <p>{houses > 0 ? `That could have built ${houses} house${houses > 1 ? 's' : ''}.` : 'So far, so cheap. That is how it starts.'}</p>
        <p className="kr-real real"><Real /> {ANGLES.money.real}</p>
      </div>
      <div className="kr-card">
        <div className="kr-card-h">
          <Icon name={ANGLE_ICON.friends} size={24} /> {ANGLES.friends.title}
        </div>
        <div className="kr-big">
          {Math.round(e.arguments)}
          <small>arguments</small>
        </div>
        <p className="kr-real real"><Real /> {ANGLES.friends.real}</p>
      </div>
      <div className="kr-card">
        <div className="kr-card-h">
          <Icon name={ANGLE_ICON.town} size={24} /> {ANGLES.town.title}
        </div>
        <div className="kr-big">
          {litter}
          <small>empty clouds on the streets</small>
        </div>
        {litter > 0 && s.phase === 'play' && (
          <button className="btn small" disabled={s.coins < 20} onClick={() => sfx(game.cleanUp() ? 'build' : 'sad')}>
            <Icon name="broom" size={18} /> Clean-up day · <Coin /> 20
          </button>
        )}
        <p className="kr-real real"><Real /> {ANGLES.town.real}</p>
      </div>
    </div>
  );
}

export function KingdomReport({ game, onClose }: { game: Game; onClose: () => void }) {
  const s = useGame(game);
  return (
    <div className="modal-wrap">
      <div className="kr" role="dialog" aria-label="Kingdom report">
        <div className="kr-head">
          <h2><Icon name="chart" size={26} /> Kingdom report</h2>
          <button className="icon-btn small" onClick={onClose} aria-label="Close">
            <Icon name="close" />
          </button>
        </div>
        {s.dep.active ? <p className="kr-lead">What the clouds are doing to Haven, from every angle.</p> : <p className="kr-empty">Nothing to report yet. Haven is doing fine.</p>}
        {s.dep.active && <ReportCards game={game} />}
      </div>
    </div>
  );
}
