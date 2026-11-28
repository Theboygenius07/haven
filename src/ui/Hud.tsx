// The heads-up display: coins, day, mood, quests and the steward.

import { Coin } from './Coin';
import type { Game } from '../game/game';
import { clock, day, isNight } from '../game/game';
import { moodFace, useGame } from './useGame';
import { canSpeak, speak } from './speech';
import { BIcon } from './BIcon';
import { plotById } from '../game/config';
import { useState } from 'react';
import { isMuted, setMuted } from './sound';
import { portrait } from '../scene/thumbs';

interface HudProps {
  game: Game;
  readAloud: boolean;
  onReadAloud: () => void;
}

export function Hud({ game, readAloud, onReadAloud }: HudProps) {
  const s = useGame(game);
  const mood = game.mood();
  const work = game.workRate();
  const h = clock(s.hour);
  const time = s.phase === 'play' ? `${String(Math.floor(h)).padStart(2, '0')}:00` : '';
  return (
    <header className="hud">
      <div className="hud-left">
        <div className="pill coins" aria-label={`${Math.floor(s.coins)} coins`}>
          <Coin />
          <b>{Math.floor(s.coins)}</b>
        </div>
        <div className="pill" aria-label={`Day ${day(s.hour)}`}>
          <span aria-hidden>{s.phase === 'play' && isNight(s.hour) ? '🌙' : '☀️'}</span>
          <b>Day {day(s.hour)}</b>
          {time && <span className="muted">{time}</span>}
        </div>
        <div className="pill mood" aria-label={`Mood ${Math.round(mood)} out of 100`} title="How your people feel">
          <span aria-hidden>{moodFace(mood)}</span>
          <span className="bar"><i style={{ width: `${mood}%` }} /></span>
        </div>
        <div className={`pill work ${work < 0.85 ? 'low' : ''}`} title="How hard your people are working" aria-label={`Work rate ${Math.round(work * 100)} percent`}>
          <span aria-hidden>⚒️</span>
          <b>{Math.round(work * 100)}%</b>
          {work < 0.85 && <span className="down" aria-hidden>▼</span>}
        </div>
        {game.canAutoCollect() && (
          <button className={`pill auto ${s.autoCollect ? 'on' : ''}`} onClick={() => game.toggleAuto()} aria-pressed={s.autoCollect}>
            <Coin /> Auto {s.autoCollect ? 'on' : 'off'}
          </button>
        )}
      </div>
      <div className="hud-right">
        <SoundToggle />
        {canSpeak() && (
          <button className={`icon-btn ${readAloud ? 'on' : ''}`} onClick={onReadAloud} aria-pressed={readAloud} aria-label="Read aloud">
            🗣️
          </button>
        )}
        {s.phase === 'play' && (
          <button className={`icon-btn ${s.speed === 2 ? 'on' : ''}`} onClick={() => game.toggleSpeed()} aria-label="Speed">
            {s.speed === 2 ? '⏩' : '▶️'}
          </button>
        )}
        <button className="icon-btn" onClick={() => game.togglePause()} aria-label={s.paused ? 'Play' : 'Pause'}>
          {s.paused ? '▶️' : '⏸️'}
        </button>
      </div>
      {s.paused && <div className="paused">Paused</div>}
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
          <div className="q-head">🏆 Season goal</div>
          {stars.map((st) => (
            <div key={st.label} className={`star-row ${st.done ? 'done' : ''}`}>
              <span aria-hidden>{st.done ? '⭐' : '☆'}</span>
              <span>{st.label}</span>
              {st.progress && <small>{st.progress}</small>}
            </div>
          ))}
        </div>
      )}
      <div className="q-head">⭐ {s.phase === 'build' ? `Quest ${Math.min(s.questIndex + 1, list.length)} of ${list.length}` : 'Goals'}</div>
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
                <button onClick={() => q.plot && onFocus(q.plot)} disabled={!q.plot}>
                  <span aria-hidden>{done ? '✅' : '◻️'}</span> {q.text}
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
  const josh = s.steward.who === 'josh';
  const face = portrait(josh ? 'josh' : 'bram');
  return (
    <div className={`steward ${josh ? 'josh' : ''}`} key={s.steward.n} role="status">
      <div className="portrait">{face ? <img src={face} alt="" /> : <span aria-hidden>{josh ? '🧢' : '🧔'}</span>}</div>
      <div className="say">
        <div className="who">{josh ? 'Josh, 14' : 'Bram, your steward'}</div>
        <p>{s.steward.text}</p>
      </div>
      {canSpeak() && (
        <button className="icon-btn small" onClick={() => speak(s.steward!.text)} aria-label="Read aloud">
          🔊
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
      <div className="eb-icon" aria-hidden>{clear ? '🌤️' : '📜'}</div>
      <h2>{clear ? 'Clear skies over Haven' : `Day ${day(s.hour)}: the story so far`}</h2>
      <p>{clear ? 'Your people are back to their old selves.' : 'Let\'s look at what happened to your kingdom.'}</p>
      <button className="btn primary" onClick={() => game.finish()}>
        Read the Chronicle
      </button>
    </div>
  );
}

function SoundToggle() {
  const [m, setM] = useState(isMuted());
  return (
    <button
      className="icon-btn"
      onClick={() => {
        setMuted(!m);
        setM(!m);
      }}
      aria-label={m ? 'Sound on' : 'Sound off'}
    >
      {m ? '🔇' : '🔊'}
    </button>
  );
}
