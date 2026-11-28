// VYBE arrives: a story conversation. Velvet pitches, Bram cheers her on, and
// the ruler can ask questions, send scouts, then decide. The skill practised
// is deciding when the information you're given is incomplete or unreliable.

import { useEffect, useState } from 'react';
import { EMISSARY_NAME, Line, Source, seasonContent } from '../game/content';
import type { Game } from '../game/game';
import { portrait } from '../scene/thumbs';
import { sfx } from './sound';
import { canSpeak, speak } from './speech';
import { useGame } from './useGame';
import { VapeCard } from './VapeCard';
import { Icon, SOURCE_ICON } from './icons';

const NAMES = { velvet: EMISSARY_NAME, bram: 'Bram, your steward', narrator: '' };

let auto = false;
export function setAutoSpeak(on: boolean) {
  auto = on;
}

/** Text that types itself out. Returns the visible text and whether it's done. */
function useTypewriter(text: string) {
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(0);
    if (auto) speak(text);
    const id = window.setInterval(() => setN((v) => (v >= text.length ? v : v + 1)), 22);
    return () => window.clearInterval(id);
  }, [text]);
  return { shown: text.slice(0, n), done: n >= text.length, finish: () => setN(text.length) };
}

export function Offer({ game, onDecided }: { game: Game; onDecided?: () => void }) {
  const s = useGame(game);
  const C = seasonContent(s.season);
  // The first time VYBE comes, stop and explain what a vape is before anyone decides.
  const explain = s.season === 1;
  const [queue, setQueue] = useState<Line[]>(explain ? [...C.intro, { who: 'narrator', text: 'Hold on. What actually is Flavoured Air?' }] : C.intro);
  const [vape, setVape] = useState<'todo' | 'open' | 'done'>(explain ? 'todo' : 'done');
  const [i, setI] = useState(0);
  const [scouts, setScouts] = useState(false);
  const [ending, setEnding] = useState<'accept' | 'decline' | null>(null);
  const line = queue[i];
  const tw = useTypewriter((line?.text ?? '').replace('{name}', s.profile.name));
  const atEnd = i >= queue.length - 1 && tw.done && !ending;
  const atChoices = atEnd && vape === 'done';

  const next = () => {
    if (!tw.done) return tw.finish();
    if (i < queue.length - 1) {
      sfx('click');
      setI(i + 1);
    } else if (vape === 'todo' && !ending) {
      setVape('open');
    } else if (ending) {
      game.decide(ending);
      onDecided?.();
    }
  };

  const say = (lines: Line[]) => {
    setQueue(lines);
    setI(0);
  };

  const ask = (q: (typeof C.questions)[number]) => {
    game.ask(q.id);
    say(q.reply);
    if (q.scouts) setScouts(true);
  };

  const decide = (c: 'accept' | 'decline') => {
    setScouts(false);
    setEnding(c);
    say(c === 'accept' ? C.thanks : C.refused);
  };

  const who = line?.who ?? 'velvet';
  const face = who === 'narrator' ? undefined : portrait(who);
  return (
    <div className="story">
      {vape === 'open' && (
        <VapeCard
          onDone={() => {
            game.ask('vape');
            setVape('done');
            say([
              { who: 'bram', text: "Nicotine? Hmm. But it's free, ruler..." },
              { who: 'velvet', text: 'So. Shall we shake on it?' },
            ]);
          }}
        />
      )}
      {scouts && !ending && <Scouts game={game} sources={C.sources} onClose={() => setScouts(false)} />}
      {vape !== 'open' && (
      <div className={`dlg ${who}`} onClick={next} role="dialog" aria-label="VYBE's offer">
        {who !== 'narrator' && (
          <div className="dlg-face">{face ? <img src={face} alt="" /> : <span>{who === 'velvet' ? 'V' : 'B'}</span>}</div>
        )}
        <div className="dlg-main">
          {who !== 'narrator' && <div className="dlg-name">{NAMES[who]}</div>}
          <p className={`dlg-text ${who === 'narrator' ? 'narr' : ''}`}>{tw.shown}</p>
          {!atChoices && <span className="dlg-next" aria-hidden>{atEnd && vape === 'todo' ? 'Tap to find out ▼' : '▼'}</span>}
        </div>
        {canSpeak() && line && (
          <button
            className="icon-btn small"
            onClick={(e) => {
              e.stopPropagation();
              speak(line.text.replace("{name}", s.profile.name));
            }}
            aria-label="Read aloud"
          >
            <Icon name="speak" />
          </button>
        )}
      </div>
      )}
      {atChoices && (
        <div className="choices">
          {C.questions.map((q) => (
            <button key={q.id} className="choice q"disabled={s.offer.asked.includes(q.id) && !q.scouts} onClick={() => (s.offer.asked.includes(q.id) && q.scouts ? setScouts(true) : ask(q))}>
              <Icon name={q.scouts ? 'compass' : 'question'} /> {q.ask}
            </button>
          ))}
          <button className="choice yes" onClick={() => decide('accept')}>
            <Icon name="gift" /> {C.acceptLabel}
          </button>
          <button className="choice no" onClick={() => decide('decline')}>
            <Icon name="ban" /> {C.declineLabel}
          </button>
        </div>
      )}
    </div>
  );
}

/** Send 2 scouts to 4 sources. Guess first where asked; judge trust before you're told. */
function Scouts({ game, sources, onClose }: { game: Game; sources: Source[]; onClose: () => void }) {
  const s = useGame(game);
  const left = 2 - s.offer.checked.length;
  return (
    <div className="scouts-card" role="dialog" aria-label="Scouts">
      <div className="scouts-head">
        <b>Send your scouts</b>
        <span className="scouts-left">
          <Icon name="compass" size={18} /> {left} of 2 left
        </span>
        <button className="icon-btn small" onClick={onClose} aria-label="Back to the conversation">
          <Icon name="close" />
        </button>
      </div>
      <div className="sources">
        {sources.map((src) => {
          const open = s.offer.checked.includes(src.id);
          const guessed = s.offer.guessed[src.id];
          const needGuess = open && src.guess && guessed === undefined;
          const judged = s.offer.judged[src.id];
          return (
            <div key={src.id} className={`source ${open ? 'open' : ''}`}>
              <div className="src-title">
                {SOURCE_ICON[src.id] ? <Icon name={SOURCE_ICON[src.id]} size={18} /> : null} {src.title}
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
                      <button className="chip-btn" onClick={() => sfx(game.judge(src.id, true, src.trust) ? 'quest' : 'sad')} aria-label="Yes, trust it">
                        <Icon name="check" />
                      </button>
                      <button className="chip-btn" onClick={() => sfx(game.judge(src.id, false, src.trust) ? 'quest' : 'sad')} aria-label="No, don't trust it">
                        <Icon name="close" />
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
      <button className="btn primary" onClick={onClose}>
        Back to Velvet
      </button>
    </div>
  );
}
