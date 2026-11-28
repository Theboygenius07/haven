// The panel that opens when you tap a plot or a building.

import { Coin } from './Coin';
import { useState } from 'react';
import { KINDS, TUNE, WALLS, plotById } from '../game/config';
import type { Game } from '../game/game';
import { Ledger } from './Ledger';
import { useGame } from './useGame';
import { BIcon } from './BIcon';
import { flyCoins } from './juice';
import { sfx } from './sound';
import { SYMPTOMS } from '../game/clinic';
import { REAL } from '../game/content';

export function Sheet({ game, plot, onClose, onExamine, onCheckUp }: { game: Game; plot: string; onClose: () => void; onExamine: (patientId: number) => void; onCheckUp: (citizenId: number) => void }) {
  const s = useGame(game);
  const p = plotById(plot);
  const b = s.buildings[plot];
  const k = KINDS[b?.kind ?? p.kind];
  const cost = game.costOf(plot);
  const can = game.available(plot);

  let body;
  if (b && (b.kind === 'well' || b.kind === 'stall')) {
    body = <SourcePanel game={game} onClose={onClose} />;
  } else if (!b) {
    body = can ? (
      <>
        <p className="blurb">{k.blurb}</p>
        <button className="btn primary big" disabled={s.coins < (cost ?? 0)} onClick={() => game.build(plot) && onClose()}>
          Build {cost ? <>· <Coin /> {cost}</> : '· Free'}
        </button>
        {s.coins < (cost ?? 0) && <p className="hint">You need {cost! - Math.floor(s.coins)} more coins. Collect from your farm and market.</p>}
      </>
    ) : (
      <p className="blurb">{s.phase === 'build' ? 'Finish your quests to unlock this spot.' : 'Not available yet.'}</p>
    );
  } else {
    body = (
      <>
        <p className="blurb">{k.blurb}</p>
        {b.stored >= 1 && (
          <button
            className="btn gold"
            onClick={(e) => {
              flyCoins(e.currentTarget, Math.floor(b.stored));
              sfx('coin');
              game.collect(plot);
            }}
          >
            Collect <Coin /> {Math.floor(b.stored)}
          </button>
        )}
        {cost !== null && can && (
          <button className="btn primary" disabled={s.coins < cost} onClick={() => game.build(plot)}>
            Level up to {b.level + 1} · <Coin /> {cost}
          </button>
        )}
        {b.kind === 'castle' && s.wall < WALLS.length && (
          <div className="wall-up">
            <div>
              <b>Move the palisade out</b>
              <span>{b.level > s.wall ? 'Claim more land for new buildings.' : `Needs castle level ${s.wall + 1}.`}</span>
            </div>
            <button className="btn primary" disabled={!game.canExtendWall()} onClick={() => game.extendWall()}>
              <Coin /> {WALLS[s.wall].cost}
            </button>
          </div>
        )}
        {b.kind === 'healer' && <Patients game={game} onExamine={onExamine} onCheckUp={onCheckUp} />}
        {b.kind === 'tower' && (
          <Upgrade game={game} kind="bows" label="Longbows" desc="Arrows fly further and hit harder." />
        )}
        {b.kind === 'barracks' && (
          <>
            <p className="hint">{TUNE.spearGuards[b.level]} spear guards hold the gate at night.</p>
            <Upgrade game={game} kind="spears" label="Iron spears" desc="Guards hit twice as hard." />
          </>
        )}
      </>
    );
  }

  return (
    <div className="sheet" role="dialog" aria-label={k.name}>
      <div className="sheet-h">
        <span className="sheet-icon"><BIcon kind={b?.kind ?? p.kind} size={72} /></span>
        <h2>
          {k.name}
          {b && b.kind !== 'well' && b.kind !== 'stall' && <small> · Level {b.level}</small>}
        </h2>
        <button className="icon-btn" onClick={onClose} aria-label="Close">
          ✕
        </button>
      </div>
      {body}
    </div>
  );
}

function Upgrade({ game, kind, label, desc }: { game: Game; kind: 'bows' | 'spears'; label: string; desc: string }) {
  const s = useGame(game);
  const have = s.upgrades[kind] > 0;
  const cost = TUNE.upgradeCost[kind];
  return (
    <div className="upgrade">
      <div>
        <b>{label}</b>
        <span>{desc}</span>
      </div>
      <button className="btn" disabled={have || s.coins < cost || s.phase !== 'play'} onClick={() => game.buyUpgrade(kind)}>
        {have ? 'Done ✓' : <><Coin /> {cost}</>}
      </button>
    </div>
  );
}

