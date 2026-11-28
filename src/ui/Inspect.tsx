// Spot the illegal vape: check each seized crate against the UK rules,
// then decide whether it's legal or illegal. Wrong calls are explained.

import { useState } from 'react';
import type { Game } from '../game/game';
import { RULES, WARNING_TEXT, crateAt } from '../game/inspect';
import { sfx } from './sound';
import { useGame } from './useGame';
import './inspect.css';
import { Icon, Real } from './icons';

export function Inspect({ game, onClose }: { game: Game; onClose: () => void }) {
  const s = useGame(game);
  const [result, setResult] = useState<{ right: boolean; reasons: string[] } | null>(null);
  const crate = crateAt(s.inspected.done - (result ? 1 : 0));

  const call = (illegal: boolean) => {
    const r = game.inspect(illegal);
    if (!r) return;
    setResult({ right: r.right, reasons: r.reasons });
    sfx(r.right ? 'coin' : 'sad');
  };

  return (
    <div className="modal-wrap">
      <div className="inspect" role="dialog" aria-label="Spot the illegal vape">
        <div className="ins-head">
          <h2><Icon name="search" size={26} /> Spot the illegal vape</h2>
          <span className="who">{s.crates} crate{s.crates === 1 ? '' : 's'} left</span>
          <button className="icon-btn small" onClick={onClose} aria-label="Close">
            <Icon name="close" />
          </button>
        </div>
        {s.inspected.done === 0 && !result && (
          <p className="ins-why">
            Your army captured VYBE's supply crates. Trading Standards checks every vape against the law. Look at the box, check it against the list, then decide: legal or illegal?
          </p>
        )}
        <div className="ins-body">
          <div className="box" aria-label={`VYBE ${crate.flavour}`}>
            {crate.claim && <span className="box-claim">{crate.claim}</span>}
            <div className="box-brand">VYBE</div>
            <div className="box-flavour">{crate.flavour}</div>
            <div className="box-specs">
              <span>Nicotine: {crate.nicotine} mg/ml</span>
              <span>Tank: {crate.tank} ml</span>
            </div>
            {crate.warning ? <div className="box-warning">{WARNING_TEXT}</div> : <div className="box-nowarn">No warning on this pack</div>}
          </div>
          <div className="checklist">
            <b>Trading Standards checklist</b>
            <ul>
              {RULES.map((r) => (
                <li key={r.id}>{r.text}</li>
              ))}
            </ul>
            {!result ? (
              <div className="ins-actions">
                <button className="btn primary" onClick={() => call(false)}>
                  <Icon name="check" size={20} /> Legal
                </button>
                <button className="btn danger" onClick={() => call(true)}>
                  <Icon name="ban" size={20} /> Illegal
                </button>
              </div>
            ) : (
              <>
                <p className={`fb ${result.right ? 'ok' : 'no'}`}>
                  {result.right ? '✓ Correct! ' : '✗ Not quite. '}
                  {result.reasons.length ? `It's illegal: ${result.reasons.join(' ')}` : 'It follows the rules for adults.'}
                </p>
                {s.crates > 0 ? (
                  <button className="btn primary" onClick={() => setResult(null)}>
                    Next crate
                  </button>
                ) : (
                  <button className="btn primary" onClick={onClose}>
                    Done
                  </button>
                )}
              </>
            )}
          </div>
        </div>
        <p className="ins-note real"><Real /> Illegal vapes seized in the UK have had more nicotine than allowed, and some contained metals like lead. Even legal vapes can't be sold to under-18s.</p>
      </div>
    </div>
  );
}
