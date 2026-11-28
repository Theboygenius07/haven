// Everything on screen about fighting the Cloud Legion: the scout report
// before a battle, the banner during it, "know your enemy" cards the first
// time each tactic appears, and the battle report afterwards.

import { ENEMIES, Enemy, TROOPS, Troop, isOut } from '../game/battle';
import { REAL } from '../game/content';
import type { Game } from '../game/game';
import { Coin } from './Coin';
import { useGame } from './useGame';

const counterFor = (e: Enemy) => (Object.keys(TROOPS) as Troop[]).find((t) => TROOPS[t].beats === e);

/** What's coming tonight, and what beats it. Shown during the day once VYBE is angry. */
export function ScoutReport({ game, onTrain }: { game: Game; onTrain: () => void }) {
  useGame(game);
  const report = game.scoutReport();
  if (!report) return null;
  const { wave, inHours } = report;
  return (
    <div className="scout-report" role="status">
      <div className="sr-head">
        <span aria-hidden>🔭</span> <b>Scouts report: the Cloud Legion attacks {inHours <= 1 ? 'any moment' : `in ${inHours} hours`}</b>
      </div>
      <div className="sr-row">
        {(Object.keys(wave) as Enemy[]).map((e) => {
          const t = counterFor(e);
          return (
            <span key={e} className="sr-chip" title={ENEMIES[e].blurb}>
              {ENEMIES[e].icon} ×{wave[e]} <small>beaten by {t ? TROOPS[t].icon : '🗼'}</small>
            </span>
          );
        })}
      </div>
      {game.armySize() === 0 ? (
        <p className="sr-warn">{game.state.buildings.barracks ? 'You have no soldiers! Train some now.' : 'You have no army! Build a Barracks first.'}</p>
      ) : null}
      <button className="btn primary small" onClick={onTrain}>
        {game.state.buildings.barracks ? 'Train your army' : 'Build a Barracks'}
      </button>
    </div>
  );
}

/** During a battle: who's left, and the gate's health. */
export function BattleBanner({ game }: { game: Game }) {
  const s = useGame(game);
  const b = s.battle;
  if (!b) return null;
  const theirs = b.units.filter((u) => !u.ours && !isOut(u)).length + b.toSpawn.length;
  const ours = b.units.filter((u) => u.ours && u.state !== 'ko').length;
  return (
    <div className="battle-banner" role="status">
      <b>⚔️ The Cloud Legion attacks!</b>
      <span>
        🩷 {theirs} left · 🛡️ {ours} fighting
      </span>
      <span className="gate-hp" aria-label={`Gate ${Math.round(b.gateHp)} of ${b.gateMax}`}>
        🚪 <i style={{ width: `${(b.gateHp / b.gateMax) * 100}%` }} />
      </span>
      <small>🌍 {REAL.peddlers}</small>
    </div>
  );
}

/** The first time an enemy type appears: what tactic it is, and what beats it. */
export function MeetEnemy({ game }: { game: Game }) {
  const s = useGame(game);
  const e = s.meet;
  if (!e) return null;
  const d = ENEMIES[e];
  const t = counterFor(e);
  return (
    <div className="modal-wrap">
      <div className="meet" role="dialog" aria-label={`New enemy: ${d.name}`}>
        <div className="who">New enemy</div>
        <div className="meet-icon" aria-hidden>
          {d.icon}
        </div>
        <h2>{d.name}</h2>
        <p className="meet-blurb">{d.blurb}</p>
        <div className="meet-real">
          <b>The real tactic</b>
          <p>{d.tactic}</p>
        </div>
        <div className="meet-beat">
          <b>Beaten by {t ? `${TROOPS[t].icon} ${TROOPS[t].name}s` : '🗼 Watchtowers'}</b>
          <p>{t ? `Real-life skill: ${TROOPS[t].skill}` : 'Real-life skill: spotting adverts for what they are.'}</p>
        </div>
        <button className="btn primary big" onClick={() => game.closeMeet()}>
          Fight!
        </button>
      </div>
    </div>
  );
}

/** After a battle: what happened, what got through, and the lesson. */
export function BattleReportCard({ game, onInspect }: { game: Game; onInspect: () => void }) {
  const s = useGame(game);
  const r = s.report;
  if (!r) return null;
  const lost = (Object.keys(r.lost) as Troop[]).filter((k) => r.lost[k] > 0);
  return (
    <div className="modal-wrap">
      <div className="report" role="dialog" aria-label="Battle report">
        <div className="report-top">
          <span className="report-icon" aria-hidden>
            {r.held ? '🏆' : '🌫️'}
          </span>
          <div className="panel-title">
            <div className="who">Battle report</div>
            <h2>{r.held ? 'The gate held!' : 'Some of them got in'}</h2>
          </div>
        </div>
        <div className="report-stats">
          <span>
            🩷 <b>{r.defeated}</b> defeated
          </span>
          <span>
            <Coin /> <b>+{r.loot}</b> loot
          </span>
          {lost.length > 0 && (
            <span>
              😵 {lost.map((k) => `${r.lost[k]} ${TROOPS[k].icon}`).join(' ')} knocked out
            </span>
          )}
        </div>
        {r.lessons.length > 0 ? (
          <div className="lessons">
            {r.lessons.map((l) => (
              <div key={l.enemy} className="lesson">
                <span aria-hidden>{ENEMIES[l.enemy].icon}</span>
                <p>
                  <b>{ENEMIES[l.enemy].name}s got through.</b> {l.troop === 'tower' ? 'More 🗼 watchtowers stop them.' : `Train more ${TROOPS[l.troop].icon} ${TROOPS[l.troop].name}s.`}{' '}
                  <span className="real-skill">Real life: {l.troop === 'tower' ? 'spotting adverts for what they are.' : TROOPS[l.troop].skill}</span>
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="fb ok">Every tactic was stopped. The right skills beat the right tricks.</p>
        )}
        {s.crates > 0 ? (
          <button
            className="btn primary big"
            onClick={() => {
              game.closeReport();
              onInspect();
            }}
          >
            Check the {s.crates} crate{s.crates === 1 ? '' : 's'} your army captured
          </button>
        ) : (
          <button className="btn primary big" onClick={() => game.closeReport()}>
            Back to Haven
          </button>
        )}
      </div>
    </div>
  );
}
