// Captain Ash's three abilities. Each is a real-life counter to VYBE's tricks,
// usable when charged. You choose when, so you can step in mid-battle.

import { ABILITIES, Ability, abilityReady } from '../game/battle';
import type { Game } from '../game/game';
import { sfx } from './sound';
import { useGame } from './useGame';
import './abilities.css';

const ICONS: Record<Ability, JSX.Element> = {
  volley: (
    <svg viewBox="0 0 48 48" aria-hidden fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 40L34 14M14 40L40 14M8 34L34 8" />
      <path d="M28 8h6v6M34 14h6v6M28 2" />
    </svg>
  ),
  together: (
    <svg viewBox="0 0 48 48" aria-hidden fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="17" cy="14" r="5" />
      <circle cx="31" cy="14" r="5" />
      <path d="M8 40c0-8 4-14 9-14s9 6 9 14M22 40c0-8 4-14 9-14s9 6 9 14" />
    </svg>
  ),
  fresh: (
    <svg viewBox="0 0 48 48" aria-hidden fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 18h24a6 6 0 1 0-6-6M6 26h32a6 6 0 1 1-6 6M6 34h16" />
    </svg>
  ),
};

export function Abilities({ game }: { game: Game }) {
  const s = useGame(game);
  const b = s.battle;
  if (!b) return null;
  return (
    <div className="abilities" role="toolbar" aria-label="Abilities">
      {(Object.keys(ABILITIES) as Ability[]).map((a) => {
        const def = ABILITIES[a];
        const ready = abilityReady(b, a);
        const total = b.ready[a] - (b.ready[a] === def.firstAt ? 0 : def.cooldown);
        const pct = ready ? 100 : Math.max(0, Math.min(100, ((b.time - total) / (b.ready[a] - total)) * 100));
        return (
          <button
            key={a}
            className={`ability ${ready ? 'ready' : ''}`}
            disabled={!ready}
            title={def.skill}
            aria-label={`${def.name}. ${def.skill}`}
            onClick={() => {
              game.castAbility(a);
              sfx(a === 'together' ? 'horn' : a === 'fresh' ? 'cheer' : 'arrow');
            }}
          >
            {ICONS[a]}
            <b>{def.name}</b>
            <span className="charge" style={{ width: `${pct}%` }} />
          </button>
        );
      })}
    </div>
  );
}
