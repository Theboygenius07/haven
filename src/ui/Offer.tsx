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
                return (
                  <div key={src.id} className={`source ${open ? 'open' : ''}`}>
                    <div className="src-title">
                      <span aria-hidden>{src.icon}</span> {src.title}
                    </div>
                    {open ? (
                      <>
                        <p className="says">{src.says}</p>
                        <p className="who-tells">
                          <span className={`trust ${src.trust}`}>{src.trust === 'high' ? '✅ Trustworthy' : '⚠️ Wants your money'}</span>
                          {src.who}
                        </p>
                      </>
                    ) : (
                      <button className="btn small" disabled={left === 0} onClick={() => game.check(src.id)}>
                        Send a scout
                      </button>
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
