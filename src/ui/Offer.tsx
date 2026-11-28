// VYBE's emissary arrives with a gift. The skill practised here: making a
// decision when the information you're given is incomplete or unreliable.
// You have 2 scouts, so you have to choose what to check.

import { useState } from 'react';
import { EMISSARY_NAME, seasonContent } from '../game/content';
import type { Game } from '../game/game';
import { canSpeak, speak } from './speech';
import { useGame } from './useGame';

export function Offer({ game }: { game: Game }) {
  const s = useGame(game);
  const [reply, setReply] = useState<string | null>(null);
  const left = 2 - s.offer.checked.length;
  const C = seasonContent(s.season);

  const choose = (c: 'accept' | 'decline') => {
    const line = c === 'accept' ? C.thanks : C.refused;
    setReply(line);
    speakIf(line);
    window.setTimeout(() => game.decide(c), 2600);
  };

  return (
    <div className="modal-wrap">
      <div className="offer" role="dialog" aria-label="VYBE's offer">
        <div className="envoy">
          <div className="envoy-portrait" aria-hidden>
            <span>V</span>
          </div>
          <div className="envoy-text">
            <div className="who">{EMISSARY_NAME}{s.season > 1 ? ` · Season ${s.season}` : ''}</div>
            {(reply ? [reply] : C.pitch).map((l) => (
              <p key={l}>{l}</p>
            ))}
          </div>
          {canSpeak() && (
            <button className="icon-btn" onClick={() => speak(reply ?? C.pitch)} aria-label="Read aloud">
              🔊
            </button>
          )}
        </div>

        {!reply && (
          <>
            <div className="scouts-head">
              <b>Before you decide, send your scouts.</b>
              <span className="scouts-left">
                {'🧭'.repeat(left)}
                {'⚫'.repeat(2 - left)} {left} left
              </span>
            </div>
            <div className="sources">
              {C.sources.map((src) => {
                const open = s.offer.checked.includes(src.id);
                const guessed = s.offer.guessed[src.id];
                const needGuess = open && src.guess && guessed === undefined;
                const judged = s.offer.judged[src.id];
                return (
                  <div key={src.id} className={`source ${open ? 'open' : ''}`}>
                    <div className="src-title">
                      <span aria-hidden>{src.icon}</span> {src.title}
                    </div>
                    {!open && (
                      <button className="btn small" disabled={left === 0} onClick={() => game.check(src.id)}>
                        Send a scout
                      </button>
                    )}
                    {needGuess && (
                      <>
                        <p className="says">{src.guess!.q}</p>
                        <div className="chips">
                          {src.guess!.options.map((o, i) => (
                            <button key={o} className="chip-btn" onClick={() => game.guess(src.id, i)}>
                              {o}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                    {open && !needGuess && (
                      <>
                        <p className="says">{src.says}</p>
                        {src.guess && guessed !== undefined && (
                          <p className={`mini-fb ${guessed === src.guess.answer ? 'ok' : 'no'}`}>
                            You guessed "{src.guess.options[guessed]}". {src.guess.after}
                          </p>
                        )}
                        {judged === undefined ? (
                          <div className="trust-ask">
                            <span>Trust it?</span>
                            <button className="chip-btn" onClick={() => game.judge(src.id, true, src.trust)} aria-label="Yes, trust it">
                              👍
                            </button>
                            <button className="chip-btn" onClick={() => game.judge(src.id, false, src.trust)} aria-label="No, don't trust it">
                              👎
                            </button>
                          </div>
                        ) : (
                          <p className="who-tells">
                            <span className={`trust ${src.trust}`}>
                              {judged ? '✓ ' : '✗ '}
                              {src.trust === 'high' ? 'Trustworthy' : 'Wants your money'}
                            </span>
                            {src.who}
                          </p>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="decide">
              <button className="btn pink big" onClick={() => choose('accept')}>
                Accept the gift
              </button>
              <button className="btn big" onClick={() => choose('decline')}>
                No thanks
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

let auto = false;
export function setAutoSpeak(on: boolean) {
  auto = on;
}
function speakIf(text: string) {
  if (auto) speak(text);
}
