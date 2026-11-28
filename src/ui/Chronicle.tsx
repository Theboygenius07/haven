// The end of the game: what happened to your kingdom, what it's called,
// and how it lines up with Josh. Also where the learning shows: how soon
// you acted, and what you checked before deciding. Nothing personal is stored;
// only your best day is remembered on this device so you can try to beat it.

import { useMemo } from 'react';
import { FACTS, HELP, SIGNS, SIGN_ORDER, seasonContent } from '../game/content';
import type { Game } from '../game/game';
import { day } from '../game/game';
import { Ledger } from './Ledger';
import { useGame } from './useGame';
import { VAPE } from '../game/content';
import { VapeArt } from './VapeCard';
import { Coin } from './Coin';
import { EmojiIcon, Real } from './icons';

const BEST_KEY = 'haven.best';

function readBest(): number | null {
  try {
    const v = localStorage.getItem(BEST_KEY);
    return v ? Number(v) : null;
  } catch {
    return null;
  }
}
function writeBest(n: number) {
  try {
    localStorage.setItem(BEST_KEY, String(n));
  } catch {
    /* storage can be blocked; the game works without it */
  }
}

export function Chronicle({ game }: { game: Game }) {
  const s = useGame(game);
  const d = s.dep;
  const closedDay = d.closedAtH !== null ? day(d.closedAtH) : null;
  const firstSignH = SIGN_ORDER.map((k) => s.signs[k]).filter((h): h is number => h !== null).sort((a, b) => a - b)[0];
  const best = useMemo(() => {
    const prev = readBest();
    if (closedDay !== null && (prev === null || closedDay < prev)) writeBest(closedDay);
    return prev;
  }, [closedDay]);

  const outcome =
    s.ending === 'clear'
      ? `You took Haven back. You closed VYBE's ${d.source === 'well' ? 'well' : 'stall'} on day ${closedDay}, and your people recovered.`
      : closedDay !== null
        ? `You closed VYBE's ${d.source === 'well' ? 'well' : 'stall'} on day ${closedDay}. Your people were still getting better when the story ended.`
        : `The clouds never stopped. VYBE took ${d.paid} coins from Haven.`;

  const C = seasonContent(s.season);
  const checked = C.sources.filter((x) => s.offer.checked.includes(x.id));
  const missedTester = s.season % 3 !== 0 && !s.offer.checked.includes('alchemist');
  const reached = SIGN_ORDER.filter((k) => s.signs[k] !== null).sort((a, b) => s.signs[a]! - s.signs[b]!);
  const notReached = SIGN_ORDER.filter((k) => s.signs[k] === null);

  return (
    <div className="chronicle">
      <div className="ch-inner">
        <h1>The Chronicle of {s.profile.name}</h1>
        <p className="season-tag">
          {s.mode === 'kingdom' ? `Season ${s.season}` : 'One season'} · VYBE's trick: <b>{C.trick}</b>
        </p>
        <p className="lead">{outcome}</p>

        <section className="card vape-recap">
          <VapeArt />
          <div>
            <h2>What VYBE was selling</h2>
            <p className="real vc-real"><Real /> {VAPE.realName}</p>
            <ul className="vc-facts">
              {VAPE.facts.map((f) => (
                <li key={f.text}>
                  <EmojiIcon emoji={f.icon} size={18} /> {f.text}
                </li>
              ))}
            </ul>
            <h3>What it did to Haven</h3>
            <ul className="recap-list">
              <li>🫁 Coughs and sore throats from the vapour</li>
              <li>🫀 Racing hearts after each cloud</li>
              <li>🧠 A brain that got used to nicotine and wanted more</li>
              <li><Coin /> {d.paid} coins paid to VYBE</li>
            </ul>
          </div>
        </section>

        <section className="card">
          <h2>How your people felt</h2>
          <Ledger samples={s.samples} signs={s.signs} closedAt={d.closedAtH} width={680} height={220} />
          <p className="small">
            <span className="key mood">● how they felt</span> <span className="key normal">┄ what felt normal to them</span>. When normal sinks, it takes a cloud just to feel okay.
          </p>
        </section>

        <section className="card">
          <h2>How it crept in</h2>
          <ol className="signs">
            {reached.map((k) => {
              const sg = SIGNS[k];
              return (
                <li key={k}>
                  <div className="sg-icon"><EmojiIcon emoji={sg.icon} size={26} /></div>
                  <div>
                    <div className="sg-day">Day {day(s.signs[k]!)} · {sg.name}</div>
                    <p className="sg-k">{sg.kingdom}</p>
                    <p className="sg-j">{sg.josh}</p>
                    <p className="sg-r">{sg.real}</p>
                  </div>
                </li>
              );
            })}
            {notReached.map((k) => (
              <li key={k} className="nope">
                <div className="sg-icon"><EmojiIcon emoji={SIGNS[k].icon} size={26} /></div>
                <div>
                  <div className="sg-day">{SIGNS[k].name}</div>
                  <p className="sg-k">Your kingdom never got this far.</p>
                  <p className="sg-r">{SIGNS[k].real}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="note">Bram kept saying everyone was fine. Josh doesn't think he's addicted either. The signs are easier to see from outside, so look for them, in you and in friends.</p>
        </section>

        <section className="card two">
          <div>
            <h2>Before you decided</h2>
            {checked.length ? (
              <ul className="checked">
                {checked.map((x) => {
                  const j = s.offer.judged[x.id];
                  const g = s.offer.guessed[x.id];
                  return (
                    <li key={x.id}>
                      {x.icon} {x.title}: <span className={`trust ${x.trust}`}>{x.trust === 'high' ? 'trustworthy' : 'wanted your money'}</span>
                      {j !== undefined && <span className="small"> · you judged it {j ? 'right ✓' : 'wrong ✗'}</span>}
                      {x.guess && g !== undefined && (
                        <div className="small">
                          You guessed "{x.guess.options[g]}". Really: "{x.guess.options[x.guess.answer]}".
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p>You didn't send any scouts.</p>
            )}
            <p>You said <b>{s.offer.decision === 'accept' ? 'yes' : 'no'}</b> to the gift. {s.offer.decision === 'decline' ? 'VYBE sold to your young people anyway, but far fewer got hooked.' : 'Everyone in the square was exposed.'}</p>
            {missedTester && <p className="tip">The royal tester would have told you it had nicotine in it. In real life, about 1 in 8 vapes sold as nicotine-free that were tested did.</p>}
          </div>
          <div>
            <h2>When you acted</h2>
            {closedDay !== null ? (
              <p>
                First sign on <b>day {firstSignH !== undefined ? day(firstSignH) : closedDay}</b>. You closed it on <b>day {closedDay}</b>.
              </p>
            ) : (
              <p>You never closed it. Next time, watch the ledger and your people for the signs.</p>
            )}
            {best !== null && <p className="small">Your best so far: day {best}.</p>}
            <p className="tip">Spotting it sooner is the skill. Can you act earlier next time?</p>
            {s.clinic.found > 0 && (
              <p>
                Healer's House: <b>{s.clinic.helped}</b> helped · causes found first time: <b>{s.clinic.firstTry} of {s.clinic.found}</b>
              </p>
            )}
            {s.battles > 0 && (
              <p>
                Peddlers stopped: <b>{s.stopped}</b> · got through: <b>{s.through}</b>
              </p>
            )}
          </div>
        </section>

        <section className="card help">
          <h2>{HELP.title}</h2>
          {HELP.lines.map((l) => (
            <p key={l}>{l}</p>
          ))}
        </section>

        <section className="card facts">
          <h2>The real facts behind the game</h2>
          <ul>
            {FACTS.map((f) => (
              <li key={f.url}>
                {f.text}{' '}
                <a href={f.url} target="_blank" rel="noreferrer">
                  {f.source}
                </a>
              </li>
            ))}
          </ul>
        </section>

        <div className="ch-actions">
          {s.mode === 'kingdom' ? (
            <button className="btn primary big" onClick={() => game.nextSeason()}>
              Next season
            </button>
          ) : (
            <>
              <button className="btn big" onClick={() => game.start('season')}>
                Play again
              </button>
              <button className="btn primary big" onClick={() => game.toKingdom()}>
                Keep this kingdom
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