/** The Cloud Well or the VYBE stall: where the ruler can see what's going on. */
function SourcePanel({ game, onClose }: { game: Game; onClose: () => void }) {
  const s = useGame(game);
  const [confirm, setConfirm] = useState(false);
  const d = s.dep;
  const hooked = game.hookedCount();
  return (
    <>
      <p className="real">🌍 {REAL.well}</p>
      <div className="facts-row">
        <div>
          <b>{hooked}</b>
          <span>of {s.citizens.length} people use it</span>
        </div>
        <div>
          <b>{Math.max(0, d.s.supply)}</b>
          <span>clouds left today</span>
        </div>
        <div>
          <b><Coin /> {d.paid}</b>
          <span>paid to VYBE</span>
        </div>
      </div>
      <div className="ledger-box">
        <div className="lg-title">
          How your people feel <span className="key mood">● now</span> <span className="key normal">┄ normal for them</span>
        </div>
        <Ledger samples={s.samples} height={110} />
      </div>
      {d.standingOrder && (
        <div className="standing">
          <span>🔄 Standing order with VYBE: <b>ON</b></span>
          <button className="btn small" onClick={() => game.cancelStandingOrder()}>
            Turn off
          </button>
        </div>
      )}
      {!confirm ? (
        <button className="btn danger" onClick={() => setConfirm(true)}>
          Close it for good
        </button>
      ) : (
        <div className="confirm">
          <p>Your people will find the first days hard, and VYBE will fight back. Close it?</p>
          <div className="row">
            <button className="btn" onClick={() => setConfirm(false)}>
              Not yet
            </button>
            <button
              className="btn danger"
              onClick={() => {
                game.closeSupply();
                onClose();
              }}
            >
              Close it
            </button>
          </div>
        </div>
      )}
    </>
  );
}

/** The Healer's House: beds with people recovering, and people waiting. */
function Patients({ game, onExamine, onCheckUp }: { game: Game; onExamine: (id: number) => void; onCheckUp: (citizenId: number) => void }) {
  const s = useGame(game);
  const waiting = game.waiting();
  const queued = game.queued();
  const c = s.clinic;
  const beds = game.beds();
  return (
    <div className="patients">
      <div className="ward-h">
        <b>Beds</b> <span>{c.ward.length} of {beds} in use</span>
        {c.cured > 0 && <span className="cured-count">💪 {c.cured} back to work</span>}
      </div>
      <div className="ward">
        {c.ward.map((w) => {
          const due = s.hour >= w.dueAt;
          return (
            <div key={w.patientId} className={`bed ${due ? 'due' : ''}`}>
              <span className="bed-icon" aria-hidden>🛏️</span>
              <div className="bed-main">
                <b>{w.name}</b>
                <div className="rec-bar" aria-label={`${Math.round(w.recovery)}% recovered`}>
                  <i style={{ width: `${w.recovery}%` }} />
                </div>
                <small>{w.recovery < 35 ? 'The first days are the hardest' : w.recovery < 75 ? 'Getting there' : 'Nearly back to normal'}</small>
              </div>
              {due ? (
                <button className="btn primary small" onClick={() => onCheckUp(w.citizenId)}>
                  💬 Check-up
                </button>
              ) : (
                <small className="next-check">Next check-up in {Math.ceil(w.dueAt - s.hour)}h</small>
              )}
            </div>
          );
        })}
        {Array.from({ length: Math.max(0, beds - c.ward.length) }).map((_, i) => (
          <div key={`empty${i}`} className="bed empty">
            <span className="bed-icon" aria-hidden>🛏️</span> Empty bed
          </div>
        ))}
      </div>
      {queued.length > 0 && <p className="hint">⏳ {queued.length} waiting for a free bed. Level up the Healer's House for more beds.</p>}
      {waiting.length > 0 && <div className="ward-h"><b>Waiting to be examined</b></div>}
      {waiting.map((p) => (
        <button key={p.id} className="patient" onClick={() => onExamine(p.id)}>
          <span className="pt-face" aria-hidden>🧑</span>
          <span className="pt-name">{p.name}</span>
          <span className="pt-syms" aria-hidden>{p.symptoms.map((x) => SYMPTOMS[x].icon).join(' ')}</span>
          <span className="pt-go">Examine</span>
        </button>
      ))}
      {!waiting.length && !c.ward.length && <p className="hint">{s.dep.active ? 'No one here yet. Tap a citizen who is coughing to send them in.' : 'Quiet for now.'}</p>}
      {c.walkedOut > 0 && <p className="hint warn">🚪 {c.walkedOut} walked out because no one checked on them.</p>}
      <p className="real">🌍 {REAL.healer}</p>
    </div>
  );
}
