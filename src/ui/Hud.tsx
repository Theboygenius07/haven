// The heads-up display: coins, day, mood, quests and the steward.

import { Coin } from './Coin';
import type { Game } from '../game/game';
import { clock, day, isNight } from '../game/game';
import { useGame } from './useGame';
import { canSpeak, speak } from './speech';
import { BIcon } from './BIcon';
import { plotById } from '../game/config';
import { Icon, moodIcon } from './icons';
import { portrait } from '../scene/thumbs';
import { AudioSettings } from './AudioSettings';
import { Crest } from './Crest';

interface HudProps {
  game: Game;
  readAloud: boolean;
  onReadAloud: () => void;
  /** Pause and open the presenter menu. Only set in presenter mode. */
  onMenu?: () => void;
}

export function Hud({ game, readAloud, onReadAloud, onMenu }: HudProps) {
  const s = useGame(game);
  const mood = game.mood();
  const work = game.workRate();
  const h = clock(s.hour);
  const time = s.phase === 'play' ? `${String(Math.floor(h)).padStart(2, '0')}:00` : '';
  return (
    <header className="hud">
      <div className="hud-left">
        {onMenu ? (
          <button className="pill ruler" onClick={onMenu} aria-label={`${s.profile.name}: open the presenter menu`}>
            <Crest crest={s.profile.crest} color={s.profile.color} size={28} />
            <b>{s.profile.name}</b>
          </button>
        ) : (
          <div className="pill ruler">
            <Crest crest={s.profile.crest} color={s.profile.color} size={28} />
            <b>{s.profile.name}</b>
          </div>
        )}
        <div className="pill coins" aria-label={`${Math.floor(s.coins)} coins`}>
          <Coin />
          <b>{Math.floor(s.coins)}</b>
        </div>
        <div className="pill" aria-label={`Day ${day(s.hour)}`}>
          <Icon name={s.phase === 'play' && isNight(s.hour) ? 'moon' : 'sun'} />
          <b>Day {day(s.hour)}</b>
          {time && <span className="muted">{time}</span>}
        </div>
        <div className={`pill mood ${mood < 35 ? 'low' : mood < 60 ? 'mid' : ''}`} aria-label={`Mood ${Math.round(mood)} out of 100`} title="How your people feel">
          <Icon name={moodIcon(mood)} />
          <span className="bar"><i style={{ width: `${mood}%` }} /></span>
        </div>
        <div className={`pill work ${work < 0.85 ? 'low' : ''}`} title="How hard your people are working" aria-label={`Work rate ${Math.round(work * 100)} percent`}>
          <Icon name="hammer" />
          <b>{Math.round(work * 100)}%</b>
          {work < 0.85 && <span className="down" aria-hidden>▼</span>}
        </div>
        {game.canAutoCollect() && (
          <button className={`pill auto ${s.autoCollect ? 'on' : ''}`} onClick={() => game.toggleAuto()} aria-pressed={s.autoCollect}>
            <Coin /> Auto-collect {s.autoCollect ? 'on' : 'off'}
          </button>
        )}
      </div>
      <div className="hud-right">
        <AudioSettings />
        {canSpeak() && (
          <button className={`icon-btn ${readAloud ? 'on' : ''}`} onClick={onReadAloud} aria-pressed={readAloud} aria-label="Read aloud">
            <Icon name="speak" />
          </button>
        )}
        {s.phase === 'play' && (
          <button className={`icon-btn ${s.speed === 2 ? 'on' : ''}`} onClick={() => game.toggleSpeed()} aria-label="Speed" aria-pressed={s.speed === 2}>
            {s.speed === 2 ? '2×' : '1×'}
          </button>
        )}
        <button className="icon-btn" onClick={() => (s.paused || !onMenu ? game.togglePause() : onMenu())} aria-label={s.paused ? 'Play' : 'Pause'}>
          <Icon name={s.paused ? 'play' : 'pause'} />
        </button>
      </div>
    </header>
  );
}

export function Quests({ game, onFocus }: { game: Game; onFocus: (plot: string) => void }) {
  const s = useGame(game);
  const current = game.currentQuest();
  const list = game.quests();
  if (!current && !list.length) return null;
  const stars = s.phase === 'play' && s.dep.active ? game.stars() : [];
  return (
    <aside className="quests" aria-label="Quests">
      {stars.length > 0 && (
        <div className="stars-panel">
          <div className="q-head">Season goal</div>
          {stars.map((st) => (
            <div key={st.label} className={`star-row ${st.done ? 'done' : ''}`}>
              <span className="star" aria-label={st.done ? 'Star earned' : 'No star yet'}><Icon name="star" size={16} /></span>
              <span>{st.label}</span>
              {st.progress && <small>{st.progress}</small>}
            </div>
          ))}
        </div>
      )}
      <div className="q-head">{s.phase === 'build' ? `Quest ${Math.min(s.questIndex + 1, list.length)} of ${list.length}` : 'Goals'}</div>
      {s.phase === 'build' && current ? (
        <button className="q-now" onClick={() => current.plot && onFocus(current.plot)}>
          {current.plot && <BIcon kind={plotById(current.plot).kind} size={44} />}
          <span className="q-text">{current.text}</span>
          {current.reward > 0 && <span className="q-reward">+{current.reward} <Coin /></span>}
        </button>
      ) : (
        <ul>
          {list.map((q) => {
            const done = q.done(s);
            return (
              <li key={q.id} className={done ? 'done' : q.id === current?.id ? 'now' : ''}>
                <button onClick={() => q.plot && onFocus(q.plot)} disabled={!q.plot} aria-label={`${done ? 'Done: ' : ''}${q.text}`}>
                  <span className="q-check" aria-hidden>{done && <Icon name="check" size={14} />}</span>
                  <span>{q.text}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}

export function Steward({ game }: { game: Game }) {
  const s = useGame(game);
  if (!s.steward) return null;
  const face = portrait('bram');
  return (
    <div className="steward" key={s.steward.n} role="status">
      <div className="portrait">{face ? <img src={face} alt="" /> : <Icon name="person" size={28} />}</div>
      <div className="say">
        <div className="who">Bram, your steward</div>
        <p>{s.steward.text}</p>
      </div>
      {canSpeak() && (
        <button className="icon-btn small" onClick={() => speak(s.steward!.text)} aria-label="Read aloud">
          <Icon name="speak" />
        </button>
      )}
    </div>
  );
}

export function EndBanner({ game }: { game: Game }) {
  const s = useGame(game);
  if (!s.ending) return null;
  const clear = s.ending === 'clear';
  return (
    <div className="end-banner" role="dialog" aria-label="The story ends">
      <div className="eb-icon"><Icon name={clear ? 'sun' : 'scroll'} size={44} /></div>
      <h2>{clear ? 'Clear skies over Haven' : `Day ${day(s.hour)}: the story so far`}</h2>
      <p>{clear ? 'Your people are back to their old selves.' : 'Let\'s look at what happened to your kingdom.'}</p>
      <button className="btn primary" onClick={() => game.finish()}>
        Read the Chronicle
      </button>
    </div>
  );
}
